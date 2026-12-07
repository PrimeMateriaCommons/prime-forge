//! `av-compile` — `.av` Compiler Pipeline (ADR-0066).
//!
//! Lowers a `prism/av/1` envelope (produced by `av-scan`) into:
//!
//! 1. `lexlean.toml` (`spec = "lexlean/project/2"`, `language = "1.2"`)
//! 2. `prismpm.toml` (`build_root = ".prism"`)
//! 3. `src/*.lex.tex` LexLean 1.2 modules
//! 4. Rust targets via `rustc_codegen_pirtm` CLI boundary (separate nightly
//!    dylib workspace — NOT absorbed into prime-forge workspace per ADR-0058
//!    S3)
//!
//! `gate-decide` (ADR-0064) is the deterministic ACCEPT/HALT floor, invoked
//! as a separate binary through a process boundary (not a library
//! dependency). No rustc fork; `rustc_codegen_pirtm` is invoked through its
//! own toolchain boundary.

use serde::{Deserialize, Serialize};
use std::path::{Path, PathBuf};
use thiserror::Error;

/// Result of lowering a `prism/av/1` envelope.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CompileResult {
    pub lexlean_toml: String,
    pub prismpm_toml: String,
    pub lex_modules: Vec<LexModule>,
    pub rust_targets: Vec<RustTarget>,
    pub gate_decision: GateDecision,
}

/// A generated LexLean 1.2 module.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LexModule {
    pub path: PathBuf,
    pub content: String,
}

/// A generated Rust target lowered via rustc_codegen_pirtm.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RustTarget {
    pub path: PathBuf,
    pub crate_type: String,
    pub content: String,
    pub codegen_invocation: String,
}

/// gate-decide decision (mirrors gate_decide::GateDecision without taking a
/// dependency on the separate gate-decide workspace).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub enum GateDecision {
    Accept,
    Halt(Vec<String>),
}

/// Errors from the compile pipeline.
#[derive(Debug, Error)]
pub enum AvCompileError {
    #[error("io error: {0}")]
    Io(#[from] std::io::Error),
    #[error("gate-decide halted: {0:?}")]
    GateHalted(Vec<String>),
    #[error("gate-decide binary not found at {0}")]
    GateDecideNotFound(PathBuf),
    #[error("gate-decide invocation failed: {0}")]
    GateDecideInvoke(String),
    #[error("rustc_codegen_pirtm not found at {0}")]
    CodegenNotFound(PathBuf),
    #[error("lowering failed: {0}")]
    Lowering(String),
}

/// Canonical `lexlean.toml` for LexLean 1.2.
const LEXLEAN_TOML: &str = r#"spec = "lexlean/project/2"
language = "1.2"

[build]
root = ".prism"
"#;

/// Canonical `prismpm.toml` for the project.
const PRISMPM_TOML: &str = r#"build_root = ".prism"

[package]
name = "av-compile-output"
version = "0.1.0"

[build]
backend = "rustc_codegen_pirtm"
gate = "gate-decide"
"#;

/// Locate the gate-decide binary (candidates: target/debug, target/release,
/// or a PATH lookup).
fn locate_gate_decide() -> Option<PathBuf> {
    let candidates = [
        PathBuf::from(env!("CARGO_MANIFEST_DIR"))
            .join("../../crates/gate-decide/target/debug/gate-decide"),
        PathBuf::from(env!("CARGO_MANIFEST_DIR"))
            .join("../../crates/gate-decide/target/release/gate-decide"),
    ];
    for c in &candidates {
        if c.is_file() {
            return Some(c.clone());
        }
    }
    // Fall back to PATH lookup (manual iteration; no `which` crate dependency).
    if let Some(path_dirs) = std::env::var_os("PATH") {
        for dir in std::env::split_paths(&path_dirs) {
            let p = dir.join("gate-decide");
            if p.is_file() {
                return Some(p);
            }
        }
    }
    None
}

/// Run gate-decide with the content hash as an env var. Returns the parsed
/// decision.
fn run_gate_decide(sha256: &str) -> Result<GateDecision, AvCompileError> {
    let binary = locate_gate_decide().ok_or_else(|| {
        AvCompileError::GateDecideNotFound(PathBuf::from("gate-decide"))
    })?;

    let output = std::process::Command::new(&binary)
        .env("AV_CONTENT_HASH", sha256)
        .output()
        .map_err(|e| AvCompileError::GateDecideInvoke(e.to_string()))?;

    let stdout = String::from_utf8_lossy(&output.stdout);
    let status = output.status.success();

    if status && stdout.contains("ACCEPT") {
        Ok(GateDecision::Accept)
    } else {
        let mut reasons: Vec<String> = output
            .stderr
            .split(|b| *b == b'\n')
            .filter(|l| !l.is_empty())
            .map(|l| String::from_utf8_lossy(l).to_string())
            .collect();
        if reasons.is_empty() {
            reasons.push("gate-decide returned non-accepting status".to_string());
        }
        Ok(GateDecision::Halt(reasons))
    }
}

/// Lower a `prism/av/1` envelope into LexLean 1.2 + Rust targets.
pub fn compile(envelope: &AvEnvelope, out_dir: &Path) -> Result<CompileResult, AvCompileError> {
    // gate-decide is the deterministic floor before any lowering.
    let gate_decision = run_gate_decide(&envelope.source_digest.sha256)?;
    if !matches!(gate_decision, GateDecision::Accept) {
        if let GateDecision::Halt(reasons) = &gate_decision {
            return Err(AvCompileError::GateHalted(reasons.clone()));
        }
    }

    // LexLean 1.2 lowering: extract text into a .lex.tex module.
    let lex_content = lexlean_module(envelope);
    let lex_modules = vec![LexModule {
        path: out_dir.join("src/main.lex.tex"),
        content: lex_content,
    }];

    // Rust target: references rustc_codegen_pirtm lowering through its own
    // toolchain boundary.
    let rust_code = rust_module(envelope);
    let codegen_invocation = format!(
        "rustc_codegen_pirtm --crate-type cdylib {}",
        out_dir.join("src/lib.rs").display()
    );
    let rust_targets = vec![RustTarget {
        path: out_dir.join("src/lib.rs"),
        crate_type: "cdylib".to_string(),
        content: rust_code,
        codegen_invocation,
    }];

    Ok(CompileResult {
        lexlean_toml: LEXLEAN_TOML.to_string(),
        prismpm_toml: PRISMPM_TOML.to_string(),
        lex_modules,
        rust_targets,
        gate_decision,
    })
}

/// Write the compile result to `out_dir`, creating directories as needed.
pub fn write_result(result: &CompileResult, out_dir: &Path) -> Result<(), AvCompileError> {
    std::fs::create_dir_all(out_dir)?;
    std::fs::create_dir_all(out_dir.join("src"))?;

    std::fs::write(out_dir.join("lexlean.toml"), &result.lexlean_toml)?;
    std::fs::write(out_dir.join("prismpm.toml"), &result.prismpm_toml)?;

    for module in &result.lex_modules {
        std::fs::write(module.path.join(module.path.file_name().unwrap()), &module.content)?;
    }
    for target in &result.rust_targets {
        std::fs::write(target.path.join(target.path.file_name().unwrap()), &target.content)?;
    }

    Ok(())
}

/// Generate a LexLean 1.2 module from the envelope's extracted text.
fn lexlean_module(envelope: &AvEnvelope) -> String {
    let text = &envelope.extracted_text.text;
    let digest = &envelope.source_digest.sha256;
    format!(
        r#"\\module Main

\\import "Prelude"

\\def av_source_digest : String := "{digest}"

\\def av_extracted_text : String := "{text}"

\\theorem av_digest_well_formed : String.length av_source_digest = 64 := by
  \\rfl
"#,
        digest = digest,
        text = text.replace('"', "\\\"")
    )
}

/// Generate a Rust module that declares rustc_codegen_pirtm lowering intent.
fn rust_module(envelope: &AvEnvelope) -> String {
    let digest = &envelope.source_digest.sha256;
    format!(
        r#"//! Lowered from prism/av/1 content_hash {digest}
//! This module is compiled via rustc_codegen_pirtm through its own
//! nightly toolchain boundary (ADR-0058 S3).

#![allow(dead_code)]

pub const AV_CONTENT_HASH: &str = "{digest}";

pub fn entry() -> i32 {{
    0
}}
"#,
        digest = digest
    )
}

/// The `.av` envelope type (shape compatible with av-scan output).
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AvEnvelope {
    pub version: String,
    pub source_digest: SourceDigest,
    pub media_type: String,
    pub extracted_text: ExtractedText,
    pub metadata: Metadata,
    pub provenance: Provenance,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SourceDigest {
    pub sha256: String,
    pub blake3: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ExtractedText {
    pub text: String,
    pub backend: Option<String>,
    pub truncated: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Metadata {
    pub size_bytes: u64,
    pub mime_type: Option<String>,
    pub modality: ModalityMetadata,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ModalityMetadata {
    pub kind: String,
    pub pages: Option<u64>,
    pub duration_secs: Option<f64>,
    pub streams: Option<Vec<String>>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Provenance {
    pub scanner: String,
    pub scanner_version: String,
    pub extracted_at: Option<String>,
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn lexlean_module_contains_digest() {
        let envelope = test_envelope();
        let content = lexlean_module(&envelope);
        assert!(content.contains("module Main"));
        assert!(content.contains(&envelope.source_digest.sha256));
    }

    #[test]
    fn rust_module_contains_digest() {
        let envelope = test_envelope();
        let content = rust_module(&envelope);
        assert!(content.contains(&envelope.source_digest.sha256));
        assert!(content.contains("rustc_codegen_pirtm"));
    }

    #[test]
    fn lexlean_toml_has_spec_and_language() {
        assert!(LEXLEAN_TOML.contains("spec = \"lexlean/project/2\""));
        assert!(LEXLEAN_TOML.contains("language = \"1.2\""));
    }

    #[test]
    fn prismpm_toml_has_build_root() {
        assert!(PRISMPM_TOML.contains("build_root = \".prism\""));
    }

    fn test_envelope() -> AvEnvelope {
        AvEnvelope {
            version: "prism/av/1".to_string(),
            source_digest: SourceDigest {
                sha256: "a".repeat(64),
                blake3: "b".repeat(64),
            },
            media_type: "code".to_string(),
            extracted_text: ExtractedText {
                text: "\\theorem t : True := by exact True.intro".to_string(),
                backend: Some("av-scan/internal".to_string()),
                truncated: false,
            },
            metadata: Metadata {
                size_bytes: 42,
                mime_type: Some("text/x-pirtm".to_string()),
                modality: ModalityMetadata {
                    kind: "code".to_string(),
                    pages: None,
                    duration_secs: None,
                    streams: None,
                },
            },
            provenance: Provenance {
                scanner: "av-scan".to_string(),
                scanner_version: "0.1.0".to_string(),
                extracted_at: None,
            },
        }
    }
}
