use pirtm_lawfulness::{StepContractivityMonitor, SubstrateExecutionState};

/// Audit ledger entry documenting runtime governance state transitions.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct ExecutionLedgerEntry {
    pub step: u64,
    pub slope_ub_millionth: i64,
    pub state: SubstrateExecutionState,
}

/// Governed Unbounded Execution Pipeline with per-step contractivity monitor and audit ledger.
#[derive(Debug, Default)]
pub struct GovernedExecutionPipeline {
    pub monitor: StepContractivityMonitor,
    pub ledger: Vec<ExecutionLedgerEntry>,
}

impl GovernedExecutionPipeline {
    pub fn new() -> Self {
        Self {
            monitor: StepContractivityMonitor::new(),
            ledger: Vec::new(),
        }
    }

    /// Execute a discrete runtime iteration under continuous governance.
    pub fn execute_step(&mut self, slope_ub_millionth: i64, r_sq: i64, epsilon: i64) -> Result<u64, SubstrateExecutionState> {
        let state = self.monitor.step(slope_ub_millionth, r_sq, epsilon).clone();
        let step = self.monitor.step_count();

        self.ledger.push(ExecutionLedgerEntry {
            step,
            slope_ub_millionth,
            state: state.clone(),
        });

        if state.is_active() {
            Ok(step)
        } else {
            Err(state)
        }
    }
}

#[test]
fn test_unbounded_runtime_path_injects_slope_breach_and_halts_with_ledger() {
    let mut pipeline = GovernedExecutionPipeline::new();

    // 1. Run 500 valid contractive steps (SlopeUB = 0.8 < 1.0)
    for _ in 0..500 {
        let res = pipeline.execute_step(800_000, 20, 100);
        assert!(res.is_ok());
    }
    assert_eq!(pipeline.monitor.step_count(), 500);

    // 2. Invalidate at step 501 by injecting non-contractive slope (SlopeUB = 1.02 >= 1.0)
    let breach_res = pipeline.execute_step(1_020_000, 20, 100);
    assert!(breach_res.is_err());
    assert_eq!(
        breach_res.unwrap_err(),
        SubstrateExecutionState::L0Halt {
            reason: "CONTRACTION_BREACH_GAP_NON_POSITIVE"
        }
    );

    // 3. Confirm ledger entry recorded the exact breach state
    let last_entry = pipeline.ledger.last().unwrap();
    assert_eq!(last_entry.step, 501);
    assert_eq!(last_entry.slope_ub_millionth, 1_020_000);
    assert_eq!(
        last_entry.state,
        SubstrateExecutionState::L0Halt {
            reason: "CONTRACTION_BREACH_GAP_NON_POSITIVE"
        }
    );

    // 4. Verify fail-closed latch: subsequent step attempts remain halted
    let follow_up = pipeline.execute_step(500_000, 10, 100);
    assert!(follow_up.is_err());
    assert!(follow_up.unwrap_err().is_halted());
}
