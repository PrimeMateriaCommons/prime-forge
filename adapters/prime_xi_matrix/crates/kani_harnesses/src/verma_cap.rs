// rust/kani_harnesses/src/verma_cap.rs
//! Verma Modules, Weight Space Decompositions, Non-Tautological Path Amplitudes,
//! and Calibrated Dissipation Budget Governance (ADR-0181..ADR-0183).
//!
//! Enforces highest-weight capacity cap semantics, evaluates non-tautological matrix
//! elements distinguishing equal-height paths in L(3ϖ₁), and guarantees strictly monotonic
//! PMIC energy budget depletion across quiver state lowering transitions.

#![forbid(unsafe_code)]

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum VermaError {
    CapacityExceeded,
    BudgetExhausted,
    InvalidWeight,
    ZeroAmplitude,
    ArithmeticOverflow,
}

impl std::fmt::Display for VermaError {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            Self::CapacityExceeded => write!(f, "CapacityExceeded: weight exceeds highest-weight cap"),
            Self::BudgetExhausted => write!(f, "BudgetExhausted: energy budget depleted for root transition"),
            Self::InvalidWeight => write!(f, "InvalidWeight: state weight violates representation invariant"),
            Self::ZeroAmplitude => write!(f, "ZeroAmplitude: lowering path is annihilated by representation action"),
            Self::ArithmeticOverflow => write!(f, "ArithmeticOverflow: checked arithmetic failure in verma module"),
        }
    }
}

impl std::error::Error for VermaError {}

/// Positive root deficit in Q⁺ = ℕα₁ ⊕ ℕα₂.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Default)]
pub struct RootDeficit {
    pub n1: u32,
    pub n2: u32,
}

impl RootDeficit {
    pub const fn new(n1: u32, n2: u32) -> Self {
        Self { n1, n2 }
    }

    #[inline]
    pub const fn height(&self) -> u32 {
        self.n1 + self.n2
    }

    #[inline]
    pub fn add(&self, other: &Self) -> Result<Self, VermaError> {
        let n1 = self.n1.checked_add(other.n1).ok_or(VermaError::ArithmeticOverflow)?;
        let n2 = self.n2.checked_add(other.n2).ok_or(VermaError::ArithmeticOverflow)?;
        Ok(Self { n1, n2 })
    }

    #[inline]
    pub const fn is_zero(&self) -> bool {
        self.n1 == 0 && self.n2 == 0
    }
}

/// Cartan weight vector μ = (m₁, m₂, m₃) ∈ ℤ³.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Weight {
    pub m1: i64,
    pub m2: i64,
    pub m3: i64,
}

impl Weight {
    pub const fn new(m1: i64, m2: i64, m3: i64) -> Self {
        Self { m1, m2, m3 }
    }

    /// Apply root deficit δ to weight λ: yields λ - δ.
    /// In sl₃: α₁ = (1, -1, 0) and α₂ = (0, 1, -1).
    pub fn apply_deficit(&self, d: &RootDeficit) -> Result<Self, VermaError> {
        let n1 = d.n1 as i64;
        let n2 = d.n2 as i64;

        let m1 = self.m1.checked_sub(n1).ok_or(VermaError::ArithmeticOverflow)?;
        let m2 = self.m2.checked_sub(n2)
            .and_then(|v| v.checked_add(n1))
            .ok_or(VermaError::ArithmeticOverflow)?;
        let m3 = self.m3.checked_add(n2).ok_or(VermaError::ArithmeticOverflow)?;

        Ok(Self { m1, m2, m3 })
    }

    /// Check if self ≤ lambda in the positive root partial order:
    /// ∃ (n₁, n₂) ∈ ℕ², lambda.m1 - self.m1 = n₁ ∧ lambda.m3 + n₂ = self.m3 ∧ ...
    pub fn le(&self, lambda: &Self) -> bool {
        let diff1 = lambda.m1 - self.m1;
        let diff3 = self.m3 - lambda.m3;
        if diff1 < 0 || diff3 < 0 {
            return false;
        }
        let n1 = diff1;
        let n2 = diff3;
        // Verify intermediate coordinate: lambda.m2 - n2 + n1 == self.m2
        lambda.m2 - n2 + n1 == self.m2
    }
}

/// Basis monomial x₁ᵐ¹ x₂ᵐ² x₃ᵐ³ in L(3ϖ₁) with invariant m₁ + m₂ + m₃ = 3.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Monomial {
    pub m1: u32,
    pub m2: u32,
    pub m3: u32,
}

impl Monomial {
    pub fn new(m1: u32, m2: u32, m3: u32) -> Result<Self, VermaError> {
        if m1 + m2 + m3 != 3 {
            return Err(VermaError::InvalidWeight);
        }
        Ok(Self { m1, m2, m3 })
    }

    pub const fn highest_weight() -> Self {
        Self { m1: 3, m2: 0, m3: 0 }
    }

    pub fn to_weight(&self) -> Weight {
        Weight::new(self.m1 as i64, self.m2 as i64, self.m3 as i64)
    }
}

/// Simple root lowering operators for sl₃: f₁ and f₂.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum LoweringOp {
    F1,
    F2,
}

impl LoweringOp {
    /// Return the corresponding root deficit for a single operator.
    pub const fn deficit(&self) -> RootDeficit {
        match self {
            Self::F1 => RootDeficit::new(1, 0),
            Self::F2 => RootDeficit::new(0, 1),
        }
    }
}

/// Action of f₁ = x₂ ∂_{x₁} on monomial:
/// f₁(x₁ᵐ¹ x₂ᵐ² x₃ᵐ³) = m₁ · x₁^{m₁-1} x₂^{m₂+1} x₃ᵐ³ (if m₁ > 0).
pub fn step_f1(st: &Monomial) -> Option<(u64, Monomial)> {
    if st.m1 == 0 {
        None
    } else {
        let coeff = st.m1 as u64;
        let next = Monomial {
            m1: st.m1 - 1,
            m2: st.m2 + 1,
            m3: st.m3,
        };
        Some((coeff, next))
    }
}

/// Action of f₂ = x₃ ∂_{x₂} on monomial:
/// f₂(x₁ᵐ¹ x₂ᵐ² x₃ᵐ³) = m₂ · x₁ᵐ¹ x₂^{m₂-1} x₃^{m₃+1} (if m₂ > 0).
pub fn step_f2(st: &Monomial) -> Option<(u64, Monomial)> {
    if st.m2 == 0 {
        None
    } else {
        let coeff = st.m2 as u64;
        let next = Monomial {
            m1: st.m1,
            m2: st.m2 - 1,
            m3: st.m3 + 1,
        };
        Some((coeff, next))
    }
}

/// Apply single lowering operator.
pub fn apply_op(op: LoweringOp, st: &Monomial) -> Option<(u64, Monomial)> {
    match op {
        LoweringOp::F1 => step_f1(st),
        LoweringOp::F2 => step_f2(st),
    }
}

/// Apply sequence of lowering operators (word), accumulating the scalar product of matrix elements.
pub fn apply_word(word: &[LoweringOp], start: &Monomial) -> Option<(u64, Monomial)> {
    let mut current_coeff: u64 = 1;
    let mut current_st = *start;

    for &op in word {
        match apply_op(op, &current_st) {
            None => return None,
            Some((c, next_st)) => {
                current_coeff = current_coeff.checked_mul(c)?;
                current_st = next_st;
            }
        }
    }
    Some((current_coeff, current_st))
}

/// Hardware energy dissipation parameters: ε₁ and ε₂ (dissipation quanta per simple root).
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct CalibrationParams {
    pub eps1: u64,
    pub eps2: u64,
}

impl Default for CalibrationParams {
    fn default() -> Self {
        Self { eps1: 10, eps2: 15 }
    }
}

impl CalibrationParams {
    pub const fn new(eps1: u64, eps2: u64) -> Self {
        Self { eps1, eps2 }
    }

    /// Evaluates linear calibration homomorphism ϕ(n₁α₁ + n₂α₂) = n₁ · ε₁ + n₂ · ε₂.
    pub fn energy_cost(&self, d: &RootDeficit) -> Result<u64, VermaError> {
        let c1 = (d.n1 as u64).checked_mul(self.eps1).ok_or(VermaError::ArithmeticOverflow)?;
        let c2 = (d.n2 as u64).checked_mul(self.eps2).ok_or(VermaError::ArithmeticOverflow)?;
        c1.checked_add(c2).ok_or(VermaError::ArithmeticOverflow)
    }
}

/// Quiver node state equipped with Cartan weight and allocated PMIC energy budget.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct CalibratedNodeState {
    pub weight: Weight,
    pub energy_budget: u64,
}

impl CalibratedNodeState {
    pub const fn new(weight: Weight, energy_budget: u64) -> Self {
        Self { weight, energy_budget }
    }
}

/// Execute lawful state transition along a simple root lowering operator:
/// 1. Verifies next weight ≤ highest-weight capacity cap λ.
/// 2. Verifies energy_budget ≥ ϕ(α).
/// 3. Decrements energy budget: E' = E - ϕ(α).
pub fn propagate_verma_transition(
    state: &CalibratedNodeState,
    op: LoweringOp,
    lambda: &Weight,
    params: &CalibrationParams,
) -> Result<CalibratedNodeState, VermaError> {
    let deficit = op.deficit();
    let next_weight = state.weight.apply_deficit(&deficit)?;

    // 1. Capacity cap check: next weight must be ≤ λ
    if !next_weight.le(lambda) {
        return Err(VermaError::CapacityExceeded);
    }

    // 2. Dissipation cost check: ϕ(d)
    let cost = params.energy_cost(&deficit)?;
    if state.energy_budget < cost {
        return Err(VermaError::BudgetExhausted);
    }

    // 3. Monotonic budget depletion
    let next_budget = state.energy_budget - cost;

    Ok(CalibratedNodeState {
        weight: next_weight,
        energy_budget: next_budget,
    })
}

// ---------------------------------------------------------------------------
// Unit tests
// ---------------------------------------------------------------------------

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_weight_partial_ordering() {
        let lambda = Weight::new(3, 0, 0);
        let mu1 = Weight::new(2, 0, 1);
        let mu2 = Weight::new(1, 2, 0);
        let invalid = Weight::new(4, -1, 0);

        assert!(lambda.le(&lambda));
        assert!(mu1.le(&lambda));
        assert!(mu2.le(&lambda));
        assert!(!invalid.le(&lambda));
    }

    #[test]
    fn test_path_amplitude_asymmetry_at_equal_height() {
        let v_lambda = Monomial::highest_weight();

        // Path to μ₁ = (2, 0, 1): word [F1, F2] corresponds to f₂ f₁ v_λ
        let word_mu1 = [LoweringOp::F1, LoweringOp::F2];
        let (amp1, st1) = apply_word(&word_mu1, &v_lambda).expect("path 1 valid");
        assert_eq!(st1, Monomial::new(2, 0, 1).unwrap());
        assert_eq!(amp1, 3);

        // Path to μ₂ = (1, 2, 0): word [F1, F1] corresponds to f₁² v_λ
        let word_mu2 = [LoweringOp::F1, LoweringOp::F1];
        let (amp2, st2) = apply_word(&word_mu2, &v_lambda).expect("path 2 valid");
        assert_eq!(st2, Monomial::new(1, 2, 0).unwrap());
        assert_eq!(amp2, 6);

        // Both paths have equal combinatorial height 2
        assert_eq!(word_mu1.len(), 2);
        assert_eq!(word_mu2.len(), 2);

        // Fundamental asymmetry: 3 ≠ 6
        assert_ne!(amp1, amp2);
    }

    #[test]
    fn test_submultiplicativity_bound() {
        // In L(3ϖ₁), max ||f_i|| = 3
        let max_f: u64 = 3;
        let height: u32 = 2;
        let bound = max_f.pow(height); // 3² = 9

        let (amp1, _) = apply_word(&[LoweringOp::F1, LoweringOp::F2], &Monomial::highest_weight()).unwrap();
        let (amp2, _) = apply_word(&[LoweringOp::F1, LoweringOp::F1], &Monomial::highest_weight()).unwrap();

        assert!(amp1 <= bound); // 3 ≤ 9
        assert!(amp2 <= bound); // 6 ≤ 9
    }

    #[test]
    fn test_monotonic_energy_budget_depletion() {
        let lambda = Weight::new(3, 0, 0);
        let params = CalibrationParams::default(); // eps1 = 10, eps2 = 15

        let s0 = CalibratedNodeState::new(lambda, 100);

        // Transition along F1 (cost = 10)
        let s1 = propagate_verma_transition(&s0, LoweringOp::F1, &lambda, &params).unwrap();
        assert_eq!(s1.weight, Weight::new(2, 1, 0));
        assert_eq!(s1.energy_budget, 90);
        assert!(s1.energy_budget < s0.energy_budget);

        // Transition along F2 (cost = 15)
        let s2 = propagate_verma_transition(&s1, LoweringOp::F2, &lambda, &params).unwrap();
        assert_eq!(s2.weight, Weight::new(2, 0, 1));
        assert_eq!(s2.energy_budget, 75);
        assert!(s2.energy_budget < s1.energy_budget);
    }

    #[test]
    fn test_overdraft_fails_closed() {
        let lambda = Weight::new(3, 0, 0);
        let params = CalibrationParams::default(); // eps1 = 10

        let s0 = CalibratedNodeState::new(lambda, 5); // Insufficient budget (cost = 10)
        let err = propagate_verma_transition(&s0, LoweringOp::F1, &lambda, &params).unwrap_err();
        assert_eq!(err, VermaError::BudgetExhausted);
    }
}
