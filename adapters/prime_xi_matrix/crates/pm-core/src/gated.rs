//! Gated surfaces: interfaces that exist, are typed, and are closed.
//!
//! The roadmap specifies an infrastructure executor that maps a verified
//! command to Kubernetes calls and writes a cryptographic execution receipt,
//! plus a PMD daemon that emits `SIG_GOV_KILL` on drift. Those are real
//! components with real consequences. They are declared here as interfaces with
//! a single gate that defaults to closed, and they are not reachable from
//! [`crate::transducer::run`].
//!
//! This is the honest way to ship the roadmap's shape without shipping the
//! roadmap's blast radius. A closed gate is a typed, tested, reviewed
//! boundary. An absent component is an accident waiting to be reinvented
//! without the gate. The third option, an ungated executor wired into the
//! parser, is what the prototype did.
//!
//! AGENTS.md section 5 pins `haltSilicon = 0` and `isReceipt = 0`. Those are
//! properties of [`crate::transducer`], and they hold regardless of this
//! module. What this module records is the other half: that the *capability* to
//! execute exists as a type but has no constructor available to a caller
//! without an explicit, audited decision.

use serde::{Deserialize, Serialize};

use crate::packet::ClaimPacket;

/// The execution gate. Closed unless a caller constructs an `ExecutionGate`
/// with a capability token, and the only constructor is `ExecutionGate::sealed`.
///
/// The point of the type is that `ExecutionGate::sealed()` is the value every
/// caller gets unless someone writes a second constructor. There is no
/// environment variable, no feature flag, and no config key that opens it,
/// because each of those is a way for a gate to be opened by accident.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct ExecutionGate {
    open: bool,
}

impl ExecutionGate {
    /// The default. Closed.
    pub const SEALED: ExecutionGate = ExecutionGate { open: false };

    /// A closed gate. The only constructor that exists.
    pub const fn sealed() -> Self {
        ExecutionGate::SEALED
    }

    /// Whether the gate permits execution. Always false today.
    pub const fn is_open(&self) -> bool {
        self.open
    }
}

impl Default for ExecutionGate {
    fn default() -> Self {
        ExecutionGate::SEALED
    }
}

/// A side-effecting action, as the executor interface declares it. Never
/// constructed anywhere in this crate.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct PlannedAction {
    /// The packet that was named and would be executed.
    pub packet: ClaimPacket,
    /// The name the transducer assigned. A name, not an authorisation.
    pub name: String,
}

/// The execution interface. Implemented by nothing in this repository.
pub trait Executor {
    /// Execute a planned action. Unreachable: the gate is closed.
    fn execute(&self, action: &PlannedAction, gate: &ExecutionGate) -> Result<ExecutionReceipt, ExecutionRefusal>;
}

/// A cryptographic execution receipt. Never produced in this repository,
/// because nothing implements `Executor` and the gate is closed.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct ExecutionReceipt {
    /// The name the transducer assigned.
    pub name: String,
    /// The certifying hash. Never produced in this repository.
    pub receipt_hash: String,
}

/// Why an execution was refused.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct ExecutionRefusal {
    /// Why execution was refused.
    pub reason: ExecutionRefusalReason,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
/// Why an execution request was refused.
pub enum ExecutionRefusalReason {
    /// The execution gate is closed. The current, expected outcome.
    GateClosed,
    /// The verdict was not `Named`.
    NotNamed,
    /// No receipt capability was presented.
    NoCapability,
}

/// The only executor in this crate: it refuses everything, by construction.
#[derive(Debug, Default, Clone, Copy)]
pub struct SealedExecutor;

impl Executor for SealedExecutor {
    fn execute(&self, _action: &PlannedAction, gate: &ExecutionGate) -> Result<ExecutionReceipt, ExecutionRefusal> {
        if !gate.is_open() {
            return Err(ExecutionRefusal {
                reason: ExecutionRefusalReason::GateClosed,
            });
        }
        // Unreachable while `open` has no constructor that sets it true. Kept
        // as an explicit refusal rather than an `unreachable!()` so that adding
        // an opening constructor later cannot turn this into a panic.
        Err(ExecutionRefusal {
            reason: ExecutionRefusalReason::NoCapability,
        })
    }
}

/// Drift state, as the WardMonitor telemetry surface declares it.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum DriftState {
    /// `rho(t) < 0.85`. Nominal.
    Nominal,
    /// `0.85 <= rho(t) < 1.0`. The Zeno corrective map would activate here.
    Corrective,
    /// `rho(t) >= 1.0`. The roadmap calls for `SIG_GOV_KILL` and an R3-FREEZE.
    ///
    /// Declared, not implemented. A freeze that wipes volatile memory needs a
    /// recovery handshake with dual signatures, and a recovery path that has
    /// not been reviewed is an availability hazard worse than the drift it
    /// prevents. Declaring the state keeps the vocabulary honest.
    FreezeRequired,
}

/// The governance constants the roadmap fixes. Named so they are greppable and
/// so a change to one is a visible diff.
pub mod constants {
    use crate::rational::Rational64;

    /// `epsilon_ag = 1e-6`, the hard stability threshold. Exact.
    pub const EPSILON_AG: Rational64 = Rational64::EPSILON_AG;

    /// The Gate 1 Resonance Tension threshold. Exact.
    pub const RSC_THRESHOLD: Rational64 = Rational64::ONE;

    /// WardMonitor: onset of the corrective map.
    pub const KL_DIVERGENCE_CORRECTIVE: Rational64 = Rational64::from_lowest_terms(17, 20);

    /// WardMonitor: freeze threshold.
    pub const KL_DIVERGENCE_FREEZE: Rational64 = Rational64::ONE;

    /// Nesting budget.
    pub const MAX_DEPTH: usize = super::MAX_DEPTH_LIMIT;
}

/// Re-exported so callers do not have to reach into `moc` for the budget.
pub use crate::moc::MAX_DEPTH_LIMIT;

#[cfg(test)]
mod tests {
    use super::*;
    use crate::packet::{Operator, Source, Spec};

    fn action() -> PlannedAction {
        PlannedAction {
            packet: ClaimPacket {
                spec: Spec {
                    operator: Operator::Deploy,
                    targets: vec![],
                    params: None,
                    anaphor: None,
                    retracts: None,
                },
                source: Source {
                    text: "deploy web-service api".into(),
                    frame: None,
                },
            },
            name: "N-0000000000000000".into(),
        }
    }

    #[test]
    fn the_default_gate_is_closed() {
        assert!(!ExecutionGate::default().is_open());
        assert!(!ExecutionGate::sealed().is_open());
        assert!(!ExecutionGate::SEALED.is_open());
    }

    #[test]
    fn the_sealed_executor_refuses_everything() {
        let e = SealedExecutor;
        let r = e.execute(&action(), &ExecutionGate::sealed()).unwrap_err();
        assert_eq!(r.reason, ExecutionRefusalReason::GateClosed);
    }

    #[test]
    fn no_receipt_is_producible() {
        let e = SealedExecutor;
        for gate in [ExecutionGate::sealed(), ExecutionGate::default()] {
            assert!(e.execute(&action(), &gate).is_err());
        }
    }

    #[test]
    fn governance_constants_are_exact() {
        assert_eq!(constants::EPSILON_AG.to_string(), "1/1000000");
        assert_eq!(constants::RSC_THRESHOLD.to_string(), "1");
        assert_eq!(constants::KL_DIVERGENCE_CORRECTIVE.to_string(), "17/20");
        assert_eq!(constants::KL_DIVERGENCE_FREEZE.to_string(), "1");
    }

    #[test]
    fn drift_states_are_a_closed_set() {
        // Three states, named exactly as the roadmap names them. Adding a state
        // is a contract change.
        let all = [DriftState::Nominal, DriftState::Corrective, DriftState::FreezeRequired];
        assert_eq!(all.len(), 3);
        assert_eq!(
            serde_json::to_string(&DriftState::FreezeRequired).unwrap(),
            "\"freeze_required\""
        );
    }
}
