use soroban_sdk::testutils::{Address as _, Events as _};
use soroban_sdk::{Address, Event as _};

use super::offers::{
    assert_refused, is_stored, open_total, promise, school_with_limit, set_limit, set_limit_signed,
    Offer,
};
use super::setup::deploy;
use crate::errors::Error;
use crate::events::LimitSet;
use crate::types::School;

const LIMIT: i128 = 1_000;

#[test]
fn promises_may_fill_the_limit_exactly() {
    let d = deploy();
    let school = school_with_limit(&d, LIMIT);
    promise(&d, &Offer::new(&d, &school, 1, LIMIT - 1)).unwrap();
    let too_much = Offer::new(&d, &school, 2, 2);
    assert_refused(&d, &too_much, Error::LimitExceeded, "one above");
    promise(&d, &Offer::new(&d, &school, 2, 1)).unwrap();
    assert_eq!(open_total(&d, &school), LIMIT);
    let one_more = Offer::new(&d, &school, 3, 1);
    assert_refused(&d, &one_more, Error::LimitExceeded, "one more");
}

#[test]
fn a_school_that_never_had_a_limit_cannot_promise() {
    let d = deploy();
    let school = Address::generate(&d.env);
    let nothing = School {
        limit: 0,
        open_total: 0,
    };
    assert_eq!(d.contract.get_school(&school), nothing);
    let offer = Offer::new(&d, &school, 1, 1);
    assert_refused(&d, &offer, Error::LimitExceeded, "no limit");
}

#[test]
fn an_overflowing_total_is_a_named_error() {
    let d = deploy();
    let school = school_with_limit(&d, i128::MAX);
    promise(&d, &Offer::new(&d, &school, 1, 1)).unwrap();
    let largest = Offer::new(&d, &school, 2, i128::MAX);
    assert_refused(&d, &largest, Error::LimitExceeded, "overflow");
    promise(&d, &Offer::new(&d, &school, 2, i128::MAX - 1)).unwrap();
    assert_eq!(open_total(&d, &school), i128::MAX);
}

#[test]
fn only_the_agent_sets_a_limit() {
    let d = deploy();
    let school = Address::generate(&d.env);
    for signer in [None, Some(&school), Some(&d.checkers[0])] {
        assert_eq!(set_limit_signed(&d, &school, LIMIT, signer), Err(None));
        assert_eq!(d.contract.get_school(&school).limit, 0);
    }
    set_limit(&d, &school, LIMIT).unwrap();
    let event = LimitSet {
        school: school.clone(),
        limit: LIMIT,
    };
    assert_eq!(
        d.env.events().all(),
        std::vec![event.to_xdr(&d.env, &d.contract.address)]
    );
    assert_eq!(d.contract.get_school(&school).limit, LIMIT);
}

#[test]
fn a_limit_cannot_be_negative() {
    let d = deploy();
    let school = school_with_limit(&d, LIMIT);
    let negative = set_limit(&d, &school, -1);
    assert_eq!(negative, Err(Some(Error::InvalidTerms)));
    assert_eq!(d.contract.get_school(&school).limit, LIMIT);
    set_limit(&d, &school, 0).unwrap();
    assert_eq!(d.contract.get_school(&school).limit, 0);
}

#[test]
fn a_limit_below_the_open_promises_only_stops_new_ones() {
    let d = deploy();
    let school = school_with_limit(&d, LIMIT);
    let first = Offer::new(&d, &school, 1, 600);
    promise(&d, &first).unwrap();
    set_limit(&d, &school, 100).unwrap();
    let lowered = School {
        limit: 100,
        open_total: 600,
    };
    assert_eq!(d.contract.get_school(&school), lowered);
    assert!(is_stored(&d, &first));

    let next = Offer::new(&d, &school, 2, 1);
    assert_refused(&d, &next, Error::LimitExceeded, "lowered");
    set_limit(&d, &school, 601).unwrap();
    promise(&d, &next).unwrap();
}
