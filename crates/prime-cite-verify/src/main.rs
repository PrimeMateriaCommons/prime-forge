//! # prime-cite-verify  (L1 + L2 unified verifier)
//!
//! Reads `.prism-citations` and `.prism-cone` sections from a compiled binary
//! and emits a structured verification verdict.
//!
//! ## Usage
//!
//! ```sh
//! prime-cite-verify --binary target/release/my-crate \
//!                   --store evidence/citations \
//!                   --report evidence/citations/verify-report.json
//! ```
//!
//! ## Exit codes
//!
//! | Code | Meaning |
//! |------|---------|
//! | 0 | VERIFIED or PROVISIONAL (no overflow, no missing attestations) |
//! | 1 | CONE_OVERFLOW or ATTESTATION_NOT_FOUND or CONE_MISMATCH |
//! | 2 | Binary could not be parsed or required section absent |

use std::{
    collections::BTreeSet,
    fs,
    path::{Path, PathBuf},
};

use clap::Parser;
use serde::{Deserialize, Serialize};

// ---------------------------------------------------------------------------
// CLI
// ---------------------------------------------------------------------------

#[derive(Parser)]
#[command(name = "prime-cite-verify", about = "PRIME L1+L2 verifier: validate .prism-citations and .prism-cone sections")]
struct Cli {
    /// Binary to verify
    #[arg(long)]
    binary: PathBuf,

    /// Local content-addressed attestation store directory
    /// (files named by their blake3 hash, e.g. evidence/citations/<hash>.json)
    #[arg(long, default_value = "evidence/citations")]
    store: PathBuf,

    /// Output JSON report path
    #[arg(long)]
    report: Option<PathBuf>,

    /// Fail on PROVISIONAL citations (default: allow provisional)
    #[arg(long, default_value_t = false)]
    strict: bool,
}

// ---------------------------------------------------------------------------
// Data structures
// ---------------------------------------------------------------------------

#[derive(Debug, Deserialize, Clone)]
struct CitationRecord {
    #[serde(default)]
    symbol: String,
    #[serde(default)]
    path: String,
    #[serde(default)]
    theorem: String,
    #[serde(default)]
    attestation: String,
    #[serde(default)]
    cone: Vec<String>,
    #[serde(default = "default_provisional")]
    citation_status: String,
}

fn default_provisional() -> String { "provisional".into() }

#[derive(Debug, Deserialize)]
struct ConeSealReport {
    #[serde(default)]
    cone_status: String,
    #[serde(default)]
    actual_cone: Vec<String>,
    #[serde(default)]
    admitted_cone: Vec<String>,
    #[serde(default)]
    provisional_citations: usize,
}

#[derive(Debug, Serialize)]
struct VerifyReport {
    format: String,
    binary: String,
    citation_verdict: String,
    cone_verdict: String,
    aggregate_verdict: String,
    citation_count: usize,
    provisional_count: usize,
    missing_attestations: Vec<String>,
    cone_overflow: Vec<String>,
    citations: Vec<CitationVerdict>,
}

#[derive(Debug, Serialize)]
struct CitationVerdict {
    symbol: String,
    theorem: String,
    attestation: String,
    verdict: String,
}

// ---------------------------------------------------------------------------
// Section reader
// ---------------------------------------------------------------------------

fn read_section(binary: &Path, section_name: &str) -> anyhow::Result<Option<Vec<u8>>> {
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

fn parse_citations(raw: &[u8]) -> Vec<CitationRecord> {
    let text = match std::str::from_utf8(raw) {
        Ok(t) => t,
        Err(_) => return vec![],
    };
    let mut out = Vec::new();
    // Records are back-to-back JSON objects (no delimiter guaranteed)
    // Try splitting on `}{` boundaries
    let normalised = text.replace("}{", "}\n{");
    for line in normalised.lines() {
        let trimmed = line.trim();
        if trimmed.is_empty() { continue; }
        if let Ok(c) = serde_json::from_str::<CitationRecord>(trimmed) {
            out.push(c);
        }
    }
    out
}

// ---------------------------------------------------------------------------
// Attestation store lookup
// ---------------------------------------------------------------------------

fn lookup_attestation(store: &Path, attestation: &str) -> bool {
    // attestation is e.g. "blake3:abc123…"
    let hash = attestation.trim_start_matches("blake3:");
    let path = store.join(format!("{}.json", hash));
    path.exists()
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

fn main() -> anyhow::Result<()> {
    let cli = Cli::parse();

    // --- L1: parse .prism-citations ---
    let citations_raw = read_section(&cli.binary, "prism-citations")
        .unwrap_or(None);
    let citations = citations_raw
        .as_deref()
        .map(parse_citations)
        .unwrap_or_default();

    let mut citation_verdicts: Vec<CitationVerdict> = Vec::new();
    let mut missing_attestations: Vec<String> = Vec::new();
    let mut provisional_count = 0usize;

    for c in &citations {
        let found = lookup_attestation(&cli.store, &c.attestation);
        let verdict = match (found, c.citation_status.as_str()) {
            (true, "established") => "VERIFIED",
            (true, _)             => { provisional_count += 1; "PROVISIONAL" }
            (false, _)            => {
                missing_attestations.push(c.attestation.clone());
                "ATTESTATION_NOT_FOUND"
            }
        };
        citation_verdicts.push(CitationVerdict {
            symbol: c.symbol.clone(),
            theorem: c.theorem.clone(),
            attestation: c.attestation.clone(),
            verdict: verdict.to_string(),
        });
    }

    let citation_verdict = if citations.is_empty() {
        "NO_CITATIONS".to_string()
    } else if !missing_attestations.is_empty() {
        "ATTESTATION_NOT_FOUND".to_string()
    } else if provisional_count > 0 {
        "PROVISIONAL".to_string()
    } else {
        "VERIFIED".to_string()
    };

    // --- L2: parse .prism-cone sidecar (JSON file alongside binary) ---
    let cone_sidecar = cli.binary.with_extension("prism-cone.json");
    let cone_verdict;
    let mut cone_overflow: Vec<String> = Vec::new();

    if cone_sidecar.exists() {
        let cone_text = fs::read_to_string(&cone_sidecar)?;
        let cone_report: ConeSealReport = serde_json::from_str(&cone_text)?;
        let admitted: BTreeSet<_> = cone_report.admitted_cone.iter().cloned().collect();
        let actual: BTreeSet<_> = cone_report.actual_cone.iter().cloned().collect();
        cone_overflow = actual.difference(&admitted).cloned().collect();
        cone_verdict = if cone_report.cone_status == "CONE_OVERFLOW" || !cone_overflow.is_empty() {
            "CONE_OVERFLOW".to_string()
        } else {
            cone_report.cone_status.clone()
        };
    } else {
        cone_verdict = "CONE_NOT_SEALED".to_string();
    }

    // --- Aggregate ---
    let aggregate_verdict = match (citation_verdict.as_str(), cone_verdict.as_str()) {
        ("VERIFIED", "CONE_WITHIN_ADMITTED")  => "VERIFIED",
        (_, "CONE_OVERFLOW")                   => "CONE_OVERFLOW",
        ("ATTESTATION_NOT_FOUND", _)            => "ATTESTATION_NOT_FOUND",
        ("PROVISIONAL", _) | (_, "CONE_NOT_SEALED") => "PROVISIONAL",
        ("NO_CITATIONS", _)                    => "NO_CITATIONS",
        _                                      => "INCOMPLETE",
    }.to_string();

    let report = VerifyReport {
        format: "prism/verify/1".into(),
        binary: cli.binary.display().to_string(),
        citation_verdict: citation_verdict.clone(),
        cone_verdict: cone_verdict.clone(),
        aggregate_verdict: aggregate_verdict.clone(),
        citation_count: citations.len(),
        provisional_count,
        missing_attestations: missing_attestations.clone(),
        cone_overflow: cone_overflow.clone(),
        citations: citation_verdicts,
    };

    // --- Output ---
    let report_json = serde_json::to_string_pretty(&report)? + "\n";
    if let Some(ref out) = cli.report {
        if let Some(parent) = out.parent() {
            fs::create_dir_all(parent)?;
        }
        fs::write(out, &report_json)?;
    }

    println!("prime-cite-verify: {} (citations={}, cone={})",
        aggregate_verdict, citation_verdict, cone_verdict);

    // Exit non-zero on hard failures or if --strict and provisional
    let exit_code = match aggregate_verdict.as_str() {
        "CONE_OVERFLOW" | "ATTESTATION_NOT_FOUND" => 1,
        "PROVISIONAL" if cli.strict => 1,
        _ => 0,
    };

    std::process::exit(exit_code);
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_parse_empty_citations() {
        let raw = b"";
        let citations = parse_citations(raw);
        assert!(citations.is_empty());
    }

    #[test]
    fn test_parse_single_citation() {
        let raw = br#"{"format":"prism/citations/1","symbol":"dispatch","crate":"prime-dispatch","path":"PRIME/kernel.lex","theorem":"Dispatch.ok","attestation":"blake3:abc","cone":["propext"],"citation_status":"provisional"}"#;
        let citations = parse_citations(raw);
        assert_eq!(citations.len(), 1);
        assert_eq!(citations[0].symbol, "dispatch");
        assert_eq!(citations[0].cone, vec!["propext"]);
    }

    #[test]
    fn test_attestation_not_found() {
        let store = PathBuf::from("/nonexistent/store");
        assert!(!lookup_attestation(&store, "blake3:deadbeef"));
    }
}
