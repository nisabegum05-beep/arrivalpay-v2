//! What happens outside the contract: naming an office and building the tree of its list.
//! The contract only checks proofs, so this code is not part of the Wasm.

use std::vec::Vec as StdVec;

use soroban_sdk::{Bytes, BytesN, Env, Vec};

use crate::hashing;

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
