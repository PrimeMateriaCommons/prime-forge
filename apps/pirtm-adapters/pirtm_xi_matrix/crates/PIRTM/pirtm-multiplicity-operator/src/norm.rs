//! # pirtm-multiplicity-operator::norm — operator norm bounds (ADR-0172 M4)
//!
//! Runtime mirror of the `Multiplicity.omega_norm_bound` triangle-inequality
//! bound in `lean/Multiplicity/NormBounds.lean`. The finite bundle is the flat
//! `i64` state of `Operator`; the induced sup-norm of `Ω = D_σ + K_{α,h} + C + Ξ`
//! is bounded entrywise by
//!
//! `|σ_i + κ_i + ξ_i| + Σ_k |g[j][k]|  ≤  |σ| + |κ| + rowSup(g) + |ξ|`.
//!
//! All arithmetic is **checked** and every function is **fail-closed**: overflow
//! or a dimension mismatch yields `None` rather than a wrapped/panicked value.

#![allow(dead_code)]

/// `|x|` with overflow checking (`i64::MIN` has no representable absolute value).
pub fn abs_i64(x: i64) -> Option<i64> {
    if x < 0 {
        x.checked_neg()
    } else {
        Some(x)
    }
}

/// The sup-norm `max_k |v_k|` of a vector. `None` on an empty vector or overflow.
pub fn max_abs(v: &[i64]) -> Option<i64> {
    if v.is_empty() {
        return None;
    }
    let mut m = 0i64;
    for &x in v {
        let a = abs_i64(x)?;
        if a > m {
            m = a;
        }
    }
    Some(m)
}

/// The `L¹` row sums `Σ_k |g[j][k]|` of the internal block. `None` unless `g` is square.
pub fn row_sums(g: &[Vec<i64>]) -> Option<Vec<i64>> {
    if g.is_empty() || g.iter().any(|row| row.len() != g.len()) {
        return None;
    }
    let mut out = Vec::with_capacity(g.len());
    for row in g {
        let mut acc = 0i64;
        for &x in row {
            acc = acc.checked_add(abs_i64(x)?)?;
        }
        out.push(acc);
    }
    Some(out)
}

/// The induced sup-norm of the internal block `C`: `max_j Σ_k |g[j][k]|`.
pub fn internal_sup(g: &[Vec<i64>]) -> Option<i64> {
    let rs = row_sums(g)?;
    let mut m = 0i64;
    for r in rs {
        if r > m {
            m = r;
        }
    }
    Some(m)
}

/// The computed norm bound
/// `|σ| + |κ| + rowSup(g) + |ξ|` (the specification's
/// `|σ| + ‖ĥ‖_{L¹} + ‖m‖_{L∞}‖φ‖_{L∞} + r(Ξ)`).
pub fn operator_norm_bound(sigma: &[i64], kappa: &[i64], xi: &[i64], g: &[Vec<i64>]) -> Option<i64> {
    if sigma.len() != kappa.len() || kappa.len() != xi.len() {
        return None;
    }
    let s = max_abs(sigma)?;
    let k = max_abs(kappa)?;
    let c = internal_sup(g)?;
    let x = max_abs(xi)?;
    s.checked_add(k)?.checked_add(c)?.checked_add(x)
}

/// The diagonal entry of `Ω` at prime fibre `i`: `|σ_i + κ_i + ξ_i|`.
pub fn diag_entry(sigma: &[i64], kappa: &[i64], xi: &[i64], i: usize) -> Option<i64> {
    let s = sigma.get(i)?;
    let k = kappa.get(i)?;
    let x = xi.get(i)?;
    abs_i64(s.checked_add(*k)?.checked_add(*x)?)
}

/// Entrywise triangle-inequality bound: every `Ω` matrix entry
/// `(i, j)` satisfies `|σ_i + κ_i + ξ_i| + Σ_k |g[j][k]| ≤ bound`.
/// This is the finite instance of `‖Ω‖ ≤ |σ| + ‖ĥ‖ + ‖m‖‖φ‖ + r(Ξ)`.
pub fn entrywise_bound_holds(
    sigma: &[i64],
    kappa: &[i64],
    xi: &[i64],
    g: &[Vec<i64>],
) -> Option<bool> {
    let bound = operator_norm_bound(sigma, kappa, xi, g)?;
    let rs = row_sums(g)?;
    for i in 0..sigma.len() {
        let d = diag_entry(sigma, kappa, xi, i)?;
        for j in 0..rs.len() {
            let entry = d.checked_add(rs[j])?;
            if entry > bound {
                return Some(false);
            }
        }
    }
    Some(true)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn abs_checked_on_min() {
        assert_eq!(abs_i64(i64::MIN), None);
        assert_eq!(abs_i64(-5), Some(5));
    }

    #[test]
    fn bound_is_sum_of_block_norms() {
        let sigma = vec![3, -5];
        let kappa = vec![2, 1];
        let xi = vec![1, -1];
        let g = vec![vec![2, 0], vec![1, 3]];
        // |σ|=5, |κ|=2, rowSup = max(2,4)=4, |ξ|=1  => 12
        assert_eq!(operator_norm_bound(&sigma, &kappa, &xi, &g), Some(12));
    }

    #[test]
    fn entrywise_bound_holds_concrete() {
        let sigma = vec![3, -5];
        let kappa = vec![2, 1];
        let xi = vec![1, -1];
        let g = vec![vec![2, 0], vec![1, 3]];
        assert_eq!(entrywise_bound_holds(&sigma, &kappa, &xi, &g), Some(true));
    }

    #[test]
    fn fail_closed_on_dimension_mismatch() {
        let g = vec![vec![1, 0], vec![0, 1]];
        assert_eq!(operator_norm_bound(&[1, 2], &[1], &[1, 2], &g), None);
        assert_eq!(operator_norm_bound(&[1], &[1], &[1], &[vec![1, 0]]), None);
        assert_eq!(row_sums(&[]), None);
    }

    #[test]
    fn fail_closed_on_overflow() {
        assert_eq!(
            operator_norm_bound(&[i64::MAX], &[1], &[0], &[vec![0]]),
            None
        );
        assert_eq!(abs_i64(i64::MIN), None);
    }

    #[test]
    fn signed_symmetry() {
        let g = vec![vec![0]];
        assert_eq!(
            operator_norm_bound(&[-7], &[0], &[0], &g),
            operator_norm_bound(&[7], &[0], &[0], &g)
        );
    }
}

#[cfg(kani)]
mod verification {
    use super::*;

    fn small() -> i64 {
        let x: i8 = kani::any();
        kani::assume(-2 <= x && x <= 2);
        x as i64
    }

    /// M4 Binding Gate: operator synthesis never exceeds the calculated norm
    /// bound — entrywise triangle inequality on a truncated finite prime base
    /// (N = 2, d = 2) for symbolic bounded parameters.
    #[kani::proof]
    #[kani::unwind(6)]
    fn norm_bound_holds_on_truncated_finite_basis() {
        let sigma = vec![small(), small()];
        let kappa = vec![small(), small()];
        let xi = vec![small(), small()];
        let g = vec![vec![small(), small()], vec![small(), small()]];
        assert!(entrywise_bound_holds(&sigma, &kappa, &xi, &g) == Some(true));
    }
}
