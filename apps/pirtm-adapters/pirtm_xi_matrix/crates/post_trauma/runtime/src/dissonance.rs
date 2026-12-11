//! Dissonance Ops and Phase Mirror Resolution (ADR-PT-006).
//! Implements Operational Binding B2: Three-Run OED Protocol & Independence Aggregation.

use crate::core::{AgentId, SCALE};
use serde::{Deserialize, Serialize};

/// Ticket severity levels.
#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Serialize, Deserialize)]
pub enum Severity {
    S1, // Safety critical: 15-min triage, 24-hr resolution
    S2, // High friction: 1-hr triage, 72-hr resolution
    S3, // Operational drag: 1-day triage, 14-day resolution
    S4, // Low urgency: 1-week triage, 90-day resolution
}

/// Lifecycle states for a Dissonance Ticket.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum TicketState {
    Open,
    Triaged,
    InProgress,
    Resolved,
    Reopened,
    Closed,
}

/// A structured Dissonance Ticket.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DissonanceTicket {
    pub id: [u8; 32],
    pub opened_at: u64,
    pub opened_by: AgentId,
    pub severity: Severity,
    pub signal_class: u32,
    pub affected_agents: Vec<AgentId>,
    pub hypothesis_hash: [u8; 32],
    pub owner: AgentId,
    pub lever_id: u32,
    pub due_at: u64,
    pub state: TicketState,
    pub closure_proof: Option<[u8; 32]>,
}

impl DissonanceTicket {
    pub fn new(
        id: [u8; 32],
        opened_at: u64,
        opened_by: AgentId,
        severity: Severity,
        signal_class: u32,
        affected_agents: Vec<AgentId>,
        hypothesis_hash: [u8; 32],
        owner: AgentId,
        lever_id: u32,
        due_at: u64,
    ) -> Option<Self> {
        if affected_agents.is_empty() {
            return None;
        }
        // Anti-gaming: For S1 and S2, owner must be distinct from opener
        if (severity == Severity::S1 || severity == Severity::S2) && opened_by == owner {
            return None;
        }

        Some(Self {
            id,
            opened_at,
            opened_by,
            severity,
            signal_class,
            affected_agents,
            hypothesis_hash,
            owner,
            lever_id,
            due_at,
            state: TicketState::Open,
            closure_proof: None,
        })
    }

    /// Advance state monotonically through the 5-step loop.
    pub fn advance_to(&mut self, next: TicketState, proof: Option<[u8; 32]>) -> bool {
        match (self.state, next) {
            (TicketState::Open, TicketState::Triaged) => {
                self.state = TicketState::Triaged;
                true
            }
            (TicketState::Triaged, TicketState::InProgress) => {
                self.state = TicketState::InProgress;
                true
            }
            (TicketState::InProgress, TicketState::Resolved) => {
                self.state = TicketState::Resolved;
                true
            }
            (TicketState::Resolved, TicketState::Closed) => {
                if let Some(p) = proof {
                    self.closure_proof = Some(p);
                    self.state = TicketState::Closed;
                    true
                } else {
                    false // Closure requires a valid proof receipt
                }
            }
            (TicketState::Resolved, TicketState::Reopened)
            | (TicketState::Closed, TicketState::Reopened) => {
                self.state = TicketState::Triaged; // Reopened returns to Triaged
                true
            }
            _ => false,
        }
    }
}

/// Compute recurrence index for signal class over a window of closed tickets.
/// recurrence = (count(closed tickets of class) * SCALE) / max(1, count(distinct levers)).
pub fn compute_recurrence_index(tickets: &[DissonanceTicket], signal_class: u32) -> u64 {
    let mut matching_closed = 0;
    let mut levers: Vec<u32> = Vec::new();

    for t in tickets {
        if t.signal_class == signal_class && t.state == TicketState::Closed {
            matching_closed += 1;
            if !levers.contains(&t.lever_id) {
                levers.push(t.lever_id);
            }
        }
    }

    let distinct_levers = levers.len().max(1);
    let num = (matching_closed as u128) * (SCALE as u128);
    (num / (distinct_levers as u128)) as u64
}

// ----------------------------------------------------------------------
// Operational Binding B2: Three-Run OED Protocol
// ----------------------------------------------------------------------

/// Verdict of an independent OED run.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum OedVerdict {
    Pass,
    FailPredicate,
    FailExecution,
}

/// An independent OED Run Result.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct OedRunResult {
    pub run_id: [u8; 32],
    pub environment_hash: [u8; 32],
    pub input_hash: [u8; 32],
    pub verdict: OedVerdict,
}

impl OedRunResult {
    /// Two runs are cryptographically independent iff their run IDs, environments, and inputs are pairwise distinct.
    pub fn is_independent_from(&self, other: &Self) -> bool {
        self.run_id != other.run_id
            && self.environment_hash != other.environment_hash
            && self.input_hash != other.input_hash
    }
}

/// Aggregated outcome of the Three-Run OED Protocol (Binding B2).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum OedAggregationOutcome {
    /// All three agree -> agreement is conclusive verdict.
    AllAgree(OedVerdict),
    /// Two agree, one differs -> majority is verdict, flagged for next-cycle diagnostic escalation.
    MajorityWithFlag {
        verdict: OedVerdict,
        dissenting_verdict: OedVerdict,
        diagnostic_escalation_flag: bool,
    },
    /// All three disagree -> general-property failure; predicate rejected & recompiled.
    AllDisagree {
        predicate_rejected: bool,
    },
    /// Non-independent runs detected -> reject consensus.
    InvalidIndependence,
}

/// Evaluate Three-Run OED Aggregation rule (Binding B2).
pub fn aggregate_three_run_oed(
    r1: &OedRunResult,
    r2: &OedRunResult,
    r3: &OedRunResult,
) -> OedAggregationOutcome {
    // 1. Mandatory Cryptographic Independence Check
    if !r1.is_independent_from(r2)
        || !r2.is_independent_from(r3)
        || !r1.is_independent_from(r3)
    {
        return OedAggregationOutcome::InvalidIndependence;
    }

    // 2. Aggregation rule
    if r1.verdict == r2.verdict && r2.verdict == r3.verdict {
        OedAggregationOutcome::AllAgree(r1.verdict)
    } else if r1.verdict == r2.verdict {
        OedAggregationOutcome::MajorityWithFlag {
            verdict: r1.verdict,
            dissenting_verdict: r3.verdict,
            diagnostic_escalation_flag: true,
        }
    } else if r1.verdict == r3.verdict {
        OedAggregationOutcome::MajorityWithFlag {
            verdict: r1.verdict,
            dissenting_verdict: r2.verdict,
            diagnostic_escalation_flag: true,
        }
    } else if r2.verdict == r3.verdict {
        OedAggregationOutcome::MajorityWithFlag {
            verdict: r2.verdict,
            dissenting_verdict: r1.verdict,
            diagnostic_escalation_flag: true,
        }
    } else {
        OedAggregationOutcome::AllDisagree {
            predicate_rejected: true,
        }
    }
}
