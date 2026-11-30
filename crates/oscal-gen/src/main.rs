//! OSCAL Generation CLI — Synthetic OSCAL Generation Engine (ADR-0013)
//!
//! Consumes Gate 3 Scanner results + Phase 2 preservation audit output and
//! synthesizes NIST OSCAL 1.1.0 Assessment Results (AR) and Plan of Action
//! and Milestones (POA&M) documents via oscal-engine.

use clap::Parser;
use oscal_engine::{
    EvidenceTier, SynthesisInput, synthesize_compliance_bundle,
};
use oscal_engine::gate_policy::GatePolicyConfigPolicyWaiverMode;
use serde::Deserialize;
use std::fs;
use std::path::PathBuf;

#[derive(Parser)]
#[command(name = "oscal-gen", version = "0.1.0", about = "Synthetic OSCAL Generation Engine")]
struct Cli {
    /// Path to Gate 3 Scanner JSON output (--output from gate-scan)
    #[arg(short = 'g', long = "gate-scan-output")]
    gate_scan_output: PathBuf,

    /// Path to Phase 2 preservation audit JSON output (optional)
    #[arg(short = 'p', long = "phase2-output")]
    phase2_output: Option<PathBuf>,

    /// Path to the §4/§4b policy manifest TOML file
    #[arg(short = 'm', long = "manifest")]
    manifest: PathBuf,

    /// Output file for OSCAL Assessment Results + POA&M (JSON); defaults to stdout
    #[arg(short = 'o', long = "output")]
    output: Option<PathBuf>,
}

/// Gate-scan ScanReport wrapper (matches gate-scan's JSON output schema).
#[derive(Debug, Deserialize)]
struct ScanReport {
    modules_scanned: usize,
    results: Vec<GateScanModuleResult>,
    summary: ScanSummary,
}

#[derive(Debug, Deserialize)]
struct GateScanModuleResult {
    module: String,
    lexlean_verdict: String,
    scanner_verdict: String,
    observed_cone: Vec<String>,
    declared_extensions: Vec<String>,
    forbidden_matches: Vec<String>,
    over_broad_declarations: Vec<String>,
    over_declared: Vec<String>,
    unknown_constants: Vec<String>,
    minimal_declaration: bool,
    witness: String,
}

#[derive(Debug, Deserialize)]
struct ScanSummary {
    certified: usize,
    gate3_partial: usize,
    rejected: usize,
    unknown_escalated: usize,
    lexlean_ok: usize,
    lexlean_fail: usize,
}

/// Map ScannerVerdict string to achieved EvidenceTier.
fn verdict_to_achieved_tier(verdict: &str) -> EvidenceTier {
    match verdict {
        "certified" => EvidenceTier::FormalKernel,
        "gate3_partial" => EvidenceTier::Test,
        "rejected" => EvidenceTier::StaticCheck,
        "unknown_escalated" => EvidenceTier::StaticCheck,
        _ => EvidenceTier::StaticCheck,
    }
}

/// Determine if Lean sorry was detected based on scanner verdict.
fn lean_sorry_detected(verdict: &str) -> bool {
    verdict != "certified"
}

/// Serializable wrapper for OSCAL output documents.
#[derive(serde::Serialize)]
struct OscalOutput {
    assessment_results: oscal_types::OscalAssessmentResultsDocument,
    poam: Option<oscal_types::OscalPoamDocument>,
    suppressed_findings: Option<oscal_types::SuppressedFindingsDocument>,
}

/// Convert gate-scan results to SynthesisInput entries.
fn scan_results_to_inputs(results: &[GateScanModuleResult]) -> Vec<SynthesisInput> {
    results
        .iter()
        .map(|r| {
            let is_satisfied = r.scanner_verdict == "certified";
            let failure_reason = if is_satisfied {
                None
            } else {
                Some(r.witness.clone())
            };

            SynthesisInput {
                title: format!("Verification: {}", r.module),
                component_title: "PIRTM v2".to_string(),
                control_id: r.module.clone(),
                target_symbol: r.module.clone(),
                required_tier: EvidenceTier::FormalKernel,
                achieved_tier: verdict_to_achieved_tier(&r.scanner_verdict),
                kani_passed: true,
                lean_sorry_detected: lean_sorry_detected(&r.scanner_verdict),
                failure_reason,
                is_waived: false,
                waiver_mode: GatePolicyConfigPolicyWaiverMode::Downgrade,
            }
        })
        .collect()
}

/// Convert phase-2-audit preservation package findings into additional
/// SynthesisInput entries for controls that need POA&M tracking.
fn phase2_findings_to_inputs(package: &serde_json::Value) -> Vec<SynthesisInput> {
    let mut inputs = Vec::new();

    // Extract findings from the preservation package
    if let Some(findings) = package.get("package").and_then(|p| p.get("findings")).and_then(|f| f.as_array()) {
        for finding in findings {
            if let Some(finding_str) = finding.as_str() {
                inputs.push(SynthesisInput {
                    title: format!("Phase 2 Finding: {}", finding_str.chars().take(50).collect::<String>()),
                    component_title: "PIRTM v2".to_string(),
                    control_id: "AC2.0".to_string(),
                    target_symbol: "phase2.finding".to_string(),
                    required_tier: EvidenceTier::FormalKernel,
                    achieved_tier: EvidenceTier::StaticCheck,
                    kani_passed: false,
                    lean_sorry_detected: false,
                    failure_reason: Some(finding_str.to_string()),
                    is_waived: false,
                    waiver_mode: GatePolicyConfigPolicyWaiverMode::Downgrade,
                });
            }
        }
    }

    // Check provisional status
    if let Some(provisional) = package.get("package").and_then(|p| p.get("provisional")).and_then(|v| v.as_bool()) {
        if provisional {
            inputs.push(SynthesisInput {
                title: "Phase 2 Provisional — Phase 1 not run before Phase 2".to_string(),
                component_title: "PIRTM v2".to_string(),
                control_id: "AC2.0".to_string(),
                target_symbol: "phase2.provisional".to_string(),
                required_tier: EvidenceTier::FormalKernel,
                achieved_tier: EvidenceTier::StaticCheck,
                kani_passed: false,
                lean_sorry_detected: false,
                failure_reason: Some("Parent attestation missing — preservation claim unanchored".to_string()),
                is_waived: false,
                waiver_mode: GatePolicyConfigPolicyWaiverMode::Downgrade,
            });
        }
    }

    inputs
}

fn main() {
    let cli = Cli::parse();

    // Load gate-scan output
    let gate_scan_content = fs::read_to_string(&cli.gate_scan_output).unwrap_or_else(|e| {
        eprintln!("Error reading gate-scan output {}: {}", cli.gate_scan_output.display(), e);
        std::process::exit(2);
    });
    let scan_report: ScanReport = serde_json::from_str(&gate_scan_content).unwrap_or_else(|e| {
        eprintln!("Error parsing gate-scan output: {}", e);
        std::process::exit(2);
    });

    // Convert scan results to SynthesisInput
    let mut inputs = scan_results_to_inputs(&scan_report.results);

    // Optionally merge phase-2-audit findings
    if let Some(phase2_path) = &cli.phase2_output {
        let phase2_content = fs::read_to_string(phase2_path).unwrap_or_else(|e| {
            eprintln!("Error reading phase-2 output {}: {}", phase2_path.display(), e);
            std::process::exit(2);
        });
        let phase2_value: serde_json::Value = serde_json::from_str(&phase2_content).unwrap_or_else(|e| {
            eprintln!("Error parsing phase-2 output: {}", e);
            std::process::exit(2);
        });
        let phase2_inputs = phase2_findings_to_inputs(&phase2_value);
        inputs.extend(phase2_inputs);
    }

    // Synthesize OSCAL bundle
    let bundle = synthesize_compliance_bundle(&inputs);

    // Validate before output
    if let Err(errs) = bundle.validate() {
        eprintln!("OSCAL bundle validation failed:");
        for e in &errs {
            eprintln!("  - {}", e);
        }
        std::process::exit(1);
    }

    // Capture summary data before moving bundle
    let obs_count = bundle.assessment_results.assessment_results.results[0].observations.len();
    let find_count = bundle.assessment_results.assessment_results.results[0].findings.len();
    let poam_count = bundle.poam.as_ref().map_or(0, |p| p.plan_of_action_and_milestones.poam_items.len());
    let supp_count = bundle.suppressed_findings.as_ref().map_or(0, |s| s.suppressed_findings.len());
    let gate_status = bundle
        .assessment_results
        .assessment_results
        .results[0]
        .props
        .iter()
        .find(|p| p.name == "oscal-gate-status")
        .map(|p| p.value.as_str())
        .unwrap_or("unknown")
        .to_string();

    // Wrap in serializable output struct
    let output = OscalOutput {
        assessment_results: bundle.assessment_results,
        poam: bundle.poam,
        suppressed_findings: bundle.suppressed_findings,
    };

    // Serialize to JSON
    let json = serde_json::to_string_pretty(&output).unwrap();

    match &cli.output {
        Some(path) => {
            fs::write(path, &json).expect("failed to write output file");
            eprintln!("OSCAL bundle written to {}", path.display());
        }
        None => {
            println!("{}", json);
        }
    }

    // Summary to stderr
    eprintln!(
        "OSCAL Generation: inputs={} observations={} findings={} poam_items={} suppressed={} | gate_status={}",
        inputs.len(),
        obs_count,
        find_count,
        poam_count,
        supp_count,
        gate_status
    );

    // Print scanner summary
    eprintln!(
        "Scanner summary: certified={} gate3_partial={} rejected={} unknown_escalated={} lexlean_ok={}",
        scan_report.summary.certified,
        scan_report.summary.gate3_partial,
        scan_report.summary.rejected,
        scan_report.summary.unknown_escalated,
        scan_report.summary.lexlean_ok,
    );
}
