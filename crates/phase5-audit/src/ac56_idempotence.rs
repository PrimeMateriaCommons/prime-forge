//! AC5.6 — Idempotence precheck.
//!
//! Use PMC|Ξ to regenerate a small known artifact (e.g., a PIRTM proof-core
//! fragment or the LexLean test corpus) and compare to the artifact generated
//! by the parent pipeline.
//! Pass condition: byte-identical, or drift is localized to a named stage and
//! shown to be cone-preserving.

use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;

/// Drift localization information.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DriftLocalization {
    pub stage: String,
    pub is_cone_preserving: bool,
    pub description: String,
}

/// AC5.6 idempotence precheck result.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct IdempotencePrecheck {
    pub artifact_name: String,
    pub parent_artifact_hash: Option<String>,
    pub regenerated_artifact_hash: Option<String>,
    pub byte_identical: bool,
    pub drift_localized: Option<DriftLocalization>,
    pub passed: bool,
}

impl Default for IdempotencePrecheck {
    fn default() -> Self {
        Self {
            artifact_name: "unknown".to_string(),
            parent_artifact_hash: None,
            regenerated_artifact_hash: None,
            byte_identical: false,
            drift_localized: None,
            passed: false,
        }
    }
}

/// Run the idempotence precheck.
///
/// # Arguments
/// * `artifact_name` — Name of the artifact to regenerate
/// * `parent_outputs` — Map from file path to parent pipeline output bytes
/// * `regenerated_outputs` — Map from file path to PMC|Ξ regenerated output bytes
///
/// Returns the IdempotencePrecheck.
pub fn run_idempotence_precheck(
    artifact_name: &str,
    parent_outputs: &BTreeMap<String, Vec<u8>>,
    regenerated_outputs: &BTreeMap<String, Vec<u8>>,
) -> IdempotencePrecheck {
    let mut byte_identical = true;
    let mut drift = None;

    for (path, parent_bytes) in parent_outputs {
        match regenerated_outputs.get(path) {
            Some(regen_bytes) if parent_bytes == regen_bytes => {}
            _ => {
                byte_identical = false;
                drift = Some(DriftLocalization {
                    stage: path.clone(),
                    is_cone_preserving: false, // Would need cone analysis to determine
                    description: format!("Drift at {}", path),
                });
            }
        }
    }

    // Also check for files in regenerated but not in parent
    for path in regenerated_outputs.keys() {
        if !parent_outputs.contains_key(path) {
            byte_identical = false;
            drift = Some(DriftLocalization {
                stage: path.clone(),
                is_cone_preserving: false,
                description: format!("New file in regeneration: {}", path),
            });
        }
    }

    let passed = byte_identical || drift.as_ref().map_or(false, |d| d.is_cone_preserving);

    IdempotencePrecheck {
        artifact_name: artifact_name.to_string(),
        parent_artifact_hash: None,
        regenerated_artifact_hash: None,
        byte_identical,
        drift_localized: drift,
        passed,
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::collections::BTreeMap;

    #[test]
    fn test_idempotent_when_identical() {
        let mut parent = BTreeMap::new();
        parent.insert("artifact.lean".to_string(), b"hello world".to_vec());

        let mut regen = BTreeMap::new();
        regen.insert("artifact.lean".to_string(), b"hello world".to_vec());

        let result = run_idempotence_precheck("test_artifact", &parent, &regen);
        assert!(result.byte_identical);
        assert!(result.passed);
        assert!(result.drift_localized.is_none());
    }

    #[test]
    fn test_not_idempotent_when_different() {
        let mut parent = BTreeMap::new();
        parent.insert("artifact.lean".to_string(), b"v1".to_vec());

        let mut regen = BTreeMap::new();
        regen.insert("artifact.lean".to_string(), b"v2".to_vec());

        let result = run_idempotence_precheck("test_artifact", &parent, &regen);
        assert!(!result.byte_identical);
        assert!(!result.passed);
        assert!(result.drift_localized.is_some());
    }

    #[test]
    fn test_new_file_drift() {
        let mut parent = BTreeMap::new();
        parent.insert("artifact.lean".to_string(), b"hello".to_vec());

        let mut regen = BTreeMap::new();
        regen.insert("artifact.lean".to_string(), b"hello".to_vec());
        regen.insert("extra_file.txt".to_string(), b"extra".to_vec());

        let result = run_idempotence_precheck("test_artifact", &parent, &regen);
        assert!(!result.byte_identical);
        assert!(!result.passed);
    }
}
