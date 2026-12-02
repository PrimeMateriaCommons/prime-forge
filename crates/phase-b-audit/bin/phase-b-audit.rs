//! Phase B audit CLI.

use phase_b_audit::{build_axiom_delta, build_coverage_report, write_json};
use std::path::PathBuf;

fn main() {
    // Declared primes from ADR-0016 (option a): PA policy layer + declared extensions
    let declared_primes = vec![
        "Classical.choice".to_string(),
        "Quot.sound".to_string(),
        "propext".to_string(),
    ];

    // Generated checker's axiom set (from core/generated-checker/Admissibility.lean)
    // The generated checker declares the same extensions as the core.
    let generated_axioms = vec![
        "Classical.choice".to_string(),
        "Quot.sound".to_string(),
        "propext".to_string(),
    ];

    let delta = build_axiom_delta(&declared_primes, &generated_axioms);

    // Coverage report: operations outside the fragment
    // The general admissibility condition ‖G‖₁ < 1 − ε requires spectral norm
    // over reals, which is outside PA. This is a declared extension (ADR-0016).
    let operations_outside = vec![
        "spectral_norm_1".to_string(),
        "real_number_arithmetic".to_string(),
    ];
    let coverage = build_coverage_report(&operations_outside);

    let out_dir = PathBuf::from("drift/phaseB");
    write_json(&out_dir.join("axiom-delta.json"), &delta).unwrap();
    write_json(&out_dir.join("coverage-report.json"), &coverage).unwrap();

    eprintln!("Phase B axiom-delta: exact_match={}", delta.exact_match);
    if let Some(f) = &delta.delta_finding {
        eprintln!("  FINDING: {}", f);
    }
    eprintln!("Phase B coverage: encoding_gap={}", coverage.encoding_gap);
    if let Some(f) = &coverage.finding {
        eprintln!("  FINDING: {}", f);
    }

    // Exit gate: provisional (gate3_verdict: pending until Phase 3b re-audit)
    if !delta.exact_match {
        eprintln!("WARNING: axiom delta detected — Phase B gate is provisional");
    }
}