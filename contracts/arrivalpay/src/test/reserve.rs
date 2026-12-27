use soroban_sdk::testutils::{MockAuth, MockAuthInvoke};
use soroban_sdk::token::{StellarAssetClient, TokenClient};
use soroban_sdk::{Address, IntoVal};

use super::setup::{deploy, Deployment};

fn mint(d: &Deployment, to: &Address, amount: i128) {
    let invoke = MockAuthInvoke {
        contract: &d.token,
        fn_name: "mint",
        args: (to, amount).into_val(&d.env),
        sub_invokes: &[],
    };
    let auth = MockAuth {
        address: &d.issuer,
        invoke: &invoke,
    };
    StellarAssetClient::new(&d.env, &d.token)
        .mock_auths(&[auth])
        .mint(to, &amount);
}

fn transfer(d: &Deployment, from: &Address, to: &Address, amount: i128) {
    let invoke = MockAuthInvoke {
        contract: &d.token,
        fn_name: "transfer",
        args: (from, to, amount).into_val(&d.env),
        sub_invokes: &[],
    };
    let auth = MockAuth {
        address: from,
        invoke: &invoke,
    };
    TokenClient::new(&d.env, &d.token)
        .mock_auths(&[auth])
        .transfer(from, to, &amount);
}

#[test]
fn the_reserve_is_what_the_agent_transferred_to_the_contract() {
    let d = deploy();
    assert_eq!(d.contract.get_reserve(), 0);
    mint(&d, &d.agent, 100);
    assert_eq!(d.contract.get_reserve(), 0);
    transfer(&d, &d.agent, &d.contract.address, 60);
    assert_eq!(d.contract.get_reserve(), 60);
}
