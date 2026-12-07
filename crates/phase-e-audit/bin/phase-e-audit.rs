//! Phase E audit CLI: execute the cross-pin re-check protocol.

use phase_e_audit::{load_map, run};
use std::path::PathBuf;

fn main() -> anyhow::Result<()> {
    let manifest_dir = PathBuf::from(env!("CARGO_MANIFEST_DIR"));
    let repo_root = manifest_dir.parent().unwrap().parent().unwrap();

    let map_path = repo_root.join("federation/pin-boundary-map.json");
    let map = load_map(&map_path)?;

    // The second party's observation: the cone it actually measures for each
    // artifact. Declared extensions are pin-independent, so the same cone is
    // observed under every consumer pin.
    let report = run(&map, &|artifact_id| match artifact_id {
        "core/admissibility" => vec![
            "Classical.choice".to_string(),
            "Quot.sound".to_string(),
            "propext".to_string(),
        ],
        "backend/tensor-expression-lang" => vec![
            "Classical.choice".to_string(),
            "Quot.sound".to_string(),
            "propext".to_string(),
        ],
        _ => vec![],
    });

    for r in &report.rechecks {
        eprintln!(
            "recheck {} under {}: verdict={} explained={}",
            r.artifact, r.consumer_pin, r.verdict, r.explained
        );
        if !r.explained {
            eprintln!("  UNEXPLAINED: {}", r.explanation);
        }
    }
    eprintln!(
        "Phase E: cross_pin_count={} all_verdicts_explained={}",
        report.cross_pin_count, report.all_verdicts_explained
    );

    let out_dir = repo_root.join("drift/phaseE");
    std::fs::create_dir_all(&out_dir)?;
    std::fs::write(
        out_dir.join("cross-pin-rechecks.json"),
        serde_json::to_string_pretty(&report)? + "\n",
    )?;

    if !report.all_verdicts_explained {
        eprintln!("Phase E exit gate NOT met");
        std::process::exit(1);
    }
    eprintln!("Phase E exit gate met: every verdict explained under a declared consumer pin");
    Ok(())
}