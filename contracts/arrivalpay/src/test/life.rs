//! How many more ledgers each part of the contract stays in storage.

use soroban_sdk::testutils::storage::Persistent as _;
use soroban_sdk::testutils::{Deployer as _, Ledger as _};

use super::setup::Deployment;
use crate::storage::DataKey;

pub fn code_life(d: &Deployment) -> u32 {
    d.env.deployer().get_contract_code_ttl(&d.contract.address)
}

pub fn instance_life(d: &Deployment) -> u32 {
    d.env
        .deployer()
        .get_contract_instance_ttl(&d.contract.address)
}

pub fn record_life(d: &Deployment, key: &DataKey) -> u32 {
    d.env.as_contract(&d.contract.address, || {
        d.env.storage().persistent().get_ttl(key)
    })
}

pub fn max_life(d: &Deployment) -> u32 {
    d.env.storage().max_ttl()
}

pub fn pass_ledgers(d: &Deployment, count: u32) {
    d.env
        .ledger()
        .with_mut(|ledger| ledger.sequence_number += count);
}
