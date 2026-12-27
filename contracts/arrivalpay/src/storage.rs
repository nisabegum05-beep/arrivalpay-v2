//! The only place that touches storage. Every write extends the contract and the written record
//! to the longest life the network allows. No rule may depend on that life: an archived record
//! can be restored, so an expired entry never means that something did not happen.

use soroban_sdk::{contracttype, panic_with_error, BytesN, Env, IntoVal, TryFromVal, Val};

use crate::errors::Error;
use crate::types::{Setup, VisaList};

#[contracttype]
#[derive(Clone)]
pub enum DataKey {
    Token,
    Agent,
    Checkers,
    Config,
    List(BytesN<32>),
}

pub fn write_setup(env: &Env, setup: &Setup) {
    let instance = env.storage().instance();
    instance.set(&DataKey::Token, &setup.token);
    instance.set(&DataKey::Agent, &setup.agent);
    instance.set(&DataKey::Checkers, &setup.checkers);
    instance.set(&DataKey::Config, &setup.config);
    extend_instance(env);
}

pub fn read_setup(env: &Env) -> Setup {
    Setup {
        token: read_fixed(env, &DataKey::Token),
        agent: read_fixed(env, &DataKey::Agent),
        checkers: read_fixed(env, &DataKey::Checkers),
        config: read_fixed(env, &DataKey::Config),
    }
}

pub fn read_list(env: &Env, list_id: &BytesN<32>) -> Option<VisaList> {
    env.storage()
        .persistent()
        .get(&DataKey::List(list_id.clone()))
}

pub fn write_list(env: &Env, list_id: &BytesN<32>, list: &VisaList) {
    write_record(env, &DataKey::List(list_id.clone()), list);
}

/// The constructor writes these values, so they can only be missing if it never ran.
fn read_fixed<V: TryFromVal<Env, Val>>(env: &Env, key: &DataKey) -> V {
    match env.storage().instance().get(key) {
        Some(value) => value,
        None => panic_with_error!(env, Error::InvalidConfig),
    }
}

fn write_record<V: IntoVal<Env, Val>>(env: &Env, key: &DataKey, value: &V) {
    let storage = env.storage();
    storage.persistent().set(key, value);
    let longest = storage.max_ttl();
    storage.persistent().extend_ttl(key, longest, longest);
    extend_instance(env);
}

fn extend_instance(env: &Env) {
    let longest = env.storage().max_ttl();
    env.storage().instance().extend_ttl(longest, longest);
}
