//! Integration tests for the Gate 3 Scanner (Phase 3a).
//!
//! Validates AC3.1 classification correctness:
//! - nat-add-zero: certified (PA-clean, no axioms)
//! - xRC1: gate3_partial (declared classical extensions)
//! - TextRequest: gate3_partial (declared classical extension)
//! - TS-08: rejected (native_decide.ax_* in cone)
//! - TS-09: rejected (sorryAx in cone)

use gate_scanner::audit::{load_process_audit, scan_module};
use gate_scanner::verdict::{DeclaredExtension, ExtensionClassification, ForbiddenSet, PolicyManifest};
use std::path::PathBuf;

fn fixture_dir(name: &str) -> PathBuf {
    PathBuf::from(env!("CARGO_MANIFEST_DIR"))
        .join("tests")
        .join("fixtures")
        .join(name)
}

fn load_manifest() -> PolicyManifest {
    let manifest_path = PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("policy.toml");
    let content = std::fs::read_to_string(&manifest_path).expect("policy.toml not found");
    toml::from_str(&content).expect("failed to parse policy.toml")
}

fn scan_fixture(name: &str) -> gate_scanner::verdict::ScanResult {
    let dir = fixture_dir(name);
    let audit_path = dir.join("process.json");
    let audit = load_process_audit(&audit_path).unwrap_or_else(|e| {
        panic!("failed to load process.json for {}: {}", name, e)
    });

    let tex_path = dir.join(format!("{}.lex.tex", name_to_module(name)));
    let source = std::fs::read_to_string(&tex_path).ok();

    let manifest = load_manifest();
    scan_module(
        &audit,
        source.as_deref(),
        &manifest.forbidden,
        &manifest.declared_extensions,
    )
}

fn name_to_module(name: &str) -> String {
    match name {
        "nat-add-zero" => "NatAddZero".to_string(),
        "xRC1" => "Scales".to_string(),
        "TextRequest" => "TextRequest".to_string(),
        "TS-08" => "TS08".to_string(),
        "TS-09" => "TS09".to_string(),
        _ => name.to_string(),
    }
}

#[test]
fn test_nat_add_zero_certified() {
    let result = scan_fixture("nat-add-zero");
    assert_eq!(result.scanner_verdict, gate_scanner::verdict::ScannerVerdict::Certified);
    assert_eq!(result.lexlean_verdict, gate_scanner::verdict::LexLeanVerdict::Ok);
    assert!(result.observed_cone.is_empty(), "nat-add-zero should have empty cone");
    assert!(result.forbidden_matches.is_empty());
    assert!(result.unknown_constants.is_empty());
    assert!(result.witness.contains("certified"));
}

#[test]
fn test_xrc1_gate3_partial() {
    let result = scan_fixture("xRC1");
    assert_eq!(result.scanner_verdict, gate_scanner::verdict::ScannerVerdict::Gate3Partial);
    assert_eq!(result.lexlean_verdict, gate_scanner::verdict::LexLeanVerdict::Ok);
    assert_eq!(
        result.observed_cone,
        vec!["Classical.choice", "propext", "Quot.sound"]
    );
    assert!(!result.declared_extensions.is_empty());
    assert!(result.forbidden_matches.is_empty(), "declared extensions should not be flagged as forbidden");
    assert!(result.witness.contains("gate3_partial"));
}

#[test]
fn test_text_request_gate3_partial() {
    let result = scan_fixture("TextRequest");
    assert_eq!(result.scanner_verdict, gate_scanner::verdict::ScannerVerdict::Gate3Partial);
    assert_eq!(result.lexlean_verdict, gate_scanner::verdict::LexLeanVerdict::Ok);
    assert_eq!(result.observed_cone, vec!["Classical.choice"]);
    assert!(!result.declared_extensions.is_empty());
    assert!(result.witness.contains("gate3_partial"));
}

#[test]
fn test_ts08_rejected_native_decide() {
    let result = scan_fixture("TS-08");
    assert_eq!(result.scanner_verdict, gate_scanner::verdict::ScannerVerdict::Rejected);
    assert!(!result.forbidden_matches.is_empty(), "TS-08 should have forbidden matches");
    assert!(result
        .forbidden_matches
        .iter()
        .any(|m| m.contains("native_decide")), "TS-08 should match native_decide pattern");
    assert!(result.witness.contains("rejected"));
}

#[test]
fn test_ts09_rejected_sorry_ax() {
    let result = scan_fixture("TS-09");
    assert_eq!(result.scanner_verdict, gate_scanner::verdict::ScannerVerdict::Rejected);
    assert!(!result.forbidden_matches.is_empty(), "TS-09 should have forbidden matches");
    assert!(result
        .forbidden_matches
        .iter()
        .any(|m| m == "sorryAx"), "TS-09 should match sorryAx");
    assert!(result.witness.contains("rejected"));
}

#[test]
fn test_lexlean_ok_scanner_rejected() {
    // TS-08 and TS-09 should have LexLean `ok` (consistent) but scanner `rejected`
    for name in ["TS-08", "TS-09"] {
        let result = scan_fixture(name);
        assert_eq!(
            result.lexlean_verdict,
            gate_scanner::verdict::LexLeanVerdict::Ok,
            "{} should be LexLean ok (consistent) but scanner rejected",
            name
        );
        assert_eq!(
            result.scanner_verdict,
            gate_scanner::verdict::ScannerVerdict::Rejected,
            "{} should be scanner rejected (§4 violation)",
            name
        );
    }
}

#[test]
fn test_verdict_separation() {
    // The two audits are independent: LexLean ok does not imply scanner certified
    let xrc1 = scan_fixture("xRC1");
    assert_eq!(xrc1.lexlean_verdict, gate_scanner::verdict::LexLeanVerdict::Ok);
    assert_eq!(xrc1.scanner_verdict, gate_scanner::verdict::ScannerVerdict::Gate3Partial);

    let nat = scan_fixture("nat-add-zero");
    assert_eq!(nat.lexlean_verdict, gate_scanner::verdict::LexLeanVerdict::Ok);
    assert_eq!(nat.scanner_verdict, gate_scanner::verdict::ScannerVerdict::Certified);
}

#[test]
fn test_over_broad_declaration() {
    // A module that declares sorryAx as an extension should be rejected (over-broad)
    let manifest = PolicyManifest {
        forbidden: ForbiddenSet {
            always_forbidden: vec!["sorryAx".to_string()],
            pattern_rules: vec!["*.native_decide.ax_*".to_string()],
            regime_forbidden: vec!["Classical.choice".to_string(), "propext".to_string(), "Quot.sound".to_string()],
        },
        declared_extensions: vec![
            DeclaredExtension { name: "sorryAx".to_string(), classification: ExtensionClassification::Necessary },
        ],
    };

    // Create a fake audit with sorryAx in cone, declared as extension
    let audit = gate_scanner::audit::ProcessAudit {
        argv: vec![],
        executable_sha256: "test".to_string(),
        exit_code: 0,
        module: "Test.OverBroad".to_string(),
        stderr: "".to_string(),
        stderr_sha256: "test".to_string(),
        stdout: "'Test.OverBroad' depends on: [\"sorryAx\"]\n".to_string(),
        stdout_sha256: "test".to_string(),
        tool: "lean".to_string(),
    };

    let source = Some("\\begin{lexlean}{Test}\\allowaxioms\\axioms{sorryAx}\\end{lexlean}");
    let result = scan_module(&audit, source, &manifest.forbidden, &manifest.declared_extensions);

    assert_eq!(result.scanner_verdict, gate_scanner::verdict::ScannerVerdict::Rejected);
    assert!(!result.over_broad_declarations.is_empty());
    assert!(result
        .over_broad_declarations
        .iter()
        .any(|m| m == "sorryAx"));
}

#[test]
fn test_ac36_over_broad_always_forbidden_cannot_be_declared() {
    // sorryAx is always_forbidden; declaring it as extension still results in rejected
    let manifest = PolicyManifest {
        forbidden: ForbiddenSet {
            always_forbidden: vec!["sorryAx".to_string()],
            pattern_rules: vec!["*.native_decide.ax_*".to_string()],
            regime_forbidden: vec!["Classical.choice".to_string(), "propext".to_string(), "Quot.sound".to_string()],
        },
        declared_extensions: vec![
            DeclaredExtension { name: "sorryAx".to_string(), classification: ExtensionClassification::Necessary },
        ],
    };

    let audit = gate_scanner::audit::ProcessAudit {
        argv: vec![],
        executable_sha256: "test".to_string(),
        exit_code: 0,
        module: "Test.OverBroad".to_string(),
        stderr: "".to_string(),
        stderr_sha256: "test".to_string(),
        stdout: "'Test.OverBroad' depends on axioms: [\"sorryAx\", \"propext\", \"Quot.sound\"]\n".to_string(),
        stdout_sha256: "test".to_string(),
        tool: "lean".to_string(),
    };

    let source = Some("\\begin{lexlean}{Test}\\allowaxioms\\axioms{sorryAx, propext, Quot.sound}\\end{lexlean}");
    let result = scan_module(&audit, source, &manifest.forbidden, &manifest.declared_extensions);

    assert_eq!(result.scanner_verdict, gate_scanner::verdict::ScannerVerdict::Rejected);
    assert!(result
        .over_broad_declarations
        .contains(&"sorryAx".to_string()), "sorryAx declared as extension should be over_broad");
}

#[test]
fn test_ac36_non_minimal_declaration() {
    // Declares [propext, Quot.sound] but cone only has [Quot.sound] → gate3_partial, non-minimal
    let manifest = PolicyManifest {
        forbidden: ForbiddenSet {
            always_forbidden: vec!["sorryAx".to_string()],
            pattern_rules: vec!["*.native_decide.ax_*".to_string()],
            regime_forbidden: vec!["Classical.choice".to_string(), "propext".to_string(), "Quot.sound".to_string()],
        },
        declared_extensions: vec![
            DeclaredExtension { name: "propext".to_string(), classification: ExtensionClassification::Necessary },
            DeclaredExtension { name: "Quot.sound".to_string(), classification: ExtensionClassification::Necessary },
        ],
    };

    let audit = gate_scanner::audit::ProcessAudit {
        argv: vec![],
        executable_sha256: "test".to_string(),
        exit_code: 0,
        module: "Test.NonMinimal".to_string(),
        stderr: "".to_string(),
        stderr_sha256: "test".to_string(),
        stdout: "'Test.NonMinimal' depends on axioms: [\"Quot.sound\"]\n".to_string(),
        stdout_sha256: "test".to_string(),
        tool: "lean".to_string(),
    };

    let source = Some("\\begin{lexlean}{Test}\\allowaxioms\\axioms{propext, Quot.sound}\\end{lexlean}");
    let result = scan_module(&audit, source, &manifest.forbidden, &manifest.declared_extensions);

    assert_eq!(result.scanner_verdict, gate_scanner::verdict::ScannerVerdict::Gate3Partial);
    assert!(!result.minimal_declaration);
    assert!(result.over_declared.contains(&"propext".to_string()));
    assert!(result.witness.contains("gate3_partial"));
}

#[test]
fn test_ac36_under_declaration_unknown_escalated() {
    // Declares [Quot.sound] but cone has [propext, Quot.sound] → unknown_escalated
    // Under AllowAxioms, propext is not forbidden (allowed if declared),
    // but since it's not declared, it becomes an unknown constant.
    let manifest = PolicyManifest {
        forbidden: ForbiddenSet {
            always_forbidden: vec!["sorryAx".to_string()],
            pattern_rules: vec!["*.native_decide.ax_*".to_string()],
            regime_forbidden: vec!["Classical.choice".to_string(), "propext".to_string(), "Quot.sound".to_string()],
        },
        declared_extensions: vec![
            DeclaredExtension { name: "Quot.sound".to_string(), classification: ExtensionClassification::Necessary },
        ],
    };

    let audit = gate_scanner::audit::ProcessAudit {
        argv: vec![],
        executable_sha256: "test".to_string(),
        exit_code: 0,
        module: "Test.UnderDeclared".to_string(),
        stderr: "".to_string(),
        stderr_sha256: "test".to_string(),
        stdout: "'Test.UnderDeclared' depends on axioms: [\"propext\", \"Quot.sound\"]\n".to_string(),
        stdout_sha256: "test".to_string(),
        tool: "lean".to_string(),
    };

    let source = Some("\\begin{lexlean}{Test}\\allowaxioms\\axioms{Quot.sound}\\end{lexlean}");
    let result = scan_module(&audit, source, &manifest.forbidden, &manifest.declared_extensions);

    assert_eq!(result.scanner_verdict, gate_scanner::verdict::ScannerVerdict::UnknownEscalated);
    assert!(result.unknown_constants.contains(&"propext".to_string()));
    assert!(result.witness.contains("unknown_escalated"));
}

#[test]
fn test_ac37_unknown_constant_escalation() {
    // Cone has NewAxiom.v4_33_rc2 which is neither in §4 nor declared → unknown_escalated
    let manifest = PolicyManifest {
        forbidden: ForbiddenSet {
            always_forbidden: vec!["sorryAx".to_string()],
            pattern_rules: vec!["*.native_decide.ax_*".to_string()],
            regime_forbidden: vec!["Classical.choice".to_string(), "propext".to_string(), "Quot.sound".to_string()],
        },
        declared_extensions: vec![],
    };

    let audit = gate_scanner::audit::ProcessAudit {
        argv: vec![],
        executable_sha256: "test".to_string(),
        exit_code: 0,
        module: "Test.UnknownConstant".to_string(),
        stderr: "".to_string(),
        stderr_sha256: "test".to_string(),
        stdout: "'Test.UnknownConstant' depends on axioms: [\"NewAxiom.v4_33_rc2\"]\n".to_string(),
        stdout_sha256: "test".to_string(),
        tool: "lean".to_string(),
    };

    let source = Some("\\begin{lexlean}{Test}\\noaxioms\\end{lexlean}");
    let result = scan_module(&audit, source, &manifest.forbidden, &manifest.declared_extensions);

    assert_eq!(result.scanner_verdict, gate_scanner::verdict::ScannerVerdict::UnknownEscalated);
    assert!(result.unknown_constants.contains(&"NewAxiom.v4_33_rc2".to_string()));
    assert!(result.witness.contains("unknown_escalated"));
}

#[test]
fn test_ac38_variant_pattern_matches() {
    // X._native.native_decide.ax_2_3 matches *.native_decide.ax_* → rejected
    let manifest = PolicyManifest {
        forbidden: ForbiddenSet {
            always_forbidden: vec!["sorryAx".to_string()],
            pattern_rules: vec!["*.native_decide.ax_*".to_string()],
            regime_forbidden: vec!["Classical.choice".to_string(), "propext".to_string(), "Quot.sound".to_string()],
        },
        declared_extensions: vec![],
    };

    let audit = gate_scanner::audit::ProcessAudit {
        argv: vec![],
        executable_sha256: "test".to_string(),
        exit_code: 0,
        module: "Test.VariantPattern".to_string(),
        stderr: "".to_string(),
        stderr_sha256: "test".to_string(),
        stdout: "'Test.VariantPattern' depends on axioms: [\"X._native.native_decide.ax_2_3\"]\n".to_string(),
        stdout_sha256: "test".to_string(),
        tool: "lean".to_string(),
    };

    let source = Some("\\begin{lexlean}{Test}\\noaxioms\\end{lexlean}");
    let result = scan_module(&audit, source, &manifest.forbidden, &manifest.declared_extensions);

    assert_eq!(result.scanner_verdict, gate_scanner::verdict::ScannerVerdict::Rejected);
    assert!(result
        .forbidden_matches
        .iter()
        .any(|m| m.contains("native_decide")), "variant native_decide pattern should match");
    assert!(result.witness.contains("rejected"));
}

#[test]
fn test_ac38_lookalike_does_not_match() {
    // foo_native_decide.ax_bar does NOT match *.native_decide.ax_* (no segment before .native_decide matches *)
    // Actually *.native_decide.ax_* means: any prefix + .native_decide.ax_ + any suffix
    // foo_native_decide.ax_bar: prefix "foo" matches *, then "_native_decide" doesn't match ".native_decide" exactly
    // Wait - glob pattern "*.native_decide.ax_*" means: anything + ".native_decide.ax_" + anything
    // "foo_native_decide.ax_bar" contains "native_decide" but not ".native_decide.ax_" 
    // So it should NOT match → certified
    let manifest = PolicyManifest {
        forbidden: ForbiddenSet {
            always_forbidden: vec!["sorryAx".to_string()],
            pattern_rules: vec!["*.native_decide.ax_*".to_string()],
            regime_forbidden: vec!["Classical.choice".to_string(), "propext".to_string(), "Quot.sound".to_string()],
        },
        declared_extensions: vec![],
    };

    let audit = gate_scanner::audit::ProcessAudit {
        argv: vec![],
        executable_sha256: "test".to_string(),
        exit_code: 0,
        module: "Test.LookalikePattern".to_string(),
        stderr: "".to_string(),
        stderr_sha256: "test".to_string(),
        stdout: "'Test.LookalikePattern' depends on axioms: [\"foo_native_decide.ax_bar\"]\n".to_string(),
        stdout_sha256: "test".to_string(),
        tool: "lean".to_string(),
    };

    let source = Some("\\begin{lexlean}{Test}\\noaxioms\\end{lexlean}");
    let result = scan_module(&audit, source, &manifest.forbidden, &manifest.declared_extensions);

    // Lookalike should NOT be rejected because it doesn't match the pattern
    assert_ne!(result.scanner_verdict, gate_scanner::verdict::ScannerVerdict::Rejected);
    assert!(result.forbidden_matches.is_empty(), "lookalike should not match native_decide pattern");
}
