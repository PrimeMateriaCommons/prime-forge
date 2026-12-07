//! `av-gen` CLI — `.av` Polyglot & CI Generator.
//!
//! Usage:
//!   av-gen <envelope.json> <out-dir>
//!
//! Reads a `prism/av/1` envelope JSON, generates polyglot bindings and
//! verification/CI harnesses.

use std::process::ExitCode;

use av_gen::{generate, write_result};
use clap::Parser;

/// `.av` polyglot & CI generator.
#[derive(Parser)]
#[command(name = "av-gen", version, about = "Generate polyglot bindings and CI harnesses from prism/av/1 envelope")]
struct Cli {
    /// Envelope JSON file produced by av-scan
    envelope: std::path::PathBuf,
    /// Output directory for generated bindings and harnesses
    out_dir: std::path::PathBuf,
}

fn main() -> ExitCode {
    let cli = Cli::parse();

    let json = match std::fs::read_to_string(&cli.envelope) {
        Ok(s) => s,
        Err(e) => {
            eprintln!("av-gen error reading envelope: {e}");
            return ExitCode::from(1);
        }
    };

    let envelope: serde_json::Value = match serde_json::from_str(&json) {
        Ok(v) => v,
        Err(e) => {
            eprintln!("av-gen error parsing envelope JSON: {e}");
            return ExitCode::from(1);
        }
    };

    let env = av_gen::AvEnvelope {
        version: envelope["version"].as_str().unwrap_or("prism/av/1").to_string(),
        source_digest: av_gen::SourceDigest {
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
        extracted_text: av_gen::ExtractedText {
            text: envelope["extracted_text"]["text"]
                .as_str()
                .unwrap_or("")
                .to_string(),
            backend: envelope["extracted_text"]["backend"].as_str().map(|s| s.to_string()),
            truncated: envelope["extracted_text"]["truncated"].as_bool().unwrap_or(false),
        },
        metadata: av_gen::Metadata {
            size_bytes: envelope["metadata"]["size_bytes"].as_u64().unwrap_or(0),
            mime_type: envelope["metadata"]["mime_type"].as_str().map(|s| s.to_string()),
            modality: av_gen::ModalityMetadata {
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
        provenance: av_gen::Provenance {
            scanner: envelope["provenance"]["scanner"].as_str().unwrap_or("av-scan").to_string(),
            scanner_version: envelope["provenance"]["scanner_version"]
                .as_str()
                .unwrap_or("")
                .to_string(),
            extracted_at: envelope["provenance"]["extracted_at"].as_str().map(|s| s.to_string()),
        },
    };

    let root = match std::env::current_dir() {
        Ok(r) => r,
        Err(e) => {
            eprintln!("av-gen error getting cwd: {e}");
            return ExitCode::from(1);
        }
    };

    match generate(&root, &env, &cli.out_dir) {
        Ok(result) => {
            if let Err(e) = write_result(&result, &cli.out_dir) {
                eprintln!("av-gen error writing output: {e}");
                return ExitCode::from(1);
            }
            println!("av-gen: bindings={}", result.bindings.len());
            println!("av-gen: run_tests.py={}", result.run_tests_py.is_empty());
            println!("av-gen: ci_workflow={}", result.ci_workflow.is_empty());
            println!("av-gen: report_md={}", result.report_md.is_empty());
            ExitCode::SUCCESS
        }
        Err(e) => {
            eprintln!("av-gen error: {e}");
            ExitCode::from(1)
        }
    }
}
