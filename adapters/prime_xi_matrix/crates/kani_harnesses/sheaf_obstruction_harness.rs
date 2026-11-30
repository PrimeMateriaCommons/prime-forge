// rust/kani_harnesses/sheaf_obstruction_harness.rs
//! Formal verification harnesses for Persistent Consensus Sheaves and
//! Cohomological Obstruction Theory (ADR-0184).

#[allow(unused_imports)]
use crate::sheaf_obstruction::{
    coboundary0, cycle_residual, test_exactness_and_components, BroadcastGraph, DirectedCycle,
    DirectedStep, SheafEdge,
};

#[cfg(kani)]
#[kani::proof]
#[kani::unwind(5)]
pub fn verify_telescoping_cycle_residual_soundness() {
    let x0: i64 = kani::any();
    let x1: i64 = kani::any();
    let x2: i64 = kani::any();
    kani::assume(x0 >= -500 && x0 <= 500);
    kani::assume(x1 >= -500 && x1 <= 500);
    kani::assume(x2 >= -500 && x2 <= 500);

    let potentials = [x0, x1, x2];
    let edges = [
        SheafEdge { src: 0, tgt: 1, delay: 1 },
        SheafEdge { src: 1, tgt: 2, delay: 1 },
        SheafEdge { src: 2, tgt: 0, delay: 1 },
    ];

    let c1 = coboundary0(&potentials, &edges).unwrap();
    let cycle = DirectedCycle {
        steps: vec![
            DirectedStep { edge_idx: 0, forward: true },
            DirectedStep { edge_idx: 1, forward: true },
            DirectedStep { edge_idx: 2, forward: true },
        ],
    };

    let res = cycle_residual(&c1, &cycle, &edges).unwrap();
    assert_eq!(res, 0, "Coboundary cycle residual must vanish identically");

    let active = [0, 1, 2];
    let (is_exact, comps) = test_exactness_and_components(3, &edges, &active, &c1).unwrap();
    assert!(is_exact, "Coboundary must be integrable on cycle");
    assert_eq!(comps, 1, "Single connected component");
}

#[cfg(kani)]
#[kani::proof]
#[kani::unwind(5)]
pub fn verify_honest_divergence_integrability() {
    let x0: i64 = kani::any();
    let x1: i64 = kani::any();
    let x2: i64 = kani::any();
    let x3: i64 = kani::any();
    kani::assume(x0 >= -500 && x0 <= 500);
    kani::assume(x1 >= -500 && x1 <= 500);
    kani::assume(x2 >= -500 && x2 <= 500);
    kani::assume(x3 >= -500 && x3 <= 500);

    // Two disconnected components: (0 -> 1) and (2 -> 3)
    let potentials = [x0, x1, x2, x3];
    let edges = [
        SheafEdge { src: 0, tgt: 1, delay: 1 },
        SheafEdge { src: 2, tgt: 3, delay: 1 },
    ];

    let c1 = coboundary0(&potentials, &edges).unwrap();
    let active = [0, 1];
    let (is_exact, comps) = test_exactness_and_components(4, &edges, &active, &c1).unwrap();

    // H1 vanishes even if x0 != x2 (honest divergence / partition)
    assert!(is_exact, "Honest divergence across partitions must yield [d] = 0");
    assert_eq!(comps, 2, "Must detect 2 connected components (H0)");
}

#[cfg(kani)]
#[kani::proof]
#[kani::unwind(5)]
pub fn verify_bridge_equivocation_blindness() {
    let d: i64 = kani::any();
    kani::assume(d >= -500 && d <= 500);

    let edges = [SheafEdge { src: 0, tgt: 1, delay: 1 }];
    let cochain = [d];
    let active = [0];

    let (is_exact, comps) = test_exactness_and_components(2, &edges, &active, &cochain).unwrap();
    // Any cochain on a bridge is integrable: H1 is blind!
    assert!(is_exact, "Bridge discrepancy must always be integrable in H1");
    assert_eq!(comps, 1);
}

#[cfg(kani)]
#[kani::proof]
#[kani::unwind(5)]
pub fn verify_cycle_equivocation_detection() {
    let d0: i64 = kani::any();
    let d1: i64 = kani::any();
    let d2: i64 = kani::any();
    kani::assume(d0 >= -100 && d0 <= 100);
    kani::assume(d1 >= -100 && d1 <= 100);
    kani::assume(d2 >= -100 && d2 <= 100);

    let edges = [
        SheafEdge { src: 0, tgt: 1, delay: 1 },
        SheafEdge { src: 1, tgt: 2, delay: 1 },
        SheafEdge { src: 2, tgt: 0, delay: 1 },
    ];
    let cochain = [d0, d1, d2];
    let active = [0, 1, 2];

    let cycle = DirectedCycle {
        steps: vec![
            DirectedStep { edge_idx: 0, forward: true },
            DirectedStep { edge_idx: 1, forward: true },
            DirectedStep { edge_idx: 2, forward: true },
        ],
    };

    let sum = cycle_residual(&cochain, &cycle, &edges).unwrap();
    let (is_exact, _) = test_exactness_and_components(3, &edges, &active, &cochain).unwrap();

    // Biconditional: on a simple cycle, cochain is exact iff cycle residual is zero!
    if sum != 0 {
        assert!(!is_exact, "Non-zero cycle residual must certify non-integrability");
    } else {
        assert!(is_exact, "Zero cycle residual must be integrable on a single cycle");
    }
}
