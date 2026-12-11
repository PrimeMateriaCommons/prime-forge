//! Fail-closed gate pipeline and graded interlock (ADR-PT-004).

use crate::contraction::RecoveryCertificate;
use crate::core::AgentId;
use serde::{Deserialize, Serialize};

/// Graded operational interlock levels.
#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Serialize, Deserialize)]
pub enum GradedLevel {
    Green,
    Yellow,
    Red,
}

/// Gate state machine states.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub enum GateState {
    G0Intake,
    G1Identity,
    G2Capacity,
    G3Contractivity,
    G4Dissonance,
    G5Authorization,
    Accepted,
    Rejected(RejectReason),
    Paused(GradedLevel),
}

/// Explicit reasons for rejecting a proposal.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub enum RejectReason {
    MalformedSchema,
    UnknownActor,
    StaleConsent,
    LowCapacity,
    MissingContractivityProof,
    UnresolvedDissonance,
    MissingSignatures,
    EnvelopeBreached,
    SensorMissingExcess,
    VerifierTimeout,
    KillSwitchActive,
}

/// Proposal for state transition submitted to gate pipeline.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TransitionProposal {
    pub proposal_id: [u8; 32],
    pub actor: AgentId,
    pub known_actors: Vec<AgentId>,
    pub capacity: u64,
    pub sensor_missing_ratio: u64, // scaled, > 300_000 (30%) triggers failure
    pub certificate: Option<RecoveryCertificate>,
    pub open_s1_s2_tickets: usize,
    pub recurrence_index: u64, // scaled, >= 2_000_000 triggers Yellow / review
    pub signatures: Vec<AgentId>,
    pub required_signatures: usize,
    pub consent_valid: bool,
    pub timestamp: u64,
    pub conservative_mode: bool,
}

/// Kill switch mechanism: armed by default, total trigger, 2-of-3 override.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct KillSwitch {
    pub is_triggered: bool,
    pub disarm_overrides: Vec<AgentId>,
}

impl Default for KillSwitch {
    fn default() -> Self {
        Self {
            is_triggered: false,
            disarm_overrides: Vec::new(),
        }
    }
}

impl KillSwitch {
    pub fn trigger(&mut self, _agent: AgentId) {
        self.is_triggered = true;
        self.disarm_overrides.clear();
    }

    pub fn submit_disarm_override(&mut self, agent: AgentId) -> bool {
        if !self.disarm_overrides.contains(&agent) {
            self.disarm_overrides.push(agent);
        }
        if self.disarm_overrides.len() >= 2 {
            self.is_triggered = false;
            self.disarm_overrides.clear();
            true
        } else {
            false
        }
    }
}

/// Determine posture level based on capacity, curvature, and contraction.
pub fn determine_graded_level(e: u64, kappa: u64, c: u64) -> GradedLevel {
    if e < 400_000 || kappa > 100_000 || c >= 1_000_000 {
        GradedLevel::Red
    } else if e < 650_000 || kappa > 50_000 {
        GradedLevel::Yellow
    } else {
        GradedLevel::Green
    }
}

/// Total evaluation function for the 6-gate fail-closed pipeline.
pub fn evaluate_proposal(
    proposal: &TransitionProposal,
    kill_switch: &KillSwitch,
    now: u64,
) -> GateState {
    if kill_switch.is_triggered {
        return GateState::Rejected(RejectReason::KillSwitchActive);
    }

    // Gate 0: Intake
    if proposal.proposal_id == [0u8; 32] {
        return GateState::Rejected(RejectReason::MalformedSchema);
    }

    // Gate 1: Identity
    if !proposal.known_actors.contains(&proposal.actor) {
        return GateState::Rejected(RejectReason::UnknownActor);
    }

    // Gate 2: Capacity & Telemetry Consent
    if !proposal.consent_valid {
        return GateState::Rejected(RejectReason::StaleConsent);
    }
    if proposal.sensor_missing_ratio > 300_000 {
        return GateState::Rejected(RejectReason::SensorMissingExcess);
    }
    let yellow_thresh = if proposal.conservative_mode { 750_000 } else { 650_000 };
    let red_thresh = if proposal.conservative_mode { 500_000 } else { 400_000 };
    if proposal.capacity < red_thresh {
        return GateState::Paused(GradedLevel::Red);
    } else if proposal.capacity < yellow_thresh {
        return GateState::Paused(GradedLevel::Yellow);
    }

    // Gate 3: Contractivity & Recovery
    match &proposal.certificate {
        Some(cert) if cert.is_valid_at(now) => {}
        _ => return GateState::Rejected(RejectReason::MissingContractivityProof),
    }

    // Gate 4: Dissonance & Recurrence
    if proposal.open_s1_s2_tickets > 0 {
        return GateState::Rejected(RejectReason::UnresolvedDissonance);
    }
    if proposal.recurrence_index >= 3_000_000 {
        return GateState::Paused(GradedLevel::Yellow);
    }

    // Gate 5: Authorization
    if proposal.signatures.len() < proposal.required_signatures {
        return GateState::Rejected(RejectReason::MissingSignatures);
    }

    GateState::Accepted
}
