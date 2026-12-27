//! Setting a school's limit and signing a promise.

use soroban_sdk::testutils::{Address as _, Ledger as _};
use soroban_sdk::{Address, BytesN, IntoVal, Val, Vec};

use super::setup::{source_id, standard_config, Deployment};
use super::signing::{call_signed, Outcome};
use crate::errors::Error;

pub const NOW: u64 = 1_798_000_000;

/// The arguments of `promise`.
#[derive(Clone)]
pub struct Offer {
    pub school: Address,
    pub source: BytesN<32>,
    pub code: BytesN<32>,
    pub family: Address,
    pub amount: i128,
    pub term_end: u64,
}

impl Offer {
    pub fn new(d: &Deployment, school: &Address, code: u8, amount: i128) -> Self {
        d.env.ledger().set_timestamp(NOW);
        Self {
            school: school.clone(),
            source: source_id(&d.env, "test-ie"),
            code: BytesN::from_array(&d.env, &[code; 32]),
            family: Address::generate(&d.env),
            amount,
            term_end: NOW + standard_config().term_min,
        }
    }

    fn args(&self, d: &Deployment) -> Vec<Val> {
        (
            &self.school,
            &self.source,
            &self.code,
            &self.family,
            self.amount,
            self.term_end,
        )
            .into_val(&d.env)
    }
}

/// Calls `promise` with the signature of `signer` over the offer in `signed`.
pub fn promise_signed(
    d: &Deployment,
    offer: &Offer,
    signer: Option<(&Address, &Offer)>,
) -> Outcome<()> {
    let signature = signer.map(|(address, signed)| (address, signed.args(d)));
    call_signed(d, "promise", signature, |contract| {
        contract.try_promise(
            &offer.school,
            &offer.source,
            &offer.code,
            &offer.family,
            &offer.amount,
            &offer.term_end,
        )
    })
}

pub fn promise(d: &Deployment, offer: &Offer) -> Outcome<()> {
    promise_signed(d, offer, Some((&offer.school, offer)))
}

pub fn set_limit_signed(
    d: &Deployment,
    school: &Address,
    limit: i128,
    signer: Option<&Address>,
) -> Outcome<()> {
    let signature = signer.map(|address| (address, (school, limit).into_val(&d.env)));
    call_signed(d, "set_limit", signature, |contract| {
        contract.try_set_limit(school, &limit)
    })
}

pub fn set_limit(d: &Deployment, school: &Address, limit: i128) -> Outcome<()> {
    set_limit_signed(d, school, limit, Some(&d.agent))
}

pub fn school_with_limit(d: &Deployment, limit: i128) -> Address {
    let school = Address::generate(&d.env);
    set_limit(d, &school, limit).unwrap();
    school
}

pub fn open_total(d: &Deployment, school: &Address) -> i128 {
    d.contract.get_school(school).open_total
}

pub fn is_stored(d: &Deployment, offer: &Offer) -> bool {
    match d.contract.try_get_promise(&offer.school, &offer.code) {
        Ok(promise) => promise.is_ok(),
        Err(error) => {
            assert_eq!(error, Ok(Error::NotFound));
            false
        }
    }
}

/// The offer is refused with `error`, and neither the promise nor the school's total changes.
pub fn assert_refused(d: &Deployment, offer: &Offer, error: Error, case: &str) {
    let before = open_total(d, &offer.school);
    assert_eq!(promise(d, offer), Err(Some(error)), "{case}");
    assert!(!is_stored(d, offer), "{case}");
    assert_eq!(open_total(d, &offer.school), before, "{case}");
}
