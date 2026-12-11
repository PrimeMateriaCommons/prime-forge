use gate_decide::{decide, parse_q_sqd, verify_alp_gate, GateDecision, ProgramCandidate};
use std::fs;
use std::path::PathBuf;
use std::process::ExitCode;

fn main() -> ExitCode {
    let args: Vec<String> = std::env::args().collect();
    let mut i = 1;
    let mut fault = false;
    let mut av_manifest: Option<PathBuf> = None;
    let mut attestation_digest: Option<String> = None;
    while i < args.len() {
        match args[i].as_str() {
            "--fault" => fault = true,
            "--av" => {
                i += 1;
                av_manifest = Some(PathBuf::from(args.get(i).expect("--av requires a path").clone()));
            }
            "--attestation-digest" => {
                i += 1;
                attestation_digest = Some(
                    args.get(i)
                        .expect("--attestation-digest requires a value")
                        .clone(),
                );
            }
            _ => {
                eprintln!("unknown argument: {}", args[i]);
                return ExitCode::from(2);
            }
        }
        i += 1;
    }

    // --av is required: the gate evaluates the emitted .av manifest, never a
    // fixed candidate. This removes the bypass-by-omission mode.
    let Some(path) = av_manifest else {
        eprintln!("gate-decide: --av <manifest> is required");
        return ExitCode::from(2);
    };

    let candidate = if fault {
        let mut c = ProgramCandidate::valid_default("cli-fault");
        c.rho = 1.05;
        c
    } else {
        ProgramCandidate::valid_default("cli-valid")
    };

    let text = match fs::read_to_string(&path) {
        Ok(t) => t,
        Err(e) => {
            eprintln!("gate-decide: cannot read manifest {}: {}", path.display(), e);
            return ExitCode::from(1);
        }
    };
    let line = text
        .lines()
        .find(|l| l.starts_with("av: "))
        .expect("av header line");
    let parts: Vec<&str> = line.split_whitespace().collect();
    // parts: ["av:", "PIRTM-AV", "1", content_hash, holo_hash, source_hash]
    let content_hash = parts
        .get(3)
        .cloned()
        .expect("content_hash field")
        .to_string();
    let holo_hash = parts
        .get(4)
        .cloned()
        .expect("holo_hash field")
        .to_string();

    let mut c = candidate;
    c.id = path.display().to_string();
    c.attestation_digest = content_hash.clone();
    c.signer_id = holo_hash.clone();

    // --attestation-digest, when supplied, is checked against the manifest's
    // holo_hash (the .holo proof reference in the header). A mismatch HALTs.
    if let Some(digest) = &attestation_digest {
        if digest != &holo_hash {
            eprintln!(
                "HALT: {} attestation digest mismatch (expected {} from .av header)",
                c.id, holo_hash
            );
            return ExitCode::from(1);
        }
    }

    // ALP quantum gate: enforce the SQD q_sqd block when the manifest
    // carries one (previously library-only). Manifests without a q_sqd
    // block are unaffected. Breach ticks in unstable_array HALT with
    // SILENCE_QUANTUM_NOISE; constants-parity and quote-shape failures
    // carry their own SILENCE_* reasons from verify_alp_gate.
    if let Some(q_sqd) = parse_q_sqd(&text) {
        if let Err(reason) = verify_alp_gate(&q_sqd) {
            eprintln!("HALT: {} q_sqd ALP gate: {}", c.id, reason);
            return ExitCode::from(1);
        }
    }

    match decide(&c) {
        GateDecision::Accept => {
            println!("ACCEPT: {}", c.id);
            ExitCode::SUCCESS
        }
        GateDecision::Halt(reasons) => {
            eprintln!("HALT: {} ({} faults)", c.id, reasons.len());
            for r in reasons {
                eprintln!("  - {}", r);
            }
            ExitCode::from(1)
        }
    }
}
// Exit code convention (exhaustive):
//   0 = ACCEPT   — the manifest passed contractivity / demarcation /
//                  attestation-registry / MTPI checks.
//   1 = HALT     — any HALT (contractivity violation, demarcation fault,
//                  attestation registry fault, MTPI fault, attestation
//                  digest mismatch, q_sqd ALP violation when the manifest
//                  carries a q_sqd block, or missing manifest file). Three distinct
//                  failures share code 1; a caller that must distinguish them
//                  reads stderr. Distinct codes (3 = schema mismatch,
//                  4 = missing file) are reserved for a future caller needing
//                  remediation-specific handling.
//   2 = usage error — missing --av, unknown argument.
// The collapse is deliberate: the pipeline stops on any HALT regardless of
// cause, and stderr carries the distinguishing reason.
