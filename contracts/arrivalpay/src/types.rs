use soroban_sdk::{contracttype, Address, BytesN, Vec};

/// Times and rates, fixed when the contract is deployed. Durations are in seconds.
#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Config {
    /// How long the school can repay the agent without a fee.
    pub late_grace: u64,
    /// The fee after that, in hundredths of a percent.
    pub late_fee_bps: u32,
    /// How long the agent must wait between announcing a withdrawal and making it.
    pub withdraw_notice: u64,
    /// How long an announced withdrawal stays possible after the wait.
    pub withdraw_window: u64,
    pub term_min: u64,
    pub term_max: u64,
    /// Extra time to prove a refusal after the term of a promise has ended.
    pub claim_window: u64,
    pub max_list_period: u64,
}

/// Everything that is fixed at deployment.
#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Setup {
    pub token: Address,
    pub agent: Address,
    pub checkers: Vec<Address>,
    pub config: Config,
}

/// The fingerprint of one published decision list. `start` is included and `end` is not.
#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct VisaList {
    pub source: BytesN<32>,
    pub file_sha256: BytesN<32>,
    pub root: BytesN<32>,
    pub start: u64,
    pub end: u64,
    /// One bit for each checker, in the order of `Setup::checkers`.
    pub confirmations: u32,
}

/// The decision of the visa office. The number is also the byte that goes into a list leaf.
#[contracttype]
#[derive(Clone, Copy, Debug, Eq, PartialEq)]
#[repr(u32)]
pub enum VisaResult {
    Approved = 1,
    Refused = 2,
}

#[contracttype]
#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub enum PromiseStatus {
    Signed,
    /// The refusal is proven, but the reserve could not pay the family yet.
    OwedToFamily,
    /// The family has its money and the school owes it to the agent.
    OwedToAgent,
    Closed,
}

/// Stored under the school and the code. It never holds the application number.
#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct RefundPromise {
    pub source: BytesN<32>,
    pub family: Address,
    pub amount: i128,
    pub signed_at: u64,
    pub term_end: u64,
    /// When the agent's money went to the family, or 0 before that.
    pub agent_paid_at: u64,
    pub status: PromiseStatus,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct School {
    /// The most that the open promises of the school may add up to.
    pub limit: i128,
    pub open_total: i128,
}

/// Money that the agent wants to take out. There is at most one announcement.
#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Withdrawal {
    /// The most that can be taken out with this announcement.
    pub amount: i128,
    pub announced_at: u64,
}
