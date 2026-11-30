//! Standalone TCB Certificate Checker CLI Binary.
//!
//! Complies with ADR-0041 (Phase 1 Verified Reference Core & Standalone Certificate Checker).
//! Standalone verification tool executable outside `cargo` / `rustc` pipelines.

use clap::Parser;
use prime_cert_checker::StandaloneCertChecker;
use std::path::PathBuf;
use std::process::ExitCode;

#[derive(Parser, Debug)]
#[command(
    name = "prime-cert-checker",
    about = "PRIME Standalone TCB Certificate & Binary Verifier",
    version = "0.1.0"
)]
struct Args {
    /// Path to target binary artifact (.wasm, .bin)
    #[arg(short, long)]
    binary: PathBuf,

    /// Path to paired Certificate v0 JSON file (.cert.json)
    #[arg(short, long)]
    cert: PathBuf,
}

fn main() -> ExitCode {
    let args = Args::parse();

    println!("============================================================");
    println!(" PRIME TCB Standalone Certificate Checker (ADR-0041)");
    println!("============================================================");
    println!("Target Binary:      {}", args.binary.display());
    println!("Target Certificate: {}", args.cert.display());

    match StandaloneCertChecker::verify_files(&args.binary, &args.cert) {
        Ok(verdict) => {
            if verdict.accepted {
                println!("[TCB VERDICT] ACCEPTED");
                println!("Artifact SHA-256:   {}", verdict.computed_artifact_hash);
                println!("Proof Obligations:  {}", verdict.verified_obligations_count);
                println!("Detail:             {}", verdict.message);
                ExitCode::SUCCESS
            } else {
                eprintln!("[TCB VERDICT] REJECTED (Fail Closed)");
                eprintln!("Detail:             {}", verdict.message);
                ExitCode::from(1)
            }
        }
        Err(e) => {
            eprintln!("[TCB ERROR] Failed to read or parse input files: {}", e);
            ExitCode::from(2)
        }
    }
}
