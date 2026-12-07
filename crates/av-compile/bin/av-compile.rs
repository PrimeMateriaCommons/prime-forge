//! `av-compile` CLI — `.av` Compiler Pipeline.
//!
//! Usage:
//!   av-compile <envelope.json> <out-dir>
//!
//! Reads a `prism/av/1` envelope JSON, lowers it into LexLean 1.2 + Rust
//! targets via the `rustc_codegen_pirtm` boundary, and gates via gate-decide.

use std::process::ExitCode;

use av_compile::{compile, write_result};
use clap::Parser;

/// `.av` compiler pipeline.
#[derive(Parser)]
#[command(name = "av-compile", version, about = "Lower prism/av/1 envelope into LexLean 1.2 + Rust targets")]
struct Cli {
    /// Envelope JSON file produced by av-scan
    envelope: std::path::PathBuf,
    /// Output directory for generated project
    out_dir: std::path::PathBuf,
}

fn main() -> ExitCode {
    let cli = Cli::parse();

    let json = match std::fs::read_to_string(&cli.envelope) {
        Ok(s) => s,
        Err(e) => {
            eprintln!("av-compile error reading envelope: {e}");
            return ExitCode::from(1);
        }
    };

    let envelope: serde_json::Value = match serde_json::from_str(&json) {
        Ok(v) => v,
        Err(e) => {
            eprintln!("av-compile error parsing envelope JSON: {e}");
            return ExitCode::from(1);
        }
    };

    let env = av_compile::AvEnvelope {
        version: envelope["version"].as_str().unwrap_or("prism/av/1").to_string(),
        source_digest: av_compile::SourceDigest {
            sha256: envelope["source_digest"]["sha256"]
                .as_str()
                .unwrap_or("")
                .to_string(),
            blake3: envelope["source_digest"]["blake3"]
                .as_str()
                .unwrap_or("")
                .to_string(),
        },
        media_type: envelope["media_type"].as_str().unwrap_or("unknown").to_string(),
        extracted_text: av_compile::ExtractedText {
            text: envelope["extracted_text"]["text"]
                .as_str()
                .unwrap_or("")
                .to_string(),
            backend: envelope["extracted_text"]["backend"].as_str().map(|s| s.to_string()),
            truncated: envelope["extracted_text"]["truncated"].as_bool().unwrap_or(false),
        },
        metadata: av_compile::Metadata {
            size_bytes: envelope["metadata"]["size_bytes"].as_u64().unwrap_or(0),
            mime_type: envelope["metadata"]["mime_type"].as_str().map(|s| s.to_string()),
            modality: av_compile::ModalityMetadata {
                kind: envelope["metadata"]["modality"]["kind"]
                    .as_str()
                    .unwrap_or("unknown")
                    .to_string(),
                pages: envelope["metadata"]["modality"]["pages"].as_u64(),
                duration_secs: envelope["metadata"]["modality"]["duration_secs"].as_f64(),
                streams: envelope["metadata"]["modality"]["streams"]
                    .as_array()
                    .map(|arr| arr.iter().filter_map(|v| v.as_str().map(|s| s.to_string())).collect()),
            },
        },
        provenance: av_compile::Provenance {
            scanner: envelope["provenance"]["scanner"].as_str().unwrap_or("av-scan").to_string(),
            scanner_version: envelope["provenance"]["scanner_version"]
                .as_str()
                .unwrap_or("")
                .to_string(),
            extracted_at: envelope["provenance"]["extracted_at"].as_str().map(|s| s.to_string()),
        },
    };

    match compile(&env, &cli.out_dir) {
        Ok(result) => {
            if let Err(e) = write_result(&result, &cli.out_dir) {
                eprintln!("av-compile error writing output: {e}");
                return ExitCode::from(1);
            }
            println!("av-compile: gate={:?}", result.gate_decision);
            println!("av-compile: lex_modules={}", result.lex_modules.len());
            println!("av-compile: rust_targets={}", result.rust_targets.len());
            ExitCode::SUCCESS
        }
        Err(e) => {
            eprintln!("av-compile error: {e}");
            ExitCode::from(1)
        }
    }
}
