//! UORust/prismpm → gate-scan cone bridge (Gap 3).
//!
//! The Gap 3 artifact is the `.holo` archive prismpm emits. A UORC/HOLO `.holo`
//! embeds a `lexlean/lexicon-closure/1` section whose `modules[].declarations[]`
//! each carry an `axiom_policy: { axioms: [...], kind: "none"|"exact" }`. This
//! bridge extracts that per-declaration cone, computes the union cone over the
//! artifact, and compares it against the declared primes (§4b, ADR-0016 option
//! a) using the same forbidden-set classification the gate-scan wrapper applies.
//!
//! It emits an `artifact-translation.json` recording whether the prismpm
//! artifact's cone is preserved relative to the source's declared extensions.

use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use std::collections::BTreeSet;

/// The §4-forbidden set, mirroring `crates/gate-scanner/policy.toml`.
pub const ALWAYS_FORBIDDEN: &[&str] = &["sorryAx"];
pub const REGIME_FORBIDDEN: &[&str] = &["Classical.choice", "propext", "Quot.sound"];

/// Declared primes (ADR-0016 option a) — the §4b extension set.
pub const DECLARED_PRIMES: &[&str] = &["Classical.choice", "Quot.sound", "propext"];

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct DeclarationCone {
    pub lean_name: String,
    pub axioms: Vec<String>,
    pub kind: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct TranslationReport {
    pub schema: String,
    pub artifact: String,
    pub artifact_sha256: String,
    pub declarations_scanned: usize,
    pub union_cone: Vec<String>,
    pub declared_primes: Vec<String>,
    pub forbidden_matches: Vec<String>,
    pub unknown_constants: Vec<String>,
    pub cone_preserved: bool,
    pub delta: Vec<String>,
    pub delta_finding: Option<String>,
    pub residual: Vec<String>,
}

fn sha256_hex(data: &[u8]) -> String {
    format!("{:x}", Sha256::digest(data))
}

/// Extract every `axiom_policy` object from a `.holo` artifact's text.
///
/// The generated closure embeds `"axiom_policy":{"axioms":[...],"kind":"..."}`.
/// We scan the raw bytes (the archive interleaves binary sections with JSON, so
/// a full structural parse is not possible without the HOLO reader) and pull
/// each policy plus the nearest preceding `lean_name`.
pub fn extract_declarations(holo_bytes: &[u8]) -> Vec<DeclarationCone> {
    let text = String::from_utf8_lossy(holo_bytes);
    let bytes = text.as_bytes();
    let needle = b"\"axiom_policy\":";
    let mut out = Vec::new();
    let mut search = 0;
    while let Some(rel) = find_subslice(&bytes[search..], needle) {
        let at = search + rel;
        // Parse the axioms array.
        let after = &bytes[at + needle.len()..];
        let open = match find_subslice(after, b"[") {
            Some(i) => i,
            None => break,
        };
        let close = match find_subslice(&after[open..], b"]") {
            Some(i) => open + i,
            None => break,
        };
        let inner = String::from_utf8_lossy(&after[open + 1..close]);
        let axioms: Vec<String> = inner
            .split(',')
            .map(|s| s.trim().trim_matches('"').to_string())
            .filter(|s| !s.is_empty())
            .collect();
        // Parse the kind field that follows.
        let kind = parse_kind(&after[close..]);
        // lean_name may precede or follow the policy within the declaration.
        let before = String::from_utf8_lossy(&bytes[search..at]);
        let after_s = String::from_utf8_lossy(&after[close..]);
        let lean_name = before
            .rfind("\"lean_name\":\"")
            .map(|p| {
                let s = &before[p + "\"lean_name\":\"".len()..];
                s.split('"').next().unwrap_or("").to_string()
            })
            .or_else(|| {
                after_s.find("\"lean_name\":\"").map(|p| {
                    let s = &after_s[p + "\"lean_name\":\"".len()..];
                    s.split('"').next().unwrap_or("").to_string()
                })
            })
            .unwrap_or_default();
        out.push(DeclarationCone {
            lean_name,
            axioms,
            kind,
        });
        search = at + needle.len();
    }
    out
}

fn parse_kind(bytes: &[u8]) -> String {
    let s = String::from_utf8_lossy(bytes);
    if let Some(p) = s.find("\"kind\":\"") {
        let rest = &s[p + "\"kind\":\"".len()..];
        return rest.split('"').next().unwrap_or("").to_string();
    }
    String::new()
}

fn find_subslice(haystack: &[u8], needle: &[u8]) -> Option<usize> {
    if needle.is_empty() || haystack.len() < needle.len() {
        return None;
    }
    haystack
        .windows(needle.len())
        .position(|w| w == needle)
}

/// Build the translation report from an artifact's declaration cones.
pub fn build_report(artifact: &str, holo_bytes: &[u8]) -> TranslationReport {
    let decls = extract_declarations(holo_bytes);

    let mut union: BTreeSet<String> = BTreeSet::new();
    for d in &decls {
        for a in &d.axioms {
            union.insert(a.clone());
        }
    }
    let union_cone: Vec<String> = union.iter().cloned().collect();

    let declared: BTreeSet<String> = DECLARED_PRIMES.iter().map(|s| s.to_string()).collect();
    let always: BTreeSet<String> = ALWAYS_FORBIDDEN.iter().map(|s| s.to_string()).collect();
    let regime: BTreeSet<String> = REGIME_FORBIDDEN.iter().map(|s| s.to_string()).collect();

    let forbidden_matches: Vec<String> = union_cone
        .iter()
        .filter(|c| always.contains(*c))
        .cloned()
        .collect();
    let unknown_constants: Vec<String> = union_cone
        .iter()
        .filter(|c| !declared.contains(*c) && !always.contains(*c))
        .cloned()
        .collect();

    // Cone preserved: no always-forbidden constant, and every cone constant is a
    // declared prime. Regime-forbidden constants are allowed because declared.
    let cone_preserved =
        forbidden_matches.is_empty() && union_cone.iter().all(|c| declared.contains(c));

    let delta: Vec<String> = union_cone
        .iter()
        .filter(|c| regime.contains(*c) || always.contains(*c))
        .cloned()
        .collect();
    let delta_finding = if cone_preserved {
        None
    } else {
        Some(format!(
            "prismpm .holo cone not preserved: forbidden={:?} unknown={:?}",
            forbidden_matches, unknown_constants
        ))
    };

    TranslationReport {
        schema: "prime/artifact-translation/1".to_string(),
        artifact: artifact.to_string(),
        artifact_sha256: sha256_hex(holo_bytes),
        declarations_scanned: decls.len(),
        union_cone,
        declared_primes: declared.iter().cloned().collect(),
        forbidden_matches,
        unknown_constants,
        cone_preserved,
        delta,
        delta_finding,
        residual: vec![
            "Cone preservation is established over the union of per-declaration axiom_policy a prismpm .holo archive embeds; it does not establish the archive's binary layout refines the source semantics (Gap 3 full scope).".to_string(),
            "The certified/hand translator differential is UORust's own; this bridge consumes the emitted .holo axiom_policy, not the differential itself.".to_string(),
        ],
    }
}

/// Convenience: hash of the report's canonical JSON, for content addressing.
pub fn report_digest(report: &TranslationReport) -> String {
    let json = serde_json::to_vec(report).unwrap_or_default();
    sha256_hex(&json)
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::fs;
    use std::path::Path;

    #[test]
    fn extract_empty_cone() {
        let holo = br#"{"declarations":[{"axiom_policy":{"axioms":[],"kind":"none"},"kind":"structure","lean_name":"Foo"}]}"#;
        let d = extract_declarations(holo);
        assert_eq!(d.len(), 1);
        assert_eq!(d[0].lean_name, "Foo");
        assert!(d[0].axioms.is_empty());
        assert_eq!(d[0].kind, "none");
    }

    #[test]
    fn extract_declared_cone() {
        let holo = br#"[{"axiom_policy":{"axioms":["Quot.sound","propext"],"kind":"exact"},"lean_name":"bar"}]"#;
        let d = extract_declarations(holo);
        assert_eq!(d[0].axioms, vec!["Quot.sound", "propext"]);
        assert_eq!(d[0].kind, "exact");
    }

    #[test]
    fn preserved_when_all_declared() {
        let holo = br#"[{"axiom_policy":{"axioms":["propext"],"kind":"exact"},"lean_name":"a"},
                          {"axiom_policy":{"axioms":[],"kind":"none"},"lean_name":"b"}]"#;
        let r = build_report("a.holo", holo);
        assert!(r.cone_preserved);
        assert_eq!(r.declarations_scanned, 2);
        assert!(r.forbidden_matches.is_empty());
    }

    #[test]
    fn not_preserved_with_sorry() {
        let holo = br#"[{"axiom_policy":{"axioms":["sorryAx"],"kind":"exact"},"lean_name":"a"}]"#;
        let r = build_report("a.holo", holo);
        assert!(!r.cone_preserved);
        assert_eq!(r.forbidden_matches, vec!["sorryAx"]);
    }

    #[test]
    fn not_preserved_with_unknown() {
        let holo = br#"[{"axiom_policy":{"axioms":["Some.other"],"kind":"exact"},"lean_name":"a"}]"#;
        let r = build_report("a.holo", holo);
        assert!(!r.cone_preserved);
        assert_eq!(r.unknown_constants, vec!["Some.other"]);
    }

    #[test]
    fn parse_real_prismpm_holo() {
        let p = Path::new(
            "/run/media/multiplic/AGI/prismagi/mount/PIRTM/prime-forge/apps/phase7-federation/app/.prism/build/phase-7-federation-boundary.holo",
        );
        if !p.is_file() {
            return;
        }
        let bytes = fs::read(p).unwrap();
        let r = build_report("phase-7-federation-boundary.holo", &bytes);
        assert!(r.declarations_scanned > 0);
        assert!(r.cone_preserved);
        assert!(r.forbidden_matches.is_empty());
    }
}