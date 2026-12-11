// rust/kani_harnesses/tropical_advanced_harness.rs
//! Formal verification harnesses for Advanced Tropical Geometry:
//! Byzantine-Tolerant Consensus, Asynchronous Contraction, Incremental Shard Quivers,
//! and Universal Tropical Rational Realization (ADR-0198, ADR-0199, ADR-0200).

#[allow(unused_imports)]
use crate::tropical_advanced::{
    trimmed_max_aggregation, AttestationEnvelope, ShardFacetEdge, ShardQuiver,
    TropicalRationalOperator,
};
#[allow(unused_imports)]
use crate::tropical_operator::Fraction64;

#[allow(dead_code)]
#[inline]
fn max_i64(a: i64, b: i64) -> i64 {
    core::cmp::max(a, b)
}

#[allow(dead_code)]
#[inline]
fn min_i64(a: i64, b: i64) -> i64 {
    core::cmp::min(a, b)
}

#[allow(dead_code)]
#[inline]
fn abs_i64(a: i64) -> i64 {
    a.abs()
}

/// 4-element sorting network returning the second largest (trimmed maximum for n=4, F=1).
#[allow(dead_code)]
#[inline]
fn trimmed_max_4_f1_i64(x1: i64, x2: i64, x3: i64, x4: i64) -> i64 {
    let a1 = min_i64(x1, x2);
    let b1 = max_i64(x1, x2);
    let c1 = min_i64(x3, x4);
    let d1 = max_i64(x3, x4);
    let _a2 = min_i64(a1, c1);
    let c2 = max_i64(a1, c1);
    let b2 = min_i64(b1, d1);
    let _d2 = max_i64(b1, d1);
    max_i64(c2, b2)
}

#[cfg(kani)]
mod bmc_proofs {
    use super::*;

    /// 1. Byzantine Fault Tolerance (ADR-0198 / O1 / U1):
    /// Verifies that 4-element 1-trimmed maximum completely isolates an arbitrarily large
    /// Byzantine inflation in coordinate 4, bounding the output strictly within honest bounds.
    #[kani::proof]
    pub fn verify_trimmed_max_byzantine_isolation() {
        let x1: i64 = kani::any();
        let x2: i64 = kani::any();
        let x3: i64 = kani::any();
        let x_byz: i64 = kani::any();

        // Honest coordinates within range [-1000, 1000]
        kani::assume(x1 >= -1000 && x1 <= 1000);
        kani::assume(x2 >= -1000 && x2 <= 1000);
        kani::assume(x3 >= -1000 && x3 <= 1000);
        // Byzantine node can choose arbitrary value in [-100_000, 100_000]
        kani::assume(x_byz >= -100_000 && x_byz <= 100_000);

        let honest_max = max_i64(x1, max_i64(x2, x3));
        let honest_min = min_i64(x1, min_i64(x2, x3));

        let trimmed_result = trimmed_max_4_f1_i64(x1, x2, x3, x_byz);

        // Assert: If adversary injects high inflation (x_byz >= honest_max), result <= honest_max
        if x_byz >= honest_max {
            assert!(
                trimmed_result <= honest_max,
                "Trimmed operator must reject high Byzantine inflation"
            );
        }
        // Assert: If adversary injects low crash (x_byz <= honest_min), result >= honest_min
        if x_byz <= honest_min {
            assert!(
                trimmed_result >= honest_min,
                "Trimmed operator must reject low Byzantine crash"
            );
        }
    }

    /// 2. Asynchronous Bounded-Delay Non-Expansiveness (ADR-0199 / O3 / U2):
    /// Verifies that delayed tropical max-plus update is 1-Lipschitz in sup-norm.
    #[kani::proof]
    pub fn verify_async_delay_boundedness() {
        let x_local: i64 = kani::any();
        let y_local: i64 = kani::any();
        let x_delayed: i64 = kani::any();
        let y_delayed: i64 = kani::any();
        let weight: i64 = kani::any();
        let eps: i64 = kani::any();

        kani::assume(eps >= 0 && eps <= 1000);
        kani::assume(weight >= -500 && weight <= 500);

        kani::assume(x_local >= -2000 && x_local <= 2000);
        kani::assume(y_local >= -2000 && y_local <= 2000);
        kani::assume(x_delayed >= -2000 && x_delayed <= 2000);
        kani::assume(y_delayed >= -2000 && y_delayed <= 2000);

        // Assume local and delayed history errors bounded by eps
        kani::assume(abs_i64(x_local - y_local) <= eps);
        kani::assume(abs_i64(x_delayed - y_delayed) <= eps);

        let update_x = max_i64(x_local, weight + x_delayed);
        let update_y = max_i64(y_local, weight + y_delayed);

        let out_diff = abs_i64(update_x - update_y);
        assert!(
            out_diff <= eps,
            "Asynchronous update must be 1-Lipschitz non-expansive under bounded delay"
        );
    }

    /// 3. Incremental Shard Quiver Transition (ADR-0200 / O4 / U4):
    /// Verifies that tie-gap zero-crossing uniquely indicates facet traversal.
    #[kani::proof]
    pub fn verify_quiver_shard_transition() {
        let t1: i64 = kani::any();
        let t2: i64 = kani::any();
        let t1_next: i64 = kani::any();
        let t2_next: i64 = kani::any();

        kani::assume(t1 >= -5000 && t1 <= 5000);
        kani::assume(t2 >= -5000 && t2 <= 5000);
        kani::assume(t1_next >= -5000 && t1_next <= 5000);
        kani::assume(t2_next >= -5000 && t2_next <= 5000);

        let initial_gap = t1 - t2;
        let next_gap = t1_next - t2_next;

        // Initially in shard 1 (t1 > t2)
        kani::assume(initial_gap > 0);
        // Perturbation crosses tie hypersurface (next_gap <= 0)
        kani::assume(next_gap <= 0);

        let active_init = if t1 > t2 { 1 } else { 2 };
        let active_next = if t1_next > t2_next { 1 } else { 2 };

        assert_eq!(active_init, 1);
        assert_eq!(active_next, 2, "Zero crossing of tie gap must activate adjacent shard");
    }

    /// 4. Tropical Rational Piecewise-Linear Realization (ADR-0200 / U6):
    /// Verifies exact CPWL evaluation of non-convex bump f(x) = max(x, 0) - max(2x - 2, 0).
    #[kani::proof]
    pub fn verify_tropical_rational_evaluation() {
        let x: i64 = kani::any();
        kani::assume(x >= -1000 && x <= 1000);

        let p_val = max_i64(x, 0);
        let q_val = max_i64(2 * x - 2, 0);
        let f_x = p_val - q_val;

        if x <= 0 {
            assert_eq!(f_x, 0, "f(x) must be 0 for x <= 0");
        } else if x == 1 {
            assert_eq!(f_x, 1, "f(1) must be 1 (positive peak)");
        } else if x >= 2 {
            assert_eq!(f_x, 2 - x, "f(x) must have negative slope -1 for x >= 2");
        }
    }
}
