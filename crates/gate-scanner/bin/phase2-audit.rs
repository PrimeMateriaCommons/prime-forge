//! Phase 2 Preservation Audit CLI.
//!
//! Usage:
//!   phase2-audit --audit-dir <dir> --source-dir <dir> --manifest <toml>
//!     --scope <proof_core|proof_core_plus_evaluator|whole_runtime>
//!     --parent-attestation <hash> --anchor-used <hash>
//!     --v1-cone-map <path> --spec-path <path> --spec-sha256 <hash>
//!     --v2-lean-pin <pin> --output <json>

use clap::Parser;
use gate_scanner::phase2::{
    run_phase2_audit, AuditScope, PreservationPackage,
};
use serde::Serialize;
use std::collections::BTreeMap;
use std::fs;
use std::path::PathBuf;

#[derive(Parser)]
#[command(name = "phase2-audit", version = "0.1.0", about = "Phase 2 PIRTM v2 Preservation Audit")]
struct Cli {
    /// Directory containing PIRTM v2 process.json audit output files
    #[arg(short = 'a', long = "audit-dir")]
    audit_dir: PathBuf,

    /// Directory containing PIRTM v2 .lex.tex source files
    #[arg(short = 's', long = "source-dir")]
    source_dir: PathBuf,

    /// Path to the §4/§4b policy manifest TOML file
    #[arg(short = 'm', long = "manifest")]
    manifest: PathBuf,

    /// Audit scope: proof_core, proof_core_plus_evaluator, or whole_runtime
    #[arg(long = "scope")]
    scope: String,

    /// Phase 1 parent attestation hash (optional — if absent, Phase 2 is provisional)
    #[arg(long = "parent-attestation")]
    parent_attestation: Option<String>,

    /// Phase 0 anchor attestation hash
    #[arg(long = "anchor-used")]
    anchor_used: String,

    /// Path to Phase 1 v1 cone map JSON (module-keyed cone map for AC2.2)
    #[arg(long = "v1-cone-map")]
    v1_cone_map: Option<PathBuf>,

    /// Path to the .lex.tex specification file
    #[arg(long = "spec-path")]
    spec_path: PathBuf,

    /// SHA-256 hash of the specification file
    #[arg(long = "spec-sha256")]
    spec_sha256: String,

    /// Lean toolchain pin for v2
    #[arg(long = "v2-lean-pin")]
    v2_lean_pin: String,

    /// Output file for preservation package (JSON); defaults to stdout
    #[arg(short = 'o', long = "output")]
    output: Option<PathBuf>,
}

#[derive(Serialize)]
struct Phase2Report {
    package: PreservationPackage,
}

fn parse_scope(s: &str) -> AuditScope {
    match s {
        "proof_core" => AuditScope::ProofCore,
        "proof_core_plus_evaluator" => AuditScope::ProofCorePlusEvaluator,
        "whole_runtime" => AuditScope::WholeRuntime,
        _ => {
            eprintln!("Error: invalid scope '{}'. Use proof_core, proof_core_plus_evaluator, or whole_runtime", s);
            std::process::exit(2);
        }
    }
}

fn main() {
    let cli = Cli::parse();

    // Load policy manifest
    let content = fs::read_to_string(&cli.manifest).unwrap_or_else(|e| {
        eprintln!("Error reading manifest {}: {}", cli.manifest.display(), e);
        std::process::exit(2);
    });
    let manifest: gate_scanner::verdict::PolicyManifest =
        toml::from_str(&content).unwrap_or_else(|e| {
            eprintln!("Error parsing manifest {}: {}", cli.manifest.display(), e);
            std::process::exit(2);
        });

    let scope = parse_scope(&cli.scope);

    // Load Phase 1 v1 cone map if provided (AC2.2 correspondence)
    let v1_cone_map = cli.v1_cone_map.as_ref().and_then(|path| {
        let content = fs::read_to_string(path).ok()?;
        serde_json::from_str::<BTreeMap<String, Vec<String>>>(&content).ok()
    });

    let package = run_phase2_audit(
        &cli.audit_dir,
        &cli.source_dir,
        &manifest,
        scope,
        cli.parent_attestation.as_deref(),
        &cli.anchor_used,
        &cli.spec_path,
        &cli.spec_sha256,
        &cli.v2_lean_pin,
        v1_cone_map.as_ref(),
    );

    let report = Phase2Report { package };
    let json = serde_json::to_string_pretty(&report).unwrap();

    match &cli.output {
        Some(path) => {
            fs::write(path, &json).expect("failed to write output file");
            eprintln!("Preservation package written to {}", path.display());
        }
        None => {
            println!("{}", json);
        }
    }

    // Print summary to stderr
    eprintln!(
        "Phase 2 Preservation Audit: scope={} provisional={} findings={} | correspondence: all_preserved={} | control_suite: all_passed={} | expansions: declared={} undeclared={}",
        report.package.scope.scope.as_str(),
        report.package.provisional,
        report.package.findings.len(),
        report.package.correspondence_map.all_preserved,
        report.package.control_suite.all_passed,
        report.package.expansion_report.declared_expansions.len(),
        report.package.expansion_report.undeclared_expansions.len(),
    );

    for finding in &report.package.findings {
        eprintln!("  FINDING: {}", finding);
    }

    if report.package.provisional {
        eprintln!("WARNING: Phase 2 is PROVISIONAL — Phase 1 was not run before Phase 2.");
    }
}
