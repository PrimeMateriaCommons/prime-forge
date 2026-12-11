//! # PIRTM Kill Switch & Governance Gate Composite (D5 / ADR-0171)
//!
//! Two fail-closed mechanisms:
//!
//! * [`kill_fires`] — the `SIG_GOV_KILL` composite. It fires when **any** hazard
//!   holds: energy below the −0.7 floor, lost contractivity (`r(Λ) ≥ 1 − ε`,
//!   margin `≤ 0`), or an uncertified prime on the execution path.
//! * The kill-switch authorization model. **Arming is token-free** (any actor or
//!   watchdog may halt the system); **disarming requires a valid HSM signature**.
//!   This asymmetry is the safety guarantee: a compromised actor can always
//!   halt, never resume.
//!
//! The Lean core (`lean/Core/FailClosedValidation.lean`) proves the matching
//! theorems (`killComposite_true_iff`, `killComposite_eq_false_iff`,
//! `pipeline_admits_safety`, `requestArm_always_succeeds`,
//! `requestDisarm_none_without_hsm`); the Kani harnesses below discharge the same
//! obligations over the compiled binary.

#![forbid(unsafe_code)]

/// The energy kill threshold `E < −0.7`, expressed as `−700` milli-units
/// (no float literals on the stability path).
pub const ENERGY_KILL_THRESHOLD_MILLI: i64 = -700;

/// Minimal governance telemetry consulted by the kill composite.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct GovTelemetry {
    /// Energy in milli-units; the corpus threshold is `−700`.
    pub energy_milli: i64,
    /// Contractivity margin in milli-units; `≤ 0` means `r(Λ) ≥ 1 − ε`.
    pub margin_milli: i64,
    /// Count of uncertified primes on the execution path.
    pub uncertified_primes: u64,
}

/// Kill condition 1: energy below the −0.7 floor.
pub const fn below_energy_floor(t: &GovTelemetry) -> bool {
    t.energy_milli < ENERGY_KILL_THRESHOLD_MILLI
}

/// Kill condition 2: contractivity lost.
pub const fn contractivity_broken(t: &GovTelemetry) -> bool {
    t.margin_milli <= 0
}

/// Kill condition 3: an uncertified prime is present.
pub const fn uncertified_primes_present(t: &GovTelemetry) -> bool {
    t.uncertified_primes > 0
}

/// `SIG_GOV_KILL`: fires if **any** hazard holds (fail-closed composite).
pub const fn kill_fires(t: &GovTelemetry) -> bool {
    below_energy_floor(t) || contractivity_broken(t) || uncertified_primes_present(t)
}

/// A `SIG_GOV_KILL`-clear state satisfies every hazard-negation.
pub const fn kill_clear_is_safe(t: &GovTelemetry) -> bool {
    t.energy_milli >= ENERGY_KILL_THRESHOLD_MILLI
        && t.margin_milli > 0
        && t.uncertified_primes == 0
}

/// Kill-switch position.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum KillState {
    Armed,
    Disarmed,
}

/// A kill-switch request.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum KillRequest {
    Arm,
    Disarm,
}

/// Fail-closed authorization error.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum KillError {
    /// Disarm attempted without a valid HSM signature.
    HsmSignatureRequired,
}

/// Authorization context for a kill-switch request.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct KillContext {
    pub hsm_signature_valid: bool,
}

/// Arming is token-free: always authorized.
pub const fn arm_authorized(_ctx: KillContext) -> bool {
    true
}

/// Disarming requires a valid HSM signature.
pub const fn disarm_authorized(ctx: KillContext) -> bool {
    ctx.hsm_signature_valid
}

/// Request to arm the kill switch. Always succeeds (token-free).
pub const fn request_arm(ctx: KillContext) -> Result<KillState, KillError> {
    if arm_authorized(ctx) {
        Ok(KillState::Armed)
    } else {
        Err(KillError::HsmSignatureRequired)
    }
}

/// Request to disarm the kill switch. Fails closed without an HSM signature.
pub const fn request_disarm(ctx: KillContext) -> Result<KillState, KillError> {
    if disarm_authorized(ctx) {
        Ok(KillState::Disarmed)
    } else {
        Err(KillError::HsmSignatureRequired)
    }
}

/// Apply a request to the current state, returning the next state or an error.
pub const fn apply(
    _state: KillState,
    request: KillRequest,
    ctx: KillContext,
) -> Result<KillState, KillError> {
    match request {
        KillRequest::Arm => request_arm(ctx),
        KillRequest::Disarm => request_disarm(ctx),
    }
}

/// Execution monitor state matching LexLean `Multiplicity.WardMonitor.MonitorState`.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum MonitorState {
    Nominal,
    SigGovKill(u64),
}

impl MonitorState {
    pub const fn is_nominal(self) -> bool {
        matches!(self, MonitorState::Nominal)
    }

    pub const fn is_kill(self) -> bool {
        matches!(self, MonitorState::SigGovKill(_))
    }

    pub const fn kill_code(self) -> Option<u64> {
        match self {
            MonitorState::Nominal => None,
            MonitorState::SigGovKill(code) => Some(code),
        }
    }
}

/// Dispatch telemetry for the full 5-hazard WardMonitor gate.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct DispatchTelemetry {
    /// Contraction factor in milli-units (contractive if < 1000).
    pub gamma_milli: u64,
    /// Energy offset in milli-units.
    pub energy_offset: u64,
    /// Certified energy floor offset in milli-units (safe if energy_offset >= floor_offset).
    pub floor_offset: u64,
    /// Number of uncertified primes on execution path (safe if == 0).
    pub uncertified_count: u64,
    /// SOT commutation defect ||[P_E, Pi_CSL]|| in milli-units (safe if == 0).
    pub commutation_defect: u64,
}

impl DispatchTelemetry {
    pub const fn new(
        gamma_milli: u64,
        energy_offset: u64,
        floor_offset: u64,
        uncertified_count: u64,
        commutation_defect: u64,
    ) -> Self {
        Self {
            gamma_milli,
            energy_offset,
            floor_offset,
            uncertified_count,
            commutation_defect,
        }
    }

    /// Construct safe nominal telemetry.
    pub const fn safe_nominal() -> Self {
        Self {
            gamma_milli: 800,
            energy_offset: 1000,
            floor_offset: 700,
            uncertified_count: 0,
            commutation_defect: 0,
        }
    }
}

/// Evaluates the WardMonitor gate matching LexLean `Multiplicity.WardMonitor.evaluateWardMonitor`.
///
/// Order of evaluation (fail-closed, first hazard returns kill code):
/// 1. Contractivity loss (gamma_milli >= 1000) -> SigGovKill(1)
/// 2. Energy floor breach (energy_offset < floor_offset) -> SigGovKill(2)
/// 3. Uncertified prime count (uncertified_count > 0) -> SigGovKill(3)
/// 4. Commutation defect breach (commutation_defect > 0) -> SigGovKill(4)
/// 5. Zero defect -> Nominal
pub const fn evaluate_ward_monitor(
    gamma_milli: u64,
    energy_offset: u64,
    floor_offset: u64,
    uncertified_count: u64,
    commutation_defect: u64,
) -> MonitorState {
    if gamma_milli >= 1000 {
        MonitorState::SigGovKill(1)
    } else if energy_offset < floor_offset {
        MonitorState::SigGovKill(2)
    } else if uncertified_count > 0 {
        MonitorState::SigGovKill(3)
    } else if commutation_defect > 0 {
        MonitorState::SigGovKill(4)
    } else {
        MonitorState::Nominal
    }
}

/// Dispatch gate ensuring transitions pass WardMonitor validation before commit.
#[derive(Debug, Default, Clone, Copy, PartialEq, Eq)]
pub struct DispatchGate;

impl DispatchGate {
    pub const fn new() -> Self {
        Self
    }

    /// Pre-commit gate: verifies telemetry and kill-switch context before commit.
    ///
    /// Returns `Ok(())` only if:
    /// - WardMonitor returns `Nominal` (codes 1-4 clear)
    /// - Kill switch is disarmed
    ///
    /// Returns `Err(MonitorState::SigGovKill(code))` on any breach.
    pub fn pre_commit_check(
        &self,
        telemetry: &DispatchTelemetry,
        kill_state: KillState,
    ) -> Result<(), MonitorState> {
        let monitor_result = evaluate_ward_monitor(
            telemetry.gamma_milli,
            telemetry.energy_offset,
            telemetry.floor_offset,
            telemetry.uncertified_count,
            telemetry.commutation_defect,
        );

        if !monitor_result.is_nominal() {
            return Err(monitor_result);
        }

        if kill_state == KillState::Armed {
            return Err(MonitorState::SigGovKill(5));
        }

        Ok(())
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    const SIGNED: KillContext = KillContext { hsm_signature_valid: true };
    const UNSIGNED: KillContext = KillContext { hsm_signature_valid: false };

    #[test]
    fn arming_is_token_free() {
        assert_eq!(request_arm(UNSIGNED), Ok(KillState::Armed));
        assert_eq!(request_arm(SIGNED), Ok(KillState::Armed));
    }

    #[test]
    fn disarming_requires_signature() {
        assert_eq!(request_disarm(SIGNED), Ok(KillState::Disarmed));
        assert_eq!(request_disarm(UNSIGNED), Err(KillError::HsmSignatureRequired));
    }

    #[test]
    fn kill_fires_on_each_hazard() {
        let low = GovTelemetry { energy_milli: -701, margin_milli: 500, uncertified_primes: 0 };
        let broken = GovTelemetry { energy_milli: 0, margin_milli: 0, uncertified_primes: 0 };
        let uncert = GovTelemetry { energy_milli: 0, margin_milli: 500, uncertified_primes: 1 };
        let clear = GovTelemetry { energy_milli: -700, margin_milli: 1, uncertified_primes: 0 };
        assert!(kill_fires(&low));
        assert!(kill_fires(&broken));
        assert!(kill_fires(&uncert));
        assert!(!kill_fires(&clear));
    }

    #[test]
    fn clear_state_is_safe() {
        let clear = GovTelemetry { energy_milli: -700, margin_milli: 1, uncertified_primes: 0 };
        assert!(kill_clear_is_safe(&clear));
    }

    #[test]
    fn evaluate_ward_monitor_nominal_path() {
        let state = evaluate_ward_monitor(800, 1000, 700, 0, 0);
        assert_eq!(state, MonitorState::Nominal);
        assert!(state.is_nominal());
        assert_eq!(state.kill_code(), None);

        let gate = DispatchGate::new();
        let telemetry = DispatchTelemetry::safe_nominal();
        assert_eq!(gate.pre_commit_check(&telemetry, KillState::Disarmed), Ok(()));
    }

    #[test]
    fn evaluate_ward_monitor_five_breach_conditions() {
        let gate = DispatchGate::new();

        // 1. Contractivity loss / breach (gamma >= 1000)
        assert_eq!(evaluate_ward_monitor(1000, 1000, 700, 0, 0), MonitorState::SigGovKill(1));
        assert_eq!(evaluate_ward_monitor(1050, 1000, 700, 0, 0), MonitorState::SigGovKill(1));
        let t1 = DispatchTelemetry::new(1050, 1000, 700, 0, 0);
        assert_eq!(gate.pre_commit_check(&t1, KillState::Disarmed), Err(MonitorState::SigGovKill(1)));

        // 2. Energy floor breach (energy_offset < floor_offset)
        assert_eq!(evaluate_ward_monitor(800, 650, 700, 0, 0), MonitorState::SigGovKill(2));
        let t2 = DispatchTelemetry::new(800, 650, 700, 0, 0);
        assert_eq!(gate.pre_commit_check(&t2, KillState::Disarmed), Err(MonitorState::SigGovKill(2)));

        // 3. Uncertified prime count (uncertified > 0)
        assert_eq!(evaluate_ward_monitor(800, 1000, 700, 1, 0), MonitorState::SigGovKill(3));
        let t3 = DispatchTelemetry::new(800, 1000, 700, 1, 0);
        assert_eq!(gate.pre_commit_check(&t3, KillState::Disarmed), Err(MonitorState::SigGovKill(3)));

        // 4. Commutation defect breach (defect > 0)
        assert_eq!(evaluate_ward_monitor(800, 1000, 700, 0, 5), MonitorState::SigGovKill(4));
        let t4 = DispatchTelemetry::new(800, 1000, 700, 0, 5);
        assert_eq!(gate.pre_commit_check(&t4, KillState::Disarmed), Err(MonitorState::SigGovKill(4)));

        // 5. Kill switch armed
        let t_safe = DispatchTelemetry::safe_nominal();
        assert_eq!(gate.pre_commit_check(&t_safe, KillState::Armed), Err(MonitorState::SigGovKill(5)));
    }
}

#[cfg(kani)]
mod verification {
    use super::*;

    /// D5: arming the kill switch is token-free and always succeeds.
    #[kani::proof]
    fn arm_is_token_free_and_succeeds() {
        let ctx = KillContext { hsm_signature_valid: kani::any() };
        assert_eq!(request_arm(ctx), Ok(KillState::Armed));
    }

    /// D5: a successful disarm implies a valid HSM signature.
    #[kani::proof]
    fn disarm_requires_signature() {
        let ctx = KillContext { hsm_signature_valid: kani::any() };
        if request_disarm(ctx) == Ok(KillState::Disarmed) {
            assert!(ctx.hsm_signature_valid, "D5: disarmed without HSM signature");
        }
    }

    /// D5: without a valid signature, disarm fails closed.
    #[kani::proof]
    fn disarm_fails_closed_without_signature() {
        let ctx = KillContext { hsm_signature_valid: kani::any() };
        kani::assume(!ctx.hsm_signature_valid);
        assert_eq!(request_disarm(ctx), Err(KillError::HsmSignatureRequired));
    }

    /// D5: the actuator never resumes without a signature, whatever the state.
    #[kani::proof]
    fn actuator_never_resumes_without_signature() {
        let state = KillState::Armed;
        let ctx = KillContext { hsm_signature_valid: kani::any() };
        if apply(state, KillRequest::Disarm, ctx) == Ok(KillState::Disarmed) {
            assert!(ctx.hsm_signature_valid, "D5: actuator resumed without signature");
        }
    }

    /// D5: the kill composite fires iff any hazard holds.
    #[kani::proof]
    fn kill_fires_iff_any_hazard() {
        let t = GovTelemetry {
            energy_milli: kani::any(),
            margin_milli: kani::any(),
            uncertified_primes: kani::any(),
        };
        assert_eq!(
            kill_fires(&t),
            below_energy_floor(&t) || contractivity_broken(&t) || uncertified_primes_present(&t)
        );
    }

    /// D5: a kill-clear state satisfies the full safety kernel.
    #[kani::proof]
    fn kill_clear_implies_safety() {
        let t = GovTelemetry {
            energy_milli: kani::any(),
            margin_milli: kani::any(),
            uncertified_primes: kani::any(),
        };
        if !kill_fires(&t) {
            assert!(
                t.energy_milli >= ENERGY_KILL_THRESHOLD_MILLI
                    && t.margin_milli > 0
                    && t.uncertified_primes == 0,
                "D5: kill clear but safety violated"
            );
        }
    }

    /// D5: energy below the floor always fires.
    #[kani::proof]
    fn low_energy_fires() {
        let margin_milli: i64 = kani::any();
        let uncertified_primes: u64 = kani::any();
        let energy_milli: i64 = kani::any();
        kani::assume(energy_milli < ENERGY_KILL_THRESHOLD_MILLI);
        let t = GovTelemetry { energy_milli, margin_milli, uncertified_primes };
        assert!(kill_fires(&t));
    }
}
