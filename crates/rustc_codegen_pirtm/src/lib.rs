//! `rustc_codegen_pirtm` — nightly codegen backend scaffold (ADR-0003 Phase 3b).
//!
//! This crate is the S4 scaffold: it builds, exposes the contractivity entry
//! point, and performs **no codegen**. The `rustc_codegen_ssa` implementation
//! lands in Phase T, behind the S1 differential (ADR-0058).
//!
//! The seam is [`pirtm_gate_verdict`]: given a lowered operator's L1 norm in
//! fixed point, it returns the Sentinel Gate verdict. Phase 3b wires this to
//! MIR lowering; until then it is exercised directly by the scaffold tests.

use prime_core::ir::FixedPointScalar;
use prime_core::sentinel::{SentinelGate, SpectralVerdict};

/// The contractivity verdict for a lowered operator.
///
/// `norm_1` is the operator's L1 norm in the Gate's fixed-point
/// representation (`2^40` scale). Strict contractivity: `Accept` iff
/// `‖G‖₁ < 1`.
pub fn pirtm_gate_verdict(norm_1: FixedPointScalar) -> SpectralVerdict {
    SentinelGate::evaluate_spectral_norm(norm_1)
}

/// The backend's identity, as reported by `--version` in Phase 3b.
pub const BACKEND_NAME: &str = "rustc_codegen_pirtm";

/// The nightly this backend targets (ADR-0058 S3).
pub const TOOLCHAIN: &str = "nightly-2026-09-17";

#[cfg(test)]
mod tests {
    use super::*;
    use prime_core::ir::SCALE_GOLDILOCKS;

    #[test]
    fn scaffold_reports_its_toolchain() {
        assert_eq!(TOOLCHAIN, "nightly-2026-09-17");
        assert_eq!(BACKEND_NAME, "rustc_codegen_pirtm");
    }

    // The seam must agree with the Gate on the contractive side.
    #[test]
    fn contractive_norm_is_accepted() {
        assert_eq!(
            pirtm_gate_verdict(FixedPointScalar(SCALE_GOLDILOCKS / 2)),
            SpectralVerdict::Accept
        );
    }

    // Boundary is rejected: strict <.
    #[test]
    fn boundary_norm_is_rejected() {
        assert_eq!(
            pirtm_gate_verdict(FixedPointScalar(SCALE_GOLDILOCKS)),
            SpectralVerdict::Reject
        );
    }

    #[test]
    fn expansive_norm_is_rejected() {
        assert_eq!(
            pirtm_gate_verdict(FixedPointScalar(SCALE_GOLDILOCKS * 2)),
            SpectralVerdict::Reject
        );
    }
}