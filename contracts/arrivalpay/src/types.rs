use soroban_sdk::contracttype;

/// The decision of the visa office. The number is also the byte that goes into a list leaf.
#[contracttype]
#[derive(Clone, Copy, Debug, Eq, PartialEq)]
#[repr(u32)]
pub enum VisaResult {
    Approved = 1,
    Refused = 2,
}
