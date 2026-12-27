//! The only place that touches storage. Every write extends the contract instance and the written
//! record to the longest life the network allows. No rule may depend on that life: an archived
//! record can be restored, so an expired entry never means that something did not happen.
//!
//! The rent for the contract code is far higher than for a record. Only the deployer pays it, when
//! the contract is created, so that it never lands on a family that makes the next call.

use soroban_sdk::{contracttype, panic_with_error, Address, BytesN, Env, IntoVal, TryFromVal, Val};

use crate::errors::Error;
use crate::types::{RefundPromise, School, Setup, VisaList, Withdrawal};

#[contracttype]
#[derive(Clone)]
pub enum DataKey {
    Token,
    Agent,
    Checkers,
    Config,
    /// The sum of all promises in `OwedToFamily`.
    OwedToFamilyTotal,
    Withdrawal,
    List(BytesN<32>),
    School(Address),
    /// The school is part of the key, so nobody else can occupy its code.
    Promise(Address, BytesN<32>),
}

pub fn write_setup(env: &Env, setup: &Setup) {
    let instance = env.storage().instance();
    instance.set(&DataKey::Token, &setup.token);
    instance.set(&DataKey::Agent, &setup.agent);
    instance.set(&DataKey::Checkers, &setup.checkers);
    instance.set(&DataKey::Config, &setup.config);
    let longest = env.storage().max_ttl();
    instance.extend_ttl(longest, longest); // the instance and the code
}

pub fn read_setup(env: &Env) -> Setup {
    Setup {
        token: read_fixed(env, &DataKey::Token),
        agent: read_fixed(env, &DataKey::Agent),
        checkers: read_fixed(env, &DataKey::Checkers),
        config: read_fixed(env, &DataKey::Config),
    }
}

pub fn read_owed_to_families(env: &Env) -> i128 {
    let instance = env.storage().instance();
    instance.get(&DataKey::OwedToFamilyTotal).unwrap_or(0)
}

pub fn write_owed_to_families(env: &Env, total: i128) {
    let instance = env.storage().instance();
    instance.set(&DataKey::OwedToFamilyTotal, &total);
    extend_instance(env);
}

pub fn read_withdrawal(env: &Env) -> Option<Withdrawal> {
    env.storage().instance().get(&DataKey::Withdrawal)
}

pub fn write_withdrawal(env: &Env, withdrawal: &Withdrawal) {
    let instance = env.storage().instance();
    instance.set(&DataKey::Withdrawal, withdrawal);
    extend_instance(env);
}

pub fn remove_withdrawal(env: &Env) {
    env.storage().instance().remove(&DataKey::Withdrawal);
    extend_instance(env);
}

pub fn read_list(env: &Env, list_id: &BytesN<32>) -> Option<VisaList> {
    env.storage()
        .persistent()
        .get(&DataKey::List(list_id.clone()))
}

pub fn write_list(env: &Env, list_id: &BytesN<32>, list: &VisaList) {
    write_record(env, &DataKey::List(list_id.clone()), list);
}

/// A school that the agent never gave a limit has a limit of zero.
pub fn read_school(env: &Env, school: &Address) -> School {
    let stored = env.storage().persistent();
    stored
        .get(&DataKey::School(school.clone()))
        .unwrap_or(School {
            limit: 0,
            open_total: 0,
        })
}

pub fn write_school(env: &Env, address: &Address, school: &School) {
    write_record(env, &DataKey::School(address.clone()), school);
}

pub fn read_promise(env: &Env, school: &Address, code: &BytesN<32>) -> Option<RefundPromise> {
    env.storage()
        .persistent()
        .get(&DataKey::Promise(school.clone(), code.clone()))
}

pub fn write_promise(env: &Env, school: &Address, code: &BytesN<32>, promise: &RefundPromise) {
    write_record(
        env,
        &DataKey::Promise(school.clone(), code.clone()),
        promise,
    );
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

/// `instance().extend_ttl` would extend the code as well.
fn extend_instance(env: &Env) {
    let longest = env.storage().max_ttl();
    env.deployer().extend_ttl_for_contract_instance(
        env.current_contract_address(),
        longest,
        longest,
    );
}
