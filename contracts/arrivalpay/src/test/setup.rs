//! Deploying the contract, and what happens outside it: naming an office and building the tree
//! of its list. The contract only checks proofs, so this code is not part of the Wasm.

use std::vec::Vec as StdVec;

use soroban_sdk::testutils::Address as _;
use soroban_sdk::{Address, Bytes, BytesN, Env, Vec};

use crate::hashing;
use crate::types::Config;
use crate::{ArrivalPay, ArrivalPayClient};

const DAY: u64 = 86_400;

pub struct Deployment<'a> {
    pub env: Env,
    pub contract: ArrivalPayClient<'a>,
    pub token: Address,
    pub issuer: Address,
    pub agent: Address,
    pub checkers: [Address; 3],
}

pub fn standard_config() -> Config {
    Config {
        late_grace: 7 * DAY,
        late_fee_bps: 100,
        withdraw_notice: 21 * DAY,
        withdraw_window: 7 * DAY,
        term_min: 270 * DAY,
        term_max: 365 * DAY,
        claim_window: 30 * DAY,
        max_list_period: 14 * DAY,
    }
}

/// No signature is prepared here. Each test gives exactly the ones it is about.
pub fn deploy<'a>() -> Deployment<'a> {
    deploy_in(Env::default())
}

pub fn deploy_in<'a>(env: Env) -> Deployment<'a> {
    let [issuer, agent, a, b, c] = core::array::from_fn(|_| Address::generate(&env));
    let token = env
        .register_stellar_asset_contract_v2(issuer.clone())
        .address();
    let checkers = [a, b, c];
    let list = Vec::from_array(&env, checkers.clone());
    let id = env.register(ArrivalPay, (&token, &agent, &list, standard_config()));
    Deployment {
        contract: ArrivalPayClient::new(&env, &id),
        env,
        token,
        issuer,
        agent,
        checkers,
    }
}

pub fn source_id(env: &Env, id: &str) -> BytesN<32> {
    let mut data = Bytes::from_slice(env, b"arrivalpay/source/v1");
    data.extend_from_slice(id.as_bytes());
    env.crypto().sha256(&data).into()
}

/// The leaves must be in the order of their application numbers.
pub fn merkle_root(leaves: &[BytesN<32>]) -> BytesN<32> {
    let mut level = leaves.to_vec();
    while level.len() > 1 {
        level = next_level(&level);
    }
    level[0].clone()
}

pub fn merkle_proof(env: &Env, leaves: &[BytesN<32>], index: usize) -> Vec<BytesN<32>> {
    let mut proof = Vec::new(env);
    let mut level = leaves.to_vec();
    let mut position = index;
    while level.len() > 1 {
        if let Some(sibling) = level.get(position ^ 1) {
            proof.push_back(sibling.clone());
        }
        level = next_level(&level);
        position /= 2;
    }
    proof
}

fn next_level(level: &[BytesN<32>]) -> StdVec<BytesN<32>> {
    level
        .chunks(2)
        .map(|pair| match pair {
            [a, b] => hashing::node(a.env(), a, b),
            single => single[0].clone(),
        })
        .collect()
}
