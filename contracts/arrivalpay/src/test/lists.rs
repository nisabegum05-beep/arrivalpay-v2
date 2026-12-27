use soroban_sdk::testutils::storage::{Instance as _, Persistent as _};
use soroban_sdk::testutils::{Address as _, Events as _, Ledger as _};
use soroban_sdk::{Address, Bytes, BytesN, Event as _, Vec};

use super::confirmations::{confirm, confirm_signed, confirmations, Published};
use super::setup::{deploy, merkle_proof, source_id, standard_config};
use super::vectors::{bytes32, other, vectors};
use crate::errors::Error;
use crate::events::ListConfirmed;
use crate::storage::DataKey;
use crate::types::{VisaList, VisaResult};

#[test]
fn a_confirmed_list_is_stored_under_its_id() {
    let d = deploy();
    let (list, _) = Published::first(&d);
    let expected = bytes32(&d.env, &vectors()["lists"][0]["listId"]);
    assert_eq!(confirm(&d, &d.checkers[1], &list), Ok(expected.clone()));
    assert_eq!(
        d.contract.get_list(&expected),
        VisaList {
            source: list.source,
            file_sha256: list.file,
            root: list.root,
            start: list.start,
            end: list.end,
            confirmations: 0b010,
        }
    );
}

#[test]
fn an_unknown_list_is_not_found() {
    let d = deploy();
    let id = BytesN::from_array(&d.env, &[1; 32]);
    assert_eq!(d.contract.try_get_list(&id), Err(Ok(Error::NotFound)));
}

#[test]
fn a_list_counts_after_two_different_checkers() {
    let d = deploy();
    let (list, content) = Published::first(&d);
    let (row, proof) = (&content.rows[0], merkle_proof(&d.env, &content.leaves, 0));
    let id = list.id(&d);
    let check = || d.contract.try_check_row(&id, &row.num, &row.result, &proof);
    let not_confirmed = Err(Ok(Error::ListNotConfirmed));

    assert_eq!(check(), not_confirmed);
    confirm(&d, &d.checkers[0], &list).unwrap();
    assert_eq!(check(), not_confirmed);
    assert_eq!(confirm(&d, &d.checkers[0], &list), Ok(id.clone()));
    assert_eq!(confirmations(&d, &list), 0b001);
    assert_eq!(check(), not_confirmed);

    confirm(&d, &d.checkers[2], &list).unwrap();
    assert_eq!(confirmations(&d, &list), 0b101);
    assert_eq!(check(), Ok(Ok(true)));
    confirm(&d, &d.checkers[1], &list).unwrap();
    assert_eq!(confirmations(&d, &list), 0b111);
    assert_eq!(check(), Ok(Ok(true)));
}

#[test]
fn a_stranger_cannot_confirm_even_with_a_signature() {
    let d = deploy();
    let (list, _) = Published::first(&d);
    for stranger in [&Address::generate(&d.env), &d.agent] {
        assert_eq!(confirm(&d, stranger, &list), Err(Some(Error::NotChecker)));
    }
    assert_eq!(
        confirm_signed(&d, &d.contract.address, &list, None),
        Err(Some(Error::NotChecker))
    );
    assert_eq!(
        d.contract.try_get_list(&list.id(&d)),
        Err(Ok(Error::NotFound))
    );
}

#[test]
fn a_checker_address_without_its_signature_changes_nothing() {
    let d = deploy();
    let (list, _) = Published::first(&d);
    let [first, second, third] = &d.checkers;
    confirm(&d, first, &list).unwrap();

    let mut other_root = list.clone();
    other_root.root = BytesN::from_array(&d.env, &[9; 32]);
    let stranger = Address::generate(&d.env);
    let signatures = [
        ("no signature", None),
        ("another checker", Some((third, &list))),
        ("the checker who already confirmed", Some((first, &list))),
        ("a stranger", Some((&stranger, &list))),
        ("signed for another list", Some((second, &other_root))),
    ];
    for (case, signature) in signatures {
        let result = confirm_signed(&d, second, &list, signature);
        assert_eq!(result, Err(None), "{case}");
        assert_eq!(confirmations(&d, &list), 0b001, "{case}");
    }

    // Only the signature was missing: the same call passes with it.
    confirm(&d, second, &list).unwrap();
    assert_eq!(confirmations(&d, &list), 0b011);
}

#[test]
fn a_reversed_long_or_future_period_is_invalid() {
    let d = deploy();
    let (list, _) = Published::first(&d);
    let checker = &d.checkers[0];
    let with = |start, end| {
        let list = Published {
            start,
            end,
            ..list.clone()
        };
        confirm(&d, checker, &list).map(|_| ())
    };
    let invalid = Err(Some(Error::InvalidList));
    let longest = standard_config().max_list_period;
    let end = list.end;

    assert_eq!(with(end, end), invalid);
    assert_eq!(with(end, end - 1), invalid);
    assert_eq!(with(end - 1, end), Ok(()));
    assert_eq!(with(end - longest - 1, end), invalid);
    assert_eq!(with(end - longest, end), Ok(()));
    // `end` is exactly one day ahead here, the furthest that is allowed.
    assert_eq!(with(end - 1, end + 1), invalid);
    assert_eq!(with(0, u64::MAX), invalid);
}

#[test]
fn confirmations_for_another_period_source_or_file_do_not_add_up() {
    let d = deploy();
    let (list, _) = Published::first(&d);
    let mut others = [list.clone(), list.clone(), list.clone(), list.clone()];
    others[0].start += 1;
    others[1].end -= 1;
    others[2].source = source_id(&d.env, "test-cz");
    others[3].file = BytesN::from_array(&d.env, &[9; 32]);

    confirm(&d, &d.checkers[0], &list).unwrap();
    for other in others {
        confirm(&d, &d.checkers[1], &other).unwrap();
        assert_eq!(confirmations(&d, &other), 0b010);
        assert_eq!(confirmations(&d, &list), 0b001);
    }
}

#[test]
fn check_row_accepts_a_real_row_and_rejects_a_changed_one() {
    let d = deploy();
    let (list, content) = Published::first(&d);
    confirm(&d, &d.checkers[0], &list).unwrap();
    confirm(&d, &d.checkers[1], &list).unwrap();
    let id = list.id(&d);

    for (index, row) in content.rows.iter().enumerate() {
        let proof = merkle_proof(&d.env, &content.leaves, index);
        assert!(d.contract.check_row(&id, &row.num, &row.result, &proof));
        assert!(!d
            .contract
            .check_row(&id, &row.num, &other(row.result), &proof));
        let mut changed = row.num.clone();
        changed.set(0, b'9');
        assert!(!d.contract.check_row(&id, &changed, &row.result, &proof));
    }

    let no_number = Bytes::new(&d.env);
    assert_eq!(
        d.contract
            .try_check_row(&id, &no_number, &VisaResult::Refused, &Vec::new(&d.env)),
        Err(Ok(Error::InvalidProof))
    );
}

#[test]
fn the_event_names_the_list_and_a_repeated_confirmation_has_none() {
    let d = deploy();
    let (list, _) = Published::first(&d);
    let id = confirm(&d, &d.checkers[2], &list).unwrap();
    let event = ListConfirmed {
        list_id: id,
        source: list.source.clone(),
        checker: d.checkers[2].clone(),
        confirmations: 0b100,
    };
    assert_eq!(
        d.env.events().all(),
        std::vec![event.to_xdr(&d.env, &d.contract.address)]
    );
    confirm(&d, &d.checkers[2], &list).unwrap();
    assert!(d.env.events().all().events().is_empty());
}

#[test]
fn every_confirmation_extends_the_storage_to_the_maximum() {
    let d = deploy();
    let (list, _) = Published::first(&d);
    let ttls = || {
        d.env.as_contract(&d.contract.address, || {
            let key = DataKey::List(list.id(&d));
            let storage = d.env.storage();
            (
                storage.instance().get_ttl(),
                storage.persistent().get_ttl(&key),
                storage.max_ttl(),
            )
        })
    };
    let assert_full = || {
        let (instance, record, max) = ttls();
        assert_eq!((instance, record), (max, max));
    };

    confirm(&d, &d.checkers[0], &list).unwrap();
    assert_full();
    d.env
        .ledger()
        .with_mut(|ledger| ledger.sequence_number += 1_000);
    let (instance, record, max) = ttls();
    assert_eq!((instance, record), (max - 1_000, max - 1_000));
    confirm(&d, &d.checkers[0], &list).unwrap();
    assert_full();
}
