//! Integration tests for SL5 PWEH Cryptographic Hash Chaining (ADR-0175).
//!
//! Asserts:
//! 1. Valid cryptographic hash chaining across monotonic sequence transitions.
//! 2. Tamper rejection on mutated payload, prime weight, operation tag, or previous hash.
//! 3. Fail-closed abort on non-monotonic sequence index (repeated, decreasing, or skipped).

use pirtm_lawfulness::pweh::{is_prime, PwehChain, PwehError, PwehRecord};

#[test]
fn test_pweh_valid_chain_monotonic_progression() {
    let mut chain = PwehChain::from_genesis_seed(b"genesis_state_prime_lawfulness_0175");
    let primes = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29];

    for (i, &p) in primes.iter().enumerate() {
        let tag = format!("OP_STATE_TRANSITION_{i}");
        let payload = format!("payload_transition_data_step_{i}").into_bytes();
        let rec = chain
            .append(p, tag, payload)
            .expect("Valid state transition must append");
        assert_eq!(rec.sequence_index, i as u64);
        assert_eq!(rec.prime_weight, p);
    }

    assert_eq!(chain.len(), 10);
    assert_eq!(chain.expected_sequence_index(), 10);

    // Verify chain end-to-end
    let verified_head = PwehChain::verify_chain(chain.records(), chain.genesis_hash())
        .expect("Complete valid chain must verify");
    assert_eq!(verified_head, chain.head_hash());
}

#[test]
fn test_pweh_non_monotonic_sequence_index_abort_repeated() {
    let mut chain = PwehChain::from_genesis_seed(b"seed_monotonicity_test");
    chain.append(2, "OP_0".into(), b"payload0".to_vec()).unwrap();
    chain.append(3, "OP_1".into(), b"payload1".to_vec()).unwrap();

    // Try to append record with sequence index 1 (repeated, expected is 2)
    let bad_record = PwehRecord::new(
        1, // Non-monotonic: repeated index
        5,
        "OP_BAD".into(),
        b"payload_repeated".to_vec(),
        chain.head_hash(),
    )
    .unwrap();

    let err = chain.append_record(bad_record).unwrap_err();
    match err {
        PwehError::NonMonotonicSequenceIndex { expected, actual } => {
            assert_eq!(expected, 2);
            assert_eq!(actual, 1);
        }
        other => panic!("Expected NonMonotonicSequenceIndex, got {other:?}"),
    }
}

#[test]
fn test_pweh_non_monotonic_sequence_index_abort_decreasing() {
    let mut chain = PwehChain::from_genesis_seed(b"seed_decreasing_test");
    chain.append(2, "OP_0".into(), b"data0".to_vec()).unwrap();
    chain.append(3, "OP_1".into(), b"data1".to_vec()).unwrap();
    chain.append(5, "OP_2".into(), b"data2".to_vec()).unwrap();

    // Try to append record with sequence index 0 (decreasing, expected is 3)
    let bad_record = PwehRecord::new(
        0, // Non-monotonic: decreasing index
        7,
        "OP_RETROGRADE".into(),
        b"retrograde_data".to_vec(),
        chain.head_hash(),
    )
    .unwrap();

    let err = chain.append_record(bad_record).unwrap_err();
    match err {
        PwehError::NonMonotonicSequenceIndex { expected, actual } => {
            assert_eq!(expected, 3);
            assert_eq!(actual, 0);
        }
        other => panic!("Expected NonMonotonicSequenceIndex, got {other:?}"),
    }
}

#[test]
fn test_pweh_non_monotonic_sequence_index_abort_skipped() {
    let mut chain = PwehChain::from_genesis_seed(b"seed_skipped_test");
    chain.append(2, "OP_0".into(), b"data0".to_vec()).unwrap();

    // Try to append record with sequence index 2 (skipped 1, expected is 1)
    let bad_record = PwehRecord::new(
        2, // Non-monotonic: gap/skipped index
        3,
        "OP_GAP".into(),
        b"skipped_data".to_vec(),
        chain.head_hash(),
    )
    .unwrap();

    let err = chain.append_record(bad_record).unwrap_err();
    match err {
        PwehError::NonMonotonicSequenceIndex { expected, actual } => {
            assert_eq!(expected, 1);
            assert_eq!(actual, 2);
        }
        other => panic!("Expected NonMonotonicSequenceIndex, got {other:?}"),
    }
}

#[test]
fn test_pweh_tamper_rejection_payload_mutation() {
    let mut chain = PwehChain::from_genesis_seed(b"seed_tamper_payload");
    chain.append(2, "OP_0".into(), b"clean_data_0".to_vec()).unwrap();
    chain.append(3, "OP_1".into(), b"clean_data_1".to_vec()).unwrap();
    chain.append(5, "OP_2".into(), b"clean_data_2".to_vec()).unwrap();

    let mut records = chain.records().to_vec();
    // Tamper with payload in record 1
    records[1].payload[0] ^= 0xff;

    let err = PwehChain::verify_chain(&records, chain.genesis_hash()).unwrap_err();
    match err {
        PwehError::TamperDetected { .. } => {}
        other => panic!("Expected TamperDetected, got {other:?}"),
    }
}

#[test]
fn test_pweh_tamper_rejection_prime_weight_mutation() {
    let mut chain = PwehChain::from_genesis_seed(b"seed_tamper_prime");
    chain.append(2, "OP_0".into(), b"clean_0".to_vec()).unwrap();
    chain.append(11, "OP_1".into(), b"clean_1".to_vec()).unwrap();

    let mut records = chain.records().to_vec();
    // Tamper: substitute prime 11 with prime 13 without re-hashing
    records[1].prime_weight = 13;

    let err = PwehChain::verify_chain(&records, chain.genesis_hash()).unwrap_err();
    match err {
        PwehError::TamperDetected { .. } => {}
        other => panic!("Expected TamperDetected, got {other:?}"),
    }
}

#[test]
fn test_pweh_tamper_rejection_composite_prime_weight() {
    let mut chain = PwehChain::from_genesis_seed(b"seed_composite");
    // Attempt to create a record with composite number 15
    assert!(!is_prime(15));
    let err = chain
        .append(15, "OP_COMPOSITE".into(), b"data".to_vec())
        .unwrap_err();

    match err {
        PwehError::InvalidPrimeWeight(p) => assert_eq!(p, 15),
        other => panic!("Expected InvalidPrimeWeight, got {other:?}"),
    }
}

#[test]
fn test_pweh_tamper_rejection_hash_discontinuity() {
    let mut chain = PwehChain::from_genesis_seed(b"seed_discontinuity");
    chain.append(2, "OP_0".into(), b"data_0".to_vec()).unwrap();

    // Construct a record with arbitrary corrupted prev_hash
    let corrupted_prev = [0x55u8; 32];
    let bad_record = PwehRecord::new(
        1,
        3,
        "OP_DISCONTINUOUS".into(),
        b"data_1".to_vec(),
        corrupted_prev,
    )
    .unwrap();

    let err = chain.append_record(bad_record).unwrap_err();
    match err {
        PwehError::HashDiscontinuity { expected, actual } => {
            assert_eq!(expected, chain.head_hash());
            assert_eq!(actual, corrupted_prev);
        }
        other => panic!("Expected HashDiscontinuity, got {other:?}"),
    }
}

#[test]
fn test_pweh_tamper_rejection_operation_tag_mutation() {
    let mut chain = PwehChain::from_genesis_seed(b"seed_tag_tamper");
    chain.append(2, "OP_AUTH_ALLOW".into(), b"auth_payload".to_vec()).unwrap();

    let mut records = chain.records().to_vec();
    // Tamper: modify operation tag
    records[0].operation_tag = "OP_AUTH_OVERRIDE".into();

    let err = PwehChain::verify_chain(&records, chain.genesis_hash()).unwrap_err();
    match err {
        PwehError::TamperDetected { .. } => {}
        other => panic!("Expected TamperDetected, got {other:?}"),
    }
}
