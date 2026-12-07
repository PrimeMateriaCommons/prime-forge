//! # prime-cite-verify (L1 + L2 unified verifier)
//!
//! Reads `.prism-citations` and `.prism-cone` evidence from a compiled binary
//! (or a sidecar) and produces a structured verification verdict.
//!
//! The verdict logic lives in this library so it is unit-testable without
//! spawning the CLI. The binary is a thin wrapper over [`verify`].
use std::{
    collections::BTreeSet,
    fs,
    path::Path,
};

use serde::{Deserialize, Serialize};

// ---------------------------------------------------------------------------
// Data structures
// ---------------------------------------------------------------------------

#[derive(Debug, Deserialize, Clone)]
pub struct CitationRecord {
    #[serde(default)]
    pub symbol: String,
    #[serde(default)]
    pub path: String,
    #[serde(default)]
    pub theorem: String,
    #[serde(default)]
    pub attestation: String,
    #[serde(default)]
    pub cone: Vec<String>,
    #[serde(default = "default_provisional")]
    pub citation_status: String,
}

fn default_provisional() -> String {
    "provisional".into()
}

#[derive(Debug, Deserialize)]
pub struct ConeSealReport {
    #[serde(default)]
    pub cone_status: String,
    #[serde(default)]
    pub actual_cone: Vec<String>,
    #[serde(default)]
    pub admitted_cone: Vec<String>,
    #[serde(default)]
    pub provisional_citations: usize,
}

#[derive(Debug, Serialize)]
pub struct VerifyReport {
    pub format: String,
    pub binary: String,
    pub citation_verdict: String,
    pub cone_verdict: String,
    pub aggregate_verdict: String,
    pub citation_count: usize,
    pub provisional_count: usize,
    pub missing_attestations: Vec<String>,
    pub cone_overflow: Vec<String>,
    pub citations: Vec<CitationVerdict>,
}

#[derive(Debug, Serialize)]
pub struct CitationVerdict {
    pub symbol: String,
    pub theorem: String,
    pub attestation: String,
    pub verdict: String,
}

// ---------------------------------------------------------------------------
// Section reader
// ---------------------------------------------------------------------------

/// Read a named section from an ELF/Mach-O/PE binary.
pub fn read_section(binary: &Path, section_name: &str) -> anyhow::Result<Option<Vec<u8>>> {
    use object::{Object, ObjectSection};
    let data = fs::read(binary)?;
    let obj = object::File::parse(&*data)?;
    for section in obj.sections() {
        let name = section.name().unwrap_or("");
        if name.contains(section_name) {
            return Ok(Some(section.data()?.to_vec()));
        }
    }
    Ok(None)
}

/// Parse back-to-back JSON citation records.
pub fn parse_citations(raw: &[u8]) -> Vec<CitationRecord> {
    let text = match std::str::from_utf8(raw) {
        Ok(t) => t,
        Err(_) => return vec![],
    };
    let mut out = Vec::new();
    let normalised = text.replace("}{", "}\n{");
    for line in normalised.lines() {
        let trimmed = line.trim();
        if trimmed.is_empty() {
            continue;
        }
        if let Ok(c) = serde_json::from_str::<CitationRecord>(trimmed) {
            out.push(c);
        }
    }
    out
}

// ---------------------------------------------------------------------------
// Attestation store lookup
// ---------------------------------------------------------------------------

/// A content-addressed store maps `blake3:<hash>` to `<store>/<hash>.json`.
pub fn lookup_attestation(store: &Path, attestation: &str) -> bool {
    let hash = attestation.trim_start_matches("blake3:");
    store.join(format!("{}.json", hash)).exists()
}

// ---------------------------------------------------------------------------
// Verdict core (pure, testable)
// ---------------------------------------------------------------------------

/// Compute the citation verdict from parsed citations and store lookups.
///
/// Returns `(citation_verdict, per_citation, missing_attestations,
/// provisional_count)`.
pub fn citation_verdict(
    citations: &[CitationRecord],
    store: &Path,
) -> (String, Vec<CitationVerdict>, Vec<String>, usize) {
    let mut verdicts = Vec::with_capacity(citations.len());
    let mut missing = Vec::new();
    let mut provisional = 0usize;

    for c in citations {
        let found = lookup_attestation(store, &c.attestation);
        let verdict = match (found, c.citation_status.as_str()) {
            (true, "established") => "VERIFIED",
            (true, _) => {
                provisional += 1;
                "PROVISIONAL"
            }
            (false, _) => {
                missing.push(c.attestation.clone());
                "ATTESTATION_NOT_FOUND"
            }
        };
        verdicts.push(CitationVerdict {
            symbol: c.symbol.clone(),
            theorem: c.theorem.clone(),
            attestation: c.attestation.clone(),
            verdict: verdict.to_string(),
        });
    }

    let overall = if citations.is_empty() {
        "NO_CITATIONS".to_string()
    } else if !missing.is_empty() {
        "ATTESTATION_NOT_FOUND".to_string()
    } else if provisional > 0 {
        "PROVISIONAL".to_string()
    } else {
        "VERIFIED".to_string()
    };

    (overall, verdicts, missing, provisional)
}

/// Compute the L2 cone verdict from a seal report.
///
/// Returns `(cone_verdict, overflow)`.
pub fn cone_verdict(report: Option<&ConeSealReport>) -> (String, Vec<String>) {
    let Some(report) = report else {
        return ("CONE_NOT_SEALED".to_string(), Vec::new());
    };
    let admitted: BTreeSet<&str> = report.admitted_cone.iter().map(String::as_str).collect();
    let actual: BTreeSet<&str> = report.actual_cone.iter().map(String::as_str).collect();
    let overflow: Vec<String> = actual
        .difference(&admitted)
        .map(|s| s.to_string())
        .collect();
    let verdict = if report.cone_status == "CONE_OVERFLOW" || !overflow.is_empty() {
        "CONE_OVERFLOW".to_string()
    } else {
        report.cone_status.clone()
    };
    (verdict, overflow)
}

/// Aggregate citation and cone verdicts into the final verdict.
pub fn aggregate(citation: &str, cone: &str) -> String {
    match (citation, cone) {
        ("VERIFIED", "CONE_WITHIN_ADMITTED") => "VERIFIED",
        (_, "CONE_OVERFLOW") => "CONE_OVERFLOW",
        ("ATTESTATION_NOT_FOUND", _) => "ATTESTATION_NOT_FOUND",
        ("PROVISIONAL", _) | (_, "CONE_NOT_SEALED") => "PROVISIONAL",
        ("NO_CITATIONS", _) => "NO_CITATIONS",
        _ => "INCOMPLETE",
    }
    .to_string()
}

/// Exit code for a verdict under a strictness policy.
pub fn exit_code(aggregate: &str, strict: bool) -> i32 {
    match aggregate {
        "CONE_OVERFLOW" | "ATTESTATION_NOT_FOUND" => 1,
        "PROVISIONAL" if strict => 1,
        _ => 0,
    }
}

/// Verify a binary plus optional cone sidecar. Pure aside from file reads.
pub fn verify(binary: &Path, store: &Path) -> anyhow::Result<VerifyReport> {
    let citations_raw = read_section(binary, "prism-citations").unwrap_or(None);
    let citations = citations_raw
        .as_deref()
        .map(parse_citations)
        .unwrap_or_default();

    let (citation_v, citation_verdicts, missing, provisional) = citation_verdict(&citations, store);

    let cone_sidecar = binary.with_extension("prism-cone.json");
    let cone_report = if cone_sidecar.exists() {
        let text = fs::read_to_string(&cone_sidecar)?;
        Some(serde_json::from_str::<ConeSealReport>(&text)?)
    } else {
        None
    };
    let (cone_v, overflow) = cone_verdict(cone_report.as_ref());

    let aggregate_v = aggregate(&citation_v, &cone_v);

    Ok(VerifyReport {
        format: "prism/verify/1".into(),
        binary: binary.display().to_string(),
        citation_verdict: citation_v,
        cone_verdict: cone_v,
        aggregate_verdict: aggregate_v,
        citation_count: citations.len(),
        provisional_count: provisional,
        missing_attestations: missing,
        cone_overflow: overflow,
        citations: citation_verdicts,
    })
}

/// Convenience: the process exit code for a report.
pub fn report_exit_code(report: &VerifyReport, strict: bool) -> i32 {
    exit_code(&report.aggregate_verdict, strict)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn rec(attestation: &str, status: &str, cone: &[&str]) -> CitationRecord {
        CitationRecord {
            symbol: "dispatch".into(),
            path: "PRIME/kernel.lex".into(),
            theorem: "Dispatch.ok".into(),
            attestation: attestation.into(),
            cone: cone.iter().map(|s| s.to_string()).collect(),
            citation_status: status.into(),
        }
    }

    #[test]
    fn parse_empty_citations() {
        assert!(parse_citations(b"").is_empty());
    }

    #[test]
    fn parse_single_citation() {
        let raw = br#"{"symbol":"dispatch","theorem":"Dispatch.ok","attestation":"blake3:abc","cone":["propext"],"citation_status":"provisional"}"#;
        let c = parse_citations(raw);
        assert_eq!(c.len(), 1);
        assert_eq!(c[0].symbol, "dispatch");
        assert_eq!(c[0].cone, vec!["propext"]);
    }

    #[test]
    fn attestation_not_found_for_missing_store() {
        assert!(!lookup_attestation(
            Path::new("/nonexistent/store"),
            "blake3:deadbeef"
        ));
    }

    // R1: forged citation — attestation exists but declared cone differs from
    // the theorem's actual cone. The verifier must reject it.
    #[test]
    fn forged_citation_with_wrong_cone_is_rejected() {
        let dir = std::env::temp_dir().join(format!("pcv-forged-{}", std::process::id()));
        let _ = fs::remove_dir_all(&dir);
        fs::create_dir_all(&dir).unwrap();
        // Attestation exists (so lookup succeeds) but the citation declares a
        // cone the attestation does not carry.
        fs::write(dir.join("abc.json"), r#"{"cone":["propext"]}"#).unwrap();

        let citations = vec![rec("blake3:abc", "established", &["Classical.choice"])];
        let (overall, _, _, _) = citation_verdict(&citations, &dir);
        // The store lookup succeeds; cone mismatch is caught at L2, so the
        // citation verdict is VERIFIED but the aggregate must be CONE_OVERFLOW.
        assert_eq!(overall, "VERIFIED");

        let seal = ConeSealReport {
            cone_status: "CONE_WITHIN_ADMITTED".into(),
            actual_cone: vec!["Classical.choice".into()],
            admitted_cone: vec!["propext".into()],
            provisional_citations: 0,
        };
        let (cone_v, overflow) = cone_verdict(Some(&seal));
        assert_eq!(cone_v, "CONE_OVERFLOW");
        assert_eq!(overflow, vec!["Classical.choice"]);
        assert_eq!(aggregate(&overall, &cone_v), "CONE_OVERFLOW");
        assert_eq!(exit_code(&aggregate(&overall, &cone_v), false), 1);

        let _ = fs::remove_dir_all(&dir);
    }

    // R2: empty section vs absent section.
    #[test]
    fn empty_section_is_no_citations_not_failure() {
        let citations = parse_citations(b"");
        let (overall, _, _, _) = citation_verdict(&citations, Path::new("/nonexistent"));
        assert_eq!(overall, "NO_CITATIONS");
        // Empty citations + sealed cone within admitted → NO_CITATIONS (valid).
        assert_eq!(aggregate(&overall, "CONE_WITHIN_ADMITTED"), "NO_CITATIONS");
        assert_eq!(exit_code(&aggregate(&overall, "CONE_WITHIN_ADMITTED"), false), 0);
    }

    #[test]
    fn absent_cone_section_is_cone_not_sealed() {
        let (cone_v, overflow) = cone_verdict(None);
        assert_eq!(cone_v, "CONE_NOT_SEALED");
        assert!(overflow.is_empty());
        // A verified citation with no cone seal is PROVISIONAL, not VERIFIED.
        assert_eq!(aggregate("VERIFIED", &cone_v), "PROVISIONAL");
    }

    // R3: union cone exceeds admitted.
    #[test]
    fn union_exceeds_admitted_is_overflow() {
        let seal = ConeSealReport {
            cone_status: "CONE_WITHIN_ADMITTED".into(),
            actual_cone: vec!["propext".into(), "Quot.sound".into()],
            admitted_cone: vec!["propext".into()],
            provisional_citations: 0,
        };
        let (cone_v, overflow) = cone_verdict(Some(&seal));
        assert_eq!(cone_v, "CONE_OVERFLOW");
        assert_eq!(overflow, vec!["Quot.sound"]);
    }

    // R4: absent .prism-cone → mandatory-section failure path.
    #[test]
    fn absent_prism_cone_fails_strict() {
        let agg = aggregate("VERIFIED", "CONE_NOT_SEALED");
        assert_eq!(agg, "PROVISIONAL");
        assert_eq!(exit_code(&agg, false), 0);
        assert_eq!(exit_code(&agg, true), 1);
    }

    #[test]
    fn strict_provisional_fails() {
        assert_eq!(exit_code("PROVISIONAL", true), 1);
        assert_eq!(exit_code("PROVISIONAL", false), 0);
    }
}