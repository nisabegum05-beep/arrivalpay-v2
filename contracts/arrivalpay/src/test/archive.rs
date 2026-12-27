//! A promise can outlive the longest life that the network allows for a stored record. The network
//! then archives the record, and the next call that uses it brings it back.

use soroban_sdk::testutils::Address as _;
use soroban_sdk::Address;

use super::life::{max_life, pass_ledgers, record_life};
use super::money::{announce, balance, deposit, mint, withdraw};
use super::offers::open_total;
use super::settlement::{
    apply, expire, pay, publish, release, set_time, settle, status, Application, REFUSED_ROW,
};
use super::setup::{deploy, standard_config, Deployment};
use crate::storage::DataKey;
use crate::types::PromiseStatus::{Closed, OwedToAgent, Signed};

/// A promise whose record, like everything else in the contract, has just been archived.
fn archived_promise() -> (Deployment<'static>, Application) {
    let d = deploy();
    let a = apply(&d, REFUSED_ROW, 25);
    deposit(&d, 100);
    publish(&d);
    pass_ledgers(&d, max_life(&d) + 1);
    (d, a)
}

fn key(a: &Application) -> DataKey {
    DataKey::Promise(a.offer.school.clone(), a.offer.code.clone())
}

/// The network gives a restored record its shortest life, 4,096 ledgers in the test network.
const RESTORED_LIFE: u32 = 4_095;

#[test]
fn a_record_is_archived_one_ledger_after_its_life_ends() {
    let d = deploy();
    let a = apply(&d, REFUSED_ROW, 25);
    pass_ledgers(&d, max_life(&d));
    assert_eq!(record_life(&d, &key(&a)), 0);
    // Reading an archived record restores it, which shows as a new, short life.
    pass_ledgers(&d, 1);
    assert_eq!(record_life(&d, &key(&a)), RESTORED_LIFE);
}

#[test]
fn an_archived_promise_is_restored_and_paid() {
    let (d, a) = archived_promise();
    assert_eq!(settle(&d, &a), Ok(OwedToAgent));
    assert_eq!(balance(&d, &a.offer.family), 25);
    assert_eq!(open_total(&d, &a.offer.school), 25);
    assert_eq!(record_life(&d, &key(&a)), max_life(&d));

    pass_ledgers(&d, max_life(&d) + 1);
    let payer = Address::generate(&d.env);
    mint(&d, &payer, 25);
    pay(&d, &a.offer, &payer, &d.contract.address, 25);
    assert_eq!(status(&d, &a.offer), Closed);
    assert_eq!(d.contract.get_reserve(), 100);
}

#[test]
fn an_archived_promise_can_be_released_or_expire() {
    let (d, a) = archived_promise();
    assert_eq!(status(&d, &a.offer), Signed);
    release(&d, &a.offer, 25).unwrap();
    assert_eq!(status(&d, &a.offer), Closed);

    let (d, a) = archived_promise();
    set_time(&d, a.offer.term_end + standard_config().claim_window + 1);
    expire(&d, &a.offer).unwrap();
    assert_eq!(status(&d, &a.offer), Closed);
}

#[test]
fn being_archived_does_not_replace_a_time_rule() {
    let d = deploy();
    deposit(&d, 100);
    announce(&d, 40).unwrap();
    // The ledgers pass but the clock stands still, so the notice is not over.
    pass_ledgers(&d, max_life(&d) + 1);
    assert_eq!(withdraw(&d, 40), Err(Some(crate::errors::Error::TooEarly)));
}
