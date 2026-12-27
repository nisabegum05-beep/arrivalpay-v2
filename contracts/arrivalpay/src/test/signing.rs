//! One exact signature at a time. No test may use `mock_all_auths`: it signs whatever the
//! contract asks for, so it hides a wrong permission.

use soroban_sdk::testutils::{MockAuth, MockAuthInvoke};
use soroban_sdk::{Address, ConversionError, InvokeError, Val, Vec};

use super::setup::Deployment;
use crate::errors::Error;
use crate::ArrivalPayClient;

/// `Err(None)` means the network refused the call, as it does without the right signature.
pub type Outcome<T> = Result<T, Option<Error>>;
/// Who signed, and the arguments that the signature covers.
pub type Signature<'a> = Option<(&'a Address, Vec<Val>)>;

type Raw<T> = Result<Result<T, ConversionError>, Result<Error, InvokeError>>;

pub fn call_signed<T>(
    d: &Deployment,
    function: &str,
    signature: Signature,
    call: impl FnOnce(&ArrivalPayClient) -> Raw<T>,
) -> Outcome<T> {
    let result = match signature {
        None => call(&d.contract.mock_auths(&[])),
        Some((address, args)) => {
            let invoke = MockAuthInvoke {
                contract: &d.contract.address,
                fn_name: function,
                args,
                sub_invokes: &[],
            };
            let auth = MockAuth {
                address,
                invoke: &invoke,
            };
            call(&d.contract.mock_auths(&[auth]))
        }
    };
    match result {
        Ok(value) => Ok(value.unwrap()),
        Err(error) => Err(error.ok()),
    }
}
