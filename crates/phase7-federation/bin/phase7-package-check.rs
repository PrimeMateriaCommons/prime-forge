//! Pre-judge package structure check.
//!
//! This tool validates only the §2/§3 package contract: format, canonical body
//! digest, and the exact nine evidence labels. It never calls `evaluate()` and
//! never writes a verdict or a current-chain result.

use clap::Parser;
#[cfg(test)]
use phase7_federation::fixtures;
use phase7_federation::package::{
    compute_digest, is_sha256, FederationPackage, EVIDENCE_LABELS, PACKAGE_FORMAT,
};
use serde_json::{json, Value};
use sha2::{Digest, Sha256};
use std::collections::BTreeSet;
use std::path::{Path, PathBuf};

#[derive(Parser)]
#[command(
    name = "phase7-package-check",
    version = "0.1.0",
    about = "Check phase7/package/1 structure without producing a verdict"
)]
struct Cli {
    /// Path to a candidate phase7/package/1 JSON file.
    #[arg(short, long)]
    package: PathBuf,
}

#[derive(Debug)]
struct Validation {
    report: Value,
    ok: bool,
    io_error: bool,
}

fn base_report(path: &Path, package_sha256: Option<&str>) -> Value {
    json!({
        "schema": "phase7/package-check/1",
        "package_path": path.display().to_string(),
        "package_sha256": package_sha256,
        "verdict": "fail",
        "errors": []
    })
}

fn validate(path: &Path) -> Validation {
    let bytes = match std::fs::read(path) {
        Ok(bytes) => bytes,
        Err(error) => {
            let mut report = base_report(path, None);
            report["errors"] = json!([format!("cannot read package: {error}")]);
            return Validation {
                report,
                ok: false,
                io_error: true,
            };
        }
    };
    let package_sha256 = format!("{:x}", Sha256::digest(&bytes));
    let mut report = base_report(path, Some(&package_sha256));

    let package: FederationPackage = match serde_json::from_slice(&bytes) {
        Ok(package) => package,
        Err(error) => {
            report["errors"] = json!([format!("cannot parse package: {error}")]);
            return Validation {
                report,
                ok: false,
                io_error: false,
            };
        }
    };

    let mut errors: Vec<String> = Vec::new();
    let format_ok = package.format == PACKAGE_FORMAT;
    if !format_ok {
        errors.push(format!(
            "format: expected {PACKAGE_FORMAT}, observed {}",
            package.format
        ));
    }

    let computed = compute_digest(&package.body);
    let digest_shape_ok = is_sha256(&package.body_digest) && is_sha256(&computed);
    let body_digest_ok = digest_shape_ok && package.body_digest == computed;
    if !body_digest_ok {
        errors.push(format!(
            "body_digest: declared {} does not match computed {}",
            package.body_digest, computed
        ));
    }

    let expected: BTreeSet<&str> = EVIDENCE_LABELS.iter().copied().collect();
    let actual: BTreeSet<String> = package.evidence.keys().cloned().collect();
    let missing: Vec<&str> = expected
        .iter()
        .copied()
        .filter(|label| !actual.contains(*label))
        .collect();
    let extra: Vec<String> = actual
        .iter()
        .filter(|label| !expected.contains(label.as_str()))
        .cloned()
        .collect();
    let evidence_keys_ok = missing.is_empty() && extra.is_empty();
    if !evidence_keys_ok {
        errors.push(format!(
            "evidence_keys: missing={missing:?} extra={extra:?}"
        ));
    }

    report["format"] = json!(package.format);
    report["format_ok"] = json!(format_ok);
    report["body_digest"] = json!(package.body_digest);
    report["computed_body_digest"] = json!(computed);
    report["body_digest_ok"] = json!(body_digest_ok);
    report["evidence_keys"] = json!(actual);
    report["missing_evidence_keys"] = json!(missing);
    report["extra_evidence_keys"] = json!(extra);
    report["evidence_keys_ok"] = json!(evidence_keys_ok);
    report["evaluator_invoked"] = json!(false);

    if errors.is_empty() {
        report["verdict"] = json!("pass");
    } else {
        report["errors"] = json!(errors);
    }
    Validation {
        report,
        ok: errors.is_empty(),
        io_error: false,
    }
}

fn main() {
    let cli = Cli::parse();
    let validation = validate(&cli.package);
    println!(
        "{}",
        serde_json::to_string_pretty(&validation.report).expect("report serializes")
    );
    if validation.io_error {
        std::process::exit(2);
    }
    std::process::exit(if validation.ok { 0 } else { 1 });
}

#[cfg(test)]
mod tests {
    use super::*;

    fn write_temp(name: &str, value: &Value) -> PathBuf {
        let mut path = std::env::temp_dir();
        path.push(format!("phase7-package-check-{}-{name}.json", std::process::id()));
        std::fs::write(&path, serde_json::to_vec(value).unwrap()).unwrap();
        path
    }

    #[test]
    fn accepts_canonical_fixture() {
        let package = fixtures::valid_package();
        let path = write_temp("valid", &serde_json::to_value(&package).unwrap());
        let result = validate(&path);
        assert!(result.ok, "{}", result.report);
        assert_eq!(result.report["verdict"], "pass");
        assert_eq!(result.report["evidence_keys"].as_array().unwrap().len(), 9);
        assert_eq!(result.report["evaluator_invoked"], false);
        std::fs::remove_file(path).unwrap();
    }

    #[test]
    fn rejects_body_digest_tamper() {
        let package = fixtures::valid_package();
        let mut value = serde_json::to_value(&package).unwrap();
        value["body_digest"] = json!("0".repeat(64));
        let path = write_temp("digest", &value);
        let result = validate(&path);
        assert!(!result.ok);
        let errors = result.report["errors"].as_array().unwrap();
        assert!(errors.iter().any(|item| item.as_str().unwrap().contains("body_digest")));
        std::fs::remove_file(path).unwrap();
    }

    #[test]
    fn rejects_extra_and_missing_evidence_keys() {
        let package = fixtures::valid_package();
        let mut value = serde_json::to_value(&package).unwrap();
        let evidence = value["evidence"].as_object_mut().unwrap();
        let spare = evidence["recheck_protocol"].clone();
        evidence.remove("pin_map");
        evidence.insert("surprise_key".to_string(), spare);
        let path = write_temp("keys", &value);
        let result = validate(&path);
        assert!(!result.ok);
        let error = result.report["errors"][0].as_str().unwrap();
        assert!(error.contains("pin_map"), "{error}");
        assert!(error.contains("surprise_key"), "{error}");
        std::fs::remove_file(path).unwrap();
    }

    #[test]
    fn rejects_wrong_format() {
        let package = fixtures::valid_package();
        let mut value = serde_json::to_value(&package).unwrap();
        value["format"] = json!("phase7/package/0");
        let path = write_temp("format", &value);
        let result = validate(&path);
        assert!(!result.ok);
        let errors = result.report["errors"].as_array().unwrap();
        assert!(errors.iter().any(|item| item.as_str().unwrap().contains("format")));
        std::fs::remove_file(path).unwrap();
    }
}
