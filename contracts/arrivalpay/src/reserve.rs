//! The agent's money in the contract, and the part of it that already belongs to families.

use soroban_sdk::{token::TokenClient, Env};

use crate::errors::Error;
use crate::events::{WithdrawalAnnounced, Withdrawn};
use crate::types::{Config, Withdrawal};
use crate::{auth, storage};

pub fn token(env: &Env) -> TokenClient<'_> {
    TokenClient::new(env, &storage::read_setup(env).token)
}

/// The agent deposits with a plain token transfer, so the balance is the only record of it.
pub fn balance(env: &Env) -> i128 {
    token(env).balance(&env.current_contract_address())
}

pub fn add_waiting_debt(env: &Env, amount: i128) -> Result<(), Error> {
    // A sum too large for the type could never be paid.
    let owed = storage::read_owed_to_families(env)
        .checked_add(amount)
        .ok_or(Error::NotEnoughMoney)?;
    storage::write_owed_to_families(env, owed);
    Ok(())
}

pub fn remove_waiting_debt(env: &Env, amount: i128) {
    storage::write_owed_to_families(env, storage::read_owed_to_families(env) - amount);
}

/// The notice is longer than a list period, so a family has time to prove a refusal before the
/// money leaves.
pub fn announce_withdraw(env: &Env, amount: i128) -> Result<(), Error> {
    auth::require_agent(env);
    if amount <= 0 {
        return Err(Error::WrongAmount);
    }
    let announced_at = env.ledger().timestamp();
    storage::write_withdrawal(
        env,
        &Withdrawal {
            amount,
            announced_at,
        },
    );
    WithdrawalAnnounced {
        amount,
        announced_at,
    }
    .publish(env);
    Ok(())
}

pub fn withdraw(env: &Env, amount: i128) -> Result<(), Error> {
    auth::require_agent(env);
    let announced = storage::read_withdrawal(env).ok_or(Error::NotAnnounced)?;
    check_time(env, &announced)?;
    if amount <= 0 || amount > announced.amount {
        return Err(Error::WrongAmount);
    }
    if balance(env) - amount < storage::read_owed_to_families(env) {
        return Err(Error::NotEnoughMoney);
    }
    storage::remove_withdrawal(env);
    let agent = storage::read_setup(env).agent;
    token(env).transfer(&env.current_contract_address(), &agent, &amount);
    Withdrawn { amount }.publish(env);
    Ok(())
}

fn check_time(env: &Env, announced: &Withdrawal) -> Result<(), Error> {
    let Config {
        withdraw_notice,
        withdraw_window,
        ..
    } = storage::read_setup(env).config;
    let elapsed = env.ledger().timestamp() - announced.announced_at;
    if elapsed < withdraw_notice {
        return Err(Error::TooEarly);
    }
    if elapsed - withdraw_notice > withdraw_window {
        return Err(Error::TooLate);
    }
    Ok(())
}
