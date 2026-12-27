use soroban_sdk::testutils::{Address as _, Events as _};
use soroban_sdk::{Address, Event as _};

use super::life::{instance_life, max_life, pass_ledgers, record_life};
use super::money::{balance, deposit, mint, try_transfer};
use super::offers::{open_total, promise, school_with_limit, Offer, NOW};
use super::settlement::{
    apply, assert_unchanged, everyone, owed_to_families, pay, publish, set_time, settle,
    settle_with, status, stored, APPROVED_ROW, OTHER_REFUSED_ROW, REFUSED_ROW,
};
use super::setup::{deploy, standard_config};
use super::vectors::other;
use crate::errors::Error;
use crate::events::{FamilyPaid, PromiseClosed, RefusalRecorded};
use crate::storage::DataKey;
use crate::types::PromiseStatus::{Closed, OwedToAgent, OwedToFamily, Signed};

#[test]
fn a_refusal_pays_the_family_in_full_and_nobody_else() {
    let d = deploy();
    let a = apply(&d, REFUSED_ROW, 25);
    deposit(&d, 100);
    publish(&d);
    let everyone = everyone(&d, &a.offer);
    let balances = || -> std::vec::Vec<i128> { everyone.iter().map(|w| balance(&d, w)).collect() };
    // Three checkers, the contract, the family, the school, the agent and a stranger.
    assert_eq!(balances(), [0, 0, 0, 100, 0, 0, 0, 0]);

    assert_eq!(settle(&d, &a), Ok(OwedToAgent));
    assert_eq!(balances(), [0, 0, 0, 75, 25, 0, 0, 0]);
    let promise = stored(&d, &a.offer);
    assert_eq!(promise.status, OwedToAgent);
    assert_eq!(promise.agent_paid_at, d.env.ledger().timestamp());
    // The school still owes the money, so its room for new promises stays taken.
    assert_eq!(open_total(&d, &a.offer.school), 25);
    assert_eq!(owed_to_families(&d), 0);
}

#[test]
fn the_events_of_a_paid_refusal_name_no_application_number() {
    let d = deploy();
    let a = apply(&d, REFUSED_ROW, 25);
    deposit(&d, 100);
    publish(&d);
    settle(&d, &a).unwrap();
    let Offer {
        school,
        code,
        family,
        ..
    } = a.offer.clone();
    let refused = RefusalRecorded {
        school: school.clone(),
        code: code.clone(),
        family: family.clone(),
        list_id: a.evidence.list_id.clone(),
        amount: 25,
    };
    let paid = FamilyPaid {
        school,
        code,
        family,
        payer: d.contract.address.clone(),
        amount: 25,
    };
    let ours = d.env.events().all().filter_by_contract(&d.contract.address);
    let expected = [
        refused.to_xdr(&d.env, &d.contract.address),
        paid.to_xdr(&d.env, &d.contract.address),
    ];
    assert_eq!(ours.events(), expected);
}

#[test]
fn an_empty_reserve_records_the_refusal_and_pays_when_money_arrives() {
    let d = deploy();
    let a = apply(&d, REFUSED_ROW, 25);
    deposit(&d, 24);
    publish(&d);
    assert_eq!(settle(&d, &a), Ok(OwedToFamily));
    assert_eq!(status(&d, &a.offer), OwedToFamily);
    assert_eq!(stored(&d, &a.offer).agent_paid_at, 0);
    assert_eq!((owed_to_families(&d), d.contract.get_reserve()), (25, 24));
    assert_eq!(open_total(&d, &a.offer.school), 25);
    assert_unchanged(&d, &a, Error::NotEnoughMoney, "still one short");

    // The time limit is for proving a refusal, and this one is already proven.
    set_time(&d, a.offer.term_end + standard_config().claim_window + 1);
    deposit(&d, 1);
    assert_eq!(settle(&d, &a), Ok(OwedToAgent));
    assert_eq!(balance(&d, &a.offer.family), 25);
    assert_eq!((owed_to_families(&d), d.contract.get_reserve()), (0, 0));
    assert_eq!(
        stored(&d, &a.offer).agent_paid_at,
        d.env.ledger().timestamp()
    );
}

#[test]
fn when_two_families_wait_the_first_call_is_paid_and_the_other_debt_stays() {
    let d = deploy();
    let first = apply(&d, REFUSED_ROW, 25);
    let second = apply(&d, OTHER_REFUSED_ROW, 30);
    publish(&d);
    assert_eq!(settle(&d, &first), Ok(OwedToFamily));
    assert_eq!(settle(&d, &second), Ok(OwedToFamily));
    assert_eq!(owed_to_families(&d), 55);

    // Enough for either family but not for both, and the later one calls first.
    deposit(&d, 40);
    let waiting = stored(&d, &first.offer);
    assert_eq!(settle(&d, &second), Ok(OwedToAgent));
    assert_eq!(balance(&d, &second.offer.family), 30);
    assert_eq!(stored(&d, &first.offer), waiting);
    assert_eq!((owed_to_families(&d), d.contract.get_reserve()), (25, 10));
    assert_unchanged(&d, &first, Error::NotEnoughMoney, "first family");

    // The other school repays, which is enough for the family that still waits.
    let payer = Address::generate(&d.env);
    mint(&d, &payer, 30);
    pay(&d, &second.offer, &payer, &d.contract.address, 30);
    assert_eq!(settle(&d, &first), Ok(OwedToAgent));
    assert_eq!(balance(&d, &first.offer.family), 25);
    assert_eq!((owed_to_families(&d), d.contract.get_reserve()), (0, 15));
}

#[test]
fn an_approval_closes_the_promise_and_moves_no_money() {
    let d = deploy();
    let a = apply(&d, APPROVED_ROW, 25);
    deposit(&d, 100);
    publish(&d);
    assert_eq!(settle(&d, &a), Ok(Closed));
    let event = PromiseClosed {
        school: a.offer.school.clone(),
        code: a.offer.code.clone(),
    };
    assert_eq!(
        d.env.events().all(),
        std::vec![event.to_xdr(&d.env, &d.contract.address)]
    );
    assert_eq!(status(&d, &a.offer), Closed);
    assert_eq!(balance(&d, &a.offer.family), 0);
    assert_eq!(d.contract.get_reserve(), 100);
    assert_eq!(open_total(&d, &a.offer.school), 0);
}

#[test]
fn a_result_is_not_processed_twice() {
    let d = deploy();
    let refused = apply(&d, REFUSED_ROW, 25);
    let approved = apply(&d, APPROVED_ROW, 25);
    deposit(&d, 100);
    publish(&d);
    for application in [&refused, &approved] {
        settle(&d, application).unwrap();
        assert_unchanged(&d, application, Error::AlreadySettled, "again");
    }
    let mut changed = refused.evidence.clone();
    changed.result = other(changed.result);
    let result = settle_with(&d, &refused, &changed);
    assert_eq!(result, Err(Some(Error::AlreadySettled)));
}

#[test]
fn an_approval_cannot_replace_a_recorded_refusal() {
    let d = deploy();
    let a = apply(&d, REFUSED_ROW, 25);
    publish(&d);
    settle(&d, &a).unwrap();
    let mut approval = a.evidence.clone();
    approval.result = other(approval.result);
    let result = settle_with(&d, &a, &approval);
    assert_eq!(result, Err(Some(Error::AlreadySettled)));
    assert_eq!(status(&d, &a.offer), OwedToFamily);
}

#[test]
fn nothing_changes_if_the_family_cannot_receive_the_money() {
    let d = deploy();
    let mut a = apply(&d, REFUSED_ROW, 25);
    // An account address without a trustline for the token. Nobody uses it here.
    let account = "GA7QYNF7SOWQ3GLR2BGMZEHXAVIRZA4KVWLTJJFC7MGXUA74P7UJVSGZ";
    a.offer.family = Address::from_str(&d.env, account);
    a.offer.school = school_with_limit(&d, 25);
    set_time(&d, NOW);
    promise(&d, &a.offer).unwrap();
    deposit(&d, 100);
    publish(&d);

    // The token refuses to send it anything.
    mint(&d, &d.agent, 1);
    let no_trustline = soroban_sdk::Error::from_contract_error(13);
    let refused = try_transfer(&d, &d.agent, &a.offer.family, 1);
    assert_eq!(refused, Err(Ok(no_trustline)));

    let before = stored(&d, &a.offer);
    assert_eq!(settle(&d, &a), Err(None));
    assert_eq!(stored(&d, &a.offer), before);
    assert_eq!(before.status, Signed);
    assert_eq!((owed_to_families(&d), d.contract.get_reserve()), (0, 100));
}

#[test]
fn debts_too_large_to_add_up_are_a_named_error() {
    let d = deploy();
    let largest = apply(&d, REFUSED_ROW, i128::MAX);
    let one_more = apply(&d, OTHER_REFUSED_ROW, 1);
    publish(&d);
    assert_eq!(settle(&d, &largest), Ok(OwedToFamily));
    assert_unchanged(&d, &one_more, Error::NotEnoughMoney, "overflow");
}

#[test]
fn settling_extends_the_instance_and_the_promise() {
    let d = deploy();
    let a = apply(&d, REFUSED_ROW, 25);
    publish(&d);
    pass_ledgers(&d, 1_000);
    settle(&d, &a).unwrap();
    let key = DataKey::Promise(a.offer.school.clone(), a.offer.code.clone());
    assert_eq!(
        [instance_life(&d), record_life(&d, &key)],
        [max_life(&d); 2]
    );
}
