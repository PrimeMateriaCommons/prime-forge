//! UORust/prismpm → gate-scan cone bridge CLI (Gap 3).
//!
//! Reads a prismpm-emitted `.holo` artifact, extracts the per-declaration
//! `axiom_policy` cone, compares the union cone against the declared primes,
//! and writes `drift/modified-kernel/artifact-translation.json`.

use std::path::PathBuf;
use uorust_cone_bridge::{build_report, report_digest};

fn main() {
    let mut holo = PathBuf::from(
        "apps/phase7-federation/app/.prism/build/phase-7-federation-boundary.holo",
    );
    let mut out = PathBuf::from("drift/modified-kernel/artifact-translation.json");

    let mut args = std::env::args().skip(1);
    while let Some(flag) = args.next() {
        match flag.as_str() {
            "--holo" => {
                holo = PathBuf::from(args.next().expect("--holo needs a path"));
            }
            "--out" => {
                out = PathBuf::from(args.next().expect("--out needs a path"));
            }
            _ => {
                eprintln!("unknown flag: {flag}");
                std::process::exit(2);
            }
        }
    }

    let bytes = match std::fs::read(&holo) {
        Ok(b) => b,
        Err(e) => {
            eprintln!("bridge: reading {}: {e}", holo.display());
            std::process::exit(1);
        }
    };

    let report = build_report(&holo.display().to_string(), &bytes);
    let digest = report_digest(&report);

    if let Some(parent) = out.parent() {
        let _ = std::fs::create_dir_all(parent);
    }
    let json = serde_json::to_string_pretty(&report).unwrap();
    if let Err(e) = std::fs::write(&out, json) {
        eprintln!("bridge: writing {}: {e}", out.display());
        std::process::exit(1);
    }

    eprintln!(
        "bridge: {} declarations, cone preserved={}",
        report.declarations_scanned, report.cone_preserved
    );
    eprintln!("bridge: union cone = {:?}", report.union_cone);
    eprintln!("bridge: report sha256 = {digest}");
    eprintln!("bridge: wrote {}", out.display());

    if !report.cone_preserved {
        eprintln!("bridge: FINDING: {}", report.delta_finding.unwrap_or_default());
        std::process::exit(1);
    }
}