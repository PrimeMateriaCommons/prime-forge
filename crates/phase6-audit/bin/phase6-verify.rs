//! Phase 6 judge CLI. Reads a sealed package and prints one verdict.
//!
//! Exit codes: 0 closed, 1 failed or non-convergent, 2 cannot read.

use clap::Parser;
use phase6_audit::{evaluate, Phase6Package, VerifyConfig};
use std::fs;
use std::path::PathBuf;

#[derive(Parser)]
#[command(name = "phase6-verify", version = "0.1.0", about = "Judge a Phase 6 fixed-point package")]
struct Cli {
    /// Sealed Phase 6 package (JSON)
    #[arg(short = 'p', long = "package")]
    package: PathBuf,

    /// Additional accepted package format; repeatable. Defaults to phase6/package/1.
    #[arg(long = "supported-format")]
    supported_formats: Vec<String>,

    /// Git SHA of a pin this verifier understands; repeatable. Empty accepts any well-formed git SHA.
    #[arg(long = "supported-pin")]
    supported_pin_shas: Vec<String>,
}

fn main() {
    let cli = Cli::parse();
    let bytes = match fs::read(&cli.package) {
        Ok(bytes) => bytes,
        Err(error) => {
            eprintln!("cannot read package {}: {}", cli.package.display(), error);
            std::process::exit(2);
        }
    };
    let package: Phase6Package = match serde_json::from_slice(&bytes) {
        Ok(package) => package,
        Err(error) => {
            eprintln!("cannot parse package: {}", error);
            std::process::exit(2);
        }
    };

    let mut config = VerifyConfig::default();
    if !cli.supported_formats.is_empty() {
        config.supported_formats = cli.supported_formats;
    }
    config.supported_pin_shas = cli.supported_pin_shas;

    let verdict = evaluate(&package, &config);
    println!(
        "{}",
        serde_json::to_string_pretty(&verdict).expect("verdict is serializable")
    );
    eprintln!(
        "Phase 6 verdict: {:?} | findings={} | convergence={} | witnessed={}",
        verdict.kind,
        verdict.findings.len(),
        verdict.computed_convergence,
        verdict.evidence_status.values().filter(|status| *status == "witnessed").count(),
    );
    for finding in &verdict.findings {
        eprintln!("  {} {}: {}", finding.ac, finding.code, finding.message);
    }
    std::process::exit(verdict.kind.exit_code());
}
