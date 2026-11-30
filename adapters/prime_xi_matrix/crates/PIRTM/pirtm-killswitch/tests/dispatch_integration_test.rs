//! # Dispatch Commit Integration Tests (ADR-0173 T2)
//!
//! Verifies:
//! 1. Zero-defect nominal path passes pre-commit checks and commits cleanly.
//! 2. Contractivity loss (Hazard 1: gamma >= 1.0 / 1000 milli) aborts fail-closed (SigGovKill 1).
//! 3. Energy floor violation (Hazard 2: energy < floor) aborts fail-closed (SigGovKill 2).
//! 4. Uncertified prime present (Hazard 3: uncertified > 0) aborts fail-closed (SigGovKill 3).
//! 5. Commutation defect breach (Hazard 4: defect > 0) aborts fail-closed (SigGovKill 4).
//! 6. Unauthorized disarm / externally armed switch (Hazard 5: token-free arming) aborts fail-closed (SigGovKill 5).

use pirtm_killswitch::{
    evaluate_ward_monitor, request_arm, request_disarm,
    DispatchGate, DispatchTelemetry, KillContext, KillError, KillState, MonitorState,
};

/// Simulated runtime state machine transitioning under DispatchGate governance.
struct RuntimeStateMachine {
    state_vector: Vec<u64>,
    committed_transitions: usize,
    kill_state: KillState,
    gate: DispatchGate,
}

impl RuntimeStateMachine {
    fn new() -> Self {
        Self {
            state_vector: vec![42, 100, 256],
            committed_transitions: 0,
            kill_state: KillState::Disarmed,
            gate: DispatchGate::new(),
        }
    }

    /// Attempt to dispatch and commit a state transition.
    ///
    /// Fails closed without modifying state if `pre_commit_check` returns any hazard.
    fn dispatch_step(
        &mut self,
        telemetry: &DispatchTelemetry,
        delta: u64,
    ) -> Result<usize, MonitorState> {
        // Enforce pre-commit gate before any state mutation
        self.gate.pre_commit_check(telemetry, self.kill_state)?;

        // Mutate and commit only after verified gate clearance
        for val in &mut self.state_vector {
            *val = val.saturating_add(delta);
        }
        self.committed_transitions += 1;
        Ok(self.committed_transitions)
    }
}

#[test]
fn test_evaluate_ward_monitor_lexlean_theorems() {
    // Multiplicity.WardMonitor.monitor_nominal_on_safe_telemetry
    assert_eq!(evaluate_ward_monitor(800, 1000, 700, 0, 0), MonitorState::Nominal);

    // Multiplicity.WardMonitor.monitor_kill_on_contractivity_loss
    assert_eq!(evaluate_ward_monitor(1000, 1000, 700, 0, 0), MonitorState::SigGovKill(1));

    // Multiplicity.WardMonitor.monitor_kill_on_contractivity_breach
    assert_eq!(evaluate_ward_monitor(1050, 1000, 700, 0, 0), MonitorState::SigGovKill(1));

    // Multiplicity.WardMonitor.monitor_kill_on_energy_floor_breach
    assert_eq!(evaluate_ward_monitor(800, 650, 700, 0, 0), MonitorState::SigGovKill(2));

    // Multiplicity.WardMonitor.monitor_kill_on_uncertified_prime
    assert_eq!(evaluate_ward_monitor(800, 1000, 700, 1, 0), MonitorState::SigGovKill(3));

    // Multiplicity.WardMonitor.monitor_kill_on_commutation_breach
    assert_eq!(evaluate_ward_monitor(800, 1000, 700, 0, 5), MonitorState::SigGovKill(4));
}

#[test]
fn test_zero_defect_path_commits_successfully() {
    let mut runtime = RuntimeStateMachine::new();
    let safe_telemetry = DispatchTelemetry::safe_nominal();

    let commit_result = runtime.dispatch_step(&safe_telemetry, 10);
    assert!(commit_result.is_ok(), "Zero-defect nominal step must commit");
    assert_eq!(runtime.committed_transitions, 1);
    assert_eq!(runtime.state_vector, vec![52, 110, 266]);
}

#[test]
fn test_hazard_1_contractivity_loss_aborts_fail_closed() {
    let mut runtime = RuntimeStateMachine::new();
    let initial_state = runtime.state_vector.clone();

    // gamma = 1.05 (1050 milli), contractivity violated
    let breach_telemetry = DispatchTelemetry::new(1050, 1000, 700, 0, 0);

    let result = runtime.dispatch_step(&breach_telemetry, 50);
    assert_eq!(result, Err(MonitorState::SigGovKill(1)));
    assert_eq!(runtime.committed_transitions, 0, "No transition may commit on contractivity loss");
    assert_eq!(runtime.state_vector, initial_state, "State vector must remain unmodified");
}

#[test]
fn test_hazard_2_energy_floor_breach_aborts_fail_closed() {
    let mut runtime = RuntimeStateMachine::new();
    let initial_state = runtime.state_vector.clone();

    // energy_offset = 650 < 700 floor
    let breach_telemetry = DispatchTelemetry::new(800, 650, 700, 0, 0);

    let result = runtime.dispatch_step(&breach_telemetry, 50);
    assert_eq!(result, Err(MonitorState::SigGovKill(2)));
    assert_eq!(runtime.committed_transitions, 0, "No transition may commit on energy floor breach");
    assert_eq!(runtime.state_vector, initial_state, "State vector must remain unmodified");
}

#[test]
fn test_hazard_3_uncertified_prime_aborts_fail_closed() {
    let mut runtime = RuntimeStateMachine::new();
    let initial_state = runtime.state_vector.clone();

    // uncertified count = 2
    let breach_telemetry = DispatchTelemetry::new(800, 1000, 700, 2, 0);

    let result = runtime.dispatch_step(&breach_telemetry, 50);
    assert_eq!(result, Err(MonitorState::SigGovKill(3)));
    assert_eq!(runtime.committed_transitions, 0, "No transition may commit with uncertified primes");
    assert_eq!(runtime.state_vector, initial_state, "State vector must remain unmodified");
}

#[test]
fn test_hazard_4_commutation_defect_aborts_fail_closed() {
    let mut runtime = RuntimeStateMachine::new();
    let initial_state = runtime.state_vector.clone();

    // commutation defect ||[P_E, Pi_CSL]|| = 12 milli > 0
    let breach_telemetry = DispatchTelemetry::new(800, 1000, 700, 0, 12);

    let result = runtime.dispatch_step(&breach_telemetry, 50);
    assert_eq!(result, Err(MonitorState::SigGovKill(4)));
    assert_eq!(runtime.committed_transitions, 0, "No transition may commit on SOT commutation defect");
    assert_eq!(runtime.state_vector, initial_state, "State vector must remain unmodified");
}

#[test]
fn test_hazard_5_armed_kill_switch_aborts_fail_closed() {
    let mut runtime = RuntimeStateMachine::new();
    let initial_state = runtime.state_vector.clone();

    // Arm the kill switch (token-free watchdog or operator trip)
    runtime.kill_state = request_arm(KillContext { hsm_signature_valid: false }).unwrap();
    assert_eq!(runtime.kill_state, KillState::Armed);

    let safe_telemetry = DispatchTelemetry::safe_nominal();
    let result = runtime.dispatch_step(&safe_telemetry, 10);
    assert_eq!(result, Err(MonitorState::SigGovKill(5)), "Armed kill switch must abort pre-commit check");
    assert_eq!(runtime.committed_transitions, 0, "No transition may commit while kill switch is armed");
    assert_eq!(runtime.state_vector, initial_state, "State vector must remain unmodified");

    // Attempt disarm without HSM signature fails closed
    let disarm_result = request_disarm(KillContext { hsm_signature_valid: false });
    assert_eq!(disarm_result, Err(KillError::HsmSignatureRequired));
}
