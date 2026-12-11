use sqd::{distance_to_boundary, is_unstable, LAMBDA_GUARD, SCALE};

#[test]
fn differential_fuzz_boundary_consistency() {
    let mut state: u64 = 123456789;
    let mut next_rand = |max: i64| -> i64 {
        state = state.wrapping_mul(6364136223846793005).wrapping_add(1);
        (state % (max as u64)) as i64
    };

    let iterations = 1_000_000;
    let mut unstable_count = 0;

    for _ in 0..iterations {
        let x_k = next_rand(4_000_000) - 2_000_000;
        let se_k = next_rand(3161);

        let rust_unstable = is_unstable(x_k, se_k);

        let d_k = distance_to_boundary(x_k);
        let guard_band = (LAMBDA_GUARD * se_k) / SCALE;
        // NOTE: `lean_expected` is the Rust formula recomputed inline; no
        // Lean executes in this test (lean/SQD.lean proofs are `sorry`).
        // This is a Rust formula-consistency fuzz, not a Lean differential:
        // Lean<->Rust correspondence for sqd is unestablished.
        let lean_expected = d_k < guard_band;

        assert_eq!(
            rust_unstable, lean_expected,
            "Divergence at x_k={}, se_k={}: rust={}, expected={}",
            x_k, se_k, rust_unstable, lean_expected
        );

        if rust_unstable {
            unstable_count += 1;
        }
    }

    println!("Fuzzed {} iterations. Flagged {} as unstable.", iterations, unstable_count);

    assert!(unstable_count > 0, "Fuzzer failed to find any unstable states.");
    assert!(unstable_count < iterations, "Fuzzer flagged everything as unstable.");
}
