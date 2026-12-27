#![no_std]

use soroban_sdk::{contract, contractimpl};

#[cfg(test)]
mod test;

#[contract]
pub struct ArrivalPay;

#[contractimpl]
impl ArrivalPay {}
