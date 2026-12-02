//! Phase D audit: cone comparison and generator attestation.
//!
//! Compares generated artifact's cone vs core's cone.
//! Match = trust-preserving; Delta = generator defect.

use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;
use std::fs;
use std::path::Path;

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct ConeAudit {
    pub generated_compiler: String,
    pub core_cone: Vec<String>,
    pub generated_cone: Vec<String>,
    pub classification: String,
    pub delta: Vec<String>,
    pub delta_finding: Option<String>,
    pub theorem_mapping: BTreeMap<String, String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct GeneratorAttestation {
    pub version: String,
    pub generator_id: String,
    pub core_attestation: String,
    pub anchor: String,
    pub content_digest: String,
    pub toolchain: BTreeMap<String, String>,
}

pub fn build_cone_audit(
    core_cone: &[String],
    generated_cone: &[String],
    theorem_mapping: BTreeMap<String, String>,
) -> ConeAudit {
    let mut cc: Vec<String> = core_cone.to_vec();
    let mut gc: Vec<String> = generated_cone.to_vec();
    cc.sort();
    gc.sort();
    cc.dedup();
    gc.dedup();

    // Match: generated cone ⊆ core cone ∪ declared extensions
    // For this audit, declared extensions = core cone (ADR-0016 option a)
    let delta: Vec<String> = gc
        .iter()
        .filter(|x| !cc.contains(x))
        .cloned()
        .collect();

    let classification = if delta.is_empty() {
        "Match".to_string()
    } else {
        "Delta".to_string()
    };

    let delta_finding = if delta.is_empty() {
        None
    } else {
        Some(format!(
            "Generator introduced undeclared constants: {:?}",
            delta
        ))
    };

    ConeAudit {
        generated_compiler: "backend/tensor-expression-lang".to_string(),
        core_cone: cc,
        generated_cone: gc,
        classification,
        delta,
        delta_finding,
        theorem_mapping,
    }
}

pub fn build_attestation(
    core_attestation: &str,
    anchor: &str,
    content_digest: &str,
) -> GeneratorAttestation {
    let mut toolchain = BTreeMap::new();
    toolchain.insert("lexlean".to_string(), "0.4.4".to_string());
    toolchain.insert("prismpm".to_string(), "0.1.0".to_string());
    toolchain.insert("lean".to_string(), "4.32.2".to_string());

    GeneratorAttestation {
        version: "1".to_string(),
        generator_id: "tensor-expression-lang-v1".to_string(),
        core_attestation: core_attestation.to_string(),
        anchor: anchor.to_string(),
        content_digest: content_digest.to_string(),
        toolchain,
    }
}

pub fn write_json<T: Serialize>(path: &Path, value: &T) -> Result<(), String> {
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent)
            .map_err(|e| format!("creating {}: {}", parent.display(), e))?;
    }
    let json = serde_json::to_string_pretty(value)
        .map_err(|e| format!("serializing {}: {}", path.display(), e))?;
    fs::write(path, json).map_err(|e| format!("writing {}: {}", path.display(), e))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_match() {
        let audit = build_cone_audit(
            &["Classical.choice".into()],
            &["Classical.choice".into()],
            BTreeMap::new(),
        );
        assert_eq!(audit.classification, "Match");
        assert!(audit.delta.is_empty());
    }

    #[test]
    fn test_delta() {
        let audit = build_cone_audit(
            &["Classical.choice".into()],
            &["Classical.choice".into(), "Quot.sound".into()],
            BTreeMap::new(),
        );
        assert_eq!(audit.classification, "Delta");
        assert_eq!(audit.delta, vec!["Quot.sound"]);
    }

    #[test]
    fn test_attestation() {
        let att = build_attestation("core-att", "sha256:977e3bfb", "sha256:abc");
        assert_eq!(att.generator_id, "tensor-expression-lang-v1");
        assert!(att.toolchain.contains_key("lean"));
    }
}