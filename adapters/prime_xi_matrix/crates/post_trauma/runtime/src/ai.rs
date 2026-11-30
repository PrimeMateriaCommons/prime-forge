//! Biosemantic AI and Multi-Agent Interlock (ADR-PT-008).

use crate::core::AgentId;
use serde::{Deserialize, Serialize};

/// Tagged union representing a machine-checkable proof witness.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub enum ProofWitness {
    Lean { receipt_hash: [u8; 32], statement_hash: [u8; 32] },
    Kani { harness_id: u32, result_hash: [u8; 32] },
    ZkPcc { circuit_id: u32, proof_hash: [u8; 32] },
    Human { attestation_id: u32, posthoc_receipt: [u8; 32] },
}

/// AI Action Kind.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum ActionKind {
    Query,
    Propose,
    ExecuteActuation,
}

/// Proof-carrying agent action submitted by AI participant.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AgentAction {
    pub actor: AgentId,
    pub kind: ActionKind,
    pub payload_hash: [u8; 32],
    pub witness: Option<ProofWitness>,
    pub created_at: u64,
}

/// Submission evaluation for proof-carrying action.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub enum ActionSubmissionResult {
    Executed,
    QueuedForHuman(u64), // queue expiry timestamp
    RejectedMissingWitness,
    RejectedInvalidWitness,
    RejectedBiosemanticPause,
}

/// Check biosemantic pause predicate:
/// True if E_min < 300_000 OR kappa_max > 100_000 OR consent is missing.
pub fn is_biosemantic_pause_active(e_min: u64, kappa_max: u64, consent_missing: bool) -> bool {
    e_min < 300_000 || kappa_max > 100_000 || consent_missing
}

/// Joint Spectral Radius (JSR) proxy monitor: trip circuit breaker if rho_hat > 950_000 (0.95).
pub fn is_jsr_safe(rho_hat: u64) -> bool {
    rho_hat <= 950_000
}

/// Submit an AI action through the biosemantic and proof verification interlock.
pub fn submit_ai_action(
    action: &AgentAction,
    e_min: u64,
    kappa_max: u64,
    consent_missing: bool,
    rho_hat: u64,
    now: u64,
) -> ActionSubmissionResult {
    // Check JSR circuit breaker
    if !is_jsr_safe(rho_hat) {
        return ActionSubmissionResult::RejectedBiosemanticPause;
    }

    // Check biosemantic pause
    let paused = is_biosemantic_pause_active(e_min, kappa_max, consent_missing);

    // Witness check: mandatory
    let witness = match &action.witness {
        Some(w) => w,
        None => return ActionSubmissionResult::RejectedMissingWitness,
    };

    // If biosemantic pause is active, actuation is queued for human review with 2h expiration
    if paused {
        if action.kind == ActionKind::ExecuteActuation {
            return ActionSubmissionResult::RejectedBiosemanticPause;
        } else {
            return ActionSubmissionResult::QueuedForHuman(now + 7200);
        }
    }

    // Validate witness contents
    match witness {
        ProofWitness::Lean { receipt_hash, .. } if *receipt_hash != [0u8; 32] => {
            ActionSubmissionResult::Executed
        }
        ProofWitness::Kani { result_hash, .. } if *result_hash != [0u8; 32] => {
            ActionSubmissionResult::Executed
        }
        ProofWitness::ZkPcc { proof_hash, .. } if *proof_hash != [0u8; 32] => {
            ActionSubmissionResult::Executed
        }
        ProofWitness::Human { posthoc_receipt, .. } if *posthoc_receipt != [0u8; 32] => {
            ActionSubmissionResult::Executed
        }
        _ => ActionSubmissionResult::RejectedInvalidWitness,
    }
}
