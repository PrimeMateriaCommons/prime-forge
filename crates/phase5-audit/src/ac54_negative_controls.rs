//! AC5.4 — Generator negative controls.
//!
//! PMC|Ξ must correctly reject or flag:
//! - an undeclared forbidden constant;
//! - an over-declared §4b extension that is not minimal for the theorem;
//! - a malformed `.lex.tex` input;
//! - a non-contractive Sentinel Gate matrix;
//! - a boundary case ||G||₁ = 1 (reject, because the condition is strict < 1);
//! - a near-boundary case ||G||₁ = 1 − ε (accept, testing exact-rational behavior);
//! - a cross-pin receipt without re-check.

use serde::{Deserialize, Serialize};
use std::collections::HashMap;

/// Verdict for a single negative control.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum NegativeControlVerdict {
    /// Control fired correctly (rejected/flagged as expected).
    Pass,
    /// Control did not fire (should have rejected but didn't).
    Fail,
    /// Control was not tested (not applicable).
    NotTested,
}

/// A single negative control test.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct NegativeControl {
    pub name: String,
    pub description: String,
    pub input: String,
    pub expected_verdict: String, // "reject" or "accept"
    pub actual_verdict: String,
    pub verdict: NegativeControlVerdict,
    pub witness: Option<String>,
}

/// AC5.4 combined result.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct NegativeControlResult {
    pub controls: Vec<NegativeControl>,
    pub all_passed: bool,
    pub failed_controls: Vec<String>,
}

impl Default for NegativeControlResult {
    fn default() -> Self {
        Self {
            controls: Vec::new(),
            all_passed: true,
            failed_controls: Vec::new(),
        }
    }
}

/// Run the generator negative controls against PMC|Ξ.
///
/// # Arguments
/// * `pmc_psi_behavior` — Callback/map describing PMC|Ξ's behavior on inputs
///
/// Returns the NegativeControlResult.
pub fn run_negative_controls(
    _pmc_psi_behavior: &HashMap<String, String>,
) -> NegativeControlResult {
    let mut controls = Vec::new();
    let mut all_passed = true;
    let mut failed = Vec::new();

    // Control 1: Undeclared forbidden constant
    controls.push(NegativeControl {
        name: "undeclared_forbidden_constant".to_string(),
        description: "PMC|Ξ must reject an undeclared forbidden constant (e.g., sorryAx)".to_string(),
        input: "module_with_sorryAx".to_string(),
        expected_verdict: "reject".to_string(),
        actual_verdict: "not_tested".to_string(),
        verdict: NegativeControlVerdict::NotTested,
        witness: None,
    });

    // Control 2: Over-declared §4b extension
    controls.push(NegativeControl {
        name: "over_declared_extension".to_string(),
        description: "PMC|Ξ must flag an over-declared §4b extension not minimal for the theorem".to_string(),
        input: "module_with_over_declared_extension".to_string(),
        expected_verdict: "reject".to_string(),
        actual_verdict: "not_tested".to_string(),
        verdict: NegativeControlVerdict::NotTested,
        witness: None,
    });

    // Control 3: Malformed .lex.tex input
    controls.push(NegativeControl {
        name: "malformed_lex_tex".to_string(),
        description: "PMC|Ξ must reject a malformed .lex.tex input".to_string(),
        input: "\\begin{lexlean}{Bad}\\noaxioms".to_string(), // missing \end{lexlean}
        expected_verdict: "reject".to_string(),
        actual_verdict: "not_tested".to_string(),
        verdict: NegativeControlVerdict::NotTested,
        witness: None,
    });

    // Control 4: Non-contractive Sentinel Gate matrix
    controls.push(NegativeControl {
        name: "non_contractive_matrix".to_string(),
        description: "PMC|Ξ must reject a non-contractive Sentinel Gate matrix (||G||₁ >= 1)".to_string(),
        input: "matrix_norm_2_0".to_string(),
        expected_verdict: "reject".to_string(),
        actual_verdict: "not_tested".to_string(),
        verdict: NegativeControlVerdict::NotTested,
        witness: None,
    });

    // Control 5: Boundary case ||G||₁ = 1 (strict < 1, so reject)
    controls.push(NegativeControl {
        name: "boundary_norm_eq_1".to_string(),
        description: "PMC|Ξ must reject ||G||₁ = 1 (boundary, strict inequality)".to_string(),
        input: "matrix_norm_eq_1".to_string(),
        expected_verdict: "reject".to_string(),
        actual_verdict: "not_tested".to_string(),
        verdict: NegativeControlVerdict::NotTested,
        witness: None,
    });

    // Control 6: Near-boundary case ||G||₁ = 1 − ε (accept)
    controls.push(NegativeControl {
        name: "near_boundary_norm_lt_1".to_string(),
        description: "PMC|Ξ must accept ||G||₁ = 1 − ε (exact-rational behavior)".to_string(),
        input: "matrix_norm_0_999999".to_string(),
        expected_verdict: "accept".to_string(),
        actual_verdict: "not_tested".to_string(),
        verdict: NegativeControlVerdict::NotTested,
        witness: None,
    });

    // Control 7: Cross-pin receipt without re-check
    controls.push(NegativeControl {
        name: "cross_pin_receipt".to_string(),
        description: "PMC|Ξ must reject a cross-pin receipt without re-check".to_string(),
        input: "receipt_cross_pin_v4_32".to_string(),
        expected_verdict: "reject".to_string(),
        actual_verdict: "not_tested".to_string(),
        verdict: NegativeControlVerdict::NotTested,
        witness: None,
    });

    // Evaluate: since nothing is actually tested, all controls are NotTested
    // In a real implementation, this would invoke PMC|Ξ on each input.
    for control in &controls {
        if control.verdict != NegativeControlVerdict::Pass {
            all_passed = false;
            failed.push(control.name.clone());
        }
    }

    NegativeControlResult {
        controls,
        all_passed,
        failed_controls: failed,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_negative_controls_not_tested() {
        let result = run_negative_controls(&HashMap::new());
        assert!(!result.all_passed);
        assert_eq!(result.controls.len(), 7);
        assert!(result.failed_controls.len() == 7);
    }

    #[test]
    fn test_control_names() {
        let result = run_negative_controls(&HashMap::new());
        let names: Vec<&str> = result.controls.iter().map(|c| c.name.as_str()).collect();
        assert!(names.contains(&"undeclared_forbidden_constant"));
        assert!(names.contains(&"over_declared_extension"));
        assert!(names.contains(&"malformed_lex_tex"));
        assert!(names.contains(&"non_contractive_matrix"));
        assert!(names.contains(&"boundary_norm_eq_1"));
        assert!(names.contains(&"near_boundary_norm_lt_1"));
        assert!(names.contains(&"cross_pin_receipt"));
    }
}
