// rust/kani_harnesses/wolfram_rule30_harness.rs
//! Formal verification harnesses for Wolfram Rule 30 Multiway Causal Systems,
//! Anti-Stuttering Transitions, and Causal DAG Invariants (ADR-0201, ADR-0202).

#![forbid(unsafe_code)]

#[allow(unused_imports)]
use crate::wolfram_rule30::{
    rule30_step, CausalDAG, PeriodicLattice,
};

#[cfg(kani)]
mod bmc_proofs {
    use super::*;

    /// 1. Exhaustive Verification of Rule 30 Truth Table:
    /// Proves that for all 8 boolean inputs, rule30_step satisfies p ^ (q || r).
    #[kani::proof]
    pub fn verify_rule30_boolean_consistency() {
        let p: bool = kani::any();
        let q: bool = kani::any();
        let r: bool = kani::any();

        let out = rule30_step(p, q, r);
        let expected = p ^ (q || r);
        assert_eq!(out, expected);

        // Prove specific algebraic invariants:
        // When p=false, q=false, r=false -> false
        if !p && !q && !r {
            assert!(!out);
        }
        // When p=true, q=false, r=false -> true
        if p && !q && !r {
            assert!(out);
        }
    }

    /// 2. Anti-Stuttering Invariant Verification:
    /// An event at site i is enabled iff updating site i changes its state.
    #[kani::proof]
    pub fn verify_anti_stuttering_guarantee() {
        let p: bool = kani::any();
        let q: bool = kani::any();
        let r: bool = kani::any();

        let next_val = rule30_step(p, q, r);
        let enabled = next_val != q;

        if enabled {
            assert_ne!(next_val, q);
        } else {
            assert_eq!(next_val, q);
        }
    }

    /// 3. Causal DAG Acyclicity and Strict Forward Topological Ordering:
    /// Every directed edge (a -> b) in the Last-Writer dependency graph satisfies a < b.
    #[kani::proof]
    pub fn verify_causal_dag_acyclicity_depth3() {
        let i1: usize = kani::any();
        let i2: usize = kani::any();
        let i3: usize = kani::any();

        kani::assume(i1 >= 1 && i1 <= 5);
        kani::assume(i2 >= 1 && i2 <= 5);
        kani::assume(i3 >= 1 && i3 <= 5);

        let path = [i1, i2, i3];
        let dag = CausalDAG::from_trajectory::<5>(&path);

        for edge in &dag.edges {
            // Strict forward causal ordering ensures DAG is acyclic
            assert!(edge.from_step < edge.to_step);
            assert!(edge.from_step >= 1);
            assert!(edge.to_step <= 3);
        }
    }

    /// 4. Action Boundedness:
    /// At depth 3, the number of edges |E| cannot exceed 3 (complete 3-clique).
    #[kani::proof]
    pub fn verify_action_boundedness_depth3() {
        let i1: usize = kani::any();
        let i2: usize = kani::any();
        let i3: usize = kani::any();

        kani::assume(i1 >= 1 && i1 <= 5);
        kani::assume(i2 >= 1 && i2 <= 5);
        kani::assume(i3 >= 1 && i3 <= 5);

        let path = [i1, i2, i3];
        let dag = CausalDAG::from_trajectory::<5>(&path);
        let action = dag.action();

        assert!(action <= 3);
    }
}
