//! AC5.1 — Build and external Gate 3 audit.
//!
//! PMC|Ξ builds and passes the Phase 3 wrapper's Gate 3 audit — not PIRTM v2's
//! internal verdict. Proves the generated tool is legible to the frozen judge.

use serde::{Deserialize, Serialize};
use std::path::PathBuf;

/// Result of building PMC|Ξ.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BuildResult {
    pub build_succeeded: bool,
    pub build_output: String,
    pub build_sha256: Option<String>,
    pub build_time_ms: u64,
}

/// Result of external Gate 3 audit on PMC|Ξ.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Gate3AuditResult {
    /// Whether the PMC|Ξ process.json files were loaded successfully.
    pub audit_loaded: bool,
    /// Per-module scanner verdicts from the Phase 3 wrapper.
    pub module_verdicts: Vec<ModuleGate3Verdict>,
    /// All modules passed (certified or gate3_partial).
    pub all_passed: bool,
    /// Whether the frozen Phase 3 wrapper was used (not PIRTM v2's internal verdict).
    pub used_frozen_wrapper: bool,
}

/// Per-module Gate 3 verdict from external audit.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ModuleGate3Verdict {
    pub module: String,
    pub scanner_verdict: String,
    pub lexlean_verdict: String,
    pub observed_cone: Vec<String>,
    pub declared_extensions: Vec<String>,
    pub forbidden_matches: Vec<String>,
    pub witness: String,
}

/// AC5.1 combined result.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ExternalAuditResult {
    pub build: BuildResult,
    pub gate3_audit: Gate3AuditResult,
    pub passed: bool,
}

impl Default for ExternalAuditResult {
    fn default() -> Self {
        Self {
            build: BuildResult {
                build_succeeded: false,
                build_output: String::new(),
                build_sha256: None,
                build_time_ms: 0,
            },
            gate3_audit: Gate3AuditResult {
                audit_loaded: false,
                module_verdicts: Vec::new(),
                all_passed: false,
                used_frozen_wrapper: false,
            },
            passed: false,
        }
    }
}

/// Run AC5.1: Build PMC|Ξ and audit it with the Phase 3 Gate 3 wrapper.
///
/// # Arguments
/// * `pmc_dir` — Directory containing PMC|Ξ source/build files
/// * `audit_dir` — Directory containing PMC|Ξ process.json files
/// * `source_dir` — Directory containing PMC|Ξ .lex.tex source files
/// * `manifest_path` — Path to the §4/§4b policy manifest TOML
/// * `wrapper_version` — Version of the frozen Phase 3 wrapper used
///
/// Returns the ExternalAuditResult.
pub fn run_external_audit(
    _pmc_dir: &PathBuf,
    _audit_dir: &PathBuf,
    _source_dir: &PathBuf,
    _manifest_path: &PathBuf,
    _wrapper_version: &str,
) -> ExternalAuditResult {
    // In a real implementation, this would:
    // 1. Build PMC|Ξ using its build system (cargo build, lake build, etc.)
    // 2. Generate process.json files for PMC|Ξ modules via LexLean audit
    // 3. Run gate-scan on those process.json files with the frozen wrapper
    // 4. Compare scanner verdicts against pass criteria
    //
    // Since we cannot build PMC|Ξ (no build system available in this env),
    // we return a default result indicating the audit was not performed.

    ExternalAuditResult::default()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_default_external_audit_not_passed() {
        let result = ExternalAuditResult::default();
        assert!(!result.passed);
        assert!(!result.build.build_succeeded);
        assert!(!result.gate3_audit.all_passed);
        assert!(!result.gate3_audit.used_frozen_wrapper);
    }

    #[test]
    fn test_module_verdict_structure() {
        let verdict = ModuleGate3Verdict {
            module: "PMC.TheoremA".to_string(),
            scanner_verdict: "certified".to_string(),
            lexlean_verdict: "ok".to_string(),
            observed_cone: vec![],
            declared_extensions: vec![],
            forbidden_matches: vec![],
            witness: "Module is PA-clean with no axioms".to_string(),
        };
        assert_eq!(verdict.scanner_verdict, "certified");
        assert_eq!(verdict.observed_cone.len(), 0);
    }
}
