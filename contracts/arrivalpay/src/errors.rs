use soroban_sdk::contracterror;

/// The codes start above 100 because the token contract uses low codes, and a failed transfer
/// must not look like an error of this contract.
#[contracterror]
#[derive(Clone, Copy, Debug, Eq, PartialEq)]
#[repr(u32)]
pub enum Error {
    /// The application number, its salt or its list proof does not match.
    InvalidProof = 111,
}
