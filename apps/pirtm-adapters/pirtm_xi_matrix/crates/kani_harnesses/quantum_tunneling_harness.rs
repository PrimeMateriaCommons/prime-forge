// rust/kani_harnesses/quantum_tunneling_harness.rs
//! Formal verification harnesses for Quantum Tunneling, Arithmetic Graph Hamiltonians,
//! and Spectral Third-Moment Hyperplane Separation (ADR-0185..ADR-0187).

#[allow(unused_imports)]
use crate::quantum_tunneling::{
    is_in_separation_set, modular_sum_adjacency, shift_control_labels, trace3_gap,
    verify_difference_preservation, weight_gap, CANONICAL_POTENTIAL, COUPLING_MODULUS_Q,
    PRIME_LABELS,
};

#[cfg(kani)]
#[kani::proof]
#[kani::unwind(6)]
pub fn verify_difference_preservation_soundness() {
    let s: u64 = kani::any();
    kani::assume(s <= 1000);

    let is_preserved = verify_difference_preservation(s).unwrap();
    assert!(
        is_preserved,
        "Shift control l^(s) = p + s*M must preserve all pairwise differences p_j - p_i"
    );
}

#[cfg(kani)]
#[kani::proof]
#[kani::unwind(13)]
pub fn verify_modular_sum_edge_discrimination() {
    let s: u64 = kani::any();
    kani::assume(s >= 1 && s <= 12);

    // Prime graph must contain edge (0, 4) because 2 + 11 = 13 = 0 mod 13
    let prime_adj = modular_sum_adjacency(&PRIME_LABELS, COUPLING_MODULUS_Q).unwrap();
    assert!(
        prime_adj[0][4] && prime_adj[4][0],
        "Prime graph must have edge (0, 4)"
    );

    // Any shift control s in 1..=12 must NOT contain edge (0, 4)
    let ctrl_labels = shift_control_labels(s).unwrap();
    let ctrl_adj = modular_sum_adjacency(&ctrl_labels, COUPLING_MODULUS_Q).unwrap();
    assert!(
        !ctrl_adj[0][4] && !ctrl_adj[4][0],
        "Shift control graph must strictly disconnect edge (0, 4) for s in 1..=12"
    );
}

#[cfg(kani)]
#[kani::proof]
#[kani::unwind(13)]
pub fn verify_third_moment_gap_nonzero() {
    let s: u64 = kani::any();
    let j0: i64 = kani::any();
    kani::assume(s >= 1 && s <= 12);
    kani::assume((j0 >= 1 && j0 <= 50) || (j0 >= -50 && j0 <= -1));

    let dw = weight_gap(s, &CANONICAL_POTENTIAL).unwrap();
    assert_ne!(
        dw, 0,
        "Degree-weighted potential gap Delta W(s) must not vanish for canonical potential"
    );

    let d_tr3 = trace3_gap(s, &CANONICAL_POTENTIAL, j0).unwrap();
    assert_ne!(
        d_tr3, 0,
        "Third spectral moment gap Delta tr(H^3) must not vanish for non-zero J_0"
    );
}

#[cfg(kani)]
#[kani::proof]
#[kani::unwind(6)]
pub fn verify_hyperplane_separation_soundness() {
    let s: u64 = kani::any();
    let c: i64 = kani::any();
    kani::assume(s >= 1 && s <= 12);
    kani::assume(c >= 1 && c <= 50);

    // Canonical potential must avoid hyperplane H_s for every s in 1..=12
    let dw = weight_gap(s, &CANONICAL_POTENTIAL).unwrap();
    assert_ne!(
        dw, 0,
        "Canonical potential must avoid collision hyperplane H_s"
    );

    // Scaled potential c * V must also avoid hyperplane H_s
    let scaled_potential = [
        CANONICAL_POTENTIAL[0] * c,
        CANONICAL_POTENTIAL[1] * c,
        CANONICAL_POTENTIAL[2] * c,
        CANONICAL_POTENTIAL[3] * c,
        CANONICAL_POTENTIAL[4] * c,
    ];

    let scaled_dw = weight_gap(s, &scaled_potential).unwrap();
    assert_eq!(
        scaled_dw,
        dw * c,
        "Linear homothety of degree-weighted potential must hold"
    );
    assert_ne!(
        scaled_dw, 0,
        "Positive homothety c * V must preserve membership in D_sep^ext"
    );
}
