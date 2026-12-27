#![no_std]

use soroban_sdk::{contract, contractimpl, panic_with_error, Address, Bytes, BytesN, Env, Vec};

mod auth;
mod config;
mod errors;
mod events;
mod hashing;
mod lists;
mod storage;
mod types;

#[cfg(test)]
extern crate std;
#[cfg(test)]
mod test;

use errors::Error;
use types::{Config, Setup, VisaList, VisaResult};

/// One contract belongs to one agent. Nobody can upgrade it or change its addresses.
#[contract]
pub struct ArrivalPay;

#[contractimpl]
impl ArrivalPay {
    /// Runs once, for whoever deploys the contract, and stores the setup for good.
    /// Fails with `InvalidConfig`, and then there is no contract.
    pub fn __constructor(
        env: Env,
        token: Address,
        agent: Address,
        checkers: Vec<Address>,
        config: Config,
    ) {
        let setup = Setup {
            token,
            agent,
            checkers,
            config,
        };
        if let Err(error) = config::init(&env, &setup) {
            panic_with_error!(&env, error);
        }
    }

    /// Called by a checker, with its signature, to say that the published list has this
    /// fingerprint. Stores the list and returns its id. The list counts once two different
    /// checkers have confirmed it; confirming again adds nothing.
    /// Fails with `NotChecker` or `InvalidList`.
    pub fn confirm_list(
        env: Env,
        checker: Address,
        source: BytesN<32>,
        file_sha256: BytesN<32>,
        root: BytesN<32>,
        start: u64,
        end: u64,
    ) -> Result<BytesN<32>, Error> {
        let list = VisaList {
            source,
            file_sha256,
            root,
            start,
            end,
            confirmations: 0,
        };
        lists::confirm(&env, &checker, list)
    }

    /// Tells anyone whether a confirmed list holds this row. Changes nothing.
    /// Only simulate this call: sending it as a transaction makes the number public.
    /// Fails with `ListNotConfirmed` or, for a number that is not 1 to 32 bytes, `InvalidProof`.
    pub fn check_row(
        env: Env,
        list_id: BytesN<32>,
        num: Bytes,
        result: VisaResult,
        proof: Vec<BytesN<32>>,
    ) -> Result<bool, Error> {
        lists::check_row(&env, &list_id, &num, result, &proof)
    }

    /// Read by anyone. Returns the list even before it has two confirmations.
    /// Fails with `NotFound`.
    pub fn get_list(env: Env, list_id: BytesN<32>) -> Result<VisaList, Error> {
        storage::read_list(&env, &list_id).ok_or(Error::NotFound)
    }

    /// Read by anyone. Returns the addresses, times and rates fixed at deployment.
    pub fn get_config(env: Env) -> Setup {
        storage::read_setup(&env)
    }
}
