//! `release` by the family and `expire` by anyone.

use soroban_sdk::testutils::{Address as _, Events as _};
use soroban_sdk::{Address, Event as _};

use super::life::{instance_life, max_life, pass_ledgers, record_life};
use super::money::deposit;
use super::offers::{open_total, promise, set_limit, Offer};
use super::settlement::{
    apply, expire, owed_to_families, publish, release, release_signed, set_time, settle, status,
    stored, Application, OTHER_REFUSED_ROW, REFUSED_ROW,
};
use super::setup::{deploy, standard_config, Deployment};
use crate::errors::Error;
use crate::events::PromiseClosed;
use crate::storage::DataKey;
use crate::types::PromiseStatus::{Closed, OwedToFamily, Signed};

fn assert_closed_event(d: &Deployment, offer: &Offer) {
    let closed = PromiseClosed {
        school: offer.school.clone(),
        code: offer.code.clone(),
    };
    let id = &d.contract.address;
    assert_eq!(d.env.events().all(), std::vec![closed.to_xdr(&d.env, id)]);
}

#[test]
fn the_family_closes_a_promise_that_was_paid_elsewhere() {
    let d = deploy();
    let a = apply(&d, REFUSED_ROW, 25);
    deposit(&d, 100);
    release(&d, &a.offer, 25).unwrap();
    assert_closed_event(&d, &a.offer);
    assert_eq!(status(&d, &a.offer), Closed);
    assert_eq!(open_total(&d, &a.offer.school), 0);
    assert_eq!(d.contract.get_reserve(), 100);
}

#[test]
fn releasing_a_debt_that_waits_removes_only_that_debt() {
    let d = deploy();
    let a = apply(&d, REFUSED_ROW, 25);
    let other = apply(&d, OTHER_REFUSED_ROW, 30);
    publish(&d);
    for application in [&a, &other] {
        assert_eq!(settle(&d, application), Ok(OwedToFamily));
    }
    release(&d, &a.offer, 25).unwrap();
    assert_eq!(status(&d, &a.offer), Closed);
    assert_eq!(status(&d, &other.offer), OwedToFamily);
    assert_eq!(owed_to_families(&d), 30);
}

#[test]
fn only_the_recorded_family_can_release() {
    let d = deploy();
    let a = apply(&d, REFUSED_ROW, 25);
    let other = apply(&d, OTHER_REFUSED_ROW, 25);
    let stranger = Address::generate(&d.env);
    let others = [
        ("nobody", None),
        ("school", Some(&a.offer.school)),
        ("agent", Some(&d.agent)),
        ("checker", Some(&d.checkers[0])),
        ("another family", Some(&other.offer.family)),
        ("stranger", Some(&stranger)),
    ];
    for (name, signer) in others {
        assert_eq!(
            release_signed(&d, &a.offer, 25, signer),
            Err(None),
            "{name}"
        );
        assert_eq!(status(&d, &a.offer), Signed, "{name}");
        assert_eq!(open_total(&d, &a.offer.school), 25, "{name}");
    }
    release(&d, &a.offer, 25).unwrap();
}

#[test]
fn releasing_needs_the_exact_amount() {
    let d = deploy();
    let a = apply(&d, REFUSED_ROW, 25);
    for amount in [0, -25, 24, 26, i128::MAX] {
        let result = release(&d, &a.offer, amount);
        assert_eq!(result, Err(Some(Error::WrongAmount)), "{amount}");
        assert_eq!(status(&d, &a.offer), Signed);
    }
}

#[test]
fn a_promise_expires_one_second_after_the_claim_window() {
    let d = deploy();
    let a = apply(&d, REFUSED_ROW, 25);
    let last = a.offer.term_end + standard_config().claim_window;
    for time in [a.offer.term_end, last] {
        set_time(&d, time);
        assert_eq!(expire(&d, &a.offer), Err(Some(Error::TooEarly)));
        assert_eq!(status(&d, &a.offer), Signed);
    }
    set_time(&d, last + 1);
    expire(&d, &a.offer).unwrap();
    assert_closed_event(&d, &a.offer);
    assert_eq!(status(&d, &a.offer), Closed);
    assert_eq!(open_total(&d, &a.offer.school), 0);
}

#[test]
fn a_closed_promise_frees_room_but_not_its_code() {
    let d = deploy();
    let a = apply(&d, REFUSED_ROW, 25);
    release(&d, &a.offer, 25).unwrap();
    assert_eq!(promise(&d, &a.offer), Err(Some(Error::AlreadyExists)));

    let Application { offer, .. } = &a;
    set_limit(&d, &offer.school, 25).unwrap();
    promise(&d, &Offer::new(&d, &offer.school, 9, 25)).unwrap();
    assert_eq!(open_total(&d, &offer.school), 25);
    assert_eq!(stored(&d, offer).status, Closed);
}

#[test]
fn closing_extends_the_instance_the_promise_and_the_school() {
    let d = deploy();
    let a = apply(&d, REFUSED_ROW, 25);
    let b = apply(&d, OTHER_REFUSED_ROW, 25);
    pass_ledgers(&d, 1_000);
    release(&d, &a.offer, 25).unwrap();
    set_time(&d, b.offer.term_end + standard_config().claim_window + 1);
    expire(&d, &b.offer).unwrap();
    for Offer { school, code, .. } in [a.offer, b.offer] {
        let school_life = record_life(&d, &DataKey::School(school.clone()));
        let promise_life = record_life(&d, &DataKey::Promise(school, code));
        assert_eq!(
            [instance_life(&d), school_life, promise_life],
            [max_life(&d); 3]
        );
    }
}
