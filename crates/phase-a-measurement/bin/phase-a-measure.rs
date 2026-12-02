//! Phase A measurement CLI.
//!
//! Usage:
//!   phase-a-measure --probes-dir <dir> --anchor <sha256> --output-dir <dir>

use clap::Parser;
use phase_a_measurement::{build_staircase, build_xrc1_comparison, write_json};
use std::path::PathBuf;

#[derive(Parser)]
#[command(name = "phase-a-measure", version = "0.1.0", about = "Phase A: trust-base staircase + xRC1 comparison")]
struct Cli {
    /// Directory containing probe subdirectories (C1-Q, C1-zmod5, C1-S3, C3)
    #[arg(long)]
    probes_dir: PathBuf,

    /// Phase 0 anchor (sha256:...)
    #[arg(long)]
    anchor: String,

    /// Output directory for artifacts
    #[arg(long, default_value = "drift/measurement")]
    output_dir: PathBuf,

    /// Path to xRC1 process.json for comparison
    #[arg(long)]
    xrc1_process: Option<PathBuf>,
}

fn main() {
    let cli = Cli::parse();

    let probe_order = ["C1-Q", "C1-zmod5", "C1-S3", "C3"];

    let staircase = build_staircase(&cli.probes_dir, &cli.anchor, &probe_order)
        .unwrap_or_else(|e| {
            eprintln!("Error building staircase: {}", e);
            std::process::exit(1);
        });

    let staircase_path = cli.output_dir.join("staircase.json");
    write_json(&staircase_path, &staircase).unwrap_or_else(|e| {
        eprintln!("Error writing staircase: {}", e);
        std::process::exit(1);
    });
    eprintln!("Staircase written to {}", staircase_path.display());
    eprintln!(
        "Phase A staircase: {} rows | xrc1_ambiguity_resolved={}",
        staircase.rows.len(),
        staircase.xrc1_ambiguity_resolved
    );
    for row in &staircase.rows {
        eprintln!(
            "  {}: pa_clean={} cone={:?} finding={:?}",
            row.condition, row.pa_clean, row.non_pa_extension, row.finding
        );
    }

    // xRC1 comparison if xRC1 process.json provided
    if let Some(xrc1_path) = &cli.xrc1_process {
        let c1q_path = cli.probes_dir.join("C1-Q").join("process.json");
        let comparison = build_xrc1_comparison(&c1q_path, xrc1_path).unwrap_or_else(|e| {
            eprintln!("Error building xRC1 comparison: {}", e);
            std::process::exit(1);
        });
        let cmp_path = cli.output_dir.join("xRC1-comparison.json");
        write_json(&cmp_path, &comparison).unwrap_or_else(|e| {
            eprintln!("Error writing xRC1 comparison: {}", e);
            std::process::exit(1);
        });
        eprintln!("xRC1 comparison written to {}", cmp_path.display());
        eprintln!("  C1-Q cone: {:?}", comparison.c1_q_cone);
        eprintln!("  xRC1 cone: {:?}", comparison.xrc1_cone);
        eprintln!("  resolution: {}", comparison.resolution);
    }

    // Exit gate check
    if !staircase.xrc1_ambiguity_resolved {
        eprintln!("WARNING: xRC1 ambiguity not resolved — Phase A exit gate not met");
        std::process::exit(1);
    }
}