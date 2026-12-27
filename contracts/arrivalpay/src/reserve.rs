use soroban_sdk::{token::TokenClient, Env};

use crate::storage;

/// The agent deposits with a plain token transfer, so the balance is the only record of it.
pub fn balance(env: &Env) -> i128 {
    let token = storage::read_setup(env).token;
    TokenClient::new(env, &token).balance(&env.current_contract_address())
}
