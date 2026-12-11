// rust/kani_harnesses/ramanujan_hecke_harness.rs
//! Formal verification harnesses for Ramanujan Hecke and Deligne invariants (ADR-0179).

#[allow(unused_imports)]
use crate::ramanujan_hecke::{
    check_deligne_bound, check_hecke_recurrence, compute_dimension, deserialize_word,
    serialize_word, IRWord, PrimeBlock,
};

#[cfg(kani)]
#[kani::proof]
#[kani::unwind(5)]
pub fn verify_hecke_recurrence_soundness() {
    let prime_choice: u8 = kani::any();
    // Representative primes: 2, 3, 5
    let prime: u32 = match prime_choice % 3 {
        0 => 2,
        1 => 3,
        _ => 5,
    };

    let a1: i64 = kani::any();
    kani::assume(a1 >= -500 && a1 <= 500);

    let p11 = (prime as i128).pow(11);
    let a1_128 = a1 as i128;
    let expected_a2_128 = a1_128 * a1_128 - p11; // a_2 = a_1^2 - p^11 * 1

    kani::assume(expected_a2_128 >= (i64::MIN as i128) && expected_a2_128 <= (i64::MAX as i128));
    let a2 = expected_a2_128 as i64;

    let valid_block = PrimeBlock {
        prime,
        r_max: 2,
        coeffs: vec![1, a1, a2],
    };

    // Valid recurrence step must be accepted
    assert!(check_hecke_recurrence(&valid_block));

    // Perturbation must be rejected
    let delta: i64 = kani::any();
    kani::assume(delta != 0 && delta >= -10 && delta <= 10);
    if let Some(perturbed_a2) = a2.checked_add(delta) {
        let bad_block = PrimeBlock {
            prime,
            r_max: 2,
            coeffs: vec![1, a1, perturbed_a2],
        };
        assert!(!check_hecke_recurrence(&bad_block));
    }
}

#[cfg(kani)]
#[kani::proof]
#[kani::unwind(6)]
pub fn verify_deligne_bound_soundness() {
    let prime_choice: u8 = kani::any();
    let prime: u32 = match prime_choice % 3 {
        0 => 2,
        1 => 3,
        _ => 5,
    };

    let a1: i64 = kani::any();
    kani::assume(a1 >= -5000 && a1 <= 5000);

    let block = PrimeBlock {
        prime,
        r_max: 1,
        coeffs: vec![1, a1],
    };

    let bound = 4i128 * (prime as i128).pow(11);
    let lhs = (a1 as i128).pow(2);

    let passes = check_deligne_bound(&block);
    if lhs <= bound {
        assert!(passes);
    } else {
        assert!(!passes);
    }
}

#[cfg(kani)]
#[kani::proof]
#[kani::unwind(4)]
pub fn verify_dimension_computation() {
    let prime_choice: u8 = kani::any();
    let prime: u32 = match prime_choice % 2 {
        0 => 2,
        _ => 3,
    };
    let r_max: u32 = kani::any();
    kani::assume(r_max >= 1 && r_max <= 3);

    let word = IRWord {
        blocks: vec![PrimeBlock {
            prime,
            r_max,
            coeffs: vec![1, -24],
        }],
    };

    let dim = compute_dimension(&word);
    assert!(dim >= 2 && dim <= 27);
}

#[cfg(kani)]
#[kani::proof]
#[kani::unwind(4)]
pub fn verify_serialization_roundtrip() {
    let prime_choice: u8 = kani::any();
    let prime: u32 = match prime_choice % 2 {
        0 => 2,
        _ => 3,
    };

    let c1: i64 = kani::any();
    kani::assume(c1 >= -100 && c1 <= 100);

    let word = IRWord {
        blocks: vec![PrimeBlock {
            prime,
            r_max: 1,
            coeffs: vec![1, c1],
        }],
    };

    let bytes = serialize_word(&word);
    let decoded = match deserialize_word(&bytes) {
        Ok(w) => w,
        Err(_) => panic!("deserialization failed"),
    };

    assert_eq!(decoded.blocks.len(), 1);
    assert_eq!(decoded.blocks[0].prime, prime);
    assert_eq!(decoded.blocks[0].r_max, 1);
    assert_eq!(decoded.blocks[0].coeffs.len(), 2);
    assert_eq!(decoded.blocks[0].coeffs[0], 1);
    assert_eq!(decoded.blocks[0].coeffs[1], c1);
}
