//! `av-sync` binary — `.av` Corpus Lock & Registry Synchronization (ADR-0067).
//!
//! Usage: av-sync <repo-root>
use std::path::PathBuf;
use std::env;
use std::process;

use av_sync::sync;

fn main() {
    let args: Vec<String> = env::args().collect();
    let repo_root = match args.get(1) {
        Some(p) => PathBuf::from(p),
        None => {
            eprintln!("usage: av-sync <repo-root>");
            process::exit(2);
        }
    };

    match sync(&repo_root) {
        Ok(result) => {
            println!(
                "{}",
                serde_json::to_string_pretty(&result).unwrap()
            );
        }
        Err(e) => {
            eprintln!("av-sync error: {e}");
            process::exit(1);
        }
    }
}
