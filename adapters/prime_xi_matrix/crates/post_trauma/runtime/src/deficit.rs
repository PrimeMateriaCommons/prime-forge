//! Deficit field and drift calculations (ADR-PT-002).

use crate::core::SCALE;
use serde::{Deserialize, Serialize};

/// Maximum total deficit permitted before rejecting proposal.
pub const MAX_TOTAL_DEFICIT: u64 = 10_000_000;

/// Drift component along an incident channel.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub struct ChannelDrift {
    pub weight: u64,
    pub observed: u64,
    pub expected: u64,
}

impl ChannelDrift {
    pub fn delta(&self) -> u64 {
        if self.observed >= self.expected {
            self.observed - self.expected
        } else {
            self.expected - self.observed
        }
    }

    pub fn contribution(&self) -> u64 {
        let diff = self.delta() as u128;
        let w = self.weight as u128;
        ((w * diff) / (SCALE as u128)) as u64
    }
}

/// Compute total drift from incident channel components.
pub fn compute_drift(components: &[ChannelDrift]) -> u64 {
    let mut total: u128 = 0;
    for c in components {
        total += c.contribution() as u128;
    }
    if total > (MAX_TOTAL_DEFICIT as u128) {
        MAX_TOTAL_DEFICIT
    } else {
        total as u64
    }
}

/// Compute agent deficit: max(0, load - capacity) + drift.
pub fn compute_agent_deficit(load: u64, capacity: u64, drift: u64) -> u64 {
    let excess_load = if load > capacity {
        load - capacity
    } else {
        0
    };
    excess_load.saturating_add(drift)
}

/// Invariant: drift = 0 iff all channel differences are 0 (assuming positive weights).
pub fn is_drift_zero(components: &[ChannelDrift]) -> bool {
    components.iter().all(|c| c.delta() == 0 || c.weight == 0)
}

/// Invariant: Monotonicity check between two component sets of equal length and weights.
pub fn is_drift_monotone(a: &[ChannelDrift], b: &[ChannelDrift]) -> bool {
    if a.len() != b.len() {
        return false;
    }
    let mut componentwise_le = true;
    for i in 0..a.len() {
        if a[i].delta() > b[i].delta() {
            componentwise_le = false;
            break;
        }
    }
    if componentwise_le {
        compute_drift(a) <= compute_drift(b)
    } else {
        true
    }
}
