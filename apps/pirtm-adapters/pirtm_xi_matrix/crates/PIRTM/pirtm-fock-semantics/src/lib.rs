//! # Prime-Encoded Fock Semantics & Multiplicity Operator (ADR-0174 SG1)
//!
//! Provides the runtime and model-checking layer for bosonic Fock states over
//! prime modes, self-adjoint Multiplicity Operator $\hat{M}$, and the Universal
//! Multiplicity Constant $\Lambda_m$ with certified small-gain bound $\beta = 0.8$.

#![forbid(unsafe_code)]

/// Certified small-gain bound parameter $\beta = 0.8$ (800 milli-units).
pub const LAMBDA_M_BETA_MILLI: i64 = 800;

/// Certified contractivity stability margin $\varepsilon = 0.1$ (100 milli-units).
pub const LAMBDA_M_EPSILON_MILLI: i64 = 100;

/// Unit normalization base (1000 milli-units = 1.0).
pub const MILLI_SCALE: i64 = 1000;

/// A bosonic prime-encoded Fock state $\lvert k_1, \dots, k_n \rangle$.
///
/// Particle counts are strictly non-negative integers indexed by prime modes.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct FockState {
    counts: Vec<u64>,
}

impl FockState {
    /// Construct a new Fock state. Rejects empty occupation profiles.
    pub fn new(counts: Vec<u64>) -> Option<Self> {
        if counts.is_empty() {
            None
        } else {
            Some(Self { counts })
        }
    }

    /// The number of prime modes.
    pub fn n_modes(&self) -> usize {
        self.counts.len()
    }

    /// Read-only access to occupation counts.
    pub fn counts(&self) -> &[u64] {
        &self.counts
    }

    /// Total particle count $\hat{N} = \sum_i k_i$.
    pub fn total_particles(&self) -> u64 {
        self.counts.iter().fold(0u64, |acc, &c| acc.saturating_add(c))
    }
}

/// Standard Euclidean inner product on integer vectors: $\langle u, v \rangle = \sum_i u_i v_i$.
pub fn inner_product(u: &[i64], v: &[i64]) -> Option<i64> {
    if u.len() != v.len() || u.is_empty() {
        return None;
    }
    let mut acc = 0i64;
    for (&x, &y) in u.iter().zip(v.iter()) {
        acc = acc.checked_add(x.checked_mul(y)?)?;
    }
    Some(acc)
}

/// Diagonal Multiplicity Operator $\hat{M}$: weights state components by logarithmic prime weights.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct MultiplicityOperator {
    weights: Vec<i64>,
}

impl MultiplicityOperator {
    /// Create a new Multiplicity Operator with the given weights.
    pub fn new(weights: Vec<i64>) -> Option<Self> {
        if weights.is_empty() {
            None
        } else {
            Some(Self { weights })
        }
    }

    /// Number of prime modes.
    pub fn n_modes(&self) -> usize {
        self.weights.len()
    }

    /// Apply the operator $\hat{M}$ to vector $v$: $(\hat{M} v)_i = w_i \cdot v_i$.
    pub fn apply(&self, v: &[i64]) -> Option<Vec<i64>> {
        if v.len() != self.weights.len() {
            return None;
        }
        let mut out = Vec::with_capacity(v.len());
        for (&w, &x) in self.weights.iter().zip(v.iter()) {
            out.push(w.checked_mul(x)?);
        }
        Some(out)
    }

    /// Evaluate self-adjointness on a specific pair of states:
    /// returns true iff $\langle \hat{M} u, v \rangle = \langle u, \hat{M} v \rangle$.
    pub fn is_self_adjoint_on(&self, u: &[i64], v: &[i64]) -> Option<bool> {
        let mu = self.apply(u)?;
        let mv = self.apply(v)?;
        let lhs = inner_product(&mu, v)?;
        let rhs = inner_product(u, &mv)?;
        Some(lhs == rhs)
    }
}

/// Universal Multiplicity Constant $\Lambda_m$ stabilizer and small-gain gate.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct LambdaMStabilizer {
    beta_milli: i64,
    epsilon_milli: i64,
}

impl Default for LambdaMStabilizer {
    fn default() -> Self {
        Self {
            beta_milli: LAMBDA_M_BETA_MILLI,
            epsilon_milli: LAMBDA_M_EPSILON_MILLI,
        }
    }
}

impl LambdaMStabilizer {
    /// Construct a custom stabilizer with explicit bounds.
    pub fn new(beta_milli: i64, epsilon_milli: i64) -> Option<Self> {
        if beta_milli <= 0 || epsilon_milli <= 0 {
            return None;
        }
        if beta_milli >= MILLI_SCALE - epsilon_milli {
            return None;
        }
        Some(Self {
            beta_milli,
            epsilon_milli,
        })
    }

    /// Verify the Small-Gain Contractivity Invariant: $\beta < 1 - \varepsilon$.
    pub fn is_contractive(&self) -> bool {
        self.beta_milli < MILLI_SCALE - self.epsilon_milli
    }

    /// Computed baseline stability margin $\varepsilon_0 = (1 - \varepsilon) - \beta$.
    pub fn stability_margin_milli(&self) -> i64 {
        (MILLI_SCALE - self.epsilon_milli) - self.beta_milli
    }

    /// Apply damping scaling to state vector components: $x_i \mapsto \lfloor (x_i \cdot \beta) / 1000 \rfloor$.
    pub fn apply_damping(&self, v: &[i64]) -> Option<Vec<i64>> {
        let mut out = Vec::with_capacity(v.len());
        for &x in v {
            let scaled = x.checked_mul(self.beta_milli)? / MILLI_SCALE;
            out.push(scaled);
        }
        Some(out)
    }

    /// Calculate quadratic energy $E(v) = \sum_i v_i^2$.
    pub fn energy(&self, v: &[i64]) -> Option<i64> {
        let mut acc = 0i64;
        for &x in v {
            acc = acc.checked_add(x.checked_mul(x)?)?;
        }
        Some(acc)
    }

    /// Verify monotonic energy dissipation: $E(\Lambda_m v) \le E(v)$.
    pub fn verifies_dissipation(&self, v: &[i64]) -> Option<bool> {
        let damped = self.apply_damping(v)?;
        let e_init = self.energy(v)?;
        let e_damped = self.energy(&damped)?;
        Some(e_damped <= e_init)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn fock_state_constructs_and_counts_particles() {
        let f = FockState::new(vec![2, 0, 3, 1]).unwrap();
        assert_eq!(f.n_modes(), 4);
        assert_eq!(f.total_particles(), 6);
        assert!(FockState::new(vec![]).is_none());
    }

    #[test]
    fn inner_product_is_symmetric() {
        let u = vec![1, -2, 3];
        let v = vec![4, 5, -6];
        assert_eq!(inner_product(&u, &v), inner_product(&v, &u));
        assert_eq!(inner_product(&u, &v), Some(4 - 10 - 18));
    }

    #[test]
    fn multiplicity_operator_is_self_adjoint() {
        let op = MultiplicityOperator::new(vec![2, 3, 5, 7]).unwrap();
        let u = vec![1, 2, -1, 3];
        let v = vec![-2, 1, 4, 1];
        assert_eq!(op.is_self_adjoint_on(&u, &v), Some(true));
    }

    #[test]
    fn small_gain_contractivity_and_margin() {
        let stab = LambdaMStabilizer::default();
        assert!(stab.is_contractive());
        assert_eq!(stab.stability_margin_milli(), 100);
    }

    #[test]
    fn energy_dissipation_monotone() {
        let stab = LambdaMStabilizer::default();
        let v = vec![10, -20, 30, -40];
        assert_eq!(stab.verifies_dissipation(&v), Some(true));
    }

    #[test]
    fn fail_closed_on_overflow_or_dimension_mismatch() {
        let op = MultiplicityOperator::new(vec![1, 2]).unwrap();
        assert_eq!(op.apply(&[1, 2, 3]), None);
        assert_eq!(inner_product(&[1, 2], &[1]), None);
        assert_eq!(inner_product(&[], &[]), None);
    }
}

#[cfg(kani)]
mod verification {
    use super::*;

    fn bounded_val() -> i64 {
        let x: i64 = kani::any();
        kani::assume(-8 <= x && x <= 8);
        x
    }

    #[kani::proof]
    #[kani::unwind(5)]
    fn multiplicity_operator_is_self_adjoint_symbolic() {
        let w = vec![bounded_val(), bounded_val()];
        let u = vec![bounded_val(), bounded_val()];
        let v = vec![bounded_val(), bounded_val()];
        let op = MultiplicityOperator::new(w).unwrap();
        assert_eq!(op.is_self_adjoint_on(&u, &v), Some(true));
    }

    #[kani::proof]
    fn small_gain_condition_holds() {
        let stab = LambdaMStabilizer::default();
        assert!(stab.is_contractive());
        assert!(stab.stability_margin_milli() > 0);
    }

    #[kani::proof]
    #[kani::unwind(5)]
    fn energy_dissipation_holds_symbolic() {
        let stab = LambdaMStabilizer::default();
        let v = vec![bounded_val(), bounded_val()];
        assert_eq!(stab.verifies_dissipation(&v), Some(true));
    }
}
