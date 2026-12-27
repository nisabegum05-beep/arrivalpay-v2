//! The only calls that move money: `settle` out of the reserve, and `pay` from a payer.

use soroban_sdk::{Address, Bytes, BytesN, Env, Vec};

use crate::errors::Error;
use crate::events::{AgentRepaid, FamilyPaid, RefusalRecorded};
use crate::types::{Config, PromiseStatus, RefundPromise, VisaResult};
use crate::{hashing, lists, promises, reserve, storage};

const BPS_IN_ONE: i128 = 10_000;

/// What the caller knows about the application: its number, its salt and its row in a list.
pub struct Evidence {
    pub num: Bytes,
    pub salt: BytesN<32>,
    pub result: VisaResult,
    pub list_id: BytesN<32>,
    pub proof: Vec<BytesN<32>>,
}

/// Asks for no signature: the evidence decides, and money only goes to the recorded family.
pub fn settle(
    env: &Env,
    school: &Address,
    code: &BytesN<32>,
    evidence: Evidence,
) -> Result<PromiseStatus, Error> {
    let promise = storage::read_promise(env, school, code).ok_or(Error::NotFound)?;
    match (promise.status, evidence.result) {
        (PromiseStatus::Signed, _) | (PromiseStatus::OwedToFamily, VisaResult::Refused) => {}
        _ => return Err(Error::AlreadySettled),
    }
    if promise.status == PromiseStatus::Signed && is_claim_over(env, &promise) {
        return Err(Error::Expired);
    }
    check_evidence(env, code, &promise, &evidence)?;

    if evidence.result == VisaResult::Approved {
        promises::close(env, school, code, promise);
        return Ok(PromiseStatus::Closed);
    }
    if promise.status == PromiseStatus::Signed {
        RefusalRecorded {
            school: school.clone(),
            code: code.clone(),
            family: promise.family.clone(),
            list_id: evidence.list_id,
            amount: promise.amount,
        }
        .publish(env);
    }
    if reserve::balance(env) >= promise.amount {
        advance(env, school, code, promise)
    } else {
        wait_for_money(env, school, code, promise)
    }
}

/// Returns the amount that the payer paid, with the fee if there is one.
pub fn pay(env: &Env, payer: &Address, school: &Address, code: &BytesN<32>) -> Result<i128, Error> {
    // The token lets this contract spend its own money without a signature. Asking the payer here
    // keeps anyone from naming the contract as the payer and emptying the reserve.
    payer.require_auth();
    let promise = storage::read_promise(env, school, code).ok_or(Error::NotFound)?;
    let paid = match promise.status {
        PromiseStatus::Signed => pay_family(env, payer, school, code, &promise),
        PromiseStatus::OwedToFamily => {
            remove_waiting_debt(env, promise.amount);
            pay_family(env, payer, school, code, &promise)
        }
        PromiseStatus::OwedToAgent => repay_agent(env, payer, school, code, &promise)?,
        PromiseStatus::Closed => return Err(Error::AlreadyClosed),
    };
    promises::close(env, school, code, promise);
    Ok(paid)
}

fn is_claim_over(env: &Env, promise: &RefundPromise) -> bool {
    let claim_window = storage::read_setup(env).config.claim_window;
    let now = env.ledger().timestamp();
    now.saturating_sub(promise.term_end) > claim_window
}

fn check_evidence(
    env: &Env,
    code: &BytesN<32>,
    promise: &RefundPromise,
    evidence: &Evidence,
) -> Result<(), Error> {
    let Evidence {
        num,
        salt,
        result,
        list_id,
        proof,
    } = evidence;
    let list = lists::read_confirmed(env, list_id)?;
    if list.source != promise.source {
        return Err(Error::WrongSource);
    }
    // Otherwise a school could be held to a refusal that was public before it signed.
    if list.start <= promise.signed_at {
        return Err(Error::OldList);
    }
    let is_this_application = hashing::code(env, &promise.source, num, salt)? == *code;
    if !is_this_application
        || !hashing::is_row_in_list(env, &list.source, &list.root, num, *result, proof)?
    {
        return Err(Error::InvalidProof);
    }
    Ok(())
}

/// The agent's money pays the family now, and the school owes the same amount to the agent.
fn advance(
    env: &Env,
    school: &Address,
    code: &BytesN<32>,
    promise: RefundPromise,
) -> Result<PromiseStatus, Error> {
    if promise.status == PromiseStatus::OwedToFamily {
        remove_waiting_debt(env, promise.amount);
    }
    pay_family(env, &env.current_contract_address(), school, code, &promise);
    let promise = RefundPromise {
        status: PromiseStatus::OwedToAgent,
        agent_paid_at: env.ledger().timestamp(),
        ..promise
    };
    storage::write_promise(env, school, code, &promise);
    Ok(PromiseStatus::OwedToAgent)
}

/// The first time this is a success and not an error: an error would undo the whole call, and the
/// proven refusal would be lost.
fn wait_for_money(
    env: &Env,
    school: &Address,
    code: &BytesN<32>,
    promise: RefundPromise,
) -> Result<PromiseStatus, Error> {
    if promise.status == PromiseStatus::OwedToFamily {
        return Err(Error::NotEnoughMoney);
    }
    // A sum too large for the type could never be paid.
    let owed = storage::read_owed_to_families(env)
        .checked_add(promise.amount)
        .ok_or(Error::NotEnoughMoney)?;
    storage::write_owed_to_families(env, owed);
    let promise = RefundPromise {
        status: PromiseStatus::OwedToFamily,
        ..promise
    };
    storage::write_promise(env, school, code, &promise);
    Ok(PromiseStatus::OwedToFamily)
}

fn pay_family(
    env: &Env,
    payer: &Address,
    school: &Address,
    code: &BytesN<32>,
    promise: &RefundPromise,
) -> i128 {
    let RefundPromise { family, amount, .. } = promise;
    reserve::token(env).transfer(payer, family, amount);
    FamilyPaid {
        school: school.clone(),
        code: code.clone(),
        family: family.clone(),
        payer: payer.clone(),
        amount: *amount,
    }
    .publish(env);
    *amount
}

fn repay_agent(
    env: &Env,
    payer: &Address,
    school: &Address,
    code: &BytesN<32>,
    promise: &RefundPromise,
) -> Result<i128, Error> {
    let fee = late_fee(env, promise);
    // Nobody can hold more than the type allows.
    let due = promise
        .amount
        .checked_add(fee)
        .ok_or(Error::NotEnoughMoney)?;
    reserve::token(env).transfer(payer, env.current_contract_address(), &due);
    AgentRepaid {
        school: school.clone(),
        code: code.clone(),
        payer: payer.clone(),
        amount: promise.amount,
        fee,
    }
    .publish(env);
    Ok(due)
}

fn late_fee(env: &Env, promise: &RefundPromise) -> i128 {
    let Config {
        late_grace,
        late_fee_bps,
        ..
    } = storage::read_setup(env).config;
    let elapsed = env.ledger().timestamp() - promise.agent_paid_at;
    if elapsed <= late_grace {
        return 0;
    }
    // `amount * bps / 10_000`, rounded down, without an intermediate value that could overflow.
    let bps = i128::from(late_fee_bps);
    let (whole, rest) = (promise.amount / BPS_IN_ONE, promise.amount % BPS_IN_ONE);
    whole * bps + rest * bps / BPS_IN_ONE
}

fn remove_waiting_debt(env: &Env, amount: i128) {
    storage::write_owed_to_families(env, storage::read_owed_to_families(env) - amount);
}
