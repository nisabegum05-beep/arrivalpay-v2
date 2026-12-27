use soroban_sdk::testutils::{Address as _, Events as _};
use soroban_sdk::{Address, BytesN, Event as _};

use super::life::{instance_life, max_life, pass_ledgers, record_life};
use super::offers::{
    assert_refused, is_stored, open_total, promise, promise_signed, school_with_limit, set_limit,
    Offer, NOW,
};
use super::setup::{deploy, standard_config};
use crate::errors::Error;
use crate::events::PromiseSigned;
use crate::storage::DataKey;
use crate::types::{PromiseStatus, RefundPromise, School};

const LIMIT: i128 = 1_000;

#[test]
fn a_signed_promise_is_stored_and_counts_against_the_limit() {
    let d = deploy();
    let school = school_with_limit(&d, LIMIT);
    let offer = Offer::new(&d, &school, 1, 250);
    promise(&d, &offer).unwrap();
    let event = PromiseSigned {
        school: school.clone(),
        code: offer.code.clone(),
        family: offer.family.clone(),
        source: offer.source.clone(),
        amount: 250,
        term_end: offer.term_end,
    };
    assert_eq!(
        d.env.events().all(),
        std::vec![event.to_xdr(&d.env, &d.contract.address)]
    );
    assert_eq!(
        d.contract.get_promise(&school, &offer.code),
        RefundPromise {
            source: offer.source,
            family: offer.family,
            amount: 250,
            signed_at: NOW,
            term_end: offer.term_end,
            agent_paid_at: 0,
            status: PromiseStatus::Signed,
        }
    );
    promise(&d, &Offer::new(&d, &school, 2, 300)).unwrap();
    let expected = School {
        limit: LIMIT,
        open_total: 550,
    };
    assert_eq!(d.contract.get_school(&school), expected);
}

#[test]
fn an_amount_must_be_above_zero() {
    let d = deploy();
    let school = school_with_limit(&d, LIMIT);
    for amount in [0, -1, i128::MIN] {
        let offer = Offer::new(&d, &school, 1, amount);
        assert_refused(&d, &offer, Error::InvalidTerms, "amount");
    }
    promise(&d, &Offer::new(&d, &school, 1, 1)).unwrap();
}

#[test]
fn the_term_must_end_between_the_shortest_and_the_longest_term() {
    let d = deploy();
    let school = school_with_limit(&d, LIMIT);
    let first = NOW + standard_config().term_min;
    let last = NOW + standard_config().term_max;
    for term_end in [0, NOW - 1, NOW, first - 1, last + 1, u64::MAX] {
        let mut offer = Offer::new(&d, &school, 1, 10);
        offer.term_end = term_end;
        assert_refused(&d, &offer, Error::InvalidTerms, "term_end");
    }
    for (code, term_end) in [(1, first), (2, last)] {
        let mut offer = Offer::new(&d, &school, code, 10);
        offer.term_end = term_end;
        promise(&d, &offer).unwrap();
    }
}

#[test]
fn the_family_cannot_be_the_school_the_agent_or_a_contract_of_the_system() {
    let d = deploy();
    let school = school_with_limit(&d, LIMIT);
    let cases = [
        ("school", &school),
        ("agent", &d.agent),
        ("contract", &d.contract.address),
        ("token", &d.token),
    ];
    for (name, family) in cases {
        let mut offer = Offer::new(&d, &school, 1, 10);
        offer.family = family.clone();
        assert_refused(&d, &offer, Error::InvalidTerms, name);
    }
}

#[test]
fn the_agent_and_the_contract_cannot_promise_as_a_school() {
    let d = deploy();
    set_limit(&d, &d.agent, LIMIT).unwrap();
    let offer = Offer::new(&d, &d.agent, 1, 10);
    assert_refused(&d, &offer, Error::InvalidTerms, "agent");

    set_limit(&d, &d.contract.address, LIMIT).unwrap();
    let offer = Offer::new(&d, &d.contract.address, 1, 10);
    // The contract cannot sign, and a mocked signature would replace it, so none is given.
    let refused = promise_signed(&d, &offer, None);
    assert_eq!(refused, Err(Some(Error::InvalidTerms)));
}

#[test]
fn a_code_is_used_once_per_school() {
    let d = deploy();
    let school = school_with_limit(&d, LIMIT);
    let first = Offer::new(&d, &school, 1, 10);
    promise(&d, &first).unwrap();
    let stored = d.contract.get_promise(&school, &first.code);

    let mut invalid = first.clone();
    invalid.amount = 0;
    for again in [first.clone(), Offer::new(&d, &school, 1, 20), invalid] {
        assert_eq!(promise(&d, &again), Err(Some(Error::AlreadyExists)));
    }
    assert_eq!(d.contract.get_promise(&school, &first.code), stored);
    assert_eq!(open_total(&d, &school), 10);
}

#[test]
fn nobody_else_can_take_the_place_of_a_school_with_its_code() {
    let d = deploy();
    let school = school_with_limit(&d, LIMIT);
    let offer = Offer::new(&d, &school, 1, 10);

    let stranger = Address::generate(&d.env);
    let copy = Offer::new(&d, &stranger, 1, 10);
    assert_refused(&d, &copy, Error::LimitExceeded, "stranger");
    let in_its_name = promise_signed(&d, &offer, Some((&stranger, &offer)));
    assert_eq!(in_its_name, Err(None));

    let other_school = school_with_limit(&d, LIMIT);
    promise(&d, &Offer::new(&d, &other_school, 1, 20)).unwrap();
    promise(&d, &offer).unwrap();
    let amount = |school| d.contract.get_promise(school, &offer.code).amount;
    assert_eq!((amount(&school), amount(&other_school)), (10, 20));
}

#[test]
fn only_the_signature_of_the_school_makes_a_promise() {
    let d = deploy();
    let school = school_with_limit(&d, LIMIT);
    let offer = Offer::new(&d, &school, 1, 10);
    let mut smaller = offer.clone();
    smaller.amount = 9;
    let mut other_family = offer.clone();
    other_family.family = Address::generate(&d.env);
    let signatures = [
        ("no signature", None),
        ("agent", Some((&d.agent, &offer))),
        ("family", Some((&offer.family, &offer))),
        ("another amount", Some((&school, &smaller))),
        ("another family", Some((&school, &other_family))),
    ];
    for (case, signature) in signatures {
        assert_eq!(promise_signed(&d, &offer, signature), Err(None), "{case}");
        assert!(!is_stored(&d, &offer), "{case}");
        assert_eq!(open_total(&d, &school), 0, "{case}");
    }
    promise(&d, &offer).unwrap();
}

#[test]
fn an_unknown_promise_is_not_found() {
    let d = deploy();
    let school = Address::generate(&d.env);
    let code = BytesN::from_array(&d.env, &[1; 32]);
    assert_eq!(
        d.contract.try_get_promise(&school, &code),
        Err(Ok(Error::NotFound))
    );
}

#[test]
fn a_promise_extends_the_instance_the_school_and_the_promise() {
    let d = deploy();
    let school = school_with_limit(&d, LIMIT);
    let school_key = DataKey::School(school.clone());
    pass_ledgers(&d, 1_000);
    let offer = Offer::new(&d, &school, 1, 10);
    promise(&d, &offer).unwrap();
    let promise_key = DataKey::Promise(school, offer.code);
    let lives = [
        instance_life(&d),
        record_life(&d, &school_key),
        record_life(&d, &promise_key),
    ];
    assert_eq!(lives, [max_life(&d); 3]);
}
