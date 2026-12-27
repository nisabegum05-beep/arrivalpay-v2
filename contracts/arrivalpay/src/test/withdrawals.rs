use soroban_sdk::testutils::{Address as _, Events as _};
use soroban_sdk::{Address, Event as _};

use super::life::{code_life, instance_life, max_life, pass_ledgers};
use super::money::{announce, announce_signed, balance, deposit, withdraw, withdraw_signed};
use super::settlement::{
    apply, owed_to_families, publish, set_time, settle, OTHER_REFUSED_ROW, REFUSED_ROW,
};
use super::setup::{deploy, standard_config, Deployment};
use crate::errors::Error;
use crate::events::{WithdrawalAnnounced, Withdrawn};
use crate::types::PromiseStatus::{OwedToAgent, OwedToFamily};

/// Moves the clock to the first second at which money announced now can be taken out.
fn wait_for_notice(d: &Deployment) {
    let now = d.env.ledger().timestamp();
    set_time(d, now + standard_config().withdraw_notice);
}

#[test]
fn an_announced_amount_goes_to_the_agent_after_the_notice() {
    let d = deploy();
    deposit(&d, 100);
    announce(&d, 40).unwrap();
    let id = &d.contract.address;
    let announced = WithdrawalAnnounced {
        amount: 40,
        announced_at: d.env.ledger().timestamp(),
    };
    assert_eq!(
        d.env.events().all(),
        std::vec![announced.to_xdr(&d.env, id)]
    );
    assert_eq!((d.contract.get_reserve(), balance(&d, &d.agent)), (100, 0));

    wait_for_notice(&d);
    withdraw(&d, 40).unwrap();
    let withdrawn = Withdrawn { amount: 40 };
    assert_eq!(
        d.env.events().all().filter_by_contract(id).events(),
        [withdrawn.to_xdr(&d.env, id)]
    );
    assert_eq!((d.contract.get_reserve(), balance(&d, &d.agent)), (60, 40));
}

#[test]
fn a_withdrawal_is_possible_only_between_the_notice_and_the_end_of_the_window() {
    let notice = standard_config().withdraw_notice;
    let window = standard_config().withdraw_window;
    for (after, expected) in [
        (0, Err(Some(Error::TooEarly))),
        (notice - 1, Err(Some(Error::TooEarly))),
        (notice, Ok(())),
        (notice + window, Ok(())),
        (notice + window + 1, Err(Some(Error::TooLate))),
    ] {
        let d = deploy();
        deposit(&d, 100);
        set_time(&d, 1_000);
        announce(&d, 40).unwrap();
        set_time(&d, 1_000 + after);
        assert_eq!(withdraw(&d, 40), expected, "{after}");
        let left = if expected.is_ok() { 60 } else { 100 };
        assert_eq!(d.contract.get_reserve(), left, "{after}");
    }
}

#[test]
fn an_announcement_is_needed_and_is_used_once() {
    let d = deploy();
    deposit(&d, 100);
    assert_eq!(withdraw(&d, 1), Err(Some(Error::NotAnnounced)));
    announce(&d, 40).unwrap();
    wait_for_notice(&d);
    // Taking out less than announced uses the whole announcement.
    withdraw(&d, 10).unwrap();
    for amount in [10, 30] {
        assert_eq!(withdraw(&d, amount), Err(Some(Error::NotAnnounced)));
    }
    assert_eq!((d.contract.get_reserve(), balance(&d, &d.agent)), (90, 10));
}

#[test]
fn a_new_announcement_replaces_the_old_one_and_starts_again() {
    let d = deploy();
    deposit(&d, 100);
    announce(&d, 40).unwrap();
    wait_for_notice(&d);
    announce(&d, 30).unwrap();
    assert_eq!(withdraw(&d, 30), Err(Some(Error::TooEarly)));
    wait_for_notice(&d);
    assert_eq!(withdraw(&d, 40), Err(Some(Error::WrongAmount)));
    withdraw(&d, 30).unwrap();
}

#[test]
fn amounts_must_be_above_zero_and_within_the_announcement() {
    let d = deploy();
    deposit(&d, 100);
    for amount in [0, -1, i128::MIN] {
        assert_eq!(announce(&d, amount), Err(Some(Error::WrongAmount)));
    }
    announce(&d, 40).unwrap();
    wait_for_notice(&d);
    for amount in [0, -1, i128::MIN, 41, i128::MAX] {
        assert_eq!(withdraw(&d, amount), Err(Some(Error::WrongAmount)));
    }
    withdraw(&d, 40).unwrap();
}

#[test]
fn more_than_the_reserve_may_be_announced_but_not_withdrawn() {
    let d = deploy();
    deposit(&d, 100);
    announce(&d, i128::MAX).unwrap();
    wait_for_notice(&d);
    for amount in [101, i128::MAX] {
        assert_eq!(withdraw(&d, amount), Err(Some(Error::NotEnoughMoney)));
    }
    withdraw(&d, 100).unwrap();
    assert_eq!(d.contract.get_reserve(), 0);
}

#[test]
fn money_for_a_proven_debt_stays_in_the_reserve() {
    let d = deploy();
    let first = apply(&d, REFUSED_ROW, 25);
    let second = apply(&d, OTHER_REFUSED_ROW, 30);
    publish(&d);
    announce(&d, 100).unwrap();
    assert_eq!(settle(&d, &first), Ok(OwedToFamily));
    assert_eq!(settle(&d, &second), Ok(OwedToFamily));
    deposit(&d, 100);
    wait_for_notice(&d);

    assert_eq!(owed_to_families(&d), 55);
    assert_eq!(withdraw(&d, 46), Err(Some(Error::NotEnoughMoney)));
    assert_eq!((d.contract.get_reserve(), balance(&d, &d.agent)), (100, 0));
    withdraw(&d, 45).unwrap();
    assert_eq!((d.contract.get_reserve(), balance(&d, &d.agent)), (55, 45));

    // What stayed is exactly enough for both families.
    assert_eq!(settle(&d, &first), Ok(OwedToAgent));
    assert_eq!(settle(&d, &second), Ok(OwedToAgent));
    assert_eq!(d.contract.get_reserve(), 0);
}

#[test]
fn only_the_agent_announces_and_withdraws() {
    let d = deploy();
    deposit(&d, 100);
    let stranger = Address::generate(&d.env);
    let others = [None, Some(&stranger), Some(&d.checkers[0])];
    for signer in others {
        assert_eq!(announce_signed(&d, 40, signer), Err(None));
    }
    wait_for_notice(&d);
    assert_eq!(withdraw(&d, 40), Err(Some(Error::NotAnnounced)));

    announce(&d, 40).unwrap();
    wait_for_notice(&d);
    for signer in others {
        assert_eq!(withdraw_signed(&d, 40, signer), Err(None));
        assert_eq!(d.contract.get_reserve(), 100);
    }
    withdraw(&d, 40).unwrap();
}

#[test]
fn announcing_and_withdrawing_extend_the_instance_but_not_the_code() {
    let d = deploy();
    deposit(&d, 100);
    let max = max_life(&d);
    pass_ledgers(&d, 1_000);
    announce(&d, 40).unwrap();
    assert_eq!((instance_life(&d), code_life(&d)), (max, max - 1_000));
    pass_ledgers(&d, 1_000);
    wait_for_notice(&d);
    withdraw(&d, 40).unwrap();
    assert_eq!((instance_life(&d), code_life(&d)), (max, max - 2_000));
}
