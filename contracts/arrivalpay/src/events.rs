//! Events never carry an application number or a salt: both would be public for good.

use soroban_sdk::{contractevent, Address, BytesN};

#[contractevent]
pub struct ListConfirmed {
    #[topic]
    pub list_id: BytesN<32>,
    #[topic]
    pub source: BytesN<32>,
    pub checker: Address,
    /// All confirmations so far, one bit for each checker.
    pub confirmations: u32,
}
