//! `test-vectors/byte-format.json` is also read by the TypeScript tests, so both languages must
//! give the same bytes.

use std::vec::Vec as StdVec;

use serde_json::Value;
use soroban_sdk::{Bytes, BytesN, Env, Vec};

use super::setup::{merkle_proof, merkle_root, source_id};
use crate::errors::Error;
use crate::hashing::{self, is_row_in_list};
use crate::types::VisaResult;

const VECTORS: &str = include_str!("../../../../test-vectors/byte-format.json");

struct Row {
    num: Bytes,
    result: VisaResult,
}

struct List {
    json: Value,
    source: BytesN<32>,
    root: BytesN<32>,
    rows: StdVec<Row>,
    leaves: StdVec<BytesN<32>>,
}

fn vectors() -> Value {
    serde_json::from_str(VECTORS).unwrap()
}

fn text(value: &Value) -> &str {
    value.as_str().unwrap()
}

fn bytes32(env: &Env, value: &Value) -> BytesN<32> {
    let hex = text(value);
    assert_eq!(hex.len(), 64);
    let bytes = core::array::from_fn(|i| u8::from_str_radix(&hex[i * 2..i * 2 + 2], 16).unwrap());
    BytesN::from_array(env, &bytes)
}

fn number(env: &Env, value: &Value) -> Bytes {
    Bytes::from_slice(env, text(value).as_bytes())
}

fn result(value: &Value) -> VisaResult {
    match text(value) {
        "Approved" => VisaResult::Approved,
        "Refused" => VisaResult::Refused,
        _ => panic!("unknown result in the vector file"),
    }
}

fn other(result: VisaResult) -> VisaResult {
    match result {
        VisaResult::Approved => VisaResult::Refused,
        VisaResult::Refused => VisaResult::Approved,
    }
}

fn lists(env: &Env) -> StdVec<List> {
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

#[test]
fn source_code_and_leaf_match_the_shared_vectors() {
    let env = Env::default();
    let salt = bytes32(&env, &vectors()["salt"]);
    for list in lists(&env) {
        let (code, leaf) = (&list.json["code"], &list.json["leaf"]);
        assert_eq!(source_id(&env, text(&list.json["id"])), list.source);
        assert_eq!(
            hashing::code(&env, &list.source, &number(&env, &code["number"]), &salt),
            Ok(bytes32(&env, &code["value"]))
        );
        assert_eq!(
            hashing::leaf(
                &env,
                &list.source,
                &number(&env, &leaf["number"]),
                result(&leaf["result"])
            ),
            Ok(bytes32(&env, &leaf["value"]))
        );
    }
}

#[test]
fn root_and_proofs_match_the_shared_vectors() {
    let env = Env::default();
    for list in lists(&env) {
        assert_eq!(merkle_root(&list.leaves), list.root);
        let proofs = list.json["proofs"].as_array().unwrap();
        assert_eq!(proofs.len(), 2);
        for entry in proofs {
            let num = number(&env, &entry["number"]);
            let index = list.rows.iter().position(|row| row.num == num).unwrap();
            let mut expected = Vec::new(&env);
            for hash in entry["proof"].as_array().unwrap() {
                expected.push_back(bytes32(&env, hash));
            }
            assert_eq!(merkle_proof(&env, &list.leaves, index), expected);
        }
    }
}

#[test]
fn list_id_matches_the_shared_vectors_and_covers_the_period() {
    let env = Env::default();
    let vectors = vectors();
    let file = bytes32(&env, &vectors["fileSha256"]);
    let file_text = Bytes::from_slice(&env, text(&vectors["fileText"]).as_bytes());
    assert_eq!(env.crypto().sha256(&file_text).to_bytes(), file);

    let start = vectors["start"].as_u64().unwrap();
    let end = vectors["end"].as_u64().unwrap();
    for list in lists(&env) {
        let expected = bytes32(&env, &list.json["listId"]);
        let id = |start, end| hashing::list_id(&env, &list.source, &file, &list.root, start, end);
        assert_eq!(id(start, end), expected);
        assert_ne!(id(start + 1, end), expected);
        assert_ne!(id(start, end + 1), expected);
    }
}

#[test]
fn every_row_is_accepted_only_with_its_own_result() {
    let env = Env::default();
    for list in lists(&env) {
        for (index, row) in list.rows.iter().enumerate() {
            let proof = merkle_proof(&env, &list.leaves, index);
            let check =
                |result| is_row_in_list(&env, &list.source, &list.root, &row.num, result, &proof);
            assert_eq!(check(row.result), Ok(true));
            assert_eq!(check(other(row.result)), Ok(false));
        }
    }
}

#[test]
fn a_changed_number_office_or_proof_is_rejected() {
    let env = Env::default();
    for list in lists(&env) {
        let Row { num, result } = &list.rows[1];
        let proof = merkle_proof(&env, &list.leaves, 1);
        let check = |source: &BytesN<32>, num: &Bytes, proof: &Vec<BytesN<32>>| {
            is_row_in_list(&env, source, &list.root, num, *result, proof).unwrap()
        };
        assert!(check(&list.source, num, &proof));

        let mut changed_num = num.clone();
        changed_num.set(num.len() - 1, b'3');
        assert!(!check(&list.source, &changed_num, &proof));
        assert!(!check(&source_id(&env, "other"), num, &proof));

        let mut changed_proof = proof.clone();
        changed_proof.set(0, BytesN::from_array(&env, &[0; 32]));
        assert!(!check(&list.source, num, &changed_proof));
        assert!(!check(&list.source, num, &proof.slice(1..)));
        let mut long_proof = proof.clone();
        long_proof.push_back(list.root.clone());
        assert!(!check(&list.source, num, &long_proof));
    }
}

#[test]
fn an_inner_node_is_not_accepted_as_a_row() {
    let env = Env::default();
    for list in lists(&env) {
        let proof = merkle_proof(&env, &list.leaves, 1);
        let inner = hashing::node(&env, &list.leaves[1], &proof.get_unchecked(0));
        let rest = proof.slice(1..);
        // The shorter proof does lead from the inner node to the root, so only hashing the row
        // itself keeps the node out.
        let mut top = inner.clone();
        for sibling in rest.iter() {
            top = hashing::node(&env, &top, &sibling);
        }
        assert_eq!(top, list.root);

        let num = Bytes::from(inner);
        for result in [VisaResult::Approved, VisaResult::Refused] {
            assert_eq!(
                is_row_in_list(&env, &list.source, &list.root, &num, result, &rest),
                Ok(false)
            );
        }
    }
}

#[test]
fn a_number_must_have_1_to_32_bytes() {
    let env = Env::default();
    let source = source_id(&env, "test-ie");
    let salt = BytesN::from_array(&env, &[7; 32]);
    for (length, valid) in [(0, false), (1, true), (32, true), (33, false), (288, false)] {
        let num = Bytes::from_slice(&env, &std::vec![b'7'; length]);
        let code = hashing::code(&env, &source, &num, &salt);
        let leaf = hashing::leaf(&env, &source, &num, VisaResult::Refused);
        assert_eq!(code.is_ok(), valid);
        assert_eq!(leaf.is_ok(), valid);
        if !valid {
            assert_eq!(code, Err(Error::InvalidProof));
            assert_eq!(leaf, Err(Error::InvalidProof));
        }
    }
}
