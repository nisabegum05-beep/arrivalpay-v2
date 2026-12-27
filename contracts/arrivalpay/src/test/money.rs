//! Moving the test token and withdrawing it, each time with the exact signature of one address.

use soroban_sdk::testutils::{MockAuth, MockAuthInvoke};
use soroban_sdk::token::{StellarAssetClient, TokenClient};
use soroban_sdk::{Address, ConversionError, IntoVal, InvokeError};

use super::setup::Deployment;
use super::signing::{call_signed, Outcome};

pub fn mint(d: &Deployment, to: &Address, amount: i128) {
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

type Transferred = Result<Result<(), ConversionError>, Result<soroban_sdk::Error, InvokeError>>;

pub fn try_transfer(d: &Deployment, from: &Address, to: &Address, amount: i128) -> Transferred {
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
        .try_transfer(from, to, &amount)
}

pub fn transfer(d: &Deployment, from: &Address, to: &Address, amount: i128) {
    try_transfer(d, from, to, amount).unwrap().unwrap();
}

pub fn deposit(d: &Deployment, amount: i128) {
    mint(d, &d.agent, amount);
    transfer(d, &d.agent, &d.contract.address, amount);
}

pub fn balance(d: &Deployment, who: &Address) -> i128 {
    TokenClient::new(&d.env, &d.token).balance(who)
}

pub fn announce_signed(d: &Deployment, amount: i128, signer: Option<&Address>) -> Outcome<()> {
    let signature = signer.map(|address| (address, (amount,).into_val(&d.env)));
    call_signed(d, "announce_withdraw", signature, |contract| {
        contract.try_announce_withdraw(&amount)
    })
}

pub fn announce(d: &Deployment, amount: i128) -> Outcome<()> {
    announce_signed(d, amount, Some(&d.agent))
}

pub fn withdraw_signed(d: &Deployment, amount: i128, signer: Option<&Address>) -> Outcome<()> {
    let signature = signer.map(|address| (address, (amount,).into_val(&d.env)));
    call_signed(d, "withdraw", signature, |contract| {
        contract.try_withdraw(&amount)
    })
}

pub fn withdraw(d: &Deployment, amount: i128) -> Outcome<()> {
    withdraw_signed(d, amount, Some(&d.agent))
}
