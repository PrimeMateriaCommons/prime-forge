// rust/kani_harnesses/tropical_geometry_harness.rs
//! Formal verification harnesses for Tropical Geometry, Max-Plus Algebra,
//! Piecewise-Linear Hypersurfaces, and Shard Consensus (ADR-0191).

#[allow(unused_imports)]
use crate::tropical_geometry::{
    is_hypersurface_2, is_hypersurface_3, max_plus_consensus_step, span_seminorm,
    tropical_add, tropical_mul, TropicalError,
};

#[cfg(kani)]
#[kani::proof]
pub fn verify_tropical_semiring_idempotence() {
    let a: u64 = kani::any();
    kani::assume(a <= 1_000_000);

    let res = tropical_add(a, a);
    assert_eq!(res, a, "Tropical addition must be idempotent: a ⊕ a = a");
}

#[cfg(kani)]
#[kani::proof]
pub fn verify_tropical_distributivity() {
    let a: u64 = kani::any();
    let b: u64 = kani::any();
    let c: u64 = kani::any();
    kani::assume(a <= 10_000);
    kani::assume(b <= 10_000);
    kani::assume(c <= 10_000);

    let lhs = tropical_mul(tropical_add(a, b), c).unwrap();
    let rhs = tropical_add(
        tropical_mul(a, c).unwrap(),
        tropical_mul(b, c).unwrap(),
    );

    assert_eq!(
        lhs, rhs,
        "Tropical multiplication must distribute over tropical addition: (a ⊕ b) ⊙ c = (a ⊙ c) ⊕ (b ⊙ c)"
    );
}

#[cfg(kani)]
#[kani::proof]
pub fn verify_hypersurface_soundness() {
    let t1: u64 = kani::any();
    let t2: u64 = kani::any();
    let t3: u64 = kani::any();
    kani::assume(t1 <= 100 && t2 <= 100 && t3 <= 100);

    let on_hypersurface = is_hypersurface_3(t1, t2, t3);

    let max_val = core::cmp::max(t1, core::cmp::max(t2, t3));
    let mut count = 0usize;
    if t1 == max_val {
        count += 1;
    }
    if t2 == max_val {
        count += 1;
    }
    if t3 == max_val {
        count += 1;
    }

    assert_eq!(
        on_hypersurface,
        count >= 2,
        "is_hypersurface_3 must hold if and only if the maximum is attained at least twice"
    );
}

#[cfg(kani)]
#[kani::proof]
pub fn verify_max_plus_consensus_contractivity() {
    let x1: u64 = kani::any();
    let x2: u64 = kani::any();
    kani::assume(x1 <= 1000 && x2 <= 1000);

    let state = [x1, x2];
    let adj: [[u64; 2]; 2] = [[0, 0], [0, 0]];

    let initial_span = span_seminorm(&state).unwrap();
    let next_state = max_plus_consensus_step(&adj, &state).unwrap();
    let next_span = span_seminorm(&next_state).unwrap();

    assert_eq!(
        next_span, 0,
        "Max-plus all-to-all gossip must collapse the span seminorm to 0 in one step"
    );
    assert!(
        next_span <= initial_span,
        "Max-plus consensus step must be non-expansive on span seminorm"
    );
}
