//! Sieve CLI: validate synthetic rejects.

use sieve::{build_witness, check_invariant};
fn main() {
    let forbidden = vec!["sorryAx".to_string(), "Classical.choice".to_string()];

    // Synthetic reject 1: non-contractive matrix (‖G‖₁ ≥ 1)
    let w1 = build_witness(
        "NonContractive",
        &["Classical.choice".to_string()],
        &forbidden,
        "rejected",
        "phase-c-host",
        "0.1.0",
        "sha256:input1",
    );

    // Synthetic reject 2: contractive composition (should close — accepted)
    let w2 = build_witness(
        "ContractiveComposition",
        &[],
        &forbidden,
        "certified",
        "phase-c-host",
        "0.1.0",
        "sha256:input2",
    );

    // Synthetic reject 3: partial encoding
    let w3 = build_witness(
        "PartialEncoding",
        &["Classical.choice".to_string()],
        &forbidden,
        "rejected",
        "phase-c-host",
        "0.1.0",
        "sha256:input3",
    );

    let witnesses = vec![w1, w2, w3];
    let mut all_pass = true;

    for (i, w) in witnesses.iter().enumerate() {
        let inv = check_invariant(w);
        eprintln!(
            "Synthetic reject {}: module={} verdict={} invariant={}",
            i + 1,
            w.module,
            w.verdict,
            inv
        );
        if !inv {
            all_pass = false;
        }
    }

    // Determinism check: build twice, compare
    let w1b = build_witness(
        "NonContractive",
        &["Classical.choice".to_string()],
        &forbidden,
        "rejected",
        "phase-c-host",
        "0.1.0",
        "sha256:input1",
    );
    let deterministic = serde_json::to_string(&witnesses[0]).unwrap()
        == serde_json::to_string(&w1b).unwrap();
    eprintln!("Witness determinism: {}", deterministic);

    if !all_pass || !deterministic {
        eprintln!("Phase C exit gate NOT met");
        std::process::exit(1);
    }
    eprintln!("Phase C exit gate met: all invariants hold, witnesses deterministic");
}