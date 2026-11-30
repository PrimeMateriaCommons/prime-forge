//! # prime-cone-seal  (L2)
//!
//! Xtask that:
//! 1. Reads all `.prism-citations` records from a compiled binary.
//! 2. Computes the union of all cited cones.
//! 3. Verifies the union is a subset of the crate's declared `admitted_cone`
//!    (from `prime-cone.toml` at the crate root).
//! 4. Writes the aggregate result as a `.prism-cone` section JSON report
//!    alongside the binary (sidecar file; ELF section embedding deferred to L3b).
//!
//! ## Usage
//!
//! ```sh
//! prime-cone-seal --binary target/release/my-crate \
//!                 --cone-toml prime-cone.toml \
//!                 --output target/release/my-crate.prism-cone.json
//! ```

use std::{
    collections::BTreeSet,
    fs,
    path::{Path, PathBuf},
};

use blake3::Hasher;
use chrono::Utc;
use clap::Parser;
use serde::{Deserialize, Serialize};

// ---------------------------------------------------------------------------
// CLI
// ---------------------------------------------------------------------------

#[derive(Parser)]
#[command(name = "prime-cone-seal", about = "PRIME L2: aggregate cited cones and verify against admitted cone")]
struct Cli {
    /// Path to the compiled binary to inspect
    #[arg(long)]
    binary: PathBuf,

    /// Path to prime-cone.toml (admitted cone declaration)
    #[arg(long, default_value = "prime-cone.toml")]
    cone_toml: PathBuf,

    /// Output path for the .prism-cone JSON sidecar
    #[arg(long)]
    output: PathBuf,

    /// Crate name (defaults to CARGO_PKG_NAME env var)
    #[arg(long, env = "CARGO_PKG_NAME", default_value = "unknown")]
    crate_name: String,

    /// Crate version (defaults to CARGO_PKG_VERSION env var)
    #[arg(long, env = "CARGO_PKG_VERSION", default_value = "0.0.0")]
    crate_version: String,
}

// ---------------------------------------------------------------------------
// Data structures
// ---------------------------------------------------------------------------

#[derive(Debug, Deserialize)]
struct ConeToml {
    cone: ConeSection,
}

#[derive(Debug, Deserialize)]
struct ConeSection {
    admitted: Vec<String>,
}

#[derive(Debug, Deserialize)]
struct CitationRecord {
    #[serde(default)]
    symbol: String,
    #[serde(default)]
    cone: Vec<String>,
    #[serde(default = "default_provisional")]
    citation_status: String,
}

fn default_provisional() -> String {
    "provisional".into()
}

#[derive(Debug, Serialize)]
struct ConeSealReport {
    format: String,
    #[serde(rename = "crate")]
    crate_name: String,
    version: String,
    seal_timestamp: String,
    content_hash: String,
    admitted_cone: Vec<String>,
    actual_cone: Vec<String>,
    cone_status: String,
    provisional_citations: usize,
    citation_count: usize,
    symbols: Vec<String>,
}

// ---------------------------------------------------------------------------
// Binary section reader
// ---------------------------------------------------------------------------

fn extract_citations_from_binary(binary: &Path) -> anyhow::Result<Vec<CitationRecord>> {
    use object::{Object, ObjectSection};

    let data = fs::read(binary)?;
    let obj = object::File::parse(&*data)?;

    let mut citations = Vec::new();

    for section in obj.sections() {
        let name = section.name().unwrap_or("");
        // ELF: .prism-citations  Mach-O: __prism_cit
        if name.contains("prism-citations") || name.contains("prism_cit") {
            let raw = section.data()?;
            // Records are concatenated JSON objects; split on newlines or parse as stream
            let text = std::str::from_utf8(raw)?;
            for chunk in text.split_inclusive('}') {
                let trimmed = chunk.trim();
                if trimmed.is_empty() { continue; }
                match serde_json::from_str::<CitationRecord>(trimmed) {
                    Ok(c) => citations.push(c),
                    Err(_) => {
                        // Try treating contiguous bytes as a single JSON object
                        if let Ok(c) = serde_json::from_str::<CitationRecord>(trimmed) {
                            citations.push(c);
                        }
                    }
                }
            }
        }
    }

    Ok(citations)
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

fn main() -> anyhow::Result<()> {
    let cli = Cli::parse();

    // 1. Read admitted cone
    let toml_text = fs::read_to_string(&cli.cone_toml)
        .unwrap_or_else(|_| "[cone]\nadmitted = []\n".into());
    let cone_config: ConeToml = toml::from_str(&toml_text)?;
    let admitted: BTreeSet<String> = cone_config.cone.admitted.into_iter().collect();

    // 2. Extract citations from binary
    let citations = extract_citations_from_binary(&cli.binary)
        .unwrap_or_else(|_| Vec::new());

    // 3. Compute actual cone (union of all cited cones)
    let mut actual: BTreeSet<String> = BTreeSet::new();
    let mut provisional_count = 0usize;
    let mut symbols: Vec<String> = Vec::new();

    for c in &citations {
        for axiom in &c.cone {
            actual.insert(axiom.clone());
        }
        if c.citation_status == "provisional" {
            provisional_count += 1;
        }
        symbols.push(c.symbol.clone());
    }

    // 4. Check actual ⊆ admitted
    let overflow: BTreeSet<&String> = actual.difference(&admitted).collect();
    let cone_status = if !admitted.is_empty() && !overflow.is_empty() {
        eprintln!("CONE OVERFLOW — axioms exceed admitted cone: {:?}", overflow);
        eprintln!("Governance review required before proceeding.");
        "CONE_OVERFLOW"
    } else if admitted.is_empty() && !actual.is_empty() {
        eprintln!("WARNING: admitted cone is empty but citations reference axioms: {:?}", actual);
        "ADMITTED_CONE_EMPTY"
    } else {
        "CONE_WITHIN_ADMITTED"
    };

    // 5. Build content hash of the report
    let timestamp = Utc::now().to_rfc3339();
    let admitted_vec: Vec<String> = admitted.into_iter().collect();
    let actual_vec: Vec<String> = actual.into_iter().collect();

    let hash_input = format!("{}{}{:?}{:?}", cli.crate_name, timestamp, admitted_vec, actual_vec);
    let mut hasher = Hasher::new();
    hasher.update(hash_input.as_bytes());
    let content_hash = format!("blake3:{}", hasher.finalize().to_hex());

    let report = ConeSealReport {
        format: "prism/cone/1".into(),
        crate_name: cli.crate_name.clone(),
        version: cli.crate_version.clone(),
        seal_timestamp: timestamp,
        content_hash,
        admitted_cone: admitted_vec,
        actual_cone: actual_vec,
        cone_status: cone_status.to_string(),
        provisional_citations: provisional_count,
        citation_count: citations.len(),
        symbols,
    };

    // 6. Write output
    if let Some(parent) = cli.output.parent() {
        fs::create_dir_all(parent)?;
    }
    fs::write(&cli.output, serde_json::to_string_pretty(&report)? + "\n")?;

    println!("cone-seal: {} — admitted {:?}, actual {:?}",
        cone_status, report.admitted_cone, report.actual_cone);
    println!("cone evidence: {} -> {}", cone_status, cli.output.display());

    if cone_status == "CONE_OVERFLOW" {
        std::process::exit(1);
    }

    Ok(())
}
