//! Phase A measurement: trust-base staircase and xRC1 comparison.
//!
//! Implements ADR-0017: four ordered measurement runs (C1-Q, C1-zmod5,
//! C1-S3, C3) producing a staircase artifact, plus an xRC1 comparison
//! attributing the classical cone to spectral machinery vs ℚ.

use serde::{Deserialize, Serialize};
use std::fs;
use std::path::Path;

/// Per-condition staircase row (ADR-0017 schema).
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct StaircaseRow {
    pub condition: String,
    pub pa_clean: bool,
    pub non_pa_extension: Vec<String>,
    pub declared_extension: bool,
    pub cone_hash: String,
    pub anchor_used: String,
    pub finding: Option<String>,
}

/// The trust-base staircase artifact.
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct Staircase {
    pub version: String,
    pub phase: String,
    pub title: String,
    pub anchor_used: String,
    pub rows: Vec<StaircaseRow>,
    pub xrc1_ambiguity_resolved: bool,
    pub xrc1_resolution: Option<String>,
}

/// xRC1 comparison artifact.
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct Xrc1Comparison {
    pub version: String,
    pub phase: String,
    pub title: String,
    pub c1_q_cone: Vec<String>,
    pub xrc1_cone: Vec<String>,
    pub c1_q_cleaner_than_xrc1: bool,
    pub matches_xrc1: bool,
    pub resolution: String,
}

/// Axiom cone extracted from a process.json stdout field.
pub fn extract_cone_from_stdout(stdout: &str) -> Vec<String> {
    let mut cone = Vec::new();
    for line in stdout.lines() {
        let line = line.trim();
        if line.contains("does not depend on any axioms") {
            continue;
        }
        if let Some(start) = line.find('[') {
            if let Some(end) = line[start + 1..].find(']') {
                let inner = &line[start + 1..start + 1 + end];
                for name in inner.split(',') {
                    let name = name.trim().trim_matches('"');
                    if !name.is_empty() {
                        cone.push(name.to_string());
                    }
                }
            }
        }
    }
    cone.sort();
    cone.dedup();
    cone
}

/// SHA-256 hash of a string, formatted as `sha256:<hex>`.
pub fn sha256_hex(data: &[u8]) -> String {
    use sha2::{Digest, Sha256};
    let mut hasher = Sha256::new();
    hasher.update(data);
    format!("sha256:{}", hex_encode(&hasher.finalize()))
}

fn hex_encode(bytes: &[u8]) -> String {
    bytes.iter().map(|b| format!("{:02x}", b)).collect()
}

/// Build the staircase from archived probe process.json files.
///
/// Each probe directory must contain a `process.json` with a `stdout` field
/// holding verbatim `#print axioms` output.
pub fn build_staircase(
    probes_dir: &Path,
    anchor: &str,
    probe_order: &[&str],
) -> Result<Staircase, String> {
    let mut rows = Vec::new();
    let mut xrc1_ambiguity_resolved = false;
    let mut xrc1_resolution = None;

    for condition in probe_order {
        let probe_dir = probes_dir.join(condition);
        let process_path = probe_dir.join("process.json");
        if !process_path.exists() {
            return Err(format!(
                "probe {} missing process.json at {}",
                condition,
                process_path.display()
            ));
        }
        let content = fs::read_to_string(&process_path)
            .map_err(|e| format!("reading {}: {}", process_path.display(), e))?;
        let audit: serde_json::Value = serde_json::from_str(&content)
            .map_err(|e| format!("parsing {}: {}", process_path.display(), e))?;
        let stdout = audit
            .get("stdout")
            .and_then(|v| v.as_str())
            .ok_or_else(|| format!("{} missing stdout field", process_path.display()))?;

        let cone = extract_cone_from_stdout(stdout);
        let pa_clean = cone.is_empty();
        let declared_extension = !cone.is_empty();
        let cone_hash = sha256_hex(stdout.as_bytes());

        let finding = if *condition == "C1-Q" && pa_clean {
            xrc1_ambiguity_resolved = true;
            xrc1_resolution = Some(
                "C1-Q is PA-clean (empty cone); xRC1's classical cone is attributed to spectral machinery, not ℚ"
                    .to_string(),
            );
            Some("C1-Q PA-clean: xRC1 classical cone attributed to spectral machinery".to_string())
        } else if *condition == "C1-Q" && !pa_clean {
            xrc1_ambiguity_resolved = true;
            xrc1_resolution = Some(
                "C1-Q cone matches xRC1: ℚ itself is the source of the classical cone"
                    .to_string(),
            );
            Some("C1-Q cone non-empty: ℚ is the source of classical cone".to_string())
        } else if *condition == "C1-zmod5" && pa_clean {
            Some("C1-zmod5 PA-clean: first (a)-pass on non-trivial domain".to_string())
        } else if *condition == "C1-S3" && pa_clean {
            Some("C1-S3 PA-clean: non-commutative inverse is constructive".to_string())
        } else if *condition == "C3" && pa_clean {
            Some("C3 PA-clean: composition closure is definitional".to_string())
        } else {
            None
        };

        rows.push(StaircaseRow {
            condition: condition.to_string(),
            pa_clean,
            non_pa_extension: cone,
            declared_extension,
            cone_hash,
            anchor_used: anchor.to_string(),
            finding,
        });
    }

    Ok(Staircase {
        version: "1".to_string(),
        phase: "A".to_string(),
        title: "Trust-base staircase (Phase A measurement closure)".to_string(),
        anchor_used: anchor.to_string(),
        rows,
        xrc1_ambiguity_resolved,
        xrc1_resolution,
    })
}

/// Build the xRC1 comparison from C1-Q and xRC1 process.json files.
pub fn build_xrc1_comparison(
    c1_q_process: &Path,
    xrc1_process: &Path,
) -> Result<Xrc1Comparison, String> {
    let c1_q_content = fs::read_to_string(c1_q_process)
        .map_err(|e| format!("reading {}: {}", c1_q_process.display(), e))?;
    let c1_q_audit: serde_json::Value = serde_json::from_str(&c1_q_content)
        .map_err(|e| format!("parsing {}: {}", c1_q_process.display(), e))?;
    let c1_q_stdout = c1_q_audit
        .get("stdout")
        .and_then(|v| v.as_str())
        .ok_or_else(|| "C1-Q process.json missing stdout".to_string())?;

    let xrc1_content = fs::read_to_string(xrc1_process)
        .map_err(|e| format!("reading {}: {}", xrc1_process.display(), e))?;
    let xrc1_audit: serde_json::Value = serde_json::from_str(&xrc1_content)
        .map_err(|e| format!("parsing {}: {}", xrc1_process.display(), e))?;
    let xrc1_stdout = xrc1_audit
        .get("stdout")
        .and_then(|v| v.as_str())
        .ok_or_else(|| "xRC1 process.json missing stdout".to_string())?;

    let c1_q_cone = extract_cone_from_stdout(c1_q_stdout);
    let xrc1_cone = extract_cone_from_stdout(xrc1_stdout);

    let c1_q_cleaner = c1_q_cone.len() < xrc1_cone.len();
    let matches = c1_q_cone == xrc1_cone;

    let resolution = if c1_q_cleaner {
        "C1-Q cone is cleaner than xRC1: xRC1's classical cone attributed to spectral machinery, not ℚ"
            .to_string()
    } else if matches {
        "C1-Q matches xRC1: ℚ itself is the source of the classical cone"
            .to_string()
    } else {
        "C1-Q and xRC1 differ but C1-Q is not cleaner: finding requires investigation"
            .to_string()
    };

    Ok(Xrc1Comparison {
        version: "1".to_string(),
        phase: "A".to_string(),
        title: "xRC1 comparison (C1-Q vs xRC1)".to_string(),
        c1_q_cone,
        xrc1_cone,
        c1_q_cleaner_than_xrc1: c1_q_cleaner,
        matches_xrc1: matches,
        resolution,
    })
}

/// Write a JSON artifact to a path, creating parent directories.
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
    fn test_extract_cone_empty() {
        let stdout = "'NatAddZero.add_zero' does not depend on any axioms\n";
        assert!(extract_cone_from_stdout(stdout).is_empty());
    }

    #[test]
    fn test_extract_cone_quoted() {
        let stdout = "'Scales.xRC1' depends on: [\"Classical.choice\", \"propext\", \"Quot.sound\"]\n";
        let cone = extract_cone_from_stdout(stdout);
        assert_eq!(cone, vec!["Classical.choice", "Quot.sound", "propext"]);
    }

    #[test]
    fn test_extract_cone_unquoted() {
        let stdout = "'PIRTM.Invariants.ContractivityBound.pirtm_general_contractivity' depends on axioms: [Classical.choice]\n";
        let cone = extract_cone_from_stdout(stdout);
        assert_eq!(cone, vec!["Classical.choice"]);
    }

    #[test]
    fn test_staircase_all_pa_clean() {
        let dir = std::env::temp_dir().join("phase-a-test-clean");
        let _ = fs::remove_dir_all(&dir);
        for cond in &["C1-Q", "C1-zmod5", "C1-S3", "C3"] {
            let probe = dir.join(cond);
            fs::create_dir_all(&probe).unwrap();
            let json = serde_json::json!({
                "stdout": format!("'{}' does not depend on any axioms\n", cond)
            });
            fs::write(
                probe.join("process.json"),
                serde_json::to_string(&json).unwrap(),
            )
            .unwrap();
        }
        let staircase = build_staircase(&dir, "sha256:977e3bfb", &["C1-Q", "C1-zmod5", "C1-S3", "C3"]).unwrap();
        assert_eq!(staircase.rows.len(), 4);
        assert!(staircase.rows.iter().all(|r| r.pa_clean));
        assert!(staircase.xrc1_ambiguity_resolved);
        let _ = fs::remove_dir_all(&dir);
    }

    #[test]
    fn test_staircase_xrc1_nonclean() {
        let dir = std::env::temp_dir().join("phase-a-test-xrc1");
        let _ = fs::remove_dir_all(&dir);
        for cond in &["C1-Q", "C1-zmod5", "C1-S3", "C3"] {
            let probe = dir.join(cond);
            fs::create_dir_all(&probe).unwrap();
            let stdout: String = if *cond == "C1-Q" {
                "'C1Q.c1_q' depends on axioms: [Classical.choice, propext, Quot.sound]\n".to_string()
            } else {
                format!("'{}' does not depend on any axioms\n", cond)
            };
            let json = serde_json::json!({ "stdout": stdout });
            fs::write(
                probe.join("process.json"),
                serde_json::to_string(&json).unwrap(),
            )
            .unwrap();
        }
        let staircase = build_staircase(&dir, "sha256:977e3bfb", &["C1-Q", "C1-zmod5", "C1-S3", "C3"]).unwrap();
        assert!(!staircase.rows[0].pa_clean);
        assert!(staircase.xrc1_ambiguity_resolved);
        assert!(staircase.xrc1_resolution.as_ref().unwrap().contains("ℚ itself"));
        let _ = fs::remove_dir_all(&dir);
    }

    #[test]
    fn test_xrc1_comparison_cleaner() {
        let dir = std::env::temp_dir().join("phase-a-test-cmp");
        let _ = fs::remove_dir_all(&dir);
        fs::create_dir_all(&dir).unwrap();

        let c1q = dir.join("c1q.json");
        fs::write(&c1q, r#"{"stdout":"'C1Q.c1_q' does not depend on any axioms\n"}"#).unwrap();

        let xrc1 = dir.join("xrc1.json");
        fs::write(
            &xrc1,
            r#"{"stdout":"'Scales.xRC1' depends on: [\"Classical.choice\", \"propext\", \"Quot.sound\"]\n"}"#,
        )
        .unwrap();

        let cmp = build_xrc1_comparison(&c1q, &xrc1).unwrap();
        assert!(cmp.c1_q_cleaner_than_xrc1);
        assert!(!cmp.matches_xrc1);
        assert!(cmp.resolution.contains("spectral machinery"));
        let _ = fs::remove_dir_all(&dir);
    }
}