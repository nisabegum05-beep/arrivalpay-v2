use soroban_sdk::{token::TokenClient, Env};

use crate::storage;

pub fn token(env: &Env) -> TokenClient<'_> {
    TokenClient::new(env, &storage::read_setup(env).token)
}

/// The agent deposits with a plain token transfer, so the balance is the only record of it.
pub fn balance(env: &Env) -> i128 {
    token(env).balance(&env.current_contract_address())
}
