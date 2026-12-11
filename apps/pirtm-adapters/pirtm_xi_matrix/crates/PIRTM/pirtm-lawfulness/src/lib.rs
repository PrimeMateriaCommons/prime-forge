//! # Multiplicity Substrate Lawfulness Architecture (ADR-0175)
//!
//! Enforces:
//! 1. Six Static Structural Lawfulness Criteria.
//! 2. Cognitive Sovereignty Logic (CSL): Quadratic Lawfulness Monitor (QLM) modulo-24 filter.
//! 3. Dynamic Operational Contraction & Gap Lower Bound ($\mathrm{GapLB} > 0$).
//! 4. Residual Drift Suppression & Fail-Closed `L0_HALT`.

#![forbid(unsafe_code)]

/// Millionth-scale unit representation for fixed-point arithmetic (1.0 = 1_000_000).
pub const FIXED_ONE: i64 = 1_000_000;

/// The Six Static Structural Lawfulness Criteria for a hardware atomic family $\mathcal{H}_{\mathrm{hw}}$.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Default)]
pub struct StaticLawfulnessCriteria {
    pub atomicity: bool,
    pub orthogonality: bool,
    pub lossless_recomposition: bool,
    pub certified_bridge: bool,
    pub residual_boundedness: bool,
    pub audit_registration: bool,
}

impl StaticLawfulnessCriteria {
    /// Strict fail-closed conjunction: true iff all six criteria are satisfied.
    pub fn is_lawful(&self) -> bool {
        self.atomicity
            && self.orthogonality
            && self.lossless_recomposition
            && self.certified_bridge
            && self.residual_boundedness
            && self.audit_registration
    }
}

/// Cognitive Sovereignty Logic (CSL) Quadratic Lawfulness Monitor (QLM).
///
/// For all primes $p \ge 5$, $(p^2 - 1)$ is divisible by 24.
pub fn qlm_filter(p: u64) -> bool {
    if p < 5 {
        false
    } else {
        match p.checked_mul(p) {
            Some(p_sq) => (p_sq.wrapping_sub(1)) % 24 == 0,
            None => false,
        }
    }
}

/// Dynamic Operational Contraction parameters and gap validator.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct DynamicContractionParams {
    /// Slope upper bound in millionths (`slope_ub < FIXED_ONE`).
    slope_ub_millionth: i64,
}

impl DynamicContractionParams {
    /// Fail-closed constructor: requires $0 \le \mathrm{slope\_ub} < 1.0$.
    pub fn new(slope_ub_millionth: i64) -> Option<Self> {
        if slope_ub_millionth >= 0 && slope_ub_millionth < FIXED_ONE {
            Some(Self { slope_ub_millionth })
        } else {
            None
        }
    }

    /// Read the certified slope upper bound.
    pub fn slope_ub(&self) -> i64 {
        self.slope_ub_millionth
    }

    /// Calculate certified gap lower bound: $\mathrm{GapLB} = 1.0 - \mathrm{SlopeUB} > 0$.
    pub fn gap_lb(&self) -> i64 {
        FIXED_ONE - self.slope_ub_millionth
    }

    /// Verify that the gap is strictly positive.
    pub fn has_positive_gap(&self) -> bool {
        self.gap_lb() > 0
    }
}

/// Substrate Execution State Machine.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum SubstrateExecutionState {
    Active,
    L0Halt { reason: &'static str },
    SafeMode,
}

/// Residual Drift Monitor: evaluates out-of-subspace residual energy $\|R_A(S)\|^2$.
///
/// If $\|R_A(S)\|^2 > \varepsilon$, immediately forces fail-closed transition to `L0Halt`.
pub fn check_residual_state(r_sq: i64, epsilon: i64) -> SubstrateExecutionState {
    if r_sq < 0 || epsilon < 0 {
        SubstrateExecutionState::l0_halt_invalid_params()
    } else if r_sq <= epsilon {
        SubstrateExecutionState::Active
    } else {
        SubstrateExecutionState::L0Halt {
            reason: "RESIDUAL_DRIFT_EXCEEDED",
        }
    }
}

impl SubstrateExecutionState {
    fn l0_halt_invalid_params() -> Self {
        SubstrateExecutionState::L0Halt {
            reason: "INVALID_RESIDUAL_PARAMETERS",
        }
    }

    pub fn is_active(&self) -> bool {
        matches!(self, SubstrateExecutionState::Active)
    }

    pub fn is_halted(&self) -> bool {
        matches!(self, SubstrateExecutionState::L0Halt { .. })
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn static_criteria_requires_all_six() {
        let mut c = StaticLawfulnessCriteria {
            atomicity: true,
            orthogonality: true,
            lossless_recomposition: true,
            certified_bridge: true,
            residual_boundedness: true,
            audit_registration: true,
        };
        assert!(c.is_lawful());

        c.residual_boundedness = false;
        assert!(!c.is_lawful());
    }

    #[test]
    fn qlm_filter_verifies_first_twenty_primes() {
        let primes = [
            5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79,
        ];
        for &p in &primes {
            assert!(qlm_filter(p), "Prime {} failed QLM mod-24 filter", p);
        }
    }

    #[test]
    fn qlm_filter_rejects_composites_and_small_numbers() {
        assert!(!qlm_filter(0));
        assert!(!qlm_filter(1));
        assert!(!qlm_filter(2));
        assert!(!qlm_filter(3));
        assert!(!qlm_filter(4));
        assert!(!qlm_filter(6));
        assert!(!qlm_filter(8));
        assert!(!qlm_filter(9));
        assert!(!qlm_filter(10));
        assert!(!qlm_filter(12));
    }

    #[test]
    fn dynamic_contraction_enforces_gap_lb() {
        let params = DynamicContractionParams::new(800_000).unwrap();
        assert!(params.has_positive_gap());
        assert_eq!(params.gap_lb(), 200_000);

        assert!(DynamicContractionParams::new(FIXED_ONE).is_none());
        assert!(DynamicContractionParams::new(-1).is_none());
    }

    #[test]
    fn residual_breach_forces_l0_halt() {
        assert_eq!(
            check_residual_state(50, 100),
            SubstrateExecutionState::Active
        );
        assert_eq!(
            check_residual_state(100, 100),
            SubstrateExecutionState::Active
        );
        assert_eq!(
            check_residual_state(101, 100),
            SubstrateExecutionState::L0Halt {
                reason: "RESIDUAL_DRIFT_EXCEEDED"
            }
        );
        assert!(check_residual_state(-1, 100).is_halted());
    }
}

#[cfg(kani)]
mod verification {
    use super::*;

    #[kani::proof]
    fn qlm_filter_sound_for_bounded_prime_lattice() {
        let k: u64 = kani::any();
        kani::assume(k >= 1 && k <= 1000);
        let pm: bool = kani::any();
        let p = if pm {
            6 * k + 1
        } else {
            6 * k + 5
        };
        assert!(qlm_filter(p));
    }

    #[kani::proof]
    fn static_criteria_fail_closed_symbolic() {
        let c = StaticLawfulnessCriteria {
            atomicity: kani::any(),
            orthogonality: kani::any(),
            lossless_recomposition: kani::any(),
            certified_bridge: kani::any(),
            residual_boundedness: kani::any(),
            audit_registration: kani::any(),
        };
        if !c.atomicity
            || !c.orthogonality
            || !c.lossless_recomposition
            || !c.certified_bridge
            || !c.residual_boundedness
            || !c.audit_registration
        {
            assert!(!c.is_lawful());
        }
    }

    #[kani::proof]
    fn residual_breach_forces_l0_halt_symbolic() {
        let r_sq: i64 = kani::any();
        let epsilon: i64 = kani::any();
        kani::assume(epsilon >= 0);
        kani::assume(r_sq > epsilon);
        let state = check_residual_state(r_sq, epsilon);
        assert!(state.is_halted());
    }
}
