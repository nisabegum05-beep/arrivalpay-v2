//! `test-vectors/byte-format.json` is also read by the TypeScript tests, so both languages must
//! give the same bytes.

use std::vec::Vec as StdVec;

use serde_json::Value;
use soroban_sdk::{Bytes, BytesN, Env};

use crate::hashing;
use crate::types::VisaResult;

const VECTORS: &str = include_str!("../../../../test-vectors/byte-format.json");

pub struct Row {
    pub num: Bytes,
    pub result: VisaResult,
}

pub struct List {
    pub json: Value,
    pub source: BytesN<32>,
    pub root: BytesN<32>,
    pub rows: StdVec<Row>,
    pub leaves: StdVec<BytesN<32>>,
}

pub fn vectors() -> Value {
    serde_json::from_str(VECTORS).unwrap()
}

pub fn text(value: &Value) -> &str {
    value.as_str().unwrap()
}

pub fn bytes32(env: &Env, value: &Value) -> BytesN<32> {
    let hex = text(value);
    assert_eq!(hex.len(), 64);
    let bytes = core::array::from_fn(|i| u8::from_str_radix(&hex[i * 2..i * 2 + 2], 16).unwrap());
    BytesN::from_array(env, &bytes)
}

pub fn number(env: &Env, value: &Value) -> Bytes {
    Bytes::from_slice(env, text(value).as_bytes())
}

pub fn result(value: &Value) -> VisaResult {
    match text(value) {
        "Approved" => VisaResult::Approved,
        "Refused" => VisaResult::Refused,
        _ => panic!("unknown result in the vector file"),
    }
}

pub fn other(result: VisaResult) -> VisaResult {
    match result {
        VisaResult::Approved => VisaResult::Refused,
        VisaResult::Refused => VisaResult::Approved,
    }
}

pub fn lists(env: &Env) -> StdVec<List> {
    let lists = vectors()["lists"].as_array().unwrap().clone();
    assert_eq!(lists.len(), 2);
    let read = |json: Value| {
        let source = bytes32(env, &json["source"]);
        let rows: StdVec<Row> = json["rows"]
            .as_array()
            .unwrap()
            .iter()
            .map(|row| Row {
                num: number(env, &row["number"]),
                result: result(&row["result"]),
            })
            .collect();
        let leaves = rows
            .iter()
            .map(|row| hashing::leaf(env, &source, &row.num, row.result).unwrap())
            .collect();
        List {
            root: bytes32(env, &json["root"]),
            source,
            rows,
            leaves,
            json,
        }
    };
    lists.into_iter().map(read).collect()
}
