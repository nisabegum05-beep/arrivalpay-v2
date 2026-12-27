//! `packages/core/src/format/hashing.ts` computes the same bytes, and
//! `test-vectors/byte-format.json` pins both. Each label keeps one kind of hash from being
//! passed off as another.

use soroban_sdk::{Bytes, BytesN, Env, Vec};

use crate::errors::Error;
use crate::types::VisaResult;

const CODE_LABEL: &[u8] = b"arrivalpay/code/v2";
const LEAF_LABEL: &[u8] = b"arrivalpay/leaf/v2";
const NODE_LABEL: &[u8] = b"arrivalpay/node/v2";
const LIST_LABEL: &[u8] = b"arrivalpay/list/v2";

const MAX_NUMBER_BYTES: u32 = 32;

/// The salt hides the number: without it, a short number is easy to find by trying them all.
// `expect` turns into an error once a contract call uses this function, so it cannot stay.
#[cfg_attr(not(test), expect(dead_code, reason = "used when a refusal is proven"))]
pub fn code(
    env: &Env,
    source: &BytesN<32>,
    num: &Bytes,
    salt: &BytesN<32>,
) -> Result<BytesN<32>, Error> {
    let mut data = Bytes::from_slice(env, CODE_LABEL);
    data.append(source.as_ref());
    append_number(&mut data, num)?;
    data.append(salt.as_ref());
    Ok(sha256(env, &data))
}

pub fn leaf(
    env: &Env,
    source: &BytesN<32>,
    num: &Bytes,
    result: VisaResult,
) -> Result<BytesN<32>, Error> {
    let mut data = Bytes::from_slice(env, LEAF_LABEL);
    data.append(source.as_ref());
    append_number(&mut data, num)?;
    data.push_back(result as u8);
    Ok(sha256(env, &data))
}

/// The parent of two nodes. Ordering the pair means a proof needs no left or right marks.
pub fn node(env: &Env, a: &BytesN<32>, b: &BytesN<32>) -> BytesN<32> {
    let (low, high) = if a <= b { (a, b) } else { (b, a) };
    let mut data = Bytes::from_slice(env, NODE_LABEL);
    data.append(low.as_ref());
    data.append(high.as_ref());
    sha256(env, &data)
}

/// The period is part of the id, so confirmations of the same rows for another period never
/// add up.
pub fn list_id(
    env: &Env,
    source: &BytesN<32>,
    file_sha256: &BytesN<32>,
    root: &BytesN<32>,
    start: u64,
    end: u64,
) -> BytesN<32> {
    let mut data = Bytes::from_slice(env, LIST_LABEL);
    data.append(source.as_ref());
    data.append(file_sha256.as_ref());
    data.append(root.as_ref());
    data.extend_from_array(&start.to_be_bytes());
    data.extend_from_array(&end.to_be_bytes());
    sha256(env, &data)
}

/// Takes the row instead of its hash: a shortened proof leads from an inner node to the root.
pub fn is_row_in_list(
    env: &Env,
    source: &BytesN<32>,
    root: &BytesN<32>,
    num: &Bytes,
    result: VisaResult,
    proof: &Vec<BytesN<32>>,
) -> Result<bool, Error> {
    let mut top = leaf(env, source, num, result)?;
    for sibling in proof.iter() {
        top = node(env, &top, &sibling);
    }
    Ok(top == *root)
}

/// The length comes first, so that a number can never run into the field after it.
fn append_number(data: &mut Bytes, num: &Bytes) -> Result<(), Error> {
    let length = num.len();
    if length == 0 || length > MAX_NUMBER_BYTES {
        return Err(Error::InvalidProof);
    }
    data.push_back(length as u8);
    data.append(num);
    Ok(())
}

fn sha256(env: &Env, data: &Bytes) -> BytesN<32> {
    env.crypto().sha256(data).to_bytes()
}
