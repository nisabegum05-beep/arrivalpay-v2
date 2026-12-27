#![no_std]

use soroban_sdk::{contract, contractimpl};

mod errors;
// `expect` turns into an error once the first contract call uses this code, so it cannot stay.
#[cfg_attr(not(test), expect(dead_code, reason = "the calls come with the lists"))]
mod hashing;
mod types;

#[cfg(test)]
extern crate std;
#[cfg(test)]
mod test;

#[contract]
pub struct ArrivalPay;

#[contractimpl]
impl ArrivalPay {}
