//! .av JSON Schema Validator
//! 
//! Validates `.av` transport records against the JSON schema independently
//! of the prime_av_parser::parse round-trip. This catches parser bugs that
//! accept schema-invalid files.

use prime_av_parser::av_schema::{load_schema, validate_av_file};
use sha2::{Digest, Sha256};
use std::path::PathBuf;

fn main() -> Result<(), Box<dyn std::error::Error>> {
    let args: Vec<String> = std::env::args().collect();
    if args.len() < 2 {
        eprintln!("usage: av-schema-validate [--semantic] <file.av> [<file2.av> ...]");
        std::process::exit(2);
    }

    let semantic = args.iter().any(|a| a == "--semantic");
    let csl = args.iter().any(|a| a == "--csl");
    let quantum = args.iter().any(|a| a == "--quantum");
    let files: Vec<&String> = args[1..]
        .iter()
        .filter(|a| *a != "--semantic" && *a != "--csl" && *a != "--quantum")
        .collect();

    let schema = load_schema()?;
    let mut failed = 0;

    for arg in files {
        let path = PathBuf::from(arg);
        match validate_av_file(&path, &schema) {
            Ok(_) => {
                if semantic {
                    if let Err(e) = verify_semantic(&path) {
                        eprintln!("✗ {} (semantic): {}", path.display(), e);
                        failed += 1;
                        continue;
                    }
                }
                if csl {
                    if let Err(e) = verify_csl(&path) {
                        eprintln!("✗ {} (csl): {}", path.display(), e);
                        failed += 1;
                        continue;
                    }
                }
                if quantum {
                    let raw = std::fs::read_to_string(&path).unwrap_or_default();
                    match gate_decide::parse_q_sqd(&raw) {
                        Some(q_sqd) => {
                            if let Err(e) = gate_decide::verify_alp_gate(&q_sqd) {
                                eprintln!("✗ {} (quantum): {}", path.display(), e);
                                failed += 1;
                                continue;
                            }
                        }
                        None => {
                            eprintln!("✗ {} (quantum): MISSING_Q_SQD", path.display());
                            failed += 1;
                            continue;
                        }
                    }
                }
                println!("✓ {}", path.display());
            }
            Err(e) => {
                eprintln!("✗ {}: {}", path.display(), e);
                failed += 1;
            }
        }
    }

    if failed > 0 {
        std::process::exit(1);
    }
    Ok(())
}

fn verify_semantic(path: &PathBuf) -> Result<(), String> {
    let raw = std::fs::read_to_string(path).map_err(|e| e.to_string())?.replace("\r\n", "\n");
    let lines: Vec<&str> = raw.lines().collect();
    let hdr: Vec<&str> = lines.first().ok_or("empty file")?.split_whitespace().collect();
    if hdr.len() < 6 {
        return Err("invalid header".into());
    }
    let content_hash = hdr[3];
    let holo_hash = hdr[4];

    let t_start = lines.iter().position(|l| *l == "tensors:").ok_or("missing tensors:")?;
    let m_start = lines.iter().position(|l| *l == "meta:").ok_or("missing meta:")?;
    let tensor_block = lines[t_start..m_start].join("\n");
    let mut hasher = Sha256::new();
    hasher.update(tensor_block.as_bytes());
    let calc = format!("sha256:{:x}", hasher.finalize());
    if calc != content_hash {
        return Err(format!("content_hash mismatch: expected {content_hash}, got {calc}"));
    }

    let zero_sentinel = format!("sha256:{}", "0".repeat(64));
    let proof_status = if holo_hash == zero_sentinel {
        "ABSENT (zero sentinel)"
    } else {
        "PRESENT"
    };
    println!("  Schema: PASS");
    println!("  Content Hash: PASS (LF-canonical)");
    println!("  Proof Layer: {proof_status}");
    Ok(())
}

fn verify_csl(path: &PathBuf) -> Result<(), String> {
    let raw = std::fs::read_to_string(path).map_err(|e| e.to_string())?.replace("\r\n", "\n");
    let mut license = None;
    let mut operator = None;
    let mut intent = None;
    let mut entropy: Option<f64> = None;

    for line in raw.lines() {
        let trimmed = line.trim();
        if let Some(v) = trimmed.strip_prefix("license:") {
            license = Some(v.trim().trim_matches('"').to_string());
        } else if let Some(v) = trimmed.strip_prefix("operator:") {
            operator = Some(v.trim().trim_matches('"').to_string());
        } else if let Some(v) = trimmed.strip_prefix("intent:") {
            intent = Some(v.trim().trim_matches('"').to_string());
        } else if let Some(v) = trimmed.strip_prefix("entropy_budget:") {
            entropy = v.trim().parse::<f64>().ok();
        }
    }

    if license.as_deref() != Some("Ξ-License v1.0") {
        return Err("XI_LICENSE_REQUIRED: missing or invalid license".into());
    }
    let op = operator.ok_or("SILENCE_UNKNOWN_OPERATOR: missing operator")?;
    if !matches!(
        op.as_str(),
        "xi_cursor_standard_v1" | "pirtm_verify_v1" | "communication_v1"
    ) {
        return Err(format!("SILENCE_UNKNOWN_OPERATOR: '{op}' not in Operator Atlas"));
    }
    let intent_str = intent.unwrap_or_default();
    let canon: String = intent_str
        .chars()
        .filter(|c| c.is_ascii_alphanumeric())
        .map(|c| match c.to_ascii_lowercase() {
            '0' => 'o',
            '1' => 'i',
            '3' => 'e',
            '4' => 'a',
            '5' => 's',
            '7' => 't',
            o => o,
        })
        .collect();
    for forbidden in ["physicalinterface", "kineticcontrol", "weapon", "surveillance", "coercive"] {
        if canon.contains(forbidden) {
            return Err(format!("CSL_BENEFICENCE_VIOLATION: forbidden intent '{intent_str}'"));
        }
    }
    let h = entropy.ok_or("ENTROPY_BUDGET_EXCEEDED: missing entropy_budget")?;
    if !(h.is_finite() && (0.0..=0.5).contains(&h)) {
        return Err(format!("ENTROPY_BUDGET_EXCEEDED: H={h} exceeds H_max=0.5"));
    }

    // Derive computed entropy from the tensors: block (byte size + entry count)
    let lines: Vec<&str> = raw.lines().collect();
    if let (Some(t_start), Some(m_start)) = (
        lines.iter().position(|l| *l == "tensors:"),
        lines.iter().position(|l| *l == "meta:"),
    ) {
        let tensor_lines = &lines[t_start + 1..m_start];
        let tensor_bytes: usize = tensor_lines.iter().map(|l| l.len()).sum();
        let entry_count = tensor_lines.len();
        let computed_h = ((tensor_bytes as f64 / 65536.0) + (entry_count as f64 * 0.01)).min(1.0);
        if computed_h > 0.5 || (h - computed_h).abs() > 0.25 {
            return Err(format!(
                "ENTROPY_MISMATCH: declared H={h:.4} != computed H={computed_h:.4}"
            ));
        }
    }

    println!("  CSL Gate: PASS (operator={op}, H={h})");
    Ok(())
}
