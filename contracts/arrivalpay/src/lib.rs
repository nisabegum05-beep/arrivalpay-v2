#![no_std]

use soroban_sdk::{contract, contractimpl, panic_with_error, Address, Bytes, BytesN, Env, Vec};

mod auth;
mod config;
mod errors;
mod events;
mod hashing;
mod lists;
mod payouts;
mod promises;
mod reserve;
mod storage;
mod types;

#[cfg(test)]
extern crate std;
#[cfg(test)]
mod test;

use errors::Error;
use payouts::Evidence;
use promises::Terms;
use types::{Config, PromiseStatus, RefundPromise, School, Setup, VisaList, VisaResult};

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

    /// Called by the agent. Sets how much the open promises of the school may add up to, and only
    /// affects new promises: it may be lower than what is already open.
    /// Fails with `InvalidTerms` for a negative limit.
    pub fn set_limit(env: Env, school: Address, limit: i128) -> Result<(), Error> {
        promises::set_limit(&env, &school, limit)
    }

    /// Called by the agent. Announces that up to `amount` will be taken out of the reserve. A new
    /// announcement replaces the old one and starts the waiting time again. No money moves.
    /// Fails with `WrongAmount` unless the amount is above zero.
    pub fn announce_withdraw(env: Env, amount: i128) -> Result<(), Error> {
        reserve::announce_withdraw(&env, amount)
    }

    /// Called by the agent after the waiting time. Sends `amount` from the reserve to the agent and
    /// uses up the announcement. Money for refusals that are already proven stays.
    /// Fails with `NotAnnounced`, `TooEarly`, `TooLate`, `WrongAmount` or `NotEnoughMoney`.
    pub fn withdraw(env: Env, amount: i128) -> Result<(), Error> {
        reserve::withdraw(&env, amount)
    }

    /// Called by the school, whose signature is its promise to refund `amount` to `family` if this
    /// visa office refuses the application behind `code`. Stores the promise and adds it to the
    /// school's open total. No money moves.
    /// Fails with `InvalidTerms`, `AlreadyExists` or `LimitExceeded`.
    pub fn promise(
        env: Env,
        school: Address,
        source: BytesN<32>,
        code: BytesN<32>,
        family: Address,
        amount: i128,
        term_end: u64,
    ) -> Result<(), Error> {
        let terms = Terms {
            source,
            family,
            amount,
            term_end,
        };
        promises::sign(&env, &school, &code, terms)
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

    /// Called by anyone who holds the refund file, without a signature. Proves the decision on an
    /// application with its row in a confirmed list. An approval closes the promise. A refusal pays
    /// the full amount to the recorded family from the reserve, and the school then owes it to the
    /// agent. If the reserve is too low, the refusal is recorded and the call can be repeated once
    /// there is money; the first call that finds enough is paid. The number becomes public.
    /// Fails with `NotFound`, `AlreadySettled`, `Expired`, `ListNotConfirmed`, `WrongSource`,
    /// `OldList`, `InvalidProof` or, for a refusal that is already recorded, `NotEnoughMoney`.
    #[allow(
        clippy::too_many_arguments,
        reason = "each one is part of the public call"
    )]
    pub fn settle(
        env: Env,
        school: Address,
        code: BytesN<32>,
        num: Bytes,
        salt: BytesN<32>,
        result: VisaResult,
        list_id: BytesN<32>,
        proof: Vec<BytesN<32>>,
    ) -> Result<PromiseStatus, Error> {
        let evidence = Evidence {
            num,
            salt,
            result,
            list_id,
            proof,
        };
        payouts::settle(&env, &school, &code, evidence)
    }

    /// Called by any payer, usually the school, whose signature covers this one transfer. The
    /// recipient and the amount come from the promise: the family, or the reserve if the agent's
    /// money has already paid the family, with a fee once the grace time is over. Closes the
    /// promise and returns the amount paid.
    /// Fails with `NotFound`, `AlreadyClosed` or, if the sum is too large to exist,
    /// `NotEnoughMoney`.
    pub fn pay(env: Env, payer: Address, school: Address, code: BytesN<32>) -> Result<i128, Error> {
        payouts::pay(&env, &payer, &school, &code)
    }

    /// Called by the family, with its signature, when it was paid outside the contract. Closes the
    /// promise. No money moves. `amount` must repeat the promised amount.
    /// Fails with `NotFound`, `WrongState` if the agent's money has paid the family,
    /// `AlreadyClosed` or `WrongAmount`.
    pub fn release(env: Env, school: Address, code: BytesN<32>, amount: i128) -> Result<(), Error> {
        promises::release(&env, &school, &code, amount)
    }

    /// Called by anyone, without a signature, once a refusal can no longer be proven. Closes the
    /// promise and frees the school's room. No money moves.
    /// Fails with `NotFound`, `WrongState` if a refusal is recorded, `AlreadyClosed` or `TooEarly`.
    pub fn expire(env: Env, school: Address, code: BytesN<32>) -> Result<(), Error> {
        promises::expire(&env, &school, &code)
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

    /// Read by anyone. Closed promises stay readable. Fails with `NotFound`.
    pub fn get_promise(
        env: Env,
        school: Address,
        code: BytesN<32>,
    ) -> Result<RefundPromise, Error> {
        storage::read_promise(&env, &school, &code).ok_or(Error::NotFound)
    }

    /// Read by anyone. A school without a limit has zero for both values.
    pub fn get_school(env: Env, school: Address) -> School {
        storage::read_school(&env, &school)
    }

    /// Read by anyone. Returns the money that is ready in the contract.
    pub fn get_reserve(env: Env) -> i128 {
        reserve::balance(&env)
    }
}
