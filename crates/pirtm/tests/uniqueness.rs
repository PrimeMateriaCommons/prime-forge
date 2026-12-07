//! Uniqueness claim evidence test (ADR-0038, Criterion #7).
//!
//! Claim: PIRTM `.av` content produces tensor results that are unique even in
//! the hologram universe — i.e., no result from another stack produces the same
//! addressable content for the same source intent.
//!
//! Test: the SHA-256 content hash of a PIRTM `.av` transport record compared
//! against the SHA-256 of the closest other-stack equivalent
//! (`Calculator.holo`, the hologram-stack artifact). Same source intent
//! (calculator semantics: add/subtract/multiply/divide with acceptance vectors),
//! different stacks, different `.av` content hash vs `.holo` content hash.
//!
//! This test provides the *evidence structure*: it computes both hashes from
//! checked-in artifacts and asserts they differ. It does not establish the
//! claim as fact — ADR-0038 explicitly declares uniqueness a residual pending
//! this evidence passing.

use sha2::{Digest, Sha256};
use std::fs;
use std::path::Path;

fn sha256_file(path: &Path) -> String {
    let bytes = fs::read(path).expect("read file");
    let mut hasher = Sha256::new();
    hasher.update(&bytes);
    format!("{:x}", hasher.finalize())
}

/// PIRTM `.av` content hash (checked-in artifact).
fn pirtm_av_hash() -> String {
    let p = Path::new(env!("CARGO_MANIFEST_DIR"))
        .join("../../docs/adr/artifact-family/corpus/av/positive/reference.av");
    sha256_file(&p)
}

/// Closest other-stack equivalent: Calculator.holo (hologram v4 archive).
fn calculator_holo_hash() -> String {
    let p = Path::new(env!("CARGO_MANIFEST_DIR"))
        .join("../../apps/phase-mirror/packages/calculator-example/artifacts/Calculator.holo");
    sha256_file(&p)
}

#[test]
fn pirtm_av_hash_differs_from_calculator_holo_hash() {
    let av = pirtm_av_hash();
    let holo = calculator_holo_hash();

    // Same source intent (calculator semantics), different stacks → different
    // addressable content hash. The .av transport record and the .holo proof
    // carrier are distinct artifacts; their hashes must not collide.
    assert_ne!(av, holo, "PIRTM .av content hash must differ from Calculator.holo hash");

    // Sanity: both are 64-char hex (SHA-256).
    assert_eq!(av.len(), 64);
    assert_eq!(holo.len(), 64);
    assert!(av.chars().all(|c| c.is_ascii_hexdigit()));
    assert!(holo.chars().all(|c| c.is_ascii_hexdigit()));
}

#[test]
fn pirtm_av_hash_is_deterministic() {
    let h1 = pirtm_av_hash();
    let h2 = pirtm_av_hash();
    assert_eq!(h1, h2, "content hash must be deterministic across reads");
}

#[test]
fn calculator_holo_hash_matches_recorded_sha256() {
    // Cross-check against the repo's recorded SHA256SUMS value for Calculator.holo.
    assert_eq!(
        calculator_holo_hash(),
        "84371aaac82af6b2a81a25a81d43d4097892985f55ae4919cfdcfa8b6e3486e7",
        "Calculator.holo SHA-256 must match the recorded value"
    );
}
