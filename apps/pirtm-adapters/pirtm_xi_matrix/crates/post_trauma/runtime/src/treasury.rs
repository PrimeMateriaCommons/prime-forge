//! Legal, Treasury, and Dignity Controls (ADR-PT-010).

use crate::core::AgentId;
use serde::{Deserialize, Serialize};

/// Dual-entity legal separation boundary.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LegalWall {
    pub civic_members: Vec<AgentId>,
    pub operator_shareholders: Vec<AgentId>,
}

impl LegalWall {
    pub fn is_partitioned(&self) -> bool {
        for m in &self.civic_members {
            if self.operator_shareholders.contains(m) {
                return false;
            }
        }
        true
    }
}

/// Treasury envelope tracking inflows, committed obligations, and reserve floor.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TreasuryEnvelope {
    pub inflow: u64,
    pub committed: u64,
    pub reserve_floor: u64, // Must be >= 3 months committed
}

impl TreasuryEnvelope {
    pub fn discretionary_budget(&self) -> u64 {
        let reserved = self.committed.saturating_add(self.reserve_floor);
        if self.inflow > reserved {
            self.inflow - reserved
        } else {
            0
        }
    }

    pub fn is_reserve_floor_compliant(&self) -> bool {
        self.reserve_floor >= self.committed.saturating_mul(3)
    }
}

/// Three-way viability evaluation: Financial >= 0.50, Operational >= 0.50, Dignity >= 0.70.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub struct ThreeWayViability {
    pub financial: u64,   // Scaled, >= 500_000
    pub operational: u64, // Scaled, >= 500_000
    pub dignity: u64,     // Scaled, >= 700_000
}

impl ThreeWayViability {
    pub fn is_viable(&self) -> bool {
        self.financial >= 500_000 && self.operational >= 500_000 && self.dignity >= 700_000
    }
}

/// Validate disbursement proposal under dual-control and viability.
pub fn validate_disbursement(
    amount: u64,
    envelope: &TreasuryEnvelope,
    viability: &ThreeWayViability,
    signers: &[AgentId],
    has_board_resolution: bool,
) -> bool {
    if !envelope.is_reserve_floor_compliant() {
        return false;
    }
    if amount > envelope.discretionary_budget() {
        return false;
    }
    if !viability.is_viable() {
        return false;
    }

    // Amount thresholds:
    // > $25,000 (25_000_000_000 in microcents or 25_000 units) requires 2 signers + board resolution
    if amount > 25_000 {
        if signers.len() < 2 || !has_board_resolution {
            return false;
        }
    } else if amount > 2_500 {
        // > $2,500 requires 2 distinct signers
        if signers.len() < 2 {
            return false;
        }
    }

    true
}
