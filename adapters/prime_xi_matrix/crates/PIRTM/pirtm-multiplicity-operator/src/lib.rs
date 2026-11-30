//! # pirtm-multiplicity-operator — Core Multiplicity Operator Ω & commutation (ADR-0172 M3)
//!
//! Runtime mirror of `lean/Multiplicity/CoreOperator.lean`. Models the
//! *Core Multiplicity Operator* `Ω = D_σ + K_{α,h} + C + Ξ` over the truncated,
//! finite prime-graded bundle `State = Fin N → Fibre d`, and checks the
//! **commutation invariant** `[Ω, P_CSL] = 0` against the lawfulness projector
//! `P_CSL = P_Π ∧ P_Fix(Ξ)`.
//!
//! A bundle state is a flat `Vec<i64>` of length `N * d` laid out prime-major:
//! entry `i * d + j` is component `j` of prime fibre `i`.
//!
//! All arithmetic is **wrapping** (`i64`, mod 2⁶⁴), so the operator identity is
//! total and depends on no overflow hypothesis; wrapping multiplication is still
//! associative, commutative, and distributive, which is exactly what the
//! commutation proof uses. Every constructor and evaluator is **fail-closed**:
//! dimension mismatches return `None` rather than panicking.

#![forbid(unsafe_code)]

pub mod norm;

/// Pointwise scalar multiplication of a fibre-list: `out[i*d+j] = s[i] * v[i*d+j]`.
fn prime_scalar(s: &[i64], v: &[i64], d: usize) -> Option<Vec<i64>> {
    if d == 0 || v.len() % d != 0 {
        return None;
    }
    let n_primes = v.len() / d;
    if s.len() != n_primes {
        return None;
    }
    let mut out = vec![0i64; v.len()];
    for i in 0..n_primes {
        for j in 0..d {
            out[i * d + j] = s[i].wrapping_mul(v[i * d + j]);
        }
    }
    Some(out)
}

/// An internal-factor operator (`C`), applied identically and independently on
/// every prime fibre: `out[i*d+j] = Σ_k g[j][k] * v[i*d+k]`.
fn internal_apply(g: &[Vec<i64>], v: &[i64], d: usize) -> Option<Vec<i64>> {
    if d == 0 || v.len() % d != 0 {
        return None;
    }
    if g.len() != d || g.iter().any(|row| row.len() != d) {
        return None;
    }
    let n_primes = v.len() / d;
    let mut out = vec![0i64; v.len()];
    for i in 0..n_primes {
        for j in 0..d {
            let mut acc = 0i64;
            for k in 0..d {
                acc = acc.wrapping_add(g[j][k].wrapping_mul(v[i * d + k]));
            }
            out[i * d + j] = acc;
        }
    }
    Some(out)
}

/// Pointwise sum of two bundle states.
fn add_states(a: &[i64], b: &[i64]) -> Option<Vec<i64>> {
    if a.len() != b.len() {
        return None;
    }
    Some(
        a.iter()
            .zip(b.iter())
            .map(|(x, y)| x.wrapping_add(*y))
            .collect(),
    )
}

/// Fixed-point indicator of `Ξ = primeScalar xi`: fibre `i` is fixed iff `xi[i] == 1`.
fn fixed_indicator(xi: &[i64]) -> Vec<i64> {
    xi.iter().map(|&x| if x == 1 { 1 } else { 0 }).collect()
}

/// Core Multiplicity Operator `Ω = D_σ + K_{α,h} + C + Ξ` plus the lawfulness
/// projector data `(P_Π, P_Fix(Ξ))`.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Operator {
    d: usize,
    sigma: Vec<i64>,
    kappa: Vec<i64>,
    xi: Vec<i64>,
    support: Vec<i64>,
    internal: Vec<Vec<i64>>,
}

impl Operator {
    /// Fail-closed constructor: validates that the four prime-indexed vectors
    /// agree in length and that the internal factor is a `d × d` matrix.
    pub fn new(
        d: usize,
        sigma: Vec<i64>,
        kappa: Vec<i64>,
        xi: Vec<i64>,
        support: Vec<i64>,
        internal: Vec<Vec<i64>>,
    ) -> Option<Self> {
        if d == 0 {
            return None;
        }
        if sigma.len() != kappa.len() || kappa.len() != xi.len() || xi.len() != support.len() {
            return None;
        }
        if support.is_empty() {
            return None;
        }
        if internal.len() != d || internal.iter().any(|row| row.len() != d) {
            return None;
        }
        Some(Self {
            d,
            sigma,
            kappa,
            xi,
            support,
            internal,
        })
    }

    /// The number of prime fibres `N`.
    pub fn n_primes(&self) -> usize {
        self.sigma.len()
    }

    /// Apply `Ω = D_σ + K_{α,h} + C + Ξ` to a state.
    pub fn omega(&self, v: &[i64]) -> Option<Vec<i64>> {
        if v.len() != self.n_primes() * self.d {
            return None;
        }
        let d_block = prime_scalar(&self.sigma, v, self.d)?;
        let k_block = prime_scalar(&self.kappa, v, self.d)?;
        let c_block = internal_apply(&self.internal, v, self.d)?;
        let xi_block = prime_scalar(&self.xi, v, self.d)?;
        let dk = add_states(&d_block, &k_block)?;
        let dkc = add_states(&dk, &c_block)?;
        add_states(&dkc, &xi_block)
    }

    /// Apply the lawfulness projector `P_CSL = P_Π ∧ P_Fix(Ξ)`:
    /// `v ↦ P_Π (P_Fix(Ξ) v)`.
    pub fn p_csl(&self, v: &[i64]) -> Option<Vec<i64>> {
        if v.len() != self.n_primes() * self.d {
            return None;
        }
        let fix = fixed_indicator(&self.xi);
        let inner = prime_scalar(&fix, v, self.d)?;
        prime_scalar(&self.support, &inner, self.d)
    }

    /// Check the commutation invariant `Ω ∘ P_CSL = P_CSL ∘ Ω` **on a single
    /// state** `v`. The Lean theorem `commutes_Omega_PCSL` states it for all
    /// states; here it is evaluated pointwise (which is what Kani quantifies over).
    pub fn commutes_on(&self, v: &[i64]) -> Option<bool> {
        let lhs = self.omega(&self.p_csl(v)?)?;
        let rhs = self.p_csl(&self.omega(v)?)?;
        if lhs.len() != rhs.len() {
            return Some(false);
        }
        let mut ok = true;
        for idx in 0..lhs.len() {
            ok &= lhs[idx] == rhs[idx];
        }
        Some(ok)
    }

    /// Full commutation check against an explicit basis of `N * d` states.
    pub fn commutes_everywhere(&self, basis: &[Vec<i64>]) -> Option<bool> {
        let mut ok = true;
        for v in basis {
            ok &= self.commutes_on(v)?;
        }
        Some(ok)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn sample() -> Operator {
        Operator::new(
            2,
            vec![3, 5],
            vec![7, 11],
            vec![1, 2],
            vec![1, 0],
            vec![vec![2, 0], vec![1, 3]],
        )
        .unwrap()
    }

    #[test]
    fn constructor_rejects_dimension_mismatch() {
        assert!(Operator::new(2, vec![1], vec![1, 1], vec![1, 1], vec![1, 1], vec![vec![1, 0], vec![0, 1]]).is_none());
        assert!(Operator::new(2, vec![1, 1], vec![1, 1], vec![1, 1], vec![1, 1], vec![vec![1, 0]]).is_none());
        assert!(Operator::new(0, vec![], vec![], vec![], vec![], vec![]).is_none());
    }

    #[test]
    fn omega_is_sum_of_blocks() {
        let op = sample();
        let v = vec![1, 2, 3, 4];
        let d = prime_scalar(&op.sigma, &v, 2).unwrap();
        let k = prime_scalar(&op.kappa, &v, 2).unwrap();
        let c = internal_apply(&op.internal, &v, 2).unwrap();
        let xi = prime_scalar(&op.xi, &v, 2).unwrap();
        let manual = add_states(&add_states(&add_states(&d, &k).unwrap(), &c).unwrap(), &xi).unwrap();
        assert_eq!(op.omega(&v), Some(manual));
    }

    #[test]
    fn p_csl_projects_out_unsupported_prime_fibre() {
        let op = sample();
        let v = vec![9, 9, 9, 9];
        let out = op.p_csl(&v).unwrap();
        assert_eq!(&out[0..2], &[9, 9]);
        assert_eq!(&out[2..4], &[0, 0]);
    }

    #[test]
    fn commutation_holds_on_all_basis_states() {
        let op = sample();
        let e0 = vec![1, 0, 0, 0];
        let e1 = vec![0, 1, 0, 0];
        let e2 = vec![0, 0, 1, 0];
        let e3 = vec![0, 0, 0, 1];
        assert_eq!(op.commutes_everywhere(&[e0, e1, e2, e3]), Some(true));
    }

    #[test]
    fn commutation_holds_on_mixed_state() {
        let op = sample();
        let v = vec![2, -3, 5, 7];
        assert_eq!(op.commutes_on(&v), Some(true));
    }

    #[test]
    fn evaluators_fail_closed_on_wrong_length() {
        let op = sample();
        assert_eq!(op.omega(&[1, 2, 3]), None);
        assert_eq!(op.p_csl(&[1, 2, 3]), None);
        assert_eq!(op.commutes_on(&[1, 2, 3]), None);
    }

    #[test]
    fn wrapping_arithmetic_is_total() {
        let op = Operator::new(1, vec![i64::MAX], vec![2], vec![3], vec![1], vec![vec![i64::MAX]])
            .unwrap();
        assert!(op.omega(&[i64::MAX]).is_some());
    }

    #[test]
    fn identity_internal_commutes() {
        let op = Operator::new(2, vec![1, 1], vec![0, 0], vec![1, 1], vec![1, 1], vec![vec![1, 0], vec![0, 1]]).unwrap();
        assert_eq!(op.commutes_on(&vec![4, 5, 6, 7]), Some(true));
    }
}

#[cfg(kani)]
mod verification {
    use super::*;

    /// Bounded symbolic `i64` (small range) to keep the bit-blast tractable.
    fn small() -> i64 {
        let x: i8 = kani::any();
        kani::assume(-2 <= x && x <= 2);
        x as i64
    }

    /// M3 Binding Gate: the commutation invariant `[Ω, P_CSL] = 0` holds on a
    /// truncated finite prime base (N = 2 primes, internal dimension d = 2) for
    /// *symbolic* operator parameters and a symbolic state.
    #[kani::proof]
    #[kani::unwind(5)]
    fn commutation_holds_on_truncated_finite_basis() {
        let d = 2usize;
        let sigma = vec![small(), small()];
        let kappa = vec![small(), small()];
        let xi = vec![small(), small()];
        let support = vec![small(), small()];
        let internal = vec![vec![small(), small()], vec![small(), small()]];
        let v = vec![small(), small(), small(), small()];
        let op = Operator::new(d, sigma, kappa, xi, support, internal).unwrap();
        assert!(op.commutes_on(&v) == Some(true));
    }
}
