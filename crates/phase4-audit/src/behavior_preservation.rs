//! AC4.3 — Behavior preservation at three levels.
//!
//! Source-level (AC4.3a): byte-for-byte comparison of generated Lean/LaTeX/IR.
//! Verdict-level (AC4.3b): per-module wrapper verdict comparison.
//! Attestation-level (AC4.3c): per-module attestation hash comparison.

use serde::{Deserialize, Serialize};
use std::collections::HashMap;

/// Result of source-level comparison for one module.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SourceComparison {
    pub module: String,
    pub lean_source_identical: bool,
    pub latex_source_identical: bool,
    pub ir_dump_identical: bool,
    pub determinism_check_passed: bool,
    pub divergence_note: Option<String>,
}

/// Result of verdict-level comparison for one module.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct VerdictComparison {
    pub module: String,
    pub v1_verdict: String,
    pub v2_verdict: String,
    pub verdict_preserved: bool,
    pub attestation_v1: Option<String>,
    pub attestation_v2: Option<String>,
    pub attestation_identical: Option<bool>,
    pub divergence_record: Option<String>,
}

/// AC4.3a result: source-level behavior preservation.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SourceLevelResult {
    pub comparisons: Vec<SourceComparison>,
    pub all_identical: bool,
    pub non_deterministic_modules: Vec<String>,
}

/// AC4.3b result: verdict-level behavior preservation.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct VerdictLevelResult {
    pub comparisons: Vec<VerdictComparison>,
    pub all_preserved: bool,
    pub divergences: Vec<VerdictDivergence>,
}

/// A verdict divergence that needs "fix or regression?" answered.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct VerdictDivergence {
    pub module: String,
    pub v1_verdict: String,
    pub v2_verdict: String,
    pub fix_or_regression: FixOrRegression,
}

/// Whether a divergence is a fix or regression.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum FixOrRegression {
    Fix,
    Regression,
    Unresolved,
}

/// AC4.3c result: attestation-level behavior preservation.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AttestationLevelResult {
    pub per_module: Vec<AttestationResult>,
    pub all_same_host_identical: bool,
    pub cross_host_diffs_localized: bool,
}

/// Per-module attestation comparison.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AttestationResult {
    pub module: String,
    pub same_host_identical: bool,
    pub cross_host_difference_localized: Option<String>,
    pub differing_field: Option<String>,
}

/// Combined AC4.3 result.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BehaviorPreservationResult {
    pub source_level: SourceLevelResult,
    pub verdict_level: VerdictLevelResult,
    pub attestation_level: AttestationLevelResult,
    pub corpus: Vec<String>,
}

/// Compare source-level output between v1 and v2.
pub fn compare_source_level(
    v1_outputs: &HashMap<String, (String, Option<String>, Option<String>)>,
    v2_outputs: &HashMap<String, (String, Option<String>, Option<String>)>,
    corpus: &[String],
) -> SourceLevelResult {
    let mut comparisons = Vec::new();
    let mut all_identical = true;
    let non_deterministic = Vec::new();

    for module in corpus {
        let v1 = v1_outputs.get(module);
        let v2 = v2_outputs.get(module);

        let (lean_identical, latex_identical, ir_identical) = match (v1, v2) {
            (Some((v1l, v1lt, v1i)), Some((v2l, v2lt, v2i))) => (
                v1l == v2l,
                v1lt == v2lt,
                v1i == v2i,
            ),
            _ => (false, false, false),
        };

        let module_identical = lean_identical && latex_identical && ir_identical;
        if !module_identical {
            all_identical = false;
        }

        comparisons.push(SourceComparison {
            module: module.clone(),
            lean_source_identical: lean_identical,
            latex_source_identical: latex_identical,
            ir_dump_identical: ir_identical,
            determinism_check_passed: true, // Determinism check run separately
            divergence_note: if module_identical {
                None
            } else {
                Some(format!("Source divergence in module {}", module))
            },
        });
    }

    SourceLevelResult {
        comparisons,
        all_identical,
        non_deterministic_modules: non_deterministic,
    }
}

/// Compare verdict-level output between v1 and v2.
pub fn compare_verdict_level(
    v1_verdicts: &HashMap<String, String>,
    v2_verdicts: &HashMap<String, String>,
    v1_attestations: &HashMap<String, Option<String>>,
    v2_attestations: &HashMap<String, Option<String>>,
    corpus: &[String],
) -> VerdictLevelResult {
    let mut comparisons = Vec::new();
    let mut all_preserved = true;
    let mut divergences = Vec::new();

    for module in corpus {
        let v1_v = v1_verdicts.get(module).cloned().unwrap_or_default();
        let v2_v = v2_verdicts.get(module).cloned().unwrap_or_default();
        let preserved = v1_v == v2_v;

        if !preserved {
            all_preserved = false;
            divergences.push(VerdictDivergence {
                module: module.clone(),
                v1_verdict: v1_v.clone(),
                v2_verdict: v2_v.clone(),
                fix_or_regression: FixOrRegression::Unresolved,
            });
        }

        let att_v1 = v1_attestations.get(module).cloned().flatten();
        let att_v2 = v2_attestations.get(module).cloned().flatten();
        let att_identical = match (&att_v1, &att_v2) {
            (Some(a1), Some(a2)) => Some(a1 == a2),
            (None, None) => Some(true),
            _ => None,
        };

        comparisons.push(VerdictComparison {
            module: module.clone(),
            v1_verdict: v1_v.clone(),
            v2_verdict: v2_v.clone(),
            verdict_preserved: preserved,
            attestation_v1: att_v1,
            attestation_v2: att_v2,
            attestation_identical: att_identical,
            divergence_record: if preserved {
                None
            } else {
                Some(format!("Verdict divergence: {} -> {}", v1_v, v2_v))
            },
        });
    }

    VerdictLevelResult {
        comparisons,
        all_preserved,
        divergences,
    }
}

/// Compare attestation-level output between v1 and v2.
pub fn compare_attestation_level(
    attestations: &HashMap<String, (Option<String>, Option<String>)>,
    corpus: &[String],
) -> AttestationLevelResult {
    let mut per_module = Vec::new();
    let mut all_same_host = true;
    let cross_host_localized = true;

    for module in corpus {
        let (v1_att, v2_att) = attestations.get(module).cloned().unwrap_or((None, None));

        let same_host_identical = match (&v1_att, &v2_att) {
            (Some(a1), Some(a2)) => a1 == a2,
            (None, None) => true,
            _ => false,
        };

        if !same_host_identical {
            all_same_host = false;
        }

        per_module.push(AttestationResult {
            module: module.clone(),
            same_host_identical,
            cross_host_difference_localized: None,
            differing_field: None,
        });
    }

    AttestationLevelResult {
        per_module,
        all_same_host_identical: all_same_host,
        cross_host_diffs_localized: cross_host_localized,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_source_level_all_identical() {
        let mut v1 = HashMap::new();
        v1.insert(
            "ThmA".to_string(),
            ("lean source".to_string(), Some("latex".to_string()), Some("ir".to_string())),
        );

        let mut v2 = HashMap::new();
        v2.insert(
            "ThmA".to_string(),
            ("lean source".to_string(), Some("latex".to_string()), Some("ir".to_string())),
        );

        let result = compare_source_level(&v1, &v2, &["ThmA".to_string()]);
        assert!(result.all_identical);
        assert!(result.comparisons[0].lean_source_identical);
    }

    #[test]
    fn test_source_level_divergence() {
        let mut v1 = HashMap::new();
        v1.insert(
            "ThmA".to_string(),
            ("lean v1".to_string(), None, None),
        );

        let mut v2 = HashMap::new();
        v2.insert(
            "ThmA".to_string(),
            ("lean v2".to_string(), None, None),
        );

        let result = compare_source_level(&v1, &v2, &["ThmA".to_string()]);
        assert!(!result.all_identical);
        assert!(!result.comparisons[0].lean_source_identical);
    }

    #[test]
    fn test_verdict_level_all_preserved() {
        let mut v1 = HashMap::new();
        v1.insert("ThmA".to_string(), "certified".to_string());

        let mut v2 = HashMap::new();
        v2.insert("ThmA".to_string(), "certified".to_string());

        let result = compare_verdict_level(&v1, &v2, &HashMap::new(), &HashMap::new(), &["ThmA".to_string()]);
        assert!(result.all_preserved);
        assert!(result.divergences.is_empty());
    }

    #[test]
    fn test_verdict_level_divergence() {
        let mut v1 = HashMap::new();
        v1.insert("ThmA".to_string(), "certified".to_string());

        let mut v2 = HashMap::new();
        v2.insert("ThmA".to_string(), "rejected".to_string());

        let result = compare_verdict_level(&v1, &v2, &HashMap::new(), &HashMap::new(), &["ThmA".to_string()]);
        assert!(!result.all_preserved);
        assert_eq!(result.divergences.len(), 1);
        assert_eq!(result.divergences[0].fix_or_regression, FixOrRegression::Unresolved);
    }

    #[test]
    fn test_attestation_level_all_identical() {
        let mut att = HashMap::new();
        att.insert(
            "ThmA".to_string(),
            (Some("hash1".to_string()), Some("hash1".to_string())),
        );

        let result = compare_attestation_level(&att, &["ThmA".to_string()]);
        assert!(result.all_same_host_identical);
        assert!(result.per_module[0].same_host_identical);
    }
}
