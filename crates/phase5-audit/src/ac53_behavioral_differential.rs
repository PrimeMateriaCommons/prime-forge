//! AC5.3 — Behavioral differential on a fixed corpus.
//!
//! PMC|Ξ and PrismPM/PMC v1 must produce equivalent outputs on a corpus covering:
//! accepted modules, rejected modules, §4b-declared modules, over-declared modules,
//! malformed inputs, and cross-pin receipts.
//! Equivalence must be classified as byte-identical, normalized-equivalent,
//! witness-equivalent, or declared-difference.

use serde::{Deserialize, Serialize};
use std::collections::HashMap;

/// Classification of behavioral equivalence.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum BehaviorClass {
    /// Outputs are byte-for-byte identical.
    ByteIdentical,
    /// Outputs are equivalent after normalization (e.g., whitespace, ordering).
    NormalizedEquivalent,
    /// Outputs are equivalent in terms of verdict/witness, not exact bytes.
    WitnessEquivalent,
    /// Difference is declared and justified.
    DeclaredDifference,
    /// Unclassified difference — fails AC5.3.
    Unclassified,
}

/// Per-corpus-entry behavioral result.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CorpusEntry {
    pub input: String,
    pub pmc_v1_output: String,
    pub pmc_psi_output: String,
    pub equivalence_class: BehaviorClass,
    pub normalization_witness: Option<String>,
    pub justification: Option<String>,
}

/// AC5.3 combined result.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BehavioralDifferential {
    pub corpus: Vec<CorpusEntry>,
    pub all_classified: bool,
    pub unclassified_differences: Vec<String>,
    pub total_entries: usize,
}

impl Default for BehavioralDifferential {
    fn default() -> Self {
        Self {
            corpus: Vec::new(),
            all_classified: true,
            unclassified_differences: Vec::new(),
            total_entries: 0,
        }
    }
}

/// Run behavioral differential on a fixed corpus.
///
/// # Arguments
/// * `corpus_inputs` — List of corpus input identifiers
/// * `pmc_v1_outputs` — Map from input to PMC v1 output bytes/string
/// * `pmc_psi_outputs` — Map from input to PMC|Ξ output bytes/string
///
/// Returns the BehavioralDifferential.
pub fn run_behavioral_differential(
    corpus_inputs: &[String],
    pmc_v1_outputs: &HashMap<String, String>,
    pmc_psi_outputs: &HashMap<String, String>,
) -> BehavioralDifferential {
    let mut corpus = Vec::new();
    let mut all_classified = true;
    let mut unclassified = Vec::new();

    for input in corpus_inputs {
        let v1_out = pmc_v1_outputs.get(input);
        let psi_out = pmc_psi_outputs.get(input);

        let (equiv_class, justification) = match (v1_out, psi_out) {
            (Some(v1), Some(psi)) => {
                if v1 == psi {
                    (BehaviorClass::ByteIdentical, Some("Byte-identical output".to_string()))
                } else if normalized_equivalent(v1, psi) {
                    (BehaviorClass::NormalizedEquivalent, Some("Normalized-equivalent output".to_string()))
                } else if witness_equivalent(v1, psi) {
                    (BehaviorClass::WitnessEquivalent, Some("Witness-equivalent output".to_string()))
                } else {
                    all_classified = false;
                    unclassified.push(input.clone());
                    (BehaviorClass::Unclassified, None)
                }
            }
            (None, Some(_)) | (Some(_), None) => {
                all_classified = false;
                unclassified.push(input.clone());
                (BehaviorClass::Unclassified, None)
            }
            (None, None) => {
                (BehaviorClass::ByteIdentical, Some("Both produced no output".to_string()))
            }
        };

        corpus.push(CorpusEntry {
            input: input.clone(),
            pmc_v1_output: v1_out.cloned().unwrap_or_default(),
            pmc_psi_output: psi_out.cloned().unwrap_or_default(),
            equivalence_class: equiv_class,
            normalization_witness: None,
            justification,
        });
    }

    BehavioralDifferential {
        corpus,
        all_classified,
        unclassified_differences: unclassified,
        total_entries: corpus_inputs.len(),
    }
}

/// Check if two outputs are normalized-equivalent (ignoring whitespace, line endings).
fn normalized_equivalent(a: &str, b: &str) -> bool {
    let norm_a: String = a.chars().filter(|c| !c.is_whitespace()).collect();
    let norm_b: String = b.chars().filter(|c| !c.is_whitespace()).collect();
    norm_a == norm_b
}

/// Check if two outputs are witness-equivalent (same verdict/witness, different bytes).
fn witness_equivalent(_a: &str, _b: &str) -> bool {
    // Simplified: in a real implementation, this would parse the output
    // and compare verdict fields, witness fields, etc.
    false
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_byte_identical() {
        let inputs = vec!["test1".to_string()];
        let mut v1 = HashMap::new();
        v1.insert("test1".to_string(), "output A".to_string());
        let mut psi = HashMap::new();
        psi.insert("test1".to_string(), "output A".to_string());

        let result = run_behavioral_differential(&inputs, &v1, &psi);
        assert!(result.all_classified);
        assert_eq!(result.corpus[0].equivalence_class, BehaviorClass::ByteIdentical);
        assert!(result.unclassified_differences.is_empty());
    }

    #[test]
    fn test_normalized_equivalent() {
        let inputs = vec!["test1".to_string()];
        let mut v1 = HashMap::new();
        v1.insert("test1".to_string(), "output A\n".to_string());
        let mut psi = HashMap::new();
        psi.insert("test1".to_string(), "output A".to_string());

        let result = run_behavioral_differential(&inputs, &v1, &psi);
        assert!(result.all_classified);
        assert_eq!(result.corpus[0].equivalence_class, BehaviorClass::NormalizedEquivalent);
    }

    #[test]
    fn test_unclassified_difference() {
        let inputs = vec!["test1".to_string()];
        let mut v1 = HashMap::new();
        v1.insert("test1".to_string(), "output A".to_string());
        let mut psi = HashMap::new();
        psi.insert("test1".to_string(), "output B".to_string());

        let result = run_behavioral_differential(&inputs, &v1, &psi);
        assert!(!result.all_classified);
        assert_eq!(result.unclassified_differences, vec!["test1".to_string()]);
        assert_eq!(result.corpus[0].equivalence_class, BehaviorClass::Unclassified);
    }

    #[test]
    fn test_missing_output() {
        let inputs = vec!["test1".to_string()];
        let mut v1 = HashMap::new();
        v1.insert("test1".to_string(), "output A".to_string());
        let psi = HashMap::new();

        let result = run_behavioral_differential(&inputs, &v1, &psi);
        assert!(!result.all_classified);
        assert_eq!(result.corpus[0].equivalence_class, BehaviorClass::Unclassified);
    }

    #[test]
    fn test_corpus_categories() {
        // Corpus covers: accepted, rejected, §4b-declared, over-declared, malformed, cross-pin
        let inputs = vec![
            "accepted_module".to_string(),
            "rejected_module".to_string(),
            "section4b_declared".to_string(),
            "over_declared".to_string(),
            "malformed_input".to_string(),
            "cross_pin_receipt".to_string(),
        ];
        let mut v1 = HashMap::new();
        let mut psi = HashMap::new();
        for input in &inputs {
            v1.insert(input.clone(), format!("output for {}", input));
            psi.insert(input.clone(), format!("output for {}", input));
        }

        let result = run_behavioral_differential(&inputs, &v1, &psi);
        assert!(result.all_classified);
        assert_eq!(result.total_entries, 6);
    }
}
