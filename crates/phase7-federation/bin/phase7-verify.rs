//! Pure judge CLI. Reads a package, emits a verdict, computes nothing else.

use clap::Parser;
use phase7_federation::governance::{G1ApprovalRecord, verify_g1_approval};
use phase7_federation::{VerifyConfig, evaluate};
use std::path::PathBuf;

#[derive(Parser)]
#[command(
    name = "phase7-verify",
    version = "0.1.0",
    about = "Judge a Phase 7 federation package without producing or regenerating anything"
)]
struct Cli {
    /// Path to a content-addressed Phase 7 package JSON file.
    #[arg(short, long)]
    package: PathBuf,

    /// Detached G1 approval record covering the exact package file bytes.
    #[arg(long)]
    g1_approval: PathBuf,

    /// Trusted Ed25519 governance public key as lowercase hex, in a file.
    #[arg(long)]
    trusted_governance_public_key: PathBuf,

    /// Additional accepted package format; repeatable.
    #[arg(long)]
    supported_format: Vec<String>,

    /// Additional accepted 40-character git SHA pin; repeatable.
    #[arg(long)]
    supported_pin: Vec<String>,
}

fn main() {
    let cli = Cli::parse();
    let package_bytes = match std::fs::read(&cli.package) {
        Ok(bytes) => bytes,
        Err(error) => {
            eprintln!("cannot read package {}: {}", cli.package.display(), error);
            std::process::exit(2);
        }
    };
    let package =
        match serde_json::from_slice::<phase7_federation::FederationPackage>(&package_bytes) {
            Ok(package) => package,
            Err(error) => {
                eprintln!("cannot parse package {}: {}", cli.package.display(), error);
                std::process::exit(2);
            }
        };
    let approval_bytes = match std::fs::read(&cli.g1_approval) {
        Ok(bytes) => bytes,
        Err(error) => {
            eprintln!(
                "cannot read G1 approval {}: {}",
                cli.g1_approval.display(),
                error
            );
            std::process::exit(2);
        }
    };
    let approval = match serde_json::from_slice::<G1ApprovalRecord>(&approval_bytes) {
        Ok(approval) => approval,
        Err(error) => {
            eprintln!(
                "cannot parse G1 approval {}: {}",
                cli.g1_approval.display(),
                error
            );
            std::process::exit(2);
        }
    };
    let trusted_public_key = match std::fs::read_to_string(&cli.trusted_governance_public_key) {
        Ok(key) => key,
        Err(error) => {
            eprintln!(
                "cannot read trusted governance public key {}: {}",
                cli.trusted_governance_public_key.display(),
                error
            );
            std::process::exit(2);
        }
    };
    let verified_approval = match verify_g1_approval(&package_bytes, &approval, &trusted_public_key)
    {
        Ok(verified) => verified,
        Err(error) => {
            eprintln!("G1 approval refused: {error}");
            std::process::exit(1);
        }
    };
    eprintln!(
        "G1 Ed25519 signature verified against the supplied trusted key: owner_claim={} authority_claim={} procedure={} package_sha256={} public_key_sha256={}",
        approval.owner_name,
        approval.authority,
        approval.review_procedure,
        verified_approval.package_sha256,
        verified_approval.public_key_sha256
    );

    let mut config = VerifyConfig::default();
    config.supported_formats.extend(cli.supported_format);
    config.supported_pin_shas.extend(cli.supported_pin);

    let verdict = evaluate(&package, &config);
    println!(
        "{}",
        serde_json::to_string_pretty(&verdict).expect("verdict is serializable")
    );
    eprintln!("verdict: {:?}", verdict.kind);
    eprintln!("{}", verdict.sentence);
    for finding in &verdict.findings {
        eprintln!("  {} {} {}", finding.ac, finding.code, finding.message);
    }
    std::process::exit(verdict.kind.exit_code());
}
