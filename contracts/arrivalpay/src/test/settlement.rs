//! A signed promise, the published list that decides it, and the calls that end a promise.

use std::vec::Vec as StdVec;

use soroban_sdk::testutils::{Address as _, Ledger as _, MockAuth, MockAuthInvoke};
use soroban_sdk::{Address, Bytes, BytesN, IntoVal, Vec};

use super::confirmations::{confirm, Published};
use super::offers::{open_total, promise, school_with_limit, Offer};
use super::setup::{merkle_proof, Deployment};
use super::signing::{call_signed, outcome, Outcome};
use super::vectors::List;
use crate::errors::Error;
use crate::hashing;
use crate::types::{PromiseStatus, RefundPromise, VisaResult};

/// Positions in the made-up list of the shared vectors.
pub const APPROVED_ROW: usize = 0;
pub const REFUSED_ROW: usize = 1;
pub const OTHER_REFUSED_ROW: usize = 3;

/// The arguments of `settle` after the school and the code.
#[derive(Clone)]
pub struct Evidence {
    pub num: Bytes,
    pub salt: BytesN<32>,
    pub result: VisaResult,
    pub list_id: BytesN<32>,
    pub proof: Vec<BytesN<32>>,
}

/// One application: its promise and the row that decides it.
pub struct Application {
    pub offer: Offer,
    pub evidence: Evidence,
}

/// Signs a promise of `amount` for the application in `row`, by a school with room for it.
pub fn apply(d: &Deployment, row: usize, amount: i128) -> Application {
    let (published, content) = Published::first(d);
    let school = school_with_limit(d, amount);
    let List { rows, leaves, .. } = content;
    let evidence = Evidence {
        num: rows[row].num.clone(),
        salt: BytesN::from_array(&d.env, &[7; 32]),
        result: rows[row].result,
        list_id: published.id(d),
        proof: merkle_proof(&d.env, &leaves, row),
    };
    let mut offer = Offer::new(d, &school, 0, amount);
    offer.code = hashing::code(&d.env, &published.source, &evidence.num, &evidence.salt).unwrap();
    promise(d, &offer).unwrap();
    Application { offer, evidence }
}

/// Moves the clock to the first second at which the list can be confirmed, and confirms it.
pub fn publish(d: &Deployment) {
    let (published, _) = Published::first(d);
    confirm(d, &d.checkers[0], &published).unwrap();
    confirm(d, &d.checkers[1], &published).unwrap();
}

/// Nobody signs anything here, whoever sends the call.
pub fn settle_with(
    d: &Deployment,
    application: &Application,
    evidence: &Evidence,
) -> Outcome<PromiseStatus> {
    let Application { offer, .. } = application;
    outcome(d.contract.mock_auths(&[]).try_settle(
        &offer.school,
        &offer.code,
        &evidence.num,
        &evidence.salt,
        &evidence.result,
        &evidence.list_id,
        &evidence.proof,
    ))
}

pub fn settle(d: &Deployment, application: &Application) -> Outcome<PromiseStatus> {
    settle_with(d, application, &application.evidence)
}

/// Calls `pay` as `payer`. `signed` is the one transfer that the payer's signature allows.
pub fn pay_signed(
    d: &Deployment,
    offer: &Offer,
    payer: &Address,
    signer: &Address,
    signed: (&Address, i128),
) -> Outcome<i128> {
    let (to, amount) = signed;
    let transfer = [MockAuthInvoke {
        contract: &d.token,
        fn_name: "transfer",
        args: (payer, to, amount).into_val(&d.env),
        sub_invokes: &[],
    }];
    let invoke = MockAuthInvoke {
        contract: &d.contract.address,
        fn_name: "pay",
        args: (payer, &offer.school, &offer.code).into_val(&d.env),
        sub_invokes: &transfer,
    };
    let auth = MockAuth {
        address: signer,
        invoke: &invoke,
    };
    let auths = [auth];
    let contract = d.contract.mock_auths(&auths);
    outcome(contract.try_pay(payer, &offer.school, &offer.code))
}

pub fn pay(d: &Deployment, offer: &Offer, payer: &Address, to: &Address, amount: i128) -> i128 {
    pay_signed(d, offer, payer, payer, (to, amount)).unwrap()
}

/// Calls `release` with the signature of `signer`.
pub fn release_signed(
    d: &Deployment,
    offer: &Offer,
    amount: i128,
    signer: Option<&Address>,
) -> Outcome<()> {
    let args = (&offer.school, &offer.code, amount).into_val(&d.env);
    let signature = signer.map(|address| (address, args));
    call_signed(d, "release", signature, |contract| {
        contract.try_release(&offer.school, &offer.code, &amount)
    })
}

pub fn release(d: &Deployment, offer: &Offer, amount: i128) -> Outcome<()> {
    release_signed(d, offer, amount, Some(&offer.family))
}

/// Nobody signs anything here, whoever sends the call.
pub fn expire(d: &Deployment, offer: &Offer) -> Outcome<()> {
    let contract = d.contract.mock_auths(&[]);
    outcome(contract.try_expire(&offer.school, &offer.code))
}

pub fn stored(d: &Deployment, offer: &Offer) -> RefundPromise {
    d.contract.get_promise(&offer.school, &offer.code)
}

pub fn status(d: &Deployment, offer: &Offer) -> PromiseStatus {
    stored(d, offer).status
}

pub fn owed_to_families(d: &Deployment) -> i128 {
    d.env.as_contract(&d.contract.address, || {
        crate::storage::read_owed_to_families(&d.env)
    })
}

pub fn set_time(d: &Deployment, time: u64) {
    d.env.ledger().set_timestamp(time);
}

/// Everyone whose money could move: contract, family, school, agent and the three checkers.
pub fn everyone(d: &Deployment, offer: &Offer) -> StdVec<Address> {
    let mut all = d.checkers.to_vec();
    all.extend([
        d.contract.address.clone(),
        offer.family.clone(),
        offer.school.clone(),
        d.agent.clone(),
        Address::generate(&d.env),
    ]);
    all
}

/// The call fails with `error` and leaves the promise, the totals and the reserve as they were.
pub fn assert_unchanged(d: &Deployment, a: &Application, error: Error, case: &str) {
    let state = || {
        (
            stored(d, &a.offer),
            open_total(d, &a.offer.school),
            owed_to_families(d),
            d.contract.get_reserve(),
        )
    };
    let before = state();
    assert_eq!(settle(d, a), Err(Some(error)), "{case}");
    assert_eq!(state(), before, "{case}");
}
