use soroban_sdk::testutils::{Address as _, Events as _};
use soroban_sdk::{Address, Event as _};

use super::money::{balance, deposit, mint};
use super::offers::open_total;
use super::settlement::{
    apply, owed_to_families, pay, pay_signed, publish, set_time, settle, status, stored,
    Application, REFUSED_ROW,
};
use super::setup::{deploy, standard_config, Deployment};
use super::signing::outcome;
use crate::errors::Error;
use crate::events::{AgentRepaid, FamilyPaid, PromiseClosed};
use crate::types::PromiseStatus::{Closed, OwedToAgent, OwedToFamily, Signed};

/// A refusal of `amount` that the agent's money has already paid.
fn paid_by_the_agent(d: &Deployment, amount: i128) -> Application {
    let a = apply(d, REFUSED_ROW, amount);
    deposit(d, amount);
    publish(d);
    assert_eq!(settle(d, &a), Ok(OwedToAgent));
    a
}

fn payer_with(d: &Deployment, amount: i128) -> Address {
    let payer = Address::generate(&d.env);
    mint(d, &payer, amount);
    payer
}

#[test]
fn paying_before_a_refusal_goes_to_the_family_and_prevents_the_advance() {
    let d = deploy();
    let a = apply(&d, REFUSED_ROW, 25);
    deposit(&d, 100);
    let payer = payer_with(&d, 40);
    assert_eq!(pay(&d, &a.offer, &payer, &a.offer.family, 25), 25);
    assert_eq!(status(&d, &a.offer), Closed);
    assert_eq!(open_total(&d, &a.offer.school), 0);

    publish(&d);
    assert_eq!(settle(&d, &a), Err(Some(Error::AlreadySettled)));
    assert_eq!(balance(&d, &a.offer.family), 25);
    assert_eq!(balance(&d, &payer), 15);
    assert_eq!(d.contract.get_reserve(), 100);
}

#[test]
fn paying_a_debt_that_waits_goes_to_the_family() {
    let d = deploy();
    let a = apply(&d, REFUSED_ROW, 25);
    publish(&d);
    assert_eq!(settle(&d, &a), Ok(OwedToFamily));
    let payer = payer_with(&d, 25);
    // Lateness only concerns money that the agent has advanced.
    set_time(&d, a.offer.term_end);
    assert_eq!(pay(&d, &a.offer, &payer, &a.offer.family, 25), 25);
    assert_eq!(balance(&d, &a.offer.family), 25);
    assert_eq!(status(&d, &a.offer), Closed);
    assert_eq!(owed_to_families(&d), 0);
    assert_eq!(open_total(&d, &a.offer.school), 0);
}

#[test]
fn repaying_the_agent_has_no_fee_until_the_grace_time_ends() {
    let grace = standard_config().late_grace;
    // 2,599 at 1 % is 25.99, and the fee is rounded down.
    for (after, amount, due) in [
        (0, 2_500, 2_500),
        (grace, 2_500, 2_500),
        (grace + 1, 2_500, 2_525),
        (grace + 1, 2_599, 2_624),
        (grace + 1, 99, 99),
    ] {
        let d = deploy();
        let a = paid_by_the_agent(&d, amount);
        let payer = payer_with(&d, due);
        set_time(&d, stored(&d, &a.offer).agent_paid_at + after);
        let paid = pay(&d, &a.offer, &payer, &d.contract.address, due);
        assert_eq!(paid, due, "{amount} after {after}");
        assert_eq!(d.contract.get_reserve(), due);
        assert_eq!(balance(&d, &payer), 0);
        assert_eq!(status(&d, &a.offer), Closed);
        assert_eq!(open_total(&d, &a.offer.school), 0);
        assert_eq!(balance(&d, &a.offer.family), amount);
    }
}

#[test]
fn the_fee_of_a_very_large_amount_does_not_overflow() {
    let d = deploy();
    let amount = i128::MAX / 2;
    let fee = amount / 100;
    let a = paid_by_the_agent(&d, amount);
    let payer = payer_with(&d, amount + fee);
    set_time(
        &d,
        d.env.ledger().timestamp() + standard_config().late_grace + 1,
    );
    let paid = pay(&d, &a.offer, &payer, &d.contract.address, amount + fee);
    assert_eq!(paid, amount + fee);
}

#[test]
fn a_debt_is_paid_once() {
    let d = deploy();
    let a = paid_by_the_agent(&d, 25);
    let payer = payer_with(&d, 50);
    pay(&d, &a.offer, &payer, &d.contract.address, 25);
    let again = pay_signed(&d, &a.offer, &payer, &payer, (&d.contract.address, 25));
    assert_eq!(again, Err(Some(Error::AlreadyClosed)));
    assert_eq!(balance(&d, &payer), 25);
    assert_eq!(d.contract.get_reserve(), 25);
}

#[test]
fn an_unknown_promise_cannot_be_paid() {
    let d = deploy();
    let mut a = apply(&d, REFUSED_ROW, 25);
    a.offer.school = d.agent.clone();
    let payer = payer_with(&d, 25);
    let result = pay_signed(&d, &a.offer, &payer, &payer, (&a.offer.family, 25));
    assert_eq!(result, Err(Some(Error::NotFound)));
}

#[test]
fn only_the_payer_can_sign_and_only_for_the_exact_transfer() {
    let d = deploy();
    let a = apply(&d, REFUSED_ROW, 25);
    let payer = payer_with(&d, 100);
    let family = &a.offer.family;
    let cases = [
        ("another signer", &a.offer.school, (family, 25)),
        ("another amount", &payer, (family, 24)),
        ("another recipient", &payer, (&d.agent, 25)),
    ];
    for (case, signer, signed) in cases {
        let result = pay_signed(&d, &a.offer, &payer, signer, signed);
        assert_eq!(result, Err(None), "{case}");
        assert_eq!(status(&d, &a.offer), Signed, "{case}");
        assert_eq!(balance(&d, &payer), 100, "{case}");
    }
}

#[test]
fn the_reserve_cannot_be_named_as_the_payer() {
    let d = deploy();
    let a = apply(&d, REFUSED_ROW, 25);
    deposit(&d, 100);
    let contract = d.contract.mock_auths(&[]);
    let result = contract.try_pay(&d.contract.address, &a.offer.school, &a.offer.code);
    assert_eq!(outcome(result), Err(None));
    assert_eq!(status(&d, &a.offer), Signed);
    assert_eq!(balance(&d, &a.offer.family), 0);
    assert_eq!(d.contract.get_reserve(), 100);
}

#[test]
fn a_payer_without_enough_money_changes_nothing() {
    let d = deploy();
    let a = paid_by_the_agent(&d, 25);
    let payer = payer_with(&d, 24);
    let signed = (&d.contract.address, 25);
    let result = pay_signed(&d, &a.offer, &payer, &payer, signed);
    assert_eq!(result, Err(None));
    assert_eq!(status(&d, &a.offer), OwedToAgent);
    assert_eq!(open_total(&d, &a.offer.school), 25);
    assert_eq!(balance(&d, &payer), 24);
}

#[test]
fn the_events_tell_who_paid_whom() {
    let d = deploy();
    let a = paid_by_the_agent(&d, 200);
    let payer = payer_with(&d, 202);
    set_time(
        &d,
        d.env.ledger().timestamp() + standard_config().late_grace + 1,
    );
    pay(&d, &a.offer, &payer, &d.contract.address, 202);
    let (school, code) = (a.offer.school.clone(), a.offer.code.clone());
    let id = &d.contract.address;
    let repaid = AgentRepaid {
        school: school.clone(),
        code: code.clone(),
        payer: payer.clone(),
        amount: 200,
        fee: 2,
    };
    let closed = PromiseClosed { school, code };
    assert_eq!(
        d.env.events().all().filter_by_contract(id).events(),
        [repaid.to_xdr(&d.env, id), closed.to_xdr(&d.env, id)]
    );

    let d = deploy();
    let a = apply(&d, REFUSED_ROW, 25);
    let payer = payer_with(&d, 25);
    pay(&d, &a.offer, &payer, &a.offer.family, 25);
    let (school, code) = (a.offer.school.clone(), a.offer.code.clone());
    let id = &d.contract.address;
    let paid = FamilyPaid {
        school: school.clone(),
        code: code.clone(),
        family: a.offer.family.clone(),
        payer,
        amount: 25,
    };
    let closed = PromiseClosed { school, code };
    assert_eq!(
        d.env.events().all().filter_by_contract(id).events(),
        [paid.to_xdr(&d.env, id), closed.to_xdr(&d.env, id)]
    );
}
