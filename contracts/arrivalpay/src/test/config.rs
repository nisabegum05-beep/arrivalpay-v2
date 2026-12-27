use std::panic::{catch_unwind, AssertUnwindSafe};
use std::string::String;

use soroban_sdk::testutils::Address as _;
use soroban_sdk::{Address, Env, Vec};

use super::setup::{deploy, standard_config};
use crate::types::{Config, Setup};
use crate::ArrivalPay;

const INVALID_CONFIG: &str = "Error(Contract, #103)";

type Change = fn(&mut Config);

/// `Err` holds the panic text, because a failed constructor leaves no contract to ask.
fn try_deploy(
    env: &Env,
    agent: &Address,
    checkers: &[Address],
    config: Config,
) -> Result<Address, String> {
    let token = Address::generate(env);
    let checkers = Vec::from_slice(env, checkers);
    let register = || env.register(ArrivalPay, (&token, agent, &checkers, config));
    catch_unwind(AssertUnwindSafe(register))
        .map_err(|panic| panic.downcast_ref::<String>().cloned().unwrap_or_default())
}

fn assert_invalid(result: Result<Address, String>, case: &str) {
    let message = result.expect_err(case);
    assert!(message.contains(INVALID_CONFIG), "{case}: {message}");
}

fn deploys_with(change: impl FnOnce(&mut Config)) -> Result<Address, String> {
    let env = Env::default();
    let [agent, a, b, c] = core::array::from_fn(|_| Address::generate(&env));
    let mut config = standard_config();
    change(&mut config);
    try_deploy(&env, &agent, &[a, b, c], config)
}

#[test]
fn the_setup_is_stored_and_public() {
    let d = deploy();
    assert_eq!(
        d.contract.get_config(),
        Setup {
            token: d.token.clone(),
            agent: d.agent.clone(),
            checkers: Vec::from_array(&d.env, d.checkers.clone()),
            config: standard_config(),
        }
    );
}

#[test]
fn a_zero_duration_does_not_deploy() {
    let cases: [(&str, Change); 7] = [
        ("late_grace", |c| c.late_grace = 0),
        ("withdraw_notice", |c| c.withdraw_notice = 0),
        ("withdraw_window", |c| c.withdraw_window = 0),
        ("term_min", |c| c.term_min = 0),
        ("term_max", |c| c.term_max = 0),
        ("claim_window", |c| c.claim_window = 0),
        ("max_list_period", |c| c.max_list_period = 0),
    ];
    for (name, change) in cases {
        assert_invalid(deploys_with(change), name);
    }
}

#[test]
fn the_shortest_term_cannot_exceed_the_longest() {
    assert_invalid(deploys_with(|c| c.term_min = c.term_max + 1), "above");
    assert!(deploys_with(|c| c.term_min = c.term_max).is_ok());
}

#[test]
fn the_withdrawal_notice_must_be_longer_than_a_list_period() {
    assert_invalid(
        deploys_with(|c| c.withdraw_notice = c.max_list_period),
        "equal",
    );
    assert!(deploys_with(|c| c.withdraw_notice = c.max_list_period + 1).is_ok());
}

#[test]
fn the_late_fee_is_at_most_ten_percent() {
    assert_invalid(deploys_with(|c| c.late_fee_bps = 1_001), "above");
    assert!(deploys_with(|c| c.late_fee_bps = 1_000).is_ok());
    assert!(deploys_with(|c| c.late_fee_bps = 0).is_ok());
}

#[test]
fn there_must_be_three_checkers_different_from_each_other_and_the_agent() {
    let env = Env::default();
    let [agent, a, b, c, d] = core::array::from_fn(|_| Address::generate(&env));
    let cases: [(&str, &[Address]); 8] = [
        ("none", &[]),
        ("two", &[a.clone(), b.clone()]),
        ("four", &[a.clone(), b.clone(), c.clone(), d.clone()]),
        ("first and second", &[a.clone(), a.clone(), c.clone()]),
        ("first and third", &[a.clone(), b.clone(), a.clone()]),
        ("second and third", &[a.clone(), b.clone(), b.clone()]),
        ("agent first", &[agent.clone(), b.clone(), c.clone()]),
        ("agent last", &[a.clone(), b.clone(), agent.clone()]),
    ];
    for (name, checkers) in cases {
        let result = try_deploy(&env, &agent, checkers, standard_config());
        assert_invalid(result, name);
    }
    assert!(try_deploy(&env, &agent, &[a, b, c], standard_config()).is_ok());
}
