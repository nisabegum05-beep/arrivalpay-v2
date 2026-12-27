//! Who may make a call. The signature is always asked of the address that the rule names.

use soroban_sdk::{Address, Env};

use crate::errors::Error;
use crate::storage;

pub fn require_agent(env: &Env) {
    storage::read_setup(env).agent.require_auth();
}

/// Returns the position of the checker, which is also its bit in `VisaList::confirmations`.
pub fn require_checker(env: &Env, checker: &Address) -> Result<u32, Error> {
    let position = storage::read_setup(env)
        .checkers
        .first_index_of(checker)
        .ok_or(Error::NotChecker)?;
    checker.require_auth();
    Ok(position)
}
