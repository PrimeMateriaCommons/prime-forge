//! Gate Scan CLI — Phase 3a manifest wrapper.
//!
//! Usage:
//!   gate-scan <audit-dir> [--source-dir <dir>] [--manifest <toml>] [--output <json>]
//!
//! Reads LexLean `process.json` files from <audit-dir>, applies the §4/§4b
//! policy manifest, and emits scanner verdicts as JSON.

use clap::Parser;
use gate_scanner::audit::{load_process_audit, scan_module};
use gate_scanner::verdict::{
    ExtensionClassification, ForbiddenSet, LexLeanVerdict, PolicyManifest, PolicyRegime,
    ScannerVerdict,
};
use serde::Serialize;
use std::collections::HashSet;
use std::fs;
use std::path::{Path, PathBuf};

#[derive(Parser)]
#[command(name = "gate-scan", version = "0.1.0", about = "Gate 3 Scanner: manifest-aware audit wrapper")]
struct Cli {
    /// Directory containing LexLean process.json audit output files
    #[arg(short = 'a', long = "audit-dir")]
    audit_dir: PathBuf,

    /// Directory containing .lex.tex source files (for policy regime and declared extensions)
    #[arg(short = 's', long = "source-dir")]
    source_dir: Option<PathBuf>,

    /// Path to the §4/§4b policy manifest TOML file
    #[arg(short = 'm', long = "manifest")]
    manifest: Option<PathBuf>,

    /// Output file for scan results (JSON); defaults to stdout
    #[arg(short = 'o', long = "output")]
    output: Option<PathBuf>,

    /// Fail (exit non-zero) if any module is rejected
    #[arg(long = "fail-on-reject")]
    fail_on_reject: bool,
}

#[derive(Serialize)]
struct ScanReport {
    wrapper_version: String,
    modules_scanned: usize,
    results: Vec<ModuleReport>,
    summary: Summary,
}

#[derive(Serialize, Clone)]
struct ModuleReport {
    module: String,
    lexlean_verdict: String,
    scanner_verdict: String,
    observed_cone: Vec<String>,
    declared_extensions: Vec<String>,
    forbidden_matches: Vec<String>,
    unknown_constants: Vec<String>,
    over_broad_declarations: Vec<String>,
    over_declared: Vec<String>,
    minimal_declaration: bool,
    witness: String,
}

#[derive(Serialize, Clone)]
struct Summary {
    certified: usize,
    gate3_partial: usize,
    rejected: usize,
    unknown_escalated: usize,
    lexlean_ok: usize,
    lexlean_fail: usize,
}

fn scanner_verdict_str(v: ScannerVerdict) -> &'static str {
    v.as_str()
}

fn main() {
    let cli = Cli::parse();

    // Load policy manifest
    let manifest = match &cli.manifest {
        Some(path) => load_manifest(path),
        None => {
            eprintln!("Warning: no policy manifest provided; using default §4 forbidden set");
            PolicyManifest::default()
        }
    };

    // Collect process.json files from audit dir
    let audit_files = collect_json_files(&cli.audit_dir);
    if audit_files.is_empty() {
        eprintln!("Error: no process.json files found in {}", cli.audit_dir.display());
        std::process::exit(2);
    }

    // Scan each module
    let mut results: Vec<ModuleReport> = Vec::new();
    for audit_path in &audit_files {
        let audit = match load_process_audit(audit_path) {
            Ok(a) => a,
            Err(e) => {
                eprintln!("Error reading {}: {}", audit_path.display(), e);
                continue;
            }
        };

        // Find corresponding .lex.tex source
        let source = cli.source_dir.as_ref().and_then(|dir| {
            let stem = audit_path.file_stem().unwrap().to_string_lossy();
            let parts: Vec<&str> = stem.split('.').collect();
            let module_name = if parts.len() >= 3 {
                parts[2..].join(".").replace(".process", "")
            } else {
                stem.replace(".process", "")
            };
            let tex_path = dir.join(format!("{}.lex.tex", module_name));
            let alt_module = module_name.split('.').last().unwrap_or(&module_name);
            let alt_tex_path = dir.join(format!("{alt_module}.lex.tex"));
            let alt_alt_path = dir.join(format!("{}.tex", module_name));
            if tex_path.exists() {
                fs::read_to_string(&tex_path).ok()
            } else if alt_tex_path.exists() {
                fs::read_to_string(&alt_tex_path).ok()
            } else if alt_alt_path.exists() {
                fs::read_to_string(&alt_alt_path).ok()
            } else {
                None
            }
        });

        let result = scan_module(
            &audit,
            source.as_deref(),
            &manifest.forbidden,
            &manifest.declared_extensions,
        );

        results.push(ModuleReport {
            module: result.module,
            lexlean_verdict: match result.lexlean_verdict {
                LexLeanVerdict::Ok => "ok".to_string(),
                LexLeanVerdict::Fail => "fail".to_string(),
            },
            scanner_verdict: scanner_verdict_str(result.scanner_verdict).to_string(),
            observed_cone: result.observed_cone,
            declared_extensions: result.declared_extensions,
            forbidden_matches: result.forbidden_matches,
            unknown_constants: result.unknown_constants,
            over_broad_declarations: result.over_broad_declarations,
            over_declared: result.over_declared,
            minimal_declaration: result.minimal_declaration,
            witness: result.witness,
        });
    }

    // Sort by module name for deterministic output
    results.sort_by(|a, b| a.module.cmp(&b.module));

    // Build summary
    let mut summary = Summary {
        certified: 0,
        gate3_partial: 0,
        rejected: 0,
        unknown_escalated: 0,
        lexlean_ok: 0,
        lexlean_fail: 0,
    };
    for r in &results {
        match r.scanner_verdict.as_str() {
            "certified" => summary.certified += 1,
            "gate3_partial" => summary.gate3_partial += 1,
            "rejected" => summary.rejected += 1,
            "unknown_escalated" => summary.unknown_escalated += 1,
            _ => {}
        }
        if r.lexlean_verdict == "ok" {
            summary.lexlean_ok += 1;
        } else {
            summary.lexlean_fail += 1;
        }
    }

    let rejected_count = summary.rejected;

    let report = ScanReport {
        wrapper_version: env!("CARGO_PKG_VERSION").to_string(),
        modules_scanned: results.len(),
        results,
        summary: summary.clone(),
    };

    let json = serde_json::to_string_pretty(&report).unwrap();

    match &cli.output {
        Some(path) => {
            fs::write(path, &json).expect("failed to write output file");
            eprintln!("Scan report written to {}", path.display());
        }
        None => {
            println!("{}", json);
        }
    }

    // Print summary to stderr
    eprintln!(
        "Gate 3 Scanner summary: {} modules scanned | certified={} gate3_partial={} rejected={} unknown_escalated={} | lexlean ok={} fail={}",
        report.modules_scanned,
        report.summary.certified,
        report.summary.gate3_partial,
        report.summary.rejected,
        report.summary.unknown_escalated,
        report.summary.lexlean_ok,
        report.summary.lexlean_fail,
    );

    if cli.fail_on_reject && rejected_count > 0 {
        std::process::exit(1);
    }
}

fn collect_json_files(dir: &Path) -> Vec<PathBuf> {
    let mut files = Vec::new();
    if let Ok(entries) = fs::read_dir(dir) {
        for entry in entries.flatten() {
            let path = entry.path();
            if path.extension().map_or(false, |e| e == "json") {
                let name = path.file_name().unwrap().to_string_lossy();
                if name.starts_with("LexLeanAudit") && name.contains("process") {
                    files.push(path);
                }
            }
        }
    }
    files.sort();
    files
}

fn load_manifest(path: &Path) -> PolicyManifest {
    let content = fs::read_to_string(path).unwrap_or_else(|e| {
        eprintln!("Error reading manifest {}: {}", path.display(), e);
        std::process::exit(2);
    });
    toml::from_str(&content).unwrap_or_else(|e| {
        eprintln!("Error parsing manifest {}: {}", path.display(), e);
        std::process::exit(2);
    })
}

// Re-export types used in the bin for convenience
#[allow(dead_code)]
fn _unused() {
    let _: HashSet<String> = HashSet::new();
    let _ = ExtensionClassification::Necessary;
    let _ = PolicyRegime::NoAxioms;
    let _ = ForbiddenSet::default();
}
