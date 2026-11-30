//! AC5.7 — No auditor capture.
//!
//! If the Phase 3 wrapper (gate-scan) is inside PMC|Ξ, it must have a separate
//! attestation and must be audited by the frozen wrapper, not by itself.
//! Pass condition: no component in the generated set is the sole judge of its
//! own correctness.

use serde::{Deserialize, Serialize};

/// Auditor capture check result.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AuditorCaptureCheck {
    pub wrapper_inside_generated_set: bool,
    pub wrapper_has_separate_attestation: bool,
    pub wrapper_audited_by_frozen_wrapper: bool,
    pub capture_detected: bool,
    pub finding: Option<String>,
}

impl Default for AuditorCaptureCheck {
    fn default() -> Self {
        Self {
            wrapper_inside_generated_set: false,
            wrapper_has_separate_attestation: false,
            wrapper_audited_by_frozen_wrapper: false,
            capture_detected: false,
            finding: None,
        }
    }
}

/// Run the auditor capture check.
///
/// # Arguments
/// * `wrapper_inside` — Whether the Phase 3 wrapper is inside PMC|Ξ's generated set
/// * `separate_attestation` — Whether the wrapper has a separate attestation
/// * `audited_by_frozen` — Whether the wrapper is audited by the frozen wrapper (not itself)
///
/// Returns the AuditorCaptureCheck.
pub fn check_auditor_capture(
    wrapper_inside: bool,
    separate_attestation: bool,
    audited_by_frozen: bool,
) -> AuditorCaptureCheck {
    let capture_detected = wrapper_inside && (!separate_attestation || !audited_by_frozen);

    let finding = if capture_detected {
        Some(
            "AC5.7 FINDING: Auditor capture detected. The Phase 3 wrapper is inside PMC|Ξ \
             but is either not separately attested or not audited by the frozen wrapper."
                .to_string(),
        )
    } else if wrapper_inside && separate_attestation && audited_by_frozen {
        Some(
            "AC5.7 MITIGATED: Phase 3 wrapper is inside PMC|Ξ but has separate attestation \
             and is audited by the frozen wrapper. Auditor capture is avoided."
                .to_string(),
        )
    } else {
        None
    };

    AuditorCaptureCheck {
        wrapper_inside_generated_set: wrapper_inside,
        wrapper_has_separate_attestation: separate_attestation,
        wrapper_audited_by_frozen_wrapper: audited_by_frozen,
        capture_detected,
        finding,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_no_capture_when_wrapper_outside() {
        let result = check_auditor_capture(false, false, false);
        assert!(!result.wrapper_inside_generated_set);
        assert!(!result.capture_detected);
        assert!(result.finding.is_none());
    }

    #[test]
    fn test_capture_when_wrapper_inside_without_attestation() {
        let result = check_auditor_capture(true, false, false);
        assert!(result.wrapper_inside_generated_set);
        assert!(result.capture_detected);
        assert!(result.finding.is_some());
        assert!(result.finding.unwrap().contains("Auditor capture detected"));
    }

    #[test]
    fn test_capture_when_wrapper_inside_not_audited_by_frozen() {
        let result = check_auditor_capture(true, true, false);
        assert!(result.capture_detected);
    }

    #[test]
    fn test_no_capture_when_wrapper_inside_properly_audited() {
        let result = check_auditor_capture(true, true, true);
        assert!(result.wrapper_inside_generated_set);
        assert!(!result.capture_detected);
        assert!(result.finding.is_some());
        assert!(result.finding.unwrap().contains("MITIGATED"));
    }
}
