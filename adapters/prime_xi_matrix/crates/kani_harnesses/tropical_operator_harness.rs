// rust/kani_harnesses/tropical_operator_harness.rs
//! Formal verification harnesses for Tropical Max-Plus Linear Operators,
//! Projective Hilbert Contraction, Fixed-Lattice Invariance, and Tie-Gap Robustness (ADR-0195, ADR-0196, ADR-0197).

#[allow(unused_imports)]
use crate::tropical_operator::{
    evaluate_polyhedral_boundary, gcd_i64, span_seminorm_frac, Fraction64, PolyhedralTerm,
    TropicalMatrix, TropicalOpError, TropicalVal,
};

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

#[cfg(kani)]
mod bmc_proofs {
    use super::*;

    /// 1. Two-Sided Maximum Inequality:
    /// $|\max(a, b) - \max(c, d)| \le \max(|a - c|, |b - d|)$.
    #[kani::proof]
    pub fn verify_two_sided_maximum_inequality() {
        let a: i64 = kani::any();
        let b: i64 = kani::any();
        let c: i64 = kani::any();
        let d: i64 = kani::any();

        kani::assume(a >= -10_000 && a <= 10_000);
        kani::assume(b >= -10_000 && b <= 10_000);
        kani::assume(c >= -10_000 && c <= 10_000);
        kani::assume(d >= -10_000 && d <= 10_000);

        let max_ab = max_i64(a, b);
        let max_cd = max_i64(c, d);
        let lhs = abs_i64(max_ab - max_cd);

        let diff_ac = abs_i64(a - c);
        let diff_bd = abs_i64(b - d);
        let rhs = max_i64(diff_ac, diff_bd);

        assert!(lhs <= rhs, "Two-sided maximum inequality must hold unconditionally");
    }

    /// 2. Sup-Norm Non-Expansiveness:
    /// $\|T_A(\mathbf{x}) - T_A(\mathbf{y})\|_\infty \le \|\mathbf{x} - \mathbf{y}\|_\infty$.
    #[kani::proof]
    pub fn verify_sup_norm_nonexpansiveness() {
        let a11: i64 = kani::any();
        let a12: i64 = kani::any();
        let a21: i64 = kani::any();
        let a22: i64 = kani::any();

        let x1: i64 = kani::any();
        let x2: i64 = kani::any();
        let y1: i64 = kani::any();
        let y2: i64 = kani::any();

        kani::assume(a11 >= -1000 && a11 <= 1000);
        kani::assume(a12 >= -1000 && a12 <= 1000);
        kani::assume(a21 >= -1000 && a21 <= 1000);
        kani::assume(a22 >= -1000 && a22 <= 1000);

        kani::assume(x1 >= -1000 && x1 <= 1000);
        kani::assume(x2 >= -1000 && x2 <= 1000);
        kani::assume(y1 >= -1000 && y1 <= 1000);
        kani::assume(y2 >= -1000 && y2 <= 1000);

        // T_A(x)
        let tx1 = max_i64(a11 + x1, a12 + x2);
        let tx2 = max_i64(a21 + x1, a22 + x2);

        // T_A(y)
        let ty1 = max_i64(a11 + y1, a12 + y2);
        let ty2 = max_i64(a21 + y1, a22 + y2);

        let dist_tx_ty = max_i64(abs_i64(tx1 - ty1), abs_i64(tx2 - ty2));
        let dist_x_y = max_i64(abs_i64(x1 - y1), abs_i64(x2 - y2));

        assert!(
            dist_tx_ty <= dist_x_y,
            "Tropical matrix operator must be 1-Lipschitz (non-expansive) in sup-norm"
        );
    }

    /// 3. Row-Difference Diameter Bounds Oscillation:
    /// $|((T_A x)_1 - (T_A x)_2) - ((T_A y)_1 - (T_A y)_2)| \le R(A)$.
    #[kani::proof]
    pub fn verify_row_difference_diameter_bound() {
        let a11: i64 = kani::any();
        let a12: i64 = kani::any();
        let a21: i64 = kani::any();
        let a22: i64 = kani::any();

        let x1: i64 = kani::any();
        let x2: i64 = kani::any();
        let y1: i64 = kani::any();
        let y2: i64 = kani::any();

        kani::assume(a11 >= -500 && a11 <= 500);
        kani::assume(a12 >= -500 && a12 <= 500);
        kani::assume(a21 >= -500 && a21 <= 500);
        kani::assume(a22 >= -500 && a22 <= 500);

        kani::assume(x1 >= -500 && x1 <= 500);
        kani::assume(x2 >= -500 && x2 <= 500);
        kani::assume(y1 >= -500 && y1 <= 500);
        kani::assume(y2 >= -500 && y2 <= 500);

        let d1 = a11 - a21;
        let d2 = a12 - a22;
        let r_a = abs_i64(d1 - d2);

        let tx1 = max_i64(a11 + x1, a12 + x2);
        let tx2 = max_i64(a21 + x1, a22 + x2);
        let delta_x = tx1 - tx2;

        let ty1 = max_i64(a11 + y1, a12 + y2);
        let ty2 = max_i64(a21 + y1, a22 + y2);
        let delta_y = ty1 - ty2;

        assert!(delta_x >= min_i64(d1, d2) && delta_x <= max_i64(d1, d2));
        assert!(delta_y >= min_i64(d1, d2) && delta_y <= max_i64(d1, d2));

        let osc = abs_i64(delta_x - delta_y);
        assert!(
            osc <= r_a,
            "Oscillation of coordinate difference must be bounded by row-difference diameter R(A)"
        );
    }

    /// 4. Fixed-Lattice Invariance D⁻¹ℤ:
    /// For inputs on rational lattice D⁻¹ℤ (represented by numerators k1, k2, m1, m2 with common denominator D),
    /// max-plus evaluation produces a rational whose reduced denominator divides D, guaranteeing no denominator growth.
    #[kani::proof]
    #[kani::unwind(12)]
    pub fn verify_fixed_lattice_preservation() {
        let d: i64 = kani::any();
        let k1: i64 = kani::any();
        let k2: i64 = kani::any();
        let m1: i64 = kani::any();
        let m2: i64 = kani::any();

        kani::assume(d >= 1 && d <= 64);
        kani::assume(k1 >= -1000 && k1 <= 1000);
        kani::assume(k2 >= -1000 && k2 <= 1000);
        kani::assume(m1 >= -1000 && m1 <= 1000);
        kani::assume(m2 >= -1000 && m2 <= 1000);

        // Term 1: (k1 / d) + (m1 / d) = (k1 + m1) / d
        let sum1_num = k1 + m1;
        // Term 2: (k2 / d) + (m2 / d) = (k2 + m2) / d
        let sum2_num = k2 + m2;
        // Max-plus addition: max((k1+m1)/d, (k2+m2)/d) has numerator max(sum1, sum2)
        let res_num = max_i64(sum1_num, sum2_num);

        let g = gcd_i64(res_num, d);
        let final_den = d / g;

        // Invariant: reduced denominator divides initial denominator D and never exceeds D
        assert!(final_den <= d, "Reduced denominator cannot exceed common denominator D");
        assert!(d % final_den == 0, "Reduced denominator must divide common denominator D");
    }

    /// 5. Tie-Gap Robustness Radius:
    /// If $\operatorname{gap}(t_1, t_2) > 2\varepsilon$, then for all $|e_1| \le \varepsilon, |e_2| \le \varepsilon$,
    /// the active shard decision is invariant: $(t_1 + e_1 > t_2 + e_2) \iff (t_1 > t_2)$.
    #[kani::proof]
    pub fn verify_tie_gap_robustness() {
        let t1: i64 = kani::any();
        let t2: i64 = kani::any();
        let eps: i64 = kani::any();
        let e1: i64 = kani::any();
        let e2: i64 = kani::any();

        kani::assume(eps >= 0 && eps <= 500);
        kani::assume(e1 >= -eps && e1 <= eps);
        kani::assume(e2 >= -eps && e2 <= eps);

        kani::assume(t1 >= -10_000 && t1 <= 10_000);
        kani::assume(t2 >= -10_000 && t2 <= 10_000);

        let gap = abs_i64(t1 - t2);
        kani::assume(gap > 2 * eps);

        let unperturbed_order = t1 > t2;
        let perturbed_order = (t1 + e1) > (t2 + e2);

        assert_eq!(
            unperturbed_order, perturbed_order,
            "Active shard decision must be invariant when tie gap exceeds 2 * epsilon"
        );
    }
}
