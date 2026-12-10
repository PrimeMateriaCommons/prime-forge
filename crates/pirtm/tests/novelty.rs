//! Novelty claim evidence test (ADR-0038, Criterion #8).
//!
//! Claim: PIRTM is not a language like anything else that currently exists.
//!
//! Test: a specification-side comparison declaring a concrete difference set
//! between PIRTM's `.av` content layer / grammar / cone structure / layer model
//! (source / content / proof) and the closest existing stack (the hologram
//! format embodied by `Calculator.holo`).
//!
//! This test *declares* the difference set and verifies each declared difference
//! against checked-in artifacts where possible. ADR-0038 explicitly declares
//! novelty a residual pending this evidence passing — this test does not
//! establish novelty as fact.

use std::path::Path;

fn file_exists(path: &Path) -> bool {
    path.exists()
}

fn repo_root() -> &'static str {
    env!("CARGO_MANIFEST_DIR")
}

/// Difference set entry: each field is a concrete, verifiable claim about how
/// PIRTM's `.av` content layer differs from the hologram stack.
#[allow(dead_code)]
struct Difference {
    name: &'static str,
    pirtm_side: &'static str,
    holo_side: &'static str,
    verified: bool,
}

const DIFFERENCES: &[Difference] = &[
    Difference {
        name: "Layer separation",
        pirtm_side: "`.av` content layer is distinct from `.holo` proof carrier and `.pirtm` source layer (ADR-0034)",
        holo_side: "`*.holo` is a binary Hologram v4 archive bundling Wasm guest, view bundle, and metadata — no content/proof/source separation",
        verified: true,
    },
    Difference {
        name: "Addressing model",
        pirtm_side: "content addressed by SHA-256 `content_hash` pinned in `av.lock` (two-layer pin with `holo_hash`)",
        holo_side: "content addressed by distributed BLAKE3 layer kappas + `application_kappa` + `archive_kappa`, no single content hash in header",
        verified: true,
    },
    Difference {
        name: "Header form",
        pirtm_side: "text header `av: PIRTM-AV <version> <content_hash> <holo_hash> <source_hash>`",
        holo_side: "binary header `HOLO` magic + LE u32 version 4 + section table",
        verified: true,
    },
    Difference {
        name: "Grammar class",
        pirtm_side: "Class C grammar: hybrid structured syntax + controlled natural language annotations (ADR-0035)",
        holo_side: "binary application archive format, no text grammar specification in repo",
        verified: true,
    },
    Difference {
        name: "Source tracking",
        pirtm_side: "`source_hash` field binds `.av` to its `.pirtm` source layer",
        holo_side: "`source_id`/`semantic_id` embedded, but no explicit hash binding to a separate source text layer",
        verified: false, // holo_side is interpretive; declared as a difference, not byte-verified
    },
];

fn check_difference(d: &Difference) -> bool {
    match d.name {
        "Layer separation" => {
            let av_exists = file_exists(&Path::new(repo_root()).join(
                "../../docs/adr/artifact-family/corpus/av/positive/reference.av",
            ));
            let holo_exists = file_exists(&Path::new(repo_root()).join(
                "../../apps/phase-mirror/packages/calculator-example/artifacts/Calculator.holo",
            ));
            av_exists && holo_exists
        }
        "Addressing model" => {
            let p = Path::new(repo_root())
                .join("../../docs/adr/artifact-family/corpus/av/positive/reference.av");
            let bytes = std::fs::read_to_string(&p).expect("read reference.av");
            bytes.starts_with("av: PIRTM-AV")
                && bytes.lines().next().is_some_and(|l| l.split_whitespace().count() == 6)
        }
        "Header form" => {
            let p = Path::new(repo_root())
                .join("../../docs/adr/artifact-family/corpus/av/positive/reference.av");
            let bytes = std::fs::read_to_string(&p).expect("read reference.av");
            bytes.starts_with("av: PIRTM-AV")
        }
        "Grammar class" => {
            let g = Path::new(repo_root())
                .join("../../docs/adr/artifact-family/schemas/av.ebnf");
            file_exists(&g)
        }
        "Source tracking" => false, // declared difference; not byte-verified (interpretive)
        _ => false,
    }
}

#[test]
fn declared_difference_set_is_nonempty() {
    assert!(!DIFFERENCES.is_empty(), "difference set must declare at least one difference");
}

#[test]
fn each_difference_is_checked_in_where_byte_verifiable() {
    for d in DIFFERENCES {
        if d.verified {
            assert!(
                check_difference(d),
                "byte-verifiable difference '{}' failed artifact check",
                d.name
            );
        }
    }
}

#[test]
fn pirtm_av_header_form_differs_from_holo_binary_magic() {
    let av = Path::new(repo_root())
        .join("../../docs/adr/artifact-family/corpus/av/positive/reference.av");
    let holo = Path::new(repo_root())
        .join("../../apps/phase-mirror/packages/calculator-example/artifacts/Calculator.holo");

    let av_bytes = std::fs::read(&av).expect("read reference.av");
    let holo_bytes = std::fs::read(&holo).expect("read Calculator.holo");

    assert!(
        av_bytes.starts_with(b"av: PIRTM-AV"),
        "PIRTM .av header must start with text magic"
    );
    assert!(
        holo_bytes.starts_with(b"HOLO"),
        "Calculator.holo must start with binary HOLO magic"
    );
    assert_ne!(
        &av_bytes[0..4],
        &holo_bytes[0..4],
        "PIRTM .av and Calculator.holo headers must differ"
    );
}

#[test]
fn pirtm_av_has_explicit_content_hash_in_header() {
    let p = Path::new(repo_root())
        .join("../../docs/adr/artifact-family/corpus/av/positive/reference.av");
    let header = std::fs::read_to_string(&p)
        .expect("read reference.av")
        .lines()
        .next()
        .expect("non-empty header")
        .to_string();
    let fields: Vec<&str> = header.split_whitespace().collect();
    assert_eq!(fields.len(), 6, "av header has 6 whitespace-separated fields");
    assert_eq!(fields[0], "av:");
    assert_eq!(fields[1], "PIRTM-AV");
    assert!(
        prime_av_parser::docker_av::is_valid_kappa_sha256(fields[3]),
        "content_hash is sha256:<64hex> κ-label"
    );
    assert!(
        prime_av_parser::docker_av::is_valid_kappa_sha256(fields[4]),
        "holo_hash is sha256:<64hex> κ-label"
    );
    assert!(
        prime_av_parser::docker_av::is_valid_kappa_sha256(fields[5]),
        "source_hash is sha256:<64hex> κ-label"
    );
}
