use soroban_sdk::{Address, Bytes, BytesN, Env, Vec};

use crate::errors::Error;
use crate::events::ListConfirmed;
use crate::types::{VisaList, VisaResult};
use crate::{auth, hashing, storage};

const CONFIRMATIONS_NEEDED: u32 = 2;
/// Offices publish a list on its last day, so its period may end up to one day from now.
const MAX_SECONDS_AHEAD: u64 = 86_400;

/// `list` comes without confirmations. The stored ones are kept and this checker's is added.
pub fn confirm(env: &Env, checker: &Address, list: VisaList) -> Result<BytesN<32>, Error> {
    let position = auth::require_checker(env, checker)?;
    check_period(env, &list)?;

    let list_id = hashing::list_id(
        env,
        &list.source,
        &list.file_sha256,
        &list.root,
        list.start,
        list.end,
    );
    let before = storage::read_list(env, &list_id).map_or(0, |stored| stored.confirmations);
    let confirmations = before | 1 << position;
    let source = list.source.clone();
    storage::write_list(
        env,
        &list_id,
        &VisaList {
            confirmations,
            ..list
        },
    );
    if confirmations != before {
        ListConfirmed {
            list_id: list_id.clone(),
            source,
            checker: checker.clone(),
            confirmations,
        }
        .publish(env);
    }
    Ok(list_id)
}

pub fn check_row(
    env: &Env,
    list_id: &BytesN<32>,
    num: &Bytes,
    result: VisaResult,
    proof: &Vec<BytesN<32>>,
) -> Result<bool, Error> {
    let list = read_confirmed(env, list_id)?;
    hashing::is_row_in_list(env, &list.source, &list.root, num, result, proof)
}

/// A list that nobody confirmed is not stored, so it is reported the same way.
pub fn read_confirmed(env: &Env, list_id: &BytesN<32>) -> Result<VisaList, Error> {
    storage::read_list(env, list_id)
        .filter(|list| list.confirmations.count_ones() >= CONFIRMATIONS_NEEDED)
        .ok_or(Error::ListNotConfirmed)
}

fn check_period(env: &Env, list: &VisaList) -> Result<(), Error> {
    let latest_end = env.ledger().timestamp() + MAX_SECONDS_AHEAD;
    let longest = storage::read_setup(env).config.max_list_period;
    if list.start >= list.end || list.end - list.start > longest || list.end > latest_end {
        return Err(Error::InvalidList);
    }
    Ok(())
}
