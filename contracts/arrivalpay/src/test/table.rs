//! Every call in every state, in the same shape as the table in `docs/CONTRACT.md`.

use soroban_sdk::testutils::Address as _;
use soroban_sdk::Address;

use super::money::{deposit, mint};
use super::offers::{is_stored, promise, school_with_limit, NOW};
use super::settlement::{
    apply, expire, pay_signed, publish, release, set_time, settle, settle_with, status,
    Application, APPROVED_ROW, REFUSED_ROW,
};
use super::setup::{deploy, standard_config, Deployment};
use super::vectors::other;
use crate::errors::Error::{self, *};
use crate::types::PromiseStatus::{self, *};

const AMOUNT: i128 = 25;

#[derive(Clone, Copy, Debug, PartialEq)]
enum Next {
    To(PromiseStatus),
    /// The call fails and the promise stays as it was.
    Fails(Error),
}
use Next::{Fails, To};

#[derive(Clone, Copy, Debug)]
enum Call {
    Promise,
    SettleRefusedWithMoney,
    SettleRefusedWithoutMoney,
    SettleApproved,
    Pay,
    Release,
    ExpireInTime,
    ExpireAfterwards,
}

const STATES: [Option<PromiseStatus>; 5] = [
    None,
    Some(Signed),
    Some(OwedToFamily),
    Some(OwedToAgent),
    Some(Closed),
];

#[rustfmt::skip]
const TABLE: [(Call, [Next; 5]); 8] = [
    // Call                           No record        Signed            OwedToFamily           OwedToAgent            Closed
    (Call::Promise,                   [To(Signed),      Fails(AlreadyExists), Fails(AlreadyExists),  Fails(AlreadyExists),  Fails(AlreadyExists)]),
    (Call::SettleRefusedWithMoney,    [Fails(NotFound), To(OwedToAgent),  To(OwedToAgent),       Fails(AlreadySettled), Fails(AlreadySettled)]),
    (Call::SettleRefusedWithoutMoney, [Fails(NotFound), To(OwedToFamily), Fails(NotEnoughMoney), Fails(AlreadySettled), Fails(AlreadySettled)]),
    (Call::SettleApproved,            [Fails(NotFound), To(Closed),       Fails(AlreadySettled), Fails(AlreadySettled), Fails(AlreadySettled)]),
    (Call::Pay,                       [Fails(NotFound), To(Closed),       To(Closed),            To(Closed),            Fails(AlreadyClosed)]),
    (Call::Release,                   [Fails(NotFound), To(Closed),       To(Closed),            Fails(WrongState),     Fails(AlreadyClosed)]),
    (Call::ExpireInTime,              [Fails(NotFound), Fails(TooEarly),  Fails(WrongState),     Fails(WrongState),     Fails(AlreadyClosed)]),
    (Call::ExpireAfterwards,          [Fails(NotFound), To(Closed),       Fails(WrongState),     Fails(WrongState),     Fails(AlreadyClosed)]),
];

/// A promise in `state`, with an empty reserve and the list that decides it already confirmed.
fn prepare(state: Option<PromiseStatus>, row: usize) -> (Deployment<'static>, Application) {
    let d = deploy();
    let mut a = apply(&d, row, AMOUNT);
    publish(&d);
    match state {
        None => a.offer.school = school_with_limit(&d, AMOUNT),
        Some(Signed) => {}
        Some(OwedToFamily) => assert_eq!(settle(&d, &a), Ok(OwedToFamily)),
        Some(OwedToAgent) => {
            deposit(&d, AMOUNT);
            assert_eq!(settle(&d, &a), Ok(OwedToAgent));
        }
        Some(Closed) => release(&d, &a.offer, AMOUNT).unwrap(),
    }
    (d, a)
}

fn run(call: Call, d: &Deployment, a: &Application) -> Result<(), Option<Error>> {
    match call {
        Call::Promise => {
            set_time(d, NOW);
            promise(d, &a.offer)
        }
        Call::SettleRefusedWithMoney => {
            deposit(d, AMOUNT);
            settle(d, a).map(|_| ())
        }
        Call::SettleRefusedWithoutMoney => settle(d, a).map(|_| ()),
        Call::SettleApproved => {
            let mut evidence = a.evidence.clone();
            if evidence.result == crate::types::VisaResult::Refused {
                evidence.result = other(evidence.result);
            }
            settle_with(d, a, &evidence).map(|_| ())
        }
        Call::Pay => {
            let payer = Address::generate(&d.env);
            mint(d, &payer, AMOUNT);
            let to_agent = is_stored(d, &a.offer) && status(d, &a.offer) == OwedToAgent;
            let to = if to_agent {
                &d.contract.address
            } else {
                &a.offer.family
            };
            pay_signed(d, &a.offer, &payer, &payer, (to, AMOUNT)).map(|_| ())
        }
        Call::Release => release(d, &a.offer, AMOUNT),
        Call::ExpireInTime => expire(d, &a.offer),
        Call::ExpireAfterwards => {
            set_time(d, a.offer.term_end + standard_config().claim_window + 1);
            expire(d, &a.offer)
        }
    }
}

#[test]
fn every_call_in_every_state_follows_the_table() {
    for (call, row) in TABLE {
        for (state, expected) in STATES.into_iter().zip(row) {
            // Only a signed promise gets as far as its proof, so only there must the row fit.
            let approved = matches!((call, state), (Call::SettleApproved, Some(Signed)));
            let list_row = if approved { APPROVED_ROW } else { REFUSED_ROW };
            let (d, a) = prepare(state, list_row);
            let result = run(call, &d, &a);
            let now = is_stored(&d, &a.offer).then(|| status(&d, &a.offer));
            let seen = match result {
                Ok(()) => (To(now.unwrap()), now),
                Err(error) => (Fails(error.unwrap()), now),
            };
            let next = match expected {
                To(status) => Some(status),
                Fails(_) => state,
            };
            assert_eq!(seen, (expected, next), "{call:?} in {state:?}");
        }
    }
}
