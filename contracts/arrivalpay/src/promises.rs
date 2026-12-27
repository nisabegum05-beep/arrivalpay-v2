use soroban_sdk::{Address, BytesN, Env};

use crate::errors::Error;
use crate::events::{LimitSet, PromiseClosed, PromiseSigned};
use crate::types::{PromiseStatus, RefundPromise, School, Setup};
use crate::{auth, storage};

/// What the school commits to: `amount` for `family` if this visa office refuses before the end.
pub struct Terms {
    pub source: BytesN<32>,
    pub family: Address,
    pub amount: i128,
    pub term_end: u64,
}

pub fn set_limit(env: &Env, school: &Address, limit: i128) -> Result<(), Error> {
    auth::require_agent(env);
    if limit < 0 {
        return Err(Error::InvalidTerms);
    }
    let open_total = storage::read_school(env, school).open_total;
    storage::write_school(env, school, &School { limit, open_total });
    LimitSet {
        school: school.clone(),
        limit,
    }
    .publish(env);
    Ok(())
}

pub fn sign(env: &Env, school: &Address, code: &BytesN<32>, terms: Terms) -> Result<(), Error> {
    let setup = storage::read_setup(env);
    if *school == setup.agent || *school == env.current_contract_address() {
        return Err(Error::InvalidTerms);
    }
    school.require_auth();
    if storage::read_promise(env, school, code).is_some() {
        return Err(Error::AlreadyExists);
    }
    check_terms(env, &setup, school, &terms)?;
    add_to_open_total(env, school, terms.amount)?;

    let promise = RefundPromise {
        source: terms.source,
        family: terms.family,
        amount: terms.amount,
        signed_at: env.ledger().timestamp(),
        term_end: terms.term_end,
        agent_paid_at: 0,
        status: PromiseStatus::Signed,
    };
    storage::write_promise(env, school, code, &promise);
    PromiseSigned {
        school: school.clone(),
        code: code.clone(),
        family: promise.family,
        source: promise.source,
        amount: promise.amount,
        term_end: promise.term_end,
    }
    .publish(env);
    Ok(())
}

/// Keeps the record, so that the code can never be used again, and frees the school's room.
pub fn close(env: &Env, school: &Address, code: &BytesN<32>, promise: RefundPromise) {
    let School { limit, open_total } = storage::read_school(env, school);
    let open_total = open_total - promise.amount;
    storage::write_school(env, school, &School { limit, open_total });
    let promise = RefundPromise {
        status: PromiseStatus::Closed,
        ..promise
    };
    storage::write_promise(env, school, code, &promise);
    PromiseClosed {
        school: school.clone(),
        code: code.clone(),
    }
    .publish(env);
}

fn check_terms(env: &Env, setup: &Setup, school: &Address, terms: &Terms) -> Result<(), Error> {
    // Money sent to any of these would not reach a family.
    let not_a_family = [
        school,
        &setup.agent,
        &setup.token,
        &env.current_contract_address(),
    ];
    let term = terms.term_end.checked_sub(env.ledger().timestamp());
    let allowed = setup.config.term_min..=setup.config.term_max;
    if terms.amount <= 0
        || not_a_family.contains(&&terms.family)
        || !term.is_some_and(|seconds| allowed.contains(&seconds))
    {
        return Err(Error::InvalidTerms);
    }
    Ok(())
}

fn add_to_open_total(env: &Env, school: &Address, amount: i128) -> Result<(), Error> {
    let School { limit, open_total } = storage::read_school(env, school);
    // A total too large for the type is above every possible limit.
    let open_total = open_total
        .checked_add(amount)
        .filter(|total| *total <= limit)
        .ok_or(Error::LimitExceeded)?;
    storage::write_school(env, school, &School { limit, open_total });
    Ok(())
}
