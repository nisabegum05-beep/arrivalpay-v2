//! Confirming a made-up list with one exact signature at a time. No test may use
//! `mock_all_auths`: it signs whatever the contract asks for, so it hides a wrong permission.

use soroban_sdk::testutils::{Ledger as _, MockAuth, MockAuthInvoke};
use soroban_sdk::{Address, BytesN, IntoVal};

use super::setup::Deployment;
use super::vectors::{bytes32, lists, vectors, List};
use crate::errors::Error;
use crate::hashing;

const DAY: u64 = 86_400;

/// The arguments of `confirm_list` after the checker.
#[derive(Clone)]
pub struct Published {
    pub source: BytesN<32>,
    pub file: BytesN<32>,
    pub root: BytesN<32>,
    pub start: u64,
    pub end: u64,
}

impl Published {
    /// The list of the shared vectors, on the first second at which it can be confirmed.
    pub fn first(d: &Deployment) -> (Self, List) {
        let (json, list) = (vectors(), lists(&d.env).remove(0));
        let published = Self {
            source: list.source.clone(),
            file: bytes32(&d.env, &json["fileSha256"]),
            root: list.root.clone(),
            start: json["start"].as_u64().unwrap(),
            end: json["end"].as_u64().unwrap(),
        };
        d.env.ledger().set_timestamp(published.end - DAY);
        (published, list)
    }

    pub fn id(&self, d: &Deployment) -> BytesN<32> {
        hashing::list_id(
            &d.env,
            &self.source,
            &self.file,
            &self.root,
            self.start,
            self.end,
        )
    }
}

/// Calls as `checker` with the signature of `signer` over the arguments in `signed`.
/// `Err(None)` means the network refused the call, as it does without the right signature.
pub fn confirm_signed(
    d: &Deployment,
    checker: &Address,
    list: &Published,
    signer: Option<(&Address, &Published)>,
) -> Result<BytesN<32>, Option<Error>> {
    let args =
        |l: &Published| (checker, &l.source, &l.file, &l.root, l.start, l.end).into_val(&d.env);
    let invoke = signer.map(|(address, signed)| {
        let invoke = MockAuthInvoke {
            contract: &d.contract.address,
            fn_name: "confirm_list",
            args: args(signed),
            sub_invokes: &[],
        };
        (address, invoke)
    });
    let auths: std::vec::Vec<MockAuth> = invoke
        .iter()
        .map(|(address, invoke)| MockAuth { address, invoke })
        .collect();
    let call = d.contract.mock_auths(&auths).try_confirm_list(
        checker,
        &list.source,
        &list.file,
        &list.root,
        &list.start,
        &list.end,
    );
    match call {
        Ok(id) => Ok(id.unwrap()),
        Err(error) => Err(error.ok()),
    }
}

pub fn confirm(
    d: &Deployment,
    checker: &Address,
    list: &Published,
) -> Result<BytesN<32>, Option<Error>> {
    confirm_signed(d, checker, list, Some((checker, list)))
}

pub fn confirmations(d: &Deployment, list: &Published) -> u32 {
    d.contract.get_list(&list.id(d)).confirmations
}
