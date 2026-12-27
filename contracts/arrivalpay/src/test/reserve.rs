use super::money::{mint, transfer};
use super::setup::deploy;

#[test]
fn the_reserve_is_what_the_agent_transferred_to_the_contract() {
    let d = deploy();
    assert_eq!(d.contract.get_reserve(), 0);
    mint(&d, &d.agent, 100);
    assert_eq!(d.contract.get_reserve(), 0);
    transfer(&d, &d.agent, &d.contract.address, 60);
    assert_eq!(d.contract.get_reserve(), 60);
}
