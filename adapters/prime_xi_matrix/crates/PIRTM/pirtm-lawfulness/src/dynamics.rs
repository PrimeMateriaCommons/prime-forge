//! # SL3 — Dynamic Proximal Contraction & Gap Lower Bound (ADR-0175)
//!
//! Enforces:
//! 1. Certified slope upper bound $\mathrm{SlopeUB} < 1.0$.
//! 2. Strict gap lower bound $\mathrm{GapLB} = 1.0 - \mathrm{SlopeUB} > 0$.
//! 3. Per-step contractivity monitoring across unbounded execution paths.

#![forbid(unsafe_code)]

use crate::halt::{check_residual_state, SubstrateExecutionState};

/// Millionth-scale unit representation for fixed-point arithmetic (1.0 = 1_000_000).
pub const FIXED_ONE: i64 = 1_000_000;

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

/// Runtime Step Contractivity Monitor: enforces $\mathrm{GapLB} = 1.0 - \mathrm{SlopeUB} > 0$ at every step.
///
/// In unbounded execution regimes, this monitor asserts that each step's estimated
/// slope upper bound remains strictly less than 1.0 (in millionths, < 1_000_000).
/// If breached ($\mathrm{SlopeUB} \ge 1.0$), it immediately triggers a fail-closed transition to `L0Halt`.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct StepContractivityMonitor {
    current_state: SubstrateExecutionState,
    step_count: u64,
}

impl Default for StepContractivityMonitor {
    fn default() -> Self {
        Self::new()
    }
}

impl StepContractivityMonitor {
    pub fn new() -> Self {
        Self {
            current_state: SubstrateExecutionState::Active,
            step_count: 0,
        }
    }

    pub fn state(&self) -> &SubstrateExecutionState {
        &self.current_state
    }

    pub fn step_count(&self) -> u64 {
        self.step_count
    }

    /// Ingest a per-step observed slope upper bound and residual energy.
    ///
    /// Fails closed to `L0Halt` if:
    /// 1. `slope_ub_millionth >= FIXED_ONE` (contraction breach: GapLB <= 0).
    /// 2. `slope_ub_millionth < 0` (invalid negative slope).
    /// 3. `r_sq > epsilon` (residual drift exceeded).
    pub fn step(&mut self, slope_ub_millionth: i64, r_sq: i64, epsilon: i64) -> &SubstrateExecutionState {
        if !self.current_state.is_active() {
            return &self.current_state;
        }

        self.step_count += 1;

        // 1. Dynamic contraction gate: GapLB = 1 - SlopeUB > 0
        let contraction_params = match DynamicContractionParams::new(slope_ub_millionth) {
            Some(p) => p,
            None => {
                self.current_state = SubstrateExecutionState::L0Halt {
                    reason: "CONTRACTION_BREACH_GAP_NON_POSITIVE",
                };
                return &self.current_state;
            }
        };

        if !contraction_params.has_positive_gap() {
            self.current_state = SubstrateExecutionState::L0Halt {
                reason: "CONTRACTION_BREACH_GAP_NON_POSITIVE",
            };
            return &self.current_state;
        }

        // 2. Residual drift gate
        let res_state = check_residual_state(r_sq, epsilon);
        if !res_state.is_active() {
            self.current_state = res_state;
            return &self.current_state;
        }

        &self.current_state
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn dynamic_contraction_enforces_gap_lb() {
        let params = DynamicContractionParams::new(800_000).unwrap();
        assert!(params.has_positive_gap());
        assert_eq!(params.gap_lb(), 200_000);

        assert!(DynamicContractionParams::new(FIXED_ONE).is_none());
        assert!(DynamicContractionParams::new(-1).is_none());
    }

    #[test]
    fn step_contractivity_monitor_passes_contractive_steps() {
        let mut monitor = StepContractivityMonitor::new();
        assert!(monitor.state().is_active());
        assert_eq!(monitor.step_count(), 0);

        // Slope 0.8 (< 1.0) and residual 50 <= 100
        let state = monitor.step(800_000, 50, 100);
        assert!(state.is_active());
        assert_eq!(monitor.step_count(), 1);
    }

    #[test]
    fn step_contractivity_monitor_fails_closed_on_slope_breach() {
        let mut monitor = StepContractivityMonitor::new();
        // Injected Slope 1.0 >= 1.0 (GapLB <= 0)
        let state = monitor.step(1_000_000, 50, 100);
        assert!(state.is_halted());
        assert_eq!(
            *state,
            SubstrateExecutionState::L0Halt {
                reason: "CONTRACTION_BREACH_GAP_NON_POSITIVE"
            }
        );
        // Subsequent steps remain latched in L0Halt
        let state2 = monitor.step(500_000, 10, 100);
        assert!(state2.is_halted());
        assert_eq!(monitor.step_count(), 1);
    }
}
