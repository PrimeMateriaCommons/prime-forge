//! # SL4 — Residual Drift Suppression & Fail-Closed L0_HALT (ADR-0175)
//!
//! Enforces:
//! 1. Substrate Execution State Machine: `Active`, `L0Halt`, `SafeMode`.
//! 2. Residual Energy Gate: if out-of-subspace residual energy $\|R_A(S)\|^2 > \varepsilon$,
//!    forces immediate, irreversible fail-closed transition to `L0Halt`.

#![forbid(unsafe_code)]

/// Substrate Execution State Machine.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum SubstrateExecutionState {
    Active,
    L0Halt { reason: &'static str },
    SafeMode,
}

impl SubstrateExecutionState {
    pub fn l0_halt_invalid_params() -> Self {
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

#[cfg(test)]
mod tests {
    use super::*;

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
