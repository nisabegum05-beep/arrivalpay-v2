mod hashing;
mod setup;

use soroban_sdk::Env;

use crate::ArrivalPay;

#[test]
fn contract_can_be_registered() {
    let env = Env::default();
    let first = env.register(ArrivalPay, ());
    let second = env.register(ArrivalPay, ());
    assert_ne!(first, second);
}
