//! `av-scan` CLI — Universal `.av` Ingestion & OCR/Media Scanner.
//!
//! Usage:
//!   av-scan <path> [--json]
//!
//! Scans a file and emits a `prism/av/1` envelope. Exits 0 on success,
//! non-zero on error.

use std::process::ExitCode;

use av_scan::{scan_file, to_json};
use clap::Parser;

/// Universal `.av` ingestion scanner.
#[derive(Parser)]
#[command(name = "av-scan", version, about = "Scan any file into a prism/av/1 envelope")]
struct Cli {
    /// File to scan
    path: std::path::PathBuf,
    /// Emit JSON instead of human-readable summary
    #[arg(long, default_value_t = false)]
    json: bool,
}

fn main() -> ExitCode {
    let cli = Cli::parse();

    match scan_file(&cli.path) {
        Ok(envelope) => {
            if cli.json {
                match to_json(&envelope) {
                    Ok(json) => println!("{}", json),
                    Err(e) => {
                        eprintln!("failed to serialize envelope: {e}");
                        return ExitCode::from(1);
                    }
                }
            } else {
                println!("av-scan report");
                println!("version: {}", envelope.version);
                println!("media_type: {:?}", envelope.media_type);
                println!("sha256: {}", envelope.source_digest.sha256);
                println!("blake3: {}", envelope.source_digest.blake3);
                println!("size_bytes: {}", envelope.metadata.size_bytes);
                println!("mime_type: {:?}", envelope.metadata.mime_type);
                println!(
                    "extracted_text_backend: {:?}",
                    envelope.extracted_text.backend
                );
                println!(
                    "extracted_text_len: {}",
                    envelope.extracted_text.text.len()
                );
                println!("scanner: {}", envelope.provenance.scanner);
            }
            ExitCode::SUCCESS
        }
        Err(e) => {
            eprintln!("av-scan error: {e}");
            ExitCode::from(1)
        }
    }
}
