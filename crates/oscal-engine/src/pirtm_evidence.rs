//! PIRTM Verification Evidence Generation
//! Produces OSCAL evidence bundles from Lean 4 and Kani verification results

use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use std::collections::BTreeMap;
use std::path::Path;

/// Lean 4 build metadata normalized after the pinned Lake build succeeds.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LeanBuildOutput {
    pub version: String,
    pub lean_version: String,
    pub lake_version: String,
    pub modules: Vec<LeanModule>,
    pub theorems: Vec<LeanTheorem>,
    pub sorry_count: usize,
    pub build_time_ms: u64,
    pub success: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LeanModule {
    pub name: String,
    pub path: String,
    pub theorem_count: usize,
    pub sorry_count: usize,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LeanTheorem {
    pub name: String,
    pub module: String,
    pub proof_sorry_free: bool,
}

/// Kani results normalized from the successful machine-readable Kani export.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct KaniOutput {
    pub version: String,
    pub harnesses: Vec<KaniHarnessResult>,
    pub total_harnesses: usize,
    pub passed_harnesses: usize,
    pub failed_harnesses: usize,
    pub verification_time_ms: u64,
    pub bound: usize, // Maximum configured unwind bound.
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct KaniHarnessResult {
    pub name: String,
    pub status: String, // "PASS" | "FAIL" | "UNREACHABLE"
    pub verification_time_ms: Option<u64>,
    pub coverage: Option<f64>,
    pub error: Option<String>,
}

/// PIRTM verification evidence bundle
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PirtmEvidenceBundle {
    pub version: String,
    pub timestamp: String,
    pub git_sha: String,
    pub toolchains: BTreeMap<String, String>,
    pub lean: LeanEvidence,
    pub kani: KaniEvidence,
    pub invariants: Vec<InvariantEvidence>,
    pub overall_status: String, // "PASS" | "FAIL"
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LeanEvidence {
    pub theorems_proven: usize,
    pub sorry_count: usize,
    pub sorry_free: bool,
    pub theorems: Vec<TheoremEvidence>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TheoremEvidence {
    pub invariant_id: String, // e.g., "INV-022a"
    pub lean_theorem: String, // e.g., "pirtm_witness_bijection"
    pub nist_controls: Vec<String>,
    pub proof_file: String,
    pub proof_sha256: String,
    pub sorry_free: bool,
    pub passed: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct KaniEvidence {
    pub harnesses_run: usize,
    pub harnesses_passed: usize,
    pub bound: usize,
    pub harnesses: Vec<HarnessEvidence>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct HarnessEvidence {
    pub harness_name: String,
    pub status: String,
    pub verification_time_ms: Option<u64>,
    pub coverage: Option<f64>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct InvariantEvidence {
    pub invariant_id: String,
    pub nist_controls: Vec<String>,
    pub lean_theorem: Option<String>,
    pub kani_harness: Option<String>,
    pub status: String, // "VERIFIED" | "PARTIAL" | "FAILED"
    pub layer: String,  // "L3-Kani" | "L4-Lean" | "L3+L4"
}

/// Generate PIRTM evidence bundle from verification outputs
pub fn generate_pirtm_evidence(
    lean_output: &LeanBuildOutput,
    kani_output: &KaniOutput,
    git_sha: &str,
    toolchains: BTreeMap<String, String>,
    workspace_root: &Path,
) -> Result<PirtmEvidenceBundle, Box<dyn std::error::Error>> {
    let timestamp = chrono::Utc::now().to_rfc3339();

    if !lean_output.success {
        return Err("Lean build output reports failure".into());
    }
    if lean_output.sorry_count != 0 {
        return Err(format!(
            "Lean build contains {} sorry declarations",
            lean_output.sorry_count
        )
        .into());
    }
    if lean_output.modules.is_empty()
        || lean_output.modules.iter().any(|module| module.sorry_count != 0)
        || lean_output.modules.iter().map(|module| module.sorry_count).sum::<usize>()
            != lean_output.sorry_count
    {
        return Err("Lean module summaries do not match the zero-sorry build".into());
    }
    let passed_harnesses = kani_output
        .harnesses
        .iter()
        .filter(|harness| harness.status == "PASS")
        .count();
    if kani_output.total_harnesses != kani_output.harnesses.len()
        || kani_output.passed_harnesses != passed_harnesses
        || kani_output.failed_harnesses != kani_output.total_harnesses - passed_harnesses
        || kani_output.total_harnesses == 0
    {
        return Err("Kani summary does not match the reported harness results".into());
    }

    let mappings = [
        ("INV-022a", "pirtm_witness_bijection", &["SI-7", "SC-3"][..]),
        (
            "INV-022b",
            "pirtm_envelope_integrity",
            &["SI-7", "CM-8"][..],
        ),
        (
            "INV-022c",
            "pirtm_signature_validity",
            &["SC-12", "SC-13"][..],
        ),
        (
            "INV-022d",
            "pirtm_contractivity_bound",
            &["SI-7", "SC-7"][..],
        ),
    ];
    let workspace_root = workspace_root.canonicalize()?;
    let mut lean_theorems = Vec::with_capacity(mappings.len());
    for (invariant_id, theorem_name, controls) in mappings {
        let theorem = lean_output
            .theorems
            .iter()
            .find(|theorem| theorem.name == theorem_name)
            .ok_or_else(|| format!("Lean output is missing theorem {theorem_name}"))?;
        if !theorem.proof_sorry_free {
            return Err(format!("Lean theorem {theorem_name} is not reported sorry-free").into());
        }
        let module = lean_output
            .modules
            .iter()
            .find(|module| module.name == theorem.module)
            .ok_or_else(|| {
                format!(
                    "Lean module {} is missing from build output",
                    theorem.module
                )
            })?;
        let proof_path = Path::new(&module.path);
        if proof_path.is_absolute() {
            return Err(format!("Lean module path must be workspace-relative: {}", module.path).into());
        }
        let proof_file = workspace_root.join(proof_path).canonicalize()?;
        if !proof_file.starts_with(&workspace_root) {
            return Err(format!("Lean module path escapes workspace: {}", module.path).into());
        }
        let source = std::fs::read_to_string(&proof_file)?;
        let declaration = format!("theorem {theorem_name}");
        if !source
            .lines()
            .any(|line| line.trim_start().starts_with(&declaration))
        {
            return Err(format!(
                "Lean source {} does not define {theorem_name}",
                proof_file.display()
            )
            .into());
        }
        lean_theorems.push(TheoremEvidence {
            invariant_id: invariant_id.to_string(),
            lean_theorem: theorem_name.to_string(),
            nist_controls: controls
                .iter()
                .map(|control| (*control).to_string())
                .collect(),
            proof_file: proof_path.to_string_lossy().into_owned(),
            proof_sha256: compute_bytes_hash(source.as_bytes()),
            sorry_free: theorem.proof_sorry_free,
            passed: lean_output.success && theorem.proof_sorry_free,
        });
    }

    let kani_harnesses = kani_output
        .harnesses
        .iter()
        .map(|harness| HarnessEvidence {
            harness_name: harness.name.clone(),
            status: harness.status.clone(),
            verification_time_ms: harness.verification_time_ms,
            coverage: harness.coverage,
        })
        .collect::<Vec<_>>();

    let mut invariants = lean_theorems
        .iter()
        .map(|theorem| InvariantEvidence {
            invariant_id: theorem.invariant_id.clone(),
            nist_controls: theorem.nist_controls.clone(),
            lean_theorem: Some(theorem.lean_theorem.clone()),
            kani_harness: None,
            status: if theorem.passed { "VERIFIED" } else { "FAILED" }.to_string(),
            layer: "L4-Lean".to_string(),
        })
        .collect::<Vec<_>>();
    if let Some(harness) = kani_output
        .harnesses
        .iter()
        .find(|harness| harness.name == "verify_witness_construction")
    {
        invariants.push(InvariantEvidence {
            invariant_id: "INV-022e".to_string(),
            nist_controls: vec!["SI-7".to_string(), "SC-3".to_string()],
            lean_theorem: None,
            kani_harness: Some(harness.name.clone()),
            status: if harness.status == "PASS" {
                "VERIFIED"
            } else {
                "FAILED"
            }
            .to_string(),
            layer: "L3-Kani".to_string(),
        });
    } else {
        return Err("Kani output is missing verify_witness_construction".into());
    }

    let lean_evidence = LeanEvidence {
        theorems_proven: lean_theorems
            .iter()
            .filter(|theorem| theorem.passed)
            .count(),
        sorry_count: lean_output.sorry_count,
        sorry_free: lean_theorems.iter().all(|theorem| theorem.sorry_free),
        theorems: lean_theorems,
    };

    let kani_evidence = KaniEvidence {
        harnesses_run: kani_output.total_harnesses,
        harnesses_passed: kani_output.passed_harnesses,
        bound: kani_output.bound,
        harnesses: kani_harnesses,
    };

    let overall_status = if lean_evidence.sorry_free
        && lean_evidence.theorems.iter().all(|theorem| theorem.passed)
        && kani_output.failed_harnesses == 0
    {
        "PASS"
    } else {
        "FAIL"
    }
    .to_string();

    Ok(PirtmEvidenceBundle {
        version: "1.0.0".to_string(),
        timestamp,
        git_sha: git_sha.to_string(),
        toolchains,
        lean: lean_evidence,
        kani: kani_evidence,
        invariants,
        overall_status,
    })
}

/// Convert PIRTM evidence to a schema-validated OSCAL Assessment Results document.
pub fn pirtm_evidence_to_oscal(
    bundle: &PirtmEvidenceBundle,
) -> Result<serde_json::Value, Box<dyn std::error::Error>> {
    let inputs = bundle
        .invariants
        .iter()
        .flat_map(|invariant| {
            invariant.nist_controls.iter().map(move |control| {
                let passed = invariant.status == "VERIFIED";
                let required_tier = if invariant.layer == "L4-Lean" {
                    crate::EvidenceTier::FormalKernel
                } else {
                    crate::EvidenceTier::Symbolic
                };
                crate::SynthesisInput {
                    title: format!("PIRTM verification for {control}"),
                    component_title: "PIRTM".to_string(),
                    control_id: control.clone(),
                    target_symbol: invariant
                        .lean_theorem
                        .clone()
                        .or_else(|| invariant.kani_harness.clone())
                        .unwrap_or_else(|| invariant.invariant_id.clone()),
                    required_tier,
                    achieved_tier: if passed {
                        required_tier
                    } else {
                        crate::EvidenceTier::Test
                    },
                    kani_passed: bundle.kani.harnesses_run > 0
                        && bundle.kani.harnesses_passed == bundle.kani.harnesses_run,
                    lean_sorry_detected: bundle.lean.sorry_count != 0,
                    failure_reason: (!passed)
                        .then(|| format!("{} did not pass", invariant.invariant_id)),
                    is_waived: false,
                    waiver_mode: crate::gate_policy::GatePolicyConfigPolicyWaiverMode::Suppress,
                }
            })
        })
        .collect::<Vec<_>>();
    let document = crate::synthesize_compliance_bundle(&inputs).assessment_results;
    Ok(serde_json::to_value(document)?)
}

fn compute_bytes_hash(bytes: &[u8]) -> String {
    let mut hasher = Sha256::new();
    hasher.update(bytes);
    format!("{:x}", hasher.finalize())
}

/// Parse Lean build JSON output
pub fn parse_lean_build_output(json_str: &str) -> Result<LeanBuildOutput, serde_json::Error> {
    serde_json::from_str(json_str)
}

/// Parse Kani JSON output
pub fn parse_kani_output(json_str: &str) -> Result<KaniOutput, serde_json::Error> {
    serde_json::from_str(json_str)
}

/// Validation result for PIRTM evidence
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PirtmValidationResult {
    pub lean_passed: bool,
    pub kani_passed: bool,
    pub git_sha_valid: bool,
    pub overall_passed: bool,
    pub errors: Vec<String>,
}

/// Validate PIRTM evidence bundle
pub fn validate_pirtm_evidence(
    bundle: &PirtmEvidenceBundle,
) -> Result<PirtmValidationResult, Box<dyn std::error::Error>> {
    let mut errors = Vec::new();
    let theorem_hashes_valid = bundle.lean.theorems.iter().all(|theorem| {
        theorem.proof_sha256.len() == 64
            && theorem
                .proof_sha256
                .chars()
                .all(|character| character.is_ascii_hexdigit())
            && !theorem.proof_file.is_empty()
    });
    let lean_passed = bundle.lean.sorry_count == 0
        && bundle.lean.sorry_free
        && !bundle.lean.theorems.is_empty()
        && theorem_hashes_valid
        && bundle.lean.theorems_proven
            == bundle
                .lean
                .theorems
                .iter()
                .filter(|theorem| theorem.passed)
                .count()
        && bundle
            .lean
            .theorems
            .iter()
            .all(|theorem| theorem.passed && theorem.sorry_free);
    if !lean_passed {
        errors.push("Lean proof evidence is incomplete or invalid".to_string());
    }

    let kani_passed = bundle.kani.harnesses_run > 0
        && bundle.kani.bound > 0
        && bundle.kani.harnesses.len() == bundle.kani.harnesses_run
        && bundle.kani.harnesses_passed == bundle.kani.harnesses_run
        && bundle
            .kani
            .harnesses
            .iter()
            .all(|harness| harness.status == "PASS");
    if !kani_passed {
        errors.push(format!(
            "Kani: {} of {} harnesses failed",
            bundle
                .kani
                .harnesses_run
                .saturating_sub(bundle.kani.harnesses_passed),
            bundle.kani.harnesses_run
        ));
    }

    let git_sha_valid = bundle.git_sha.len() == 40
        && bundle
            .git_sha
            .chars()
            .all(|character| character.is_ascii_hexdigit());
    if !git_sha_valid {
        errors.push(format!("Invalid git SHA: {}", bundle.git_sha));
    }

    if bundle.overall_status != "PASS" {
        errors.push(format!(
            "Evidence bundle status is {}",
            bundle.overall_status
        ));
    }

    let overall_passed =
        lean_passed && kani_passed && git_sha_valid && bundle.overall_status == "PASS";

    Ok(PirtmValidationResult {
        lean_passed,
        kani_passed,
        git_sha_valid,
        overall_passed,
        errors,
    })
}

/// Gate decision structure for PIRTM release authorization
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PirtmGateDecision {
    pub version: String,
    pub timestamp: String,
    pub git_sha: String,
    pub disposition: String, // "AUTHORIZED" | "DENIED"
    pub spine_ledger_hash: String,
    pub gate_policy_sha256: String,
    pub evidence_bundle_sha256: String,
    pub cedar_decision: Option<String>,
}

/// Create PIRTM gate decision from evidence bundle
pub fn create_gate_decision(
    bundle: &PirtmEvidenceBundle,
    git_sha: &str,
    cedar_decision: &str,
    evidence_bytes: &[u8],
    gate_policy_bytes: &[u8],
    spine_ledger_bytes: &[u8],
) -> Result<PirtmGateDecision, Box<dyn std::error::Error>> {
    let timestamp = chrono::Utc::now().to_rfc3339();
    let validation = validate_pirtm_evidence(bundle)?;
    let evidence_bundle_sha256 = compute_bytes_hash(evidence_bytes);
    let gate_policy_sha256 = compute_bytes_hash(gate_policy_bytes);
    let spine_ledger_hash = compute_bytes_hash(spine_ledger_bytes);
    let ledger_text = std::str::from_utf8(spine_ledger_bytes)?;
    let ledger_records = ledger_text
        .lines()
        .filter(|line| !line.trim().is_empty())
        .map(serde_json::from_str::<serde_json::Value>)
        .collect::<Result<Vec<_>, _>>()?;
    let evidence_is_logged = ledger_records.iter().any(|record| {
        record.get("evidence_sha256").and_then(serde_json::Value::as_str)
            == Some(evidence_bundle_sha256.as_str())
            && record.get("git_sha").and_then(serde_json::Value::as_str) == Some(git_sha)
    });
    let cedar_permitted = cedar_decision == "Allow";
    let disposition = if validation.overall_passed
        && bundle.git_sha == git_sha
        && cedar_permitted
        && evidence_is_logged
        && !spine_ledger_bytes.is_empty()
        && !gate_policy_bytes.is_empty()
    {
        "AUTHORIZED"
    } else {
        "DENIED"
    };

    Ok(PirtmGateDecision {
        version: "1.0.0".to_string(),
        timestamp,
        git_sha: git_sha.to_string(),
        disposition: disposition.to_string(),
        spine_ledger_hash,
        gate_policy_sha256,
        evidence_bundle_sha256,
        cedar_decision: Some(cedar_decision.to_string()),
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    fn verification_outputs() -> (LeanBuildOutput, KaniOutput, std::path::PathBuf) {
        let workspace_root = Path::new(env!("CARGO_MANIFEST_DIR"))
            .parent().unwrap()
            .parent().unwrap()
            .to_path_buf();
        let modules = [
            ("PIRTM.Invariants.WitnessBijection", "crates/pirtm/lean/PIRTM/Invariants/WitnessBijection.lean"),
            ("PIRTM.Invariants.EnvelopeIntegrity", "crates/pirtm/lean/PIRTM/Invariants/EnvelopeIntegrity.lean"),
            ("PIRTM.Invariants.SignatureValidity", "crates/pirtm/lean/PIRTM/Invariants/SignatureValidity.lean"),
            ("PIRTM.Invariants.ContractivityBound", "crates/pirtm/lean/PIRTM/Invariants/ContractivityBound.lean"),
        ];
        let theorems = [
            ("pirtm_witness_bijection", modules[0].0),
            ("pirtm_envelope_integrity", modules[1].0),
            ("pirtm_signature_validity", modules[2].0),
            ("pirtm_contractivity_bound", modules[3].0),
        ];
        let kani_names = [
            "verify_witness_construction",
            "verify_prime_registry_determinism",
            "verify_crmf_seal_stability",
            "verify_envelope_integrity_detection",
            "verify_binary_operations",
            "verify_fixpoint_unroll",
            "verify_tensor_node",
        ];
        (
            LeanBuildOutput {
                version: "1.0.0".to_string(),
                lean_version: "4.32.1".to_string(),
                lake_version: "5.0.0".to_string(),
                modules: modules.iter().map(|(name, path)| LeanModule {
                    name: (*name).to_string(),
                    path: (*path).to_string(),
                    theorem_count: 1,
                    sorry_count: 0,
                }).collect(),
                theorems: theorems.iter().map(|(name, module)| LeanTheorem {
                    name: (*name).to_string(),
                    module: (*module).to_string(),
                    proof_sorry_free: true,
                }).collect(),
                sorry_count: 0,
                build_time_ms: 1000,
                success: true,
            },
            KaniOutput {
                version: "0.68.0".to_string(),
                harnesses: kani_names.iter().map(|name| KaniHarnessResult {
                    name: (*name).to_string(),
                    status: "PASS".to_string(),
                    verification_time_ms: None,
                    coverage: None,
                    error: None,
                }).collect(),
                total_harnesses: kani_names.len(),
                passed_harnesses: kani_names.len(),
                failed_harnesses: 0,
                verification_time_ms: 7,
                bound: 32,
            },
            workspace_root,
        )
    }

    #[test]
    fn generates_evidence_from_real_sources_and_valid_oscal() {
        let (lean, kani, workspace_root) = verification_outputs();
        let evidence = generate_pirtm_evidence(
            &lean,
            &kani,
            "abcdef1234567890abcdef1234567890abcdef12",
            BTreeMap::new(),
            &workspace_root,
        ).unwrap();

        assert_eq!(evidence.overall_status, "PASS");
        assert_eq!(evidence.lean.theorems_proven, 4);
        assert_eq!(evidence.kani.harnesses_run, kani.harnesses.len());
        assert!(evidence.lean.theorems.iter().all(|theorem| theorem.proof_sha256.len() == 64));

        let oscal = pirtm_evidence_to_oscal(&evidence).unwrap();
        crate::validate_assessment_results(&oscal).unwrap();
    }

    #[test]
    fn rejects_inconsistent_kani_counts() {
        let (lean, mut kani, workspace_root) = verification_outputs();
        kani.passed_harnesses -= 1;
        assert!(generate_pirtm_evidence(
            &lean,
            &kani,
            "abcdef1234567890abcdef1234567890abcdef12",
            BTreeMap::new(),
            &workspace_root,
        ).is_err());
    }

    #[test]
    fn rejects_placeholder_proof_hashes() {
        let (lean, kani, workspace_root) = verification_outputs();
        let mut evidence = generate_pirtm_evidence(
            &lean,
            &kani,
            "abcdef1234567890abcdef1234567890abcdef12",
            BTreeMap::new(),
            &workspace_root,
        ).unwrap();
        evidence.lean.theorems[0].proof_sha256 = "placeholder".to_string();
        assert!(!validate_pirtm_evidence(&evidence).unwrap().overall_passed);
    }

    #[test]
    fn cedar_deny_or_commit_mismatch_cannot_authorize() {
        let (lean, kani, workspace_root) = verification_outputs();
        let git_sha = "abcdef1234567890abcdef1234567890abcdef12";
        let evidence = generate_pirtm_evidence(&lean, &kani, git_sha, BTreeMap::new(), &workspace_root).unwrap();
        let bytes = serde_json::to_vec(&evidence).unwrap();

        let ledger = format!(
            "{{\"evidence_sha256\":\"{}\",\"git_sha\":\"{}\"}}\n",
            compute_bytes_hash(&bytes),
            git_sha
        );
        let denied = create_gate_decision(&evidence, git_sha, "Deny", &bytes, b"policy", ledger.as_bytes()).unwrap();
        assert_eq!(denied.disposition, "DENIED");
        assert_eq!(denied.evidence_bundle_sha256, compute_bytes_hash(&bytes));

        let mismatched = create_gate_decision(
            &evidence,
            "0123456789abcdef0123456789abcdef01234567",
            "Allow",
            &bytes,
            b"policy",
            ledger.as_bytes(),
        ).unwrap();
        assert_eq!(mismatched.disposition, "DENIED");

        let unlogged = create_gate_decision(&evidence, git_sha, "Allow", &bytes, b"policy", b"{}").unwrap();
        assert_eq!(unlogged.disposition, "DENIED");
    }

    #[test]
    fn authorizes_only_when_the_actual_evidence_is_in_the_ledger() {
        let (lean, kani, workspace_root) = verification_outputs();
        let git_sha = "abcdef1234567890abcdef1234567890abcdef12";
        let evidence = generate_pirtm_evidence(&lean, &kani, git_sha, BTreeMap::new(), &workspace_root).unwrap();
        let bytes = serde_json::to_vec(&evidence).unwrap();
        let ledger = format!(
            "{{\"evidence_sha256\":\"{}\",\"git_sha\":\"{}\"}}\n",
            compute_bytes_hash(&bytes),
            git_sha
        );
        let decision = create_gate_decision(
            &evidence,
            git_sha,
            "Allow",
            &bytes,
            b"policy",
            ledger.as_bytes(),
        ).unwrap();
        assert_eq!(decision.disposition, "AUTHORIZED");
    }
}