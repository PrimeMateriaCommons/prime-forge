//! Contraction coefficient and recovery certificates (ADR-PT-003).
//! Implements Operational Binding B4: Certified Truncation Metric.

use crate::core::{C_MAX, E_MIN, KAPPA_MAX};
use serde::{Deserialize, Serialize};

/// Half-life of healthy recovery: 139 units.
pub const RECOVERY_HALF_LIFE: u64 = 139;

/// Recovery budget allocated by governance: 192 units.
pub const RECOVERY_BUDGET: u64 = 192;

/// Certified truncation error bound epsilon_trunc = 1 unit (10^-6 in Scaled units).
pub const EPSILON_TRUNC: u64 = 1;

/// Raw contractivity check: c <= C_MAX (0.995).
pub fn contractive_check(c: u64) -> bool {
    c <= C_MAX
}

/// Contraction check with certified truncation bound (Binding B4):
/// c_computed + EPSILON_TRUNC <= C_MAX.
/// Guarantees that discretization deflation cannot masquerade an unsafe process as contractive.
pub fn contractive_check_with_truncation(c_computed: u64) -> bool {
    c_computed.saturating_add(EPSILON_TRUNC) <= C_MAX
}

/// Detailed contraction verdict reporting raw, truncation margin, and effective bound.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub struct ContractionVerdict {
    pub c_computed: u64,
    pub epsilon_trunc: u64,
    pub c_effective: u64,
    pub is_contractive: bool,
}

pub fn evaluate_contraction_verdict(c_computed: u64) -> ContractionVerdict {
    let c_eff = c_computed.saturating_add(EPSILON_TRUNC);
    ContractionVerdict {
        c_computed,
        epsilon_trunc: EPSILON_TRUNC,
        c_effective: c_eff,
        is_contractive: c_eff <= C_MAX,
    }
}

/// Recovery half-life is strictly within allocated recovery budget: 139 <= 192.
pub fn recovery_half_life_within_budget() -> bool {
    RECOVERY_HALF_LIFE <= RECOVERY_BUDGET
}

/// Target healthy state predicate: E >= 650_000 and kappa <= 50_000.
pub fn target_healthy(e: u64, kappa: u64) -> bool {
    e >= E_MIN && kappa <= KAPPA_MAX
}

/// No-collapse invariant: contractive dynamics (with truncation safety) AND entering target healthy zone.
pub fn no_collapse(c: u64, e: u64, kappa: u64) -> bool {
    contractive_check_with_truncation(c) && target_healthy(e, kappa)
}

/// Recovery Certificate issued upon verifying non-collapse dynamics.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RecoveryCertificate {
    pub certificate_id: [u8; 32],
    pub contractivity_coeff: u64,
    pub epsilon_trunc: u64,
    pub effective_contractivity: u64,
    pub target_capacity: u64,
    pub target_curvature: u64,
    pub half_life: u64,
    pub budget: u64,
    pub timestamp: u64,
    pub expires_at: u64,
}

impl RecoveryCertificate {
    pub fn issue(
        certificate_id: [u8; 32],
        c: u64,
        e: u64,
        kappa: u64,
        timestamp: u64,
        validity_duration: u64,
    ) -> Option<Self> {
        if no_collapse(c, e, kappa) && recovery_half_life_within_budget() {
            Some(Self {
                certificate_id,
                contractivity_coeff: c,
                epsilon_trunc: EPSILON_TRUNC,
                effective_contractivity: c.saturating_add(EPSILON_TRUNC),
                target_capacity: e,
                target_curvature: kappa,
                half_life: RECOVERY_HALF_LIFE,
                budget: RECOVERY_BUDGET,
                timestamp,
                expires_at: timestamp.saturating_add(validity_duration),
            })
        } else {
            None
        }
    }

    pub fn is_valid_at(&self, now: u64) -> bool {
        now >= self.timestamp && now <= self.expires_at && no_collapse(
            self.contractivity_coeff,
            self.target_capacity,
            self.target_curvature,
        )
    }
}
