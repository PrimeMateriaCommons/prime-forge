//! S1 differential CLI: emit the exact-rational vs. Sentinel Gate corpus
//! result to `drift/phaseS/differential.json`.
//!
//! Exit 0 iff every case agrees. Any disagreement is a finding, naming the
//! case and both verdicts.

use prime_core::differential::{run_differential, standard_corpus};
use std::path::PathBuf;

fn main() {
    let cases = standard_corpus();
    let outcomes = run_differential(&cases);
    let all_agree = outcomes.iter().all(|o| o.agrees);

    for o in &outcomes {
        eprintln!(
            "case {}: norm={} lean_bound={} gate={:?} rational={:?} agrees={}",
            o.name, o.norm, o.lean_bound, o.gate_verdict, o.rational_verdict, o.agrees
        );
    }

    let manifest_dir = PathBuf::from(env!("CARGO_MANIFEST_DIR"));
    let repo_root = manifest_dir.parent().unwrap().parent().unwrap();
    let out_dir = repo_root.join("drift/phaseS");
    std::fs::create_dir_all(&out_dir).unwrap();

    let cases_json: Vec<serde_json::Value> = outcomes
        .iter()
        .map(|o| {
            serde_json::json!({
                "case": o.name,
                "norm": o.norm,
                "lean_bound": o.lean_bound,
                "gate_verdict": format!("{:?}", o.gate_verdict),
                "rational_verdict": format!("{:?}", o.rational_verdict),
                "agrees": o.agrees,
            })
        })
        .collect();

    let report = serde_json::json!({
        "version": "1",
        "phase": "S",
        "title": "Sentinel Gate exact-rational differential (ADR-0058)",
        "method": "L1 norm computed in exact rational arithmetic; gate fixed-point verdict pinned to it",
        "corpus_size": outcomes.len(),
        "cases": cases_json,
        "all_agree": all_agree,
    });
    std::fs::write(
        out_dir.join("differential.json"),
        serde_json::to_string_pretty(&report).unwrap() + "\n",
    )
    .unwrap();

    if !all_agree {
        eprintln!("S1 differential FAILED");
        std::process::exit(1);
    }
    eprintln!(
        "S1 differential met: {} cases, gate verdict == exact-rational bound",
        outcomes.len()
    );
}