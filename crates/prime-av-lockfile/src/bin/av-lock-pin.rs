use prime_av_lockfile::{validate_av_lock, LockfileValidationResult};
use serde_json::json;
use sha2::{Digest, Sha256};
use std::fs;
use std::path::{Path, PathBuf};

/// Computes the lowercase SHA-256 hex digest of a file's bytes.
fn content_hash(path: &Path) -> String {
    let bytes = fs::read(path).expect("read input");
    format!("{:x}", Sha256::digest(&bytes))
}

/// CLI for pinning a `.av` release into `av.lock`. Invoked via CLI boundary
/// (separate crate; no path dependency).
///
/// Usage: av-lock-pin <av_manifest.av> <content.name> <content.version>
///          <content.source> <av.lock>
///
/// Writes/updates `<av.lock>` with the manifest_hash pinned to the .av
/// transport record's content_hash, attestation populated with the payload
/// content_hash + holo_hash (post-build state), and validates via
/// prime_av_lockfile::validate_av_lock.
fn main() {
    let args: Vec<String> = std::env::args().collect();
    if args.len() < 6 {
        eprintln!(
            "usage: av-lock-pin <av_manifest.av> <content.name> <content.version> \
             <content.source> <av.lock>"
        );
        std::process::exit(2);
    }
    let av_manifest = PathBuf::from(&args[1]);
    let cname = &args[2];
    let cversion = &args[3];
    let csource = &args[4];
    let lock_path = PathBuf::from(&args[5]);

    // manifest_hash = SHA-256 of the .av payload bytes (per av.lock schema
    // comment: source.manifest_hash is the origin pin / source_hash).
    let manifest_hash = content_hash(&av_manifest);

    // holo_hash = the .av transport record's holo_hash field (the .holo proof
    // reference). Extract it from the emitted .av header line:
    //   av: PIRTM-AV 1 <content_hash> <holo_hash> <source_hash>
    let holo_hash = extract_holo_hash(&av_manifest);

    let lock = json!({
        "lock": {
            "state": "post-build",
            "lockfile_version": 2
        },
        "content": {
            "name": cname,
            "version": cversion,
            "source": csource
        },
        "source": {
            "manifest_hash": manifest_hash
        },
        "attestation": {
            "content_hash": manifest_hash,
            "holo_hash": holo_hash
        }
    });

    let lock_text = serde_json::to_string_pretty(&lock).unwrap();

    // Validate via prime-av-lockfile (self-validating).
    let _result: LockfileValidationResult =
        validate_av_lock(&lock_text, &manifest_hash).expect("av.lock self-validation");

    fs::write(&lock_path, &lock_text).expect("write av.lock");
    println!("{}", lock_path.display());
}

/// Extract the holo_hash (2nd hash) from a line-based .av header:
///   av: PIRTM-AV 1 <content_hash> <holo_hash> <source_hash>
fn extract_holo_hash(av_manifest: &Path) -> String {
    let text = fs::read_to_string(av_manifest).expect("read av manifest");
    let line = text
        .lines()
        .find(|l| l.starts_with("av: "))
        .expect("av header line");
    let parts: Vec<&str> = line.split_whitespace().collect();
    // parts: ["av:", "PIRTM-AV", "1", content_hash, holo_hash, source_hash]
    parts
        .get(4)
        .cloned()
        .expect("holo_hash field")
        .to_string()
}
