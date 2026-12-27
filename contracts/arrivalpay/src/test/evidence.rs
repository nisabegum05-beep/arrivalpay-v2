//! What `settle` accepts as proof.

use soroban_sdk::{Bytes, BytesN, Vec};

use super::confirmations::{confirm, Published};
use super::money::{balance, deposit};
use super::offers::{promise, school_with_limit};
use super::settlement::{
    apply, assert_unchanged, owed_to_families, publish, set_time, settle, settle_with, status,
    Evidence, OTHER_REFUSED_ROW, REFUSED_ROW,
};
use super::setup::{deploy, source_id, standard_config};
use super::vectors::other;
use crate::errors::Error;
use crate::hashing;
use crate::types::PromiseStatus::{OwedToAgent, Signed};
use crate::types::VisaResult::{Approved, Refused};

#[test]
fn an_unknown_promise_cannot_be_settled() {
    let d = deploy();
    let mut a = apply(&d, REFUSED_ROW, 25);
    publish(&d);
    a.offer.school = d.agent.clone();
    assert_eq!(settle(&d, &a), Err(Some(Error::NotFound)));
}

#[test]
fn a_list_needs_two_confirmations() {
    let d = deploy();
    let a = apply(&d, REFUSED_ROW, 25);
    deposit(&d, 100);
    let (published, _) = Published::first(&d);
    assert_unchanged(&d, &a, Error::ListNotConfirmed, "none");
    confirm(&d, &d.checkers[0], &published).unwrap();
    assert_unchanged(&d, &a, Error::ListNotConfirmed, "one");
    confirm(&d, &d.checkers[2], &published).unwrap();
    assert_eq!(settle(&d, &a), Ok(OwedToAgent));
}

#[test]
fn the_list_must_start_after_the_promise_was_signed() {
    for (signed_before_start, expected) in [
        (1, Ok(OwedToAgent)),
        (0, Err(Some(Error::OldList))),
        (-1, Err(Some(Error::OldList))),
    ] {
        let d = deploy();
        let mut a = apply(&d, REFUSED_ROW, 25);
        let (published, _) = Published::first(&d);
        // The same application, promised by another school at the second under test.
        let signed_at = published.start.checked_add_signed(-signed_before_start);
        let school = school_with_limit(&d, 25);
        a.offer.school = school;
        a.offer.term_end = published.start + standard_config().term_min + 1;
        set_time(&d, signed_at.unwrap());
        promise(&d, &a.offer).unwrap();

        deposit(&d, 100);
        publish(&d);
        assert_eq!(settle(&d, &a), expected, "{signed_before_start}");
    }
}

#[test]
fn the_list_must_come_from_the_office_in_the_promise() {
    let d = deploy();
    let a = apply(&d, REFUSED_ROW, 25);
    deposit(&d, 100);
    let (mut published, _) = Published::first(&d);
    published.source = source_id(&d.env, "test-cz");
    for checker in &d.checkers[..2] {
        confirm(&d, checker, &published).unwrap();
    }
    let mut evidence = a.evidence.clone();
    evidence.list_id = published.id(&d);
    let result = settle_with(&d, &a, &evidence);
    assert_eq!(result, Err(Some(Error::WrongSource)));
    assert_eq!(status(&d, &a.offer), Signed);
}

#[test]
fn evidence_that_does_not_match_the_code_or_the_list_is_rejected() {
    let d = deploy();
    let a = apply(&d, REFUSED_ROW, 25);
    let someone_else = apply(&d, OTHER_REFUSED_ROW, 25);
    deposit(&d, 100);
    publish(&d);
    let changed = |change: &dyn Fn(&mut Evidence)| {
        let mut evidence = a.evidence.clone();
        change(&mut evidence);
        evidence
    };
    let cases = [
        ("result", changed(&|e| e.result = other(e.result))),
        (
            "salt",
            changed(&|e| e.salt = BytesN::from_array(&d.env, &[8; 32])),
        ),
        ("number", changed(&|e| e.num.set(0, b'9'))),
        ("empty number", changed(&|e| e.num = Bytes::new(&d.env))),
        ("short proof", changed(&|e| e.proof = e.proof.slice(1..))),
        ("row of someone else", someone_else.evidence.clone()),
    ];
    for (case, evidence) in cases {
        let result = settle_with(&d, &a, &evidence);
        assert_eq!(result, Err(Some(Error::InvalidProof)), "{case}");
        assert_eq!(status(&d, &a.offer), Signed, "{case}");
        assert_eq!(balance(&d, &a.offer.family), 0, "{case}");
    }
}

#[test]
fn an_application_that_is_not_in_the_list_is_not_a_refusal() {
    let d = deploy();
    let listed = apply(&d, REFUSED_ROW, 25);
    let mut missing = apply(&d, REFUSED_ROW, 25);
    deposit(&d, 100);
    // The family has a valid promise and the right salt. Only its number is on no row.
    missing.offer.school = school_with_limit(&d, 25);
    missing.evidence.num = Bytes::from_slice(&d.env, b"00000099");
    missing.offer.code = hashing::code(
        &d.env,
        &missing.offer.source,
        &missing.evidence.num,
        &missing.evidence.salt,
    )
    .unwrap();
    promise(&d, &missing.offer).unwrap();
    publish(&d);
    for result in [Refused, Approved] {
        for proof in [Vec::new(&d.env), listed.evidence.proof.clone()] {
            let mut evidence = missing.evidence.clone();
            (evidence.result, evidence.proof) = (result, proof);
            let answer = settle_with(&d, &missing, &evidence);
            assert_eq!(answer, Err(Some(Error::InvalidProof)));
        }
    }
    assert_eq!(status(&d, &missing.offer), Signed);
    assert_eq!(d.contract.get_reserve(), 100);
}

#[test]
fn a_debt_that_waits_still_needs_a_valid_proof() {
    let d = deploy();
    let a = apply(&d, REFUSED_ROW, 25);
    publish(&d);
    settle(&d, &a).unwrap();
    deposit(&d, 100);
    let mut evidence = a.evidence.clone();
    evidence.proof = evidence.proof.slice(1..);
    let result = settle_with(&d, &a, &evidence);
    assert_eq!(result, Err(Some(Error::InvalidProof)));
    assert_eq!((owed_to_families(&d), d.contract.get_reserve()), (25, 100));
}

#[test]
fn a_refusal_can_be_proven_until_the_last_second_of_the_claim_window() {
    for (late_by, expected) in [(0, Ok(OwedToAgent)), (1, Err(Some(Error::Expired)))] {
        let d = deploy();
        let a = apply(&d, REFUSED_ROW, 25);
        deposit(&d, 100);
        publish(&d);
        let last = a.offer.term_end + standard_config().claim_window;
        set_time(&d, last + late_by);
        assert_eq!(settle(&d, &a), expected);
    }
}
