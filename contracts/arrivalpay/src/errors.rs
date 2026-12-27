use soroban_sdk::contracterror;

/// The codes start above 100 because the token contract uses low codes, and a failed transfer
/// must not look like an error of this contract.
#[contracterror]
#[derive(Clone, Copy, Debug, Eq, PartialEq)]
#[repr(u32)]
pub enum Error {
    /// The school already has a promise under this code.
    AlreadyExists = 101,
    NotFound = 102,
    /// The contract cannot be deployed with these checkers, times or fee.
    InvalidConfig = 103,
    /// The amount, the end of the term or one of the addresses is not allowed.
    InvalidTerms = 104,
    /// The promise does not fit under the limit that the agent set for the school.
    LimitExceeded = 105,
    NotChecker = 106,
    /// The period is reversed, too long or too far in the future.
    InvalidList = 107,
    /// Fewer than two checkers confirmed the list.
    ListNotConfirmed = 108,
    /// The list comes from another visa office than the promise names.
    WrongSource = 109,
    /// The list does not start after the promise was signed.
    OldList = 110,
    /// The application number, its salt or its list proof does not match.
    InvalidProof = 111,
    Expired = 112,
    TooEarly = 113,
    TooLate = 114,
    AlreadySettled = 115,
    AlreadyClosed = 116,
    /// The promise is in a state that does not allow this call.
    WrongState = 117,
    NotEnoughMoney = 118,
    WrongAmount = 119,
    NotAnnounced = 120,
}
