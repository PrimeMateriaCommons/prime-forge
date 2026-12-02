//! Parsing of LexLean audit output files (`process.json`).
//!
//! LexLean emits one `process.json` per module audit, containing the
//! `#print axioms` stdout from which the axiom cone is extracted.

use crate::verdict::LexLeanVerdict;
use serde::Deserialize;
use std::collections::HashSet;
use std::path::Path;

/// Parsed LexLean process.json audit output.
#[derive(Debug, Clone, Deserialize)]
pub struct ProcessAudit {
    pub argv: Vec<String>,
    pub executable_sha256: String,
    pub exit_code: i64,
    pub module: String,
    pub stderr: String,
    pub stderr_sha256: String,
    pub stdout: String,
    pub stdout_sha256: String,
    pub tool: String,
}

/// Extracted axiom cone from a process audit.
#[derive(Debug, Clone)]
pub struct AxiomCone {
    pub module: String,
    pub axioms: Vec<String>,
    pub has_axioms: bool,
}

/// Parse a `process.json` file into a `ProcessAudit`.
pub fn parse_process_audit(json: &str) -> Result<ProcessAudit, serde_json::Error> {
    serde_json::from_str(json)
}

/// Extract the axiom cone from LexLean's `#print axioms` stdout.
///
/// LexLean output formats (one theorem per line):
///   - `'Module.Theorem' does not depend on any axioms`  → empty cone
///   - `'Module.Theorem' depends on: [Classical.choice, propext]`  → cone with axioms
///   - `'Module.Theorem' depends on axioms: [Classical.choice]`  → cone with axioms (real format)
///   - Error output on stderr when the theorem doesn't exist
pub fn extract_cone(stdout: &str, module: &str) -> AxiomCone {
    let mut all_axioms: Vec<String> = Vec::new();

    for line in stdout.lines() {
        let trimmed = line.trim();
        if trimmed.is_empty() {
            continue;
        }

        // Case 1: "does not depend on any axioms" — skip, no axioms
        if trimmed.contains("does not depend on any axioms") {
            continue;
        }

        // Case 2: "depends on: [Axiom1, Axiom2]" or "depends on axioms: [Axiom1, Axiom2]"
        let axioms = if let Some(start) = trimmed.find("depends on") {
            let after_dep = &trimmed[start + "depends on".len()..];
            // Find the opening bracket after optional ": axioms" or ": "
            let bracket_start = match after_dep.find('[') {
                Some(idx) => idx,
                None => continue,
            };
            let rest = &after_dep[bracket_start + 1..];
            if let Some(end) = rest.find(']') {
                let inner = &rest[..end];
                inner
                    .split(',')
                    .map(|s| s.trim().trim_matches('\"').trim().to_string())
                    .filter(|s| !s.is_empty())
                    .collect::<Vec<String>>()
            } else {
                continue;
            }
        } else {
            continue;
        };

        all_axioms.extend(axioms);
    }

    let has_axioms = !all_axioms.is_empty();
    AxiomCone {
        module: module.to_string(),
        axioms: all_axioms,
        has_axioms,
    }
}

/// Check if a constant matches a forbidden pattern rule.
///
/// Supports glob-style patterns like `*.native_decide.ax_*`.
pub fn matches_pattern(constant: &str, pattern: &str) -> bool {
    let pattern_parts: Vec<&str> = pattern.split('*').collect();
    if pattern_parts.len() == 1 {
        return constant == pattern;
    }

    // `*` at start, middle, or end
    let mut remaining = constant;
    for (i, part) in pattern_parts.iter().enumerate() {
        if part.is_empty() {
            continue;
        }
        if i == 0 {
            // Pattern starts with this part (or with *)
            if !remaining.starts_with(part) {
                return false;
            }
            remaining = &remaining[part.len()..];
        } else if i == pattern_parts.len() - 1 {
            // Last part
            if !remaining.ends_with(part) {
                return false;
            }
        } else {
            // Middle part — must appear somewhere in remaining
            if let Some(pos) = remaining.find(part) {
                remaining = &remaining[pos + part.len()..];
            } else {
                return false;
            }
        }
    }
    true
}

/// Check if a constant is §4-forbidden.
pub fn is_forbidden(
    constant: &str,
    forbidden: &crate::verdict::ForbiddenSet,
    regime: crate::verdict::PolicyRegime,
) -> bool {
    // Always forbidden regardless of regime
    if forbidden.always_forbidden.iter().any(|f| f == constant) {
        return true;
    }

    // Pattern-matched forbidden
    if forbidden
        .pattern_rules
        .iter()
        .any(|p| matches_pattern(constant, p))
    {
        return true;
    }

    // Regime-forbidden: only under \noaxioms
    if regime == crate::verdict::PolicyRegime::NoAxioms {
        if forbidden.regime_forbidden.iter().any(|f| f == constant) {
            return true;
        }
    }

    false
}

/// Run the scan: read a process.json and corresponding .lex.tex source,
/// apply §4/§4b rules, produce a ScanResult.
pub fn scan_module(
    audit: &ProcessAudit,
    source: Option<&str>,
    forbidden: &crate::verdict::ForbiddenSet,
    declared_extensions: &[crate::verdict::DeclaredExtension],
) -> crate::verdict::ScanResult {
    let cone = extract_cone(&audit.stdout, &audit.module);

    // Determine regime from source
    let regime = source
        .map(|s| parse_regime(s))
        .unwrap_or(crate::verdict::PolicyRegime::Undeclared);

    // Parse declared extensions from source
    let source_declared = source
        .map(|s| parse_declared_extensions(s))
        .unwrap_or_default();

    // Merge with manifest-declared extensions (source takes precedence).
    // Manifest extensions only apply when the source regime permits axioms;
    // \noaxioms modules opt out of all extensions, including manifest ones.
    let manifest_applies = matches!(
        regime,
        crate::verdict::PolicyRegime::AllowAxioms | crate::verdict::PolicyRegime::ExactAxioms
    );
    let mut all_declared: Vec<(String, crate::verdict::ExtensionClassification)> =
        if manifest_applies {
            declared_extensions
                .iter()
                .map(|e| (e.name.clone(), e.classification))
                .collect()
        } else {
            Vec::new()
        };
    for (name, class) in &source_declared {
        if let Some(existing) = all_declared.iter_mut().find(|(n, _)| n == name) {
            existing.1 = *class;
        } else {
            all_declared.push((name.clone(), *class));
        }
    }

    let declared_names: Vec<String> = all_declared.iter().map(|(n, _)| n.clone()).collect();
    let declared_set: HashSet<String> = declared_names.iter().cloned().collect();

    // Find forbidden matches in the observed cone
    let mut forbidden_matches: Vec<String> = Vec::new();
    let mut unknown_constants: Vec<String> = Vec::new();
    let mut over_broad: Vec<String> = Vec::new();

    for axiom in &cone.axioms {
        if is_forbidden(axiom, forbidden, regime) {
            // Check if it's declared as an extension
            if declared_set.contains(axiom) {
                over_broad.push(axiom.clone());
            } else {
                forbidden_matches.push(axiom.clone());
            }
        } else if !declared_set.contains(axiom) {
            unknown_constants.push(axiom.clone());
        }
    }

    // Determine scanner verdict
    let declared_in_cone: bool = declared_set.iter().any(|d| cone.axioms.contains(d));
    let scanner_verdict = if !forbidden_matches.is_empty() || !over_broad.is_empty() {
        crate::verdict::ScannerVerdict::Rejected
    } else if !unknown_constants.is_empty() {
        crate::verdict::ScannerVerdict::UnknownEscalated
    } else if declared_in_cone {
        crate::verdict::ScannerVerdict::Gate3Partial
    } else {
        crate::verdict::ScannerVerdict::Certified
    };

    // LexLean internal verdict: ok if exit_code == 0 and no stderr errors
    let lexlean_verdict = if audit.exit_code == 0 && audit.stderr.trim().is_empty() {
        LexLeanVerdict::Ok
    } else {
        LexLeanVerdict::Fail
    };

    // Check minimal declaration: every declared extension must appear in the cone
    let minimal_declaration = declared_names
        .iter()
        .all(|d| cone.axioms.iter().any(|a| a == d));

    // Over-declared: declared extensions not observed in the cone
    let over_declared: Vec<String> = declared_names
        .iter()
        .filter(|d| !cone.axioms.iter().any(|a| a == *d))
        .cloned()
        .collect();

    // Build extension classifications
    let extension_classifications: Vec<(String, crate::verdict::ExtensionClassification)> =
        all_declared.clone();

    // Build witness
    let witness = build_witness(
        &scanner_verdict,
        &forbidden_matches,
        &over_broad,
        &unknown_constants,
        &declared_names,
        &regime,
        minimal_declaration,
    );

    crate::verdict::ScanResult {
        module: audit.module.clone(),
        theorem: None,
        lexlean_verdict,
        scanner_verdict,
        observed_cone: cone.axioms,
        declared_extensions: declared_names,
        forbidden_matches,
        over_broad_declarations: over_broad,
        over_declared: over_declared.clone(),
        unknown_constants,
        extension_classifications,
        witness,
        minimal_declaration,
    }
}

/// Parse the policy regime from `.lex.tex` source.
///
/// Looks for `\noaxioms`, `\allowaxioms`, or `\exactaxioms` within the source.
pub fn parse_regime(source: &str) -> crate::verdict::PolicyRegime {
    if source.contains("\\noaxioms") {
        crate::verdict::PolicyRegime::NoAxioms
    } else if source.contains("\\exactaxioms") {
        crate::verdict::PolicyRegime::ExactAxioms
    } else if source.contains("\\allowaxioms") {
        crate::verdict::PolicyRegime::AllowAxioms
    } else {
        crate::verdict::PolicyRegime::Undeclared
    }
}

/// Parse declared extensions from `.lex.tex` source.
///
/// Looks for axiom declarations within `\allowaxioms` or `\exactaxioms` blocks.
/// Format: `\axioms{Classical.choice, propext}` or similar.
pub fn parse_declared_extensions(source: &str) -> Vec<(String, crate::verdict::ExtensionClassification)> {
    let mut extensions = Vec::new();

    // Simple extraction: look for axiom names in the source that match known patterns
    // In production, this would parse the actual policy block structure
    for line in source.lines() {
        let trimmed = line.trim();
        if trimmed.contains("\\axioms") || trimmed.contains("axioms:") || trimmed.contains("\\exactaxioms") {
            // Extract names between braces or brackets
            if let Some(start) = trimmed.find('{') {
                if let Some(end) = trimmed[start + 1..].find('}') {
                    let inner = &trimmed[start + 1..start + 1 + end];
                    for name in inner.split(',') {
                        let name = name.trim();
                        if !name.is_empty() {
                            extensions.push((name.to_string(), crate::verdict::ExtensionClassification::Unclassified));
                        }
                    }
                }
            }
        }
    }

    extensions
}

/// Build a human-readable witness for the scan result.
fn build_witness(
    verdict: &crate::verdict::ScannerVerdict,
    forbidden_matches: &[String],
    over_broad: &[String],
    unknown_constants: &[String],
    declared: &[String],
    regime: &crate::verdict::PolicyRegime,
    minimal: bool,
) -> String {
    match verdict {
        crate::verdict::ScannerVerdict::Certified => {
            format!("certified: module {} is PA-clean; cone is empty or §4-allowed; regime={:?}", declared.first().cloned().unwrap_or_default(), regime)
        }
        crate::verdict::ScannerVerdict::Gate3Partial => {
            let decl_list = declared.join(", ");
            let min_note = if minimal { "minimal" } else { "non-minimal" };
            format!(
                "gate3_partial: declared extensions [{}] are §4b-permitted but not PA-clean; regime={:?}; declaration is {}",
                decl_list, regime, min_note
            )
        }
        crate::verdict::ScannerVerdict::Rejected => {
            let forbidden_list = forbidden_matches.join(", ");
            let over_list = over_broad.join(", ");
            format!(
                "rejected: §4-forbidden constants in cone [{}] or over-broad declarations [{}]",
                forbidden_list, over_list
            )
        }
        crate::verdict::ScannerVerdict::UnknownEscalated => {
            let unknown_list = unknown_constants.join(", ");
            format!(
                "unknown_escalated: constants not in §4 and not declared: [{}]",
                unknown_list
            )
        }
    }
}

/// Load a `process.json` file from disk.
pub fn load_process_audit<P: AsRef<Path>>(path: P) -> Result<ProcessAudit, Box<dyn std::error::Error>> {
    let content = std::fs::read_to_string(path)?;
    let audit: ProcessAudit = serde_json::from_str(&content)?;
    Ok(audit)
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::verdict::{ForbiddenSet, PolicyRegime};

    #[test]
    fn test_extract_cone_empty() {
        let stdout = "'LexLeanExample.Main.add_zero' does not depend on any axioms\n";
        let cone = extract_cone(stdout, "LexLeanExample.Main");
        assert!(!cone.has_axioms);
        assert_eq!(cone.axioms.len(), 0);
    }

    #[test]
    fn test_extract_cone_with_axioms() {
        let stdout = "'Scales.xRC1' depends on: [\"Classical.choice\", \"propext\", \"Quot.sound\"]\n";
        let cone = extract_cone(stdout, "Scales.xRC1");
        assert!(cone.has_axioms);
        assert_eq!(cone.axioms, vec!["Classical.choice", "propext", "Quot.sound"]);
    }

    #[test]
    fn test_matches_pattern() {
        assert!(matches_pattern("foo.native_decide.ax_1_2", "*.native_decide.ax_*"));
        assert!(!matches_pattern("foo_bar", "*.native_decide.ax_*"));
        assert!(matches_pattern("sorryAx", "sorryAx"));
    }

    #[test]
    fn test_is_forbidden_noaxioms() {
        let forbidden = ForbiddenSet::default();
        assert!(is_forbidden("sorryAx", &forbidden, PolicyRegime::NoAxioms));
        assert!(is_forbidden("Classical.choice", &forbidden, PolicyRegime::NoAxioms));
        assert!(!is_forbidden("Classical.choice", &forbidden, PolicyRegime::AllowAxioms));
    }

    #[test]
    fn test_parse_regime() {
        assert_eq!(
            parse_regime("\\begin{lexlean}{M}\\noaxioms\\end{lexlean}"),
            PolicyRegime::NoAxioms
        );
        assert_eq!(
            parse_regime("\\begin{lexlean}{M}\\allowaxioms\\end{lexlean}"),
            PolicyRegime::AllowAxioms
        );
        assert_eq!(
            parse_regime("\\begin{lexlean}{M}\\exactaxioms\\end{lexlean}"),
            PolicyRegime::ExactAxioms
        );
    }
}
