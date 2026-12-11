//! Curvature and holonomy kernel (ADR-PT-002).

use crate::core::{ONE, SCALE, KAPPA_MAX};
use serde::{Deserialize, Serialize};

/// Transport factor along an edge. Scaled around ONE = 1_000_000.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub struct Transport(pub u64);

impl Transport {
    /// Nominal neutral transport = 1.0.
    pub fn nominal() -> Self {
        Self(ONE)
    }

    /// Compose two transports: (T1 * T2) / SCALE.
    pub fn compose(&self, other: &Self) -> Self {
        let prod = (self.0 as u128) * (other.0 as u128);
        Self((prod / (SCALE as u128)) as u64)
    }
}

/// Compute cyclic loop holonomy around triad: loop_ijk = T_ij ∘ T_jk ∘ T_ki.
pub fn loop_holonomy(t_ij: Transport, t_jk: Transport, t_ki: Transport) -> u64 {
    t_ij.compose(&t_jk).compose(&t_ki).0
}

/// Raw holonomy difference from unity: |loop - ONE|.
pub fn kappa_raw(loop_val: u64) -> u64 {
    if loop_val >= ONE {
        loop_val - ONE
    } else {
        ONE - loop_val
    }
}

/// Finite curvature: kappa_fin = kappa_raw / SCALE.
/// In fixed-point scaled units, kappa_raw is directly in Scaled units.
pub fn kappa_fin(loop_val: u64) -> u64 {
    kappa_raw(loop_val)
}

/// Certified log curvature domain radius: 0.10 (100_000).
pub const LOG_DOMAIN_DELTA: u64 = 100_000;

/// Log curvature: returns Some(k) if in certified domain, None otherwise.
pub fn kappa_log(loop_val: u64) -> Option<u64> {
    let raw = kappa_raw(loop_val);
    if raw <= LOG_DOMAIN_DELTA {
        // First-order Taylor approximation for log(1 + x) ~ x in certified domain
        Some(raw)
    } else {
        None
    }
}

/// Triad curvature check against KAPPA_MAX (50_000 = 0.05).
pub fn triad_is_healthy(loop_val: u64) -> bool {
    kappa_fin(loop_val) <= KAPPA_MAX
}

/// Curvature zero iff loop equals ONE exactly.
pub fn is_curvature_zero(loop_val: u64) -> bool {
    loop_val == ONE
}
