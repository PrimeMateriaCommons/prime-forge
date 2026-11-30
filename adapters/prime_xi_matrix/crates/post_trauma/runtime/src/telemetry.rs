//! Capacity telemetry, consent states, and privacy vault (ADR-PT-005).
//! Implements Operational Binding B1 (Three-way sensor classification)
//! and Operational Binding B3 (Independent 30-Day Pilot Ledger).

use crate::core::{AgentId, SCALE};
use serde::{Deserialize, Serialize};

/// Consent state of an agent.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub enum ConsentState {
    Current { expires_at: u64 },
    Stale { expired_at: u64 },
    Revoked { at: u64 },
    Absent,
}

impl ConsentState {
    pub fn is_active_at(&self, now: u64) -> bool {
        match self {
            Self::Current { expires_at } => now <= *expires_at,
            _ => false,
        }
    }
}

/// Three-way sample status (Binding B1).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum SampleStatus {
    /// In calibrated physiological range.
    InRange,
    /// Out of calibrated range; clipped to nearest bound, counted as present, flagged.
    OutOfRangeClipped,
    /// Sensor off or reading absent; triggers 30% missing data rule.
    Missing,
}

/// Raw sensor sample enclosure.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub struct RawSample {
    pub value: Option<u64>,
    pub min_bound: u64,
    pub max_bound: u64,
}

impl RawSample {
    pub fn new(value: Option<u64>, min_bound: u64, max_bound: u64) -> Self {
        Self {
            value,
            min_bound,
            max_bound,
        }
    }

    /// Classify into three-way metric (Binding B1).
    pub fn classify_and_clip(&self) -> (SampleStatus, Option<u64>) {
        match self.value {
            None => (SampleStatus::Missing, None),
            Some(v) if v < self.min_bound => (SampleStatus::OutOfRangeClipped, Some(self.min_bound)),
            Some(v) if v > self.max_bound => (SampleStatus::OutOfRangeClipped, Some(self.max_bound)),
            Some(v) => (SampleStatus::InRange, Some(v)),
        }
    }
}

/// Signed Capacity Card emitted by local vault.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CapacityCard {
    pub subject: AgentId,
    pub window_start: u64,
    pub window_end: u64,
    pub capacity: u64, // Scaled E in [0, 1]
    pub load: u64,
    pub coverage: u64, // fraction of expected samples, Scaled
    pub consent: ConsentState,
    pub zk_attestation_hash: [u8; 32],
    /// Three-way flag (B1): true if any sample was clipped.
    pub out_of_range: bool,
    pub total_samples: usize,
    pub missing_samples: usize,
    pub clipped_samples: usize,
}

impl CapacityCard {
    pub fn is_usable(&self, now: u64) -> bool {
        self.consent.is_active_at(now)
            && self.coverage >= 700_000 // >= 70% coverage
            && self.zk_attestation_hash != [0u8; 32]
    }
}

/// Build CapacityCard using three-way classification (Binding B1).
pub fn build_capacity_card_three_way(
    subject: AgentId,
    window_start: u64,
    window_end: u64,
    samples: &[RawSample],
    load: u64,
    consent: ConsentState,
    zk_attestation_hash: [u8; 32],
) -> CapacityCard {
    let total = samples.len();
    if total == 0 {
        return CapacityCard {
            subject,
            window_start,
            window_end,
            capacity: 0,
            load,
            coverage: 0,
            consent,
            zk_attestation_hash,
            out_of_range: false,
            total_samples: 0,
            missing_samples: 0,
            clipped_samples: 0,
        };
    }

    let mut missing_count = 0;
    let mut clipped_count = 0;
    let mut effective_values: Vec<u64> = Vec::new();

    for s in samples {
        let (status, val) = s.classify_and_clip();
        match status {
            SampleStatus::Missing => {
                missing_count += 1;
            }
            SampleStatus::OutOfRangeClipped => {
                clipped_count += 1;
                if let Some(v) = val {
                    effective_values.push(v);
                }
            }
            SampleStatus::InRange => {
                if let Some(v) = val {
                    effective_values.push(v);
                }
            }
        }
    }

    let present_count = total - missing_count;
    let coverage = ((present_count as u128) * (SCALE as u128) / (total as u128)) as u64;

    // Fail-closed 30% missing rule: missing > 30% triggers E := 0
    let capacity = if coverage < 700_000 || effective_values.is_empty() {
        0
    } else {
        effective_values.sort_unstable();
        let idx = (effective_values.len() - 1) / 4;
        effective_values[idx]
    };

    CapacityCard {
        subject,
        window_start,
        window_end,
        capacity,
        load,
        coverage,
        consent,
        zk_attestation_hash,
        out_of_range: clipped_count > 0,
        total_samples: total,
        missing_samples: missing_count,
        clipped_samples: clipped_count,
    }
}

/// Compute lower-quartile aggregation E_low over a set of capacity cards.
/// E_low = sorted[floor((n - 1) / 4)].
/// If n < 4, returns 0 to enforce conservative lower bound.
pub fn compute_lower_quantile_capacity(cards: &[CapacityCard], now: u64) -> u64 {
    let mut valid_capacities: Vec<u64> = cards
        .iter()
        .filter(|c| c.is_usable(now))
        .map(|c| c.capacity)
        .collect();

    if valid_capacities.len() < 4 {
        return 0;
    }

    valid_capacities.sort_unstable();
    let idx = (valid_capacities.len() - 1) / 4;
    valid_capacities[idx]
}

/// Consent decay function P = max(0, 1 - age / tau).
pub fn consent_freshness_decay(age: u64, tau: u64) -> u64 {
    if tau == 0 || age >= tau {
        0
    } else {
        let remaining = (tau - age) as u128;
        ((remaining * (SCALE as u128)) / (tau as u128)) as u64
    }
}

// ----------------------------------------------------------------------
// Operational Binding B3: Independent 30-Day Pilot Ledger
// ----------------------------------------------------------------------

/// 30-Day Pilot Ledger Entry maintained by empirical lead.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct PilotLedgerEntry {
    pub day: u32, // 1..30
    pub timestamp: u64,
    pub observation_log_hash: [u8; 32],
    pub gate_receipt_hash: [u8; 32],
    pub joint_reconciliation_hash: [u8; 32],
    pub empirical_lead_signature: [u8; 32],
    pub external_committee_attestation: [u8; 32],
}

impl PilotLedgerEntry {
    pub fn new(
        day: u32,
        timestamp: u64,
        observation_log_hash: [u8; 32],
        gate_receipt_hash: [u8; 32],
        empirical_lead_signature: [u8; 32],
        external_committee_attestation: [u8; 32],
    ) -> Self {
        let joint = compute_joint_reconciliation_hash(&observation_log_hash, &gate_receipt_hash);
        Self {
            day,
            timestamp,
            observation_log_hash,
            gate_receipt_hash,
            joint_reconciliation_hash: joint,
            empirical_lead_signature,
            external_committee_attestation,
        }
    }

    /// Verification predicate checking reconciliation hash match, valid day range, and dual signatures.
    pub fn verify_with_expected(&self, expected_joint: [u8; 32]) -> bool {
        self.joint_reconciliation_hash == expected_joint
            && self.empirical_lead_signature != [0u8; 32]
            && self.external_committee_attestation != [0u8; 32]
            && self.day >= 1
            && self.day <= 30
    }

    /// Verification standard per Binding B3:
    /// Joint hash matches reconciliation, and external committee signature is present.
    pub fn verify(&self) -> bool {
        let expected_joint = compute_joint_reconciliation_hash(
            &self.observation_log_hash,
            &self.gate_receipt_hash,
        );
        self.verify_with_expected(expected_joint)
    }
}

/// Compute canonical joint reconciliation hash between physical log and gate receipt.
pub fn compute_joint_reconciliation_hash(obs: &[u8; 32], gate: &[u8; 32]) -> [u8; 32] {
    use sha2::{Digest, Sha256};
    let mut hasher = Sha256::new();
    hasher.update(b"RECONCILIATION_V1:");
    hasher.update(obs);
    hasher.update(gate);
    let out = hasher.finalize();
    let mut res = [0u8; 32];
    res.copy_from_slice(&out);
    res
}
