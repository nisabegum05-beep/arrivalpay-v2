use soroban_sdk::{Address, Env, Vec};

use crate::errors::Error;
use crate::storage;
use crate::types::{Config, Setup};

const CHECKER_COUNT: u32 = 3;
const MAX_LATE_FEE_BPS: u32 = 1_000;

pub fn init(env: &Env, setup: &Setup) -> Result<(), Error> {
    if !are_independent(&setup.agent, &setup.checkers) || !is_valid(&setup.config) {
        return Err(Error::InvalidConfig);
    }
    storage::write_setup(env, setup);
    Ok(())
}

/// Two confirmations only mean something if they come from different people, and the agent, whose
/// money is at stake, is not one of them.
fn are_independent(agent: &Address, checkers: &Vec<Address>) -> bool {
    checkers.len() == CHECKER_COUNT
        && !checkers.contains(agent)
        && checkers
            .iter()
            .enumerate()
            .all(|(index, checker)| checkers.first_index_of(&checker) == Some(index as u32))
}

fn is_valid(config: &Config) -> bool {
    let durations = [
        config.late_grace,
        config.withdraw_notice,
        config.withdraw_window,
        config.term_min,
        config.term_max,
        config.claim_window,
        config.max_list_period,
    ];
    !durations.contains(&0)
        && config.term_min <= config.term_max
        // Otherwise the agent could see its refusals coming and take the money out before the
        // list that proves them is published.
        && config.withdraw_notice > config.max_list_period
        && config.late_fee_bps <= MAX_LATE_FEE_BPS
}
