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

#[contractevent]
pub struct LimitSet {
    #[topic]
    pub school: Address,
    pub limit: i128,
}

#[contractevent]
pub struct PromiseSigned {
    #[topic]
    pub school: Address,
    #[topic]
    pub code: BytesN<32>,
    #[topic]
    pub family: Address,
    pub source: BytesN<32>,
    pub amount: i128,
    pub term_end: u64,
}

#[contractevent]
pub struct RefusalRecorded {
    #[topic]
    pub school: Address,
    #[topic]
    pub code: BytesN<32>,
    #[topic]
    pub family: Address,
    pub list_id: BytesN<32>,
    pub amount: i128,
}

#[contractevent]
pub struct FamilyPaid {
    #[topic]
    pub school: Address,
    #[topic]
    pub code: BytesN<32>,
    #[topic]
    pub family: Address,
    /// This contract when the agent's reserve paid, otherwise whoever called `pay`.
    pub payer: Address,
    pub amount: i128,
}

#[contractevent]
pub struct AgentRepaid {
    #[topic]
    pub school: Address,
    #[topic]
    pub code: BytesN<32>,
    pub payer: Address,
    pub amount: i128,
    /// Paid on top of `amount` because the grace time was over.
    pub fee: i128,
}

#[contractevent]
pub struct PromiseClosed {
    #[topic]
    pub school: Address,
    #[topic]
    pub code: BytesN<32>,
}

#[contractevent]
pub struct WithdrawalAnnounced {
    pub amount: i128,
    pub announced_at: u64,
}

#[contractevent]
pub struct Withdrawn {
    pub amount: i128,
}
