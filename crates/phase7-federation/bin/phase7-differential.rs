//! Emit the generated Rust ↔ Prism differential cases.
//!
//! Each line is `name<TAB>35-ternary-digit vector<TAB>expected verdict text`. The
//! companion Prism harness replays every vector through the built holo and
//! compares its answer byte for byte with the expected text. `--code` selects
//! the first case of one verdict class, which keeps the Prism acceptance
//! vectors in sync with the Rust generator.

use clap::Parser;
use phase7_federation::differential::generate_cases;

#[derive(Parser)]
#[command(
    name = "phase7-differential",
    version = "0.1.0",
    about = "Emit property-based Phase 7 federation vectors for the Prism differential test"
)]
struct Cli {
    /// Emit only the first case whose verdict code is this number.
    #[arg(long)]
    code: Option<u32>,

    /// Emit JSON lines instead of tab-separated lines.
    #[arg(long)]
    json: bool,

    /// Emit a `prism/history/1` recording for `prism-code replay`.
    #[arg(long)]
    recording: bool,
}

fn hex(bytes: &[u8]) -> String {
    bytes.iter().map(|byte| format!("{byte:02x}")).collect()
}

fn main() {
    let cli = Cli::parse();
    let cases = generate_cases();
    if cli.recording {
        let events: Vec<serde_json::Value> = cases
            .iter()
            .map(|case| {
                serde_json::json!({
                    "request": hex(case.vector.as_bytes()),
                    "response": hex(case.expected_text.as_bytes()),
                })
            })
            .collect();
        println!(
            "{}",
            serde_json::json!({
                "application": "Phase 7 federation boundary",
                "schema": "prism/history/1",
                "events": events,
            })
        );
        return;
    }
    for case in cases {
        if cli.code.is_some_and(|code| code != case.code) {
            continue;
        }
        if cli.json {
            println!(
                "{}",
                serde_json::to_string(&case).expect("differential case is serializable")
            );
        } else {
            println!("{}\t{}\t{}", case.name, case.vector, case.expected_text);
        }
        if cli.code.is_some() {
            break;
        }
    }
}
