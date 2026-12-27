//! Confirming a made-up list.

use soroban_sdk::testutils::Ledger as _;
use soroban_sdk::{Address, BytesN, IntoVal};

use super::setup::Deployment;
use super::signing::{call_signed, Outcome};
use super::vectors::{bytes32, lists, vectors, List};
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

/// Calls as `checker` with the signature of `signer` over the list in `signed`.
pub fn confirm_signed(
    d: &Deployment,
    checker: &Address,
    list: &Published,
    signer: Option<(&Address, &Published)>,
) -> Outcome<BytesN<32>> {
    let signature = signer.map(|(address, l)| {
        let signed = (checker, &l.source, &l.file, &l.root, l.start, l.end);
        (address, signed.into_val(&d.env))
    });
    call_signed(d, "confirm_list", signature, |contract| {
        contract.try_confirm_list(
            checker,
            &list.source,
            &list.file,
            &list.root,
            &list.start,
            &list.end,
        )
    })
}

pub fn confirm(d: &Deployment, checker: &Address, list: &Published) -> Outcome<BytesN<32>> {
    confirm_signed(d, checker, list, Some((checker, list)))
}

pub fn confirmations(d: &Deployment, list: &Published) -> u32 {
    d.contract.get_list(&list.id(d)).confirmations
}
