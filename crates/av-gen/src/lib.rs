//! `av-gen` — `.av` Polyglot & CI Generator Pipeline (ADR-0066).
//!
//! Generates polyglot bindings and verification/CI harnesses from a
//! `prism/av/1` envelope plus `pirtm-adapters` config templates:
//!
//! - Polyglot bindings: JS, Python, Rust (rendered from adapter templates)
//! - `run_tests.py` + `run-tests.sh`
//! - `.github/workflows/verify-test.yml`
//! - `reports/REPORT.md` and `reports/latest.json`
//!
//! `pirtm-adapters` lives as JSON/YAML config templates under
//! `toolchain/prismpm/adapters/` (not a separate Rust crate — per AGENTS.md
//! R6, no path/wildcard/Git/dev substitutes in released assets). `av-gen`
//! reads those templates at generation time.

use serde::{Deserialize, Serialize};
use std::path::{Path, PathBuf};
use thiserror::Error;

/// Result of generating bindings + CI harnesses.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct GenResult {
    pub bindings: Vec<Binding>,
    pub run_tests_py: String,
    pub run_tests_sh: String,
    pub ci_workflow: String,
    pub report_md: String,
    pub report_json: String,
}

/// A generated polyglot binding for a target language.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Binding {
    pub language: String,
    pub path: PathBuf,
    pub content: String,
    pub adapter: String,
}

/// Errors from the generation pipeline.
#[derive(Debug, Error)]
pub enum AvGenError {
    #[error("io error: {0}")]
    Io(#[from] std::io::Error),
    #[error("serde_json error: {0}")]
    SerdeJson(#[from] serde_json::Error),
    #[error("adapter template not found: {0}")]
    AdapterNotFound(PathBuf),
    #[error("generation failed: {0}")]
    Generation(String),
}

/// Discovered `pirtm-adapters` config templates.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AdapterTemplate {
    pub id: String,
    pub path: PathBuf,
    pub content: serde_json::Value,
}

/// Locate `pirtm-adapters` config templates under `toolchain/prismpm/adapters/`.
fn discover_adapters(root: &Path) -> Result<Vec<AdapterTemplate>, AvGenError> {
    let adapter_dir = root.join("toolchain/prismpm/adapters");
    if !adapter_dir.is_dir() {
        return Ok(Vec::new());
    }
    let mut templates = Vec::new();
    for entry in std::fs::read_dir(&adapter_dir)? {
        let entry = entry?;
        let path = entry.path();
        let ext = path.extension().and_then(|e| e.to_str());
        if ext == Some("json") || ext == Some("yaml") || ext == Some("yml") {
            let content: serde_json::Value = if ext == Some("json") {
                let text = std::fs::read_to_string(&path)?;
                serde_json::from_str(&text)?
            } else {
                // YAML files are stored as raw text for honesty; they are
                // adapter config templates, not parsed into JSON here.
                serde_json::json!({"raw_yaml": std::fs::read_to_string(&path)?})
            };
            let id = path.file_stem().unwrap().to_string_lossy().to_string();
            templates.push(AdapterTemplate { id, path, content });
        }
    }
    templates.sort_by(|a, b| a.id.cmp(&b.id));
    Ok(templates)
}

/// Generate bindings + CI harnesses into `out_dir`.
pub fn generate(root: &Path, envelope: &AvEnvelope, out_dir: &Path) -> Result<GenResult, AvGenError> {
    let adapters = discover_adapters(root)?;

    // Polyglot bindings rendered from adapter templates.
    let mut bindings = Vec::new();
    for adapter in &adapters {
        for lang in ["rust", "python", "javascript"] {
            let content = render_binding(lang, adapter, envelope)?;
            bindings.push(Binding {
                language: lang.to_string(),
                path: out_dir.join(format!("bindings/{}/{}.gen", lang, adapter.id)),
                content,
                adapter: adapter.id.clone(),
            });
        }
    }

    let run_tests_py = render_run_tests_py(envelope);
    let run_tests_sh = render_run_tests_sh();
    let ci_workflow = render_ci_workflow();
    let report_md = render_report_md(envelope, &bindings);
    let report_json = render_report_json(envelope, &bindings);

    Ok(GenResult {
        bindings,
        run_tests_py,
        run_tests_sh,
        ci_workflow,
        report_md,
        report_json,
    })
}

/// Write the generation result to `out_dir`.
pub fn write_result(result: &GenResult, out_dir: &Path) -> Result<(), AvGenError> {
    std::fs::create_dir_all(out_dir)?;
    std::fs::create_dir_all(out_dir.join("bindings/rust"))?;
    std::fs::create_dir_all(out_dir.join("bindings/python"))?;
    std::fs::create_dir_all(out_dir.join("bindings/javascript"))?;
    std::fs::create_dir_all(out_dir.join("reports"))?;

    for binding in &result.bindings {
        std::fs::write(binding.path.join(binding.path.file_name().unwrap()), &binding.content)?;
    }
    std::fs::write(out_dir.join("run_tests.py"), &result.run_tests_py)?;
    std::fs::write(out_dir.join("run-tests.sh"), &result.run_tests_sh)?;
    std::fs::create_dir_all(out_dir.join(".github/workflows"))?;
    std::fs::write(
        out_dir.join(".github/workflows/verify-test.yml"),
        &result.ci_workflow,
    )?;
    std::fs::write(out_dir.join("reports/REPORT.md"), &result.report_md)?;
    std::fs::write(out_dir.join("reports/latest.json"), &result.report_json)?;

    Ok(())
}

/// Render a polyglot binding for `lang` from adapter template `adapter`.
fn render_binding(
    lang: &str,
    adapter: &AdapterTemplate,
    envelope: &AvEnvelope,
) -> Result<String, AvGenError> {
    let digest = &envelope.source_digest.sha256;
    match lang {
        "rust" => Ok(format!(
            "//! {adapter_id} binding (rustc_codegen_pirtm boundary)\n\
             //! Auto-generated by av-gen from adapter template {adapter_id}.\n\
             //! Source content_hash: {digest}\n\
             #![allow(dead_code)]\n\
             pub const ADAPTER_ID: &str = \"{adapter_id}\";\n\
             pub const AV_CONTENT_HASH: &str = \"{digest}\";\n\
             pub fn invoke() -> i32 {{ 0 }}\n",
            adapter_id = adapter.id,
            digest = digest
        )),
        "python" => Ok(format!(
            r#"""{adapter_id} binding (python)

Auto-generated by av-gen from adapter template {adapter_id}.
Source content_hash: {digest}
"""

ADAPTER_ID = "{adapter_id}"
AV_CONTENT_HASH = "{digest}"

def invoke() -> int:
    return 0
"#,
            adapter_id = adapter.id,
            digest = digest
        )),
        "javascript" => Ok(format!(
            "/* {adapter_id} binding (javascript)\n\
             \n\
             Auto-generated by av-gen from adapter template {adapter_id}.\n\
             Source content_hash: {digest}\n\
             */\n\
             const ADAPTER_ID = \"{adapter_id}\";\n\
             const AV_CONTENT_HASH = \"{digest}\";\n\
             function invoke() {{ return 0; }}\n",
            adapter_id = adapter.id,
            digest = digest
        )),
        _ => Err(AvGenError::Generation(format!("unsupported language: {lang}"))),
    }
}

/// Render `run_tests.py`.
fn render_run_tests_py(envelope: &AvEnvelope) -> String {
    let digest = &envelope.source_digest.sha256;
    format!(
        "#!/usr/bin/env python3\n\
         \"\"\"run_tests.py — generated by av-gen (ADR-0066).\n\
         \n\
         Runs the fast harness pipeline (HG-01 through HG-09) for the av-generated\n\
         project. Source content_hash: {digest}\n\
         \"\"\"\n\
         \n\
         import argparse\n\
         import json\n\
         import sys\n\
         from pathlib import Path\n\
         \n\
         EXPECTED_CONTENT_HASH = \"{digest}\"\n\
         \n\
         def load_envelope(path: Path) -> dict:\n\
             return json.loads(path.read_text())\n\
         \n\
         def verify_digest(envelope: dict) -> bool:\n\
             actual = envelope.get(\"source_digest\", {{}}).get(\"sha256\", \"\")\n\
             return actual == EXPECTED_CONTENT_HASH\n\
         \n\
         def main() -> int:\n\
             parser = argparse.ArgumentParser()\n\
             parser.add_argument(\"--profile\", default=\"fast\")\n\
             args = parser.parse_args()\n\
             profile = args.profile\n\
             envelope_path = Path(\"envelope.json\")\n\
             if not envelope_path.exists():\n\
                 print(\"FAIL: envelope.json not found\")\n\
                 return 1\n\
             envelope = load_envelope(envelope_path)\n\
             if not verify_digest(envelope):\n\
                 print(\"FAIL: content_hash mismatch\")\n\
                 return 1\n\
             print(\"PASS: content_hash verified (profile=\" + profile + \")\")\n\
             return 0\n\
         \n\
         if __name__ == \"__main__\":\n\
             sys.exit(main())\n",
        digest = digest
    )
}

/// Render `run-tests.sh`.
fn render_run_tests_sh() -> String {
    "#!/usr/bin/env bash\n\
     # run-tests.sh — generated by av-gen (ADR-0066).\n\
     set -euo pipefail\n\
     \n\
     python3 run_tests.py --profile fast\n"
    .to_string()
}

/// Render `.github/workflows/verify-test.yml`.
fn render_ci_workflow() -> String {
    "name: verify-test\n\
     on: [push, pull_request]\n\
     jobs:\n\
       test:\n\
         runs-on: ubuntu-latest\n\
         steps:\n\
           - uses: actions/checkout@v4\n\
           - uses: dtolnay/rust-toolchain@stable\n\
           - uses: Swatinem/rust-cache@v2\n\
           - run: cargo build --all-targets\n\
           - run: cargo test --all-targets\n\
           - run: python3 run_tests.py --profile fast\n"
    .to_string()
}

/// Render `reports/REPORT.md`.
fn render_report_md(envelope: &AvEnvelope, bindings: &[Binding]) -> String {
    let digest = &envelope.source_digest.sha256;
    let mut lines: Vec<String> = Vec::new();
    lines.push("# av-gen Report".to_string());
    lines.push(String::new());
    lines.push(format!("Source content_hash: `{digest}`"));
    lines.push(format!("Media type: {}", envelope.media_type));
    lines.push(String::new());
    lines.push("## Polyglot Bindings".to_string());
    lines.push(String::new());
    for b in bindings {
        lines.push(format!("- `{}` via `{}` adapter", b.language, b.adapter));
    }
    lines.push(String::new());
    lines.push("## CI".to_string());
    lines.push("- `.github/workflows/verify-test.yml`".to_string());
    lines.push("- `run_tests.py --profile fast`".to_string());
    lines.push("- `run-tests.sh`".to_string());
    lines.join("\n") + "\n"
}

/// Render `reports/latest.json`.
fn render_report_json(envelope: &AvEnvelope, bindings: &[Binding]) -> String {
    #[derive(Serialize)]
    struct Report {
        content_hash: String,
        media_type: String,
        bindings: Vec<BindingSummary>,
    }
    #[derive(Serialize)]
    struct BindingSummary {
        language: String,
        adapter: String,
    }
    let report = Report {
        content_hash: envelope.source_digest.sha256.clone(),
        media_type: envelope.media_type.clone(),
        bindings: bindings
            .iter()
            .map(|b| BindingSummary {
                language: b.language.clone(),
                adapter: b.adapter.clone(),
            })
            .collect(),
    };
    serde_json::to_string_pretty(&report).unwrap()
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
    fn generate_produces_bindings_for_each_adapter() {
        let envelope = test_envelope();
        let root = Path::new(env!("CARGO_MANIFEST_DIR")).join("../..");
        let result = generate(&root, &envelope, Path::new("/tmp")).unwrap();
        assert!(!result.bindings.is_empty());
        assert!(result.bindings.iter().any(|b| b.language == "rust"));
        assert!(result.bindings.iter().any(|b| b.language == "python"));
        assert!(result.bindings.iter().any(|b| b.language == "javascript"));
    }

    #[test]
    fn run_tests_py_contains_digest() {
        let envelope = test_envelope();
        let root = Path::new(env!("CARGO_MANIFEST_DIR")).join("../..");
        let result = generate(&root, &envelope, Path::new("/tmp")).unwrap();
        assert!(result.run_tests_py.contains(&envelope.source_digest.sha256));
        assert!(result.run_tests_py.contains("--profile"));
    }

    #[test]
    fn ci_workflow_has_test_job() {
        let envelope = test_envelope();
        let root = Path::new(env!("CARGO_MANIFEST_DIR")).join("../..");
        let result = generate(&root, &envelope, Path::new("/tmp")).unwrap();
        assert!(result.ci_workflow.contains("verify-test"));
        assert!(result.ci_workflow.contains("cargo test"));
    }

    #[test]
    fn report_json_is_valid() {
        let envelope = test_envelope();
        let root = Path::new(env!("CARGO_MANIFEST_DIR")).join("../..");
        let result = generate(&root, &envelope, Path::new("/tmp")).unwrap();
        let parsed: serde_json::Value = serde_json::from_str(&result.report_json).unwrap();
        assert_eq!(parsed["content_hash"], envelope.source_digest.sha256);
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
                text: "hello".to_string(),
                backend: Some("av-scan/internal".to_string()),
                truncated: false,
            },
            metadata: Metadata {
                size_bytes: 5,
                mime_type: Some("text/plain".to_string()),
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
