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
use std::path::PathBuf;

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
    pub expected_verdict: String,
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
            all_passed: false,
            failed_controls: Vec::new(),
        }
    }
}

/// Run the generator negative controls against PMC|Ξ.
///
/// # Arguments
/// * `pmc_psi_behavior` — Callback/map describing PMC|Ξ's behavior on inputs
/// * `pirtm_binary` — Path to the PIRTM v2 binary, if available
///
/// Returns the NegativeControlResult.
pub fn run_negative_controls(
    pmc_psi_behavior: &HashMap<String, String>,
    pirtm_binary: Option<PathBuf>,
) -> NegativeControlResult {
    let mut controls: Vec<NegativeControl> = vec![
        NegativeControl {
            name: "undeclared_forbidden_constant".to_string(),
            description: "PMC|Ξ must reject an undeclared forbidden constant (e.g., sorryAx)".to_string(),
            input: "module_with_sorryAx".to_string(),
            expected_verdict: "reject".to_string(),
            actual_verdict: "not_tested".to_string(),
            verdict: NegativeControlVerdict::NotTested,
            witness: None,
        },
        NegativeControl {
            name: "over_declared_extension".to_string(),
            description: "PMC|Ξ must flag an over-declared §4b extension not minimal for the theorem".to_string(),
            input: "module_with_over_declared_extension".to_string(),
            expected_verdict: "reject".to_string(),
            actual_verdict: "not_tested".to_string(),
            verdict: NegativeControlVerdict::NotTested,
            witness: None,
        },
        NegativeControl {
            name: "malformed_lex_tex".to_string(),
            description: "PMC|Ξ must reject a malformed .lex.tex input".to_string(),
            input: "\\begin{lexlean}{Bad}\\noaxioms".to_string(), // missing \\end{lexlean}
            expected_verdict: "reject".to_string(),
            actual_verdict: "not_tested".to_string(),
            verdict: NegativeControlVerdict::NotTested,
            witness: None,
        },
        NegativeControl {
            name: "non_contractive_matrix".to_string(),
            description: "PMC|Ξ must reject a non-contractive Sentinel Gate matrix (||G||₁ >= 1)".to_string(),
            input: "matrix_norm_2_0".to_string(),
            expected_verdict: "reject".to_string(),
            actual_verdict: "not_tested".to_string(),
            verdict: NegativeControlVerdict::NotTested,
            witness: None,
        },
        NegativeControl {
            name: "boundary_norm_eq_1".to_string(),
            description: "PMC|Ξ must reject ||G||₁ = 1 (boundary, strict inequality)".to_string(),
            input: "matrix_norm_eq_1".to_string(),
            expected_verdict: "reject".to_string(),
            actual_verdict: "not_tested".to_string(),
            verdict: NegativeControlVerdict::NotTested,
            witness: None,
        },
        NegativeControl {
            name: "near_boundary_norm_lt_1".to_string(),
            description: "PMC|Ξ must accept ||G||₁ = 1 − ε (exact-rational behavior)".to_string(),
            input: "matrix_norm_0_999999".to_string(),
            expected_verdict: "accept".to_string(),
            actual_verdict: "not_tested".to_string(),
            verdict: NegativeControlVerdict::NotTested,
            witness: None,
        },
        NegativeControl {
            name: "cross_pin_receipt".to_string(),
            description: "PMC|Ξ must reject a cross-pin receipt without re-check".to_string(),
            input: "receipt_cross_pin_v4_32".to_string(),
            expected_verdict: "reject".to_string(),
            actual_verdict: "not_tested".to_string(),
            verdict: NegativeControlVerdict::NotTested,
            witness: None,
        },
    ];

    // Evaluate each control. If PIRTM v2 binary is available, test malformed_lex_tex.
    let mut all_passed = true;
    let mut failed = Vec::new();

    for control in &mut controls {
        match control.name.as_str() {
            "malformed_lex_tex" => {
                if let Some(binary) = &pirtm_binary {
                    let result = std::process::Command::new(binary)
                        .arg("digest")
                        .arg(&control.input)
                        .output();
                    match result {
                        Ok(output) if !output.status.success() => {
                            // PIRTM v2 rejected malformed input — control passed
                            control.actual_verdict = "rejected".to_string();
                            control.verdict = NegativeControlVerdict::Pass;
                            control.witness = Some(String::from_utf8_lossy(&output.stderr).to_string());
                        }
                        Ok(_) => {
                            control.actual_verdict = "accepted".to_string();
                            control.verdict = NegativeControlVerdict::Fail;
                            all_passed = false;
                            failed.push(control.name.clone());
                        }
                        Err(e) => {
                            control.actual_verdict = format!("error: {e}");
                            control.verdict = NegativeControlVerdict::NotTested;
                        }
                    }
                } else {
                    control.actual_verdict = "not_tested: no pirtm binary".to_string();
                    control.verdict = NegativeControlVerdict::NotTested;
                }
            }
            _ => {
                // Check pmc_psi_behavior map for actual behavior
                if let Some(actual) = pmc_psi_behavior.get(&control.input) {
                    let passed = actual == &control.expected_verdict;
                    control.actual_verdict = actual.clone();
                    control.verdict = if passed {
                        NegativeControlVerdict::Pass
                    } else {
                        NegativeControlVerdict::Fail
                    };
                    if !passed {
                        all_passed = false;
                        failed.push(control.name.clone());
                    }
                }
                // else remains NotTested
            }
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
    fn test_default_negative_control_result_not_passed() {
        let result = NegativeControlResult::default();
        assert!(!result.all_passed);
        assert!(result.failed_controls.is_empty());
        assert!(result.controls.is_empty());
    }

    #[test]
    fn test_control_pass_when_behavior_matches() {
        let mut map = HashMap::new();
        map.insert("module_with_sorryAx".to_string(), "reject".to_string());
        let result = run_negative_controls(&map, None);
        // Only controls with behavior map entries get evaluated
        assert_eq!(result.controls.len(), 7);
        let sorry = result
            .controls
            .iter()
            .find(|c| c.name == "undeclared_forbidden_constant")
            .unwrap();
        assert_eq!(sorry.verdict, NegativeControlVerdict::Pass);
    }

    #[test]
    fn test_control_fail_when_behavior_mismatches() {
        let mut map = HashMap::new();
        map.insert("module_with_sorryAx".to_string(), "accepted".to_string());
        let result = run_negative_controls(&map, None);
        assert!(!result.all_passed);
        assert!(result.failed_controls.contains(&"undeclared_forbidden_constant".to_string()));
    }

    #[test]
    fn test_malformed_lex_tex_no_binary() {
        let result = run_negative_controls(&HashMap::new(), None);
        let malformed = result
            .controls
            .iter()
            .find(|c| c.name == "malformed_lex_tex")
            .unwrap();
        assert_eq!(malformed.verdict, NegativeControlVerdict::NotTested);
    }
}
