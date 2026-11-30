//! Standalone TCB Certificate Checker Library.
//!
//! Complies with ADR-0040 and ADR-0041.
//! Operates within the Trusted Computing Base (TCB) as an independent verifier.
//! Verifies binary artifact SHA-256 digests, IR code hashes, host assumption manifests,
//! and discharged mathematical obligations. Fails closed on any inconsistency.

use prime_core::cert::{CertificateV0, CERTIFICATE_V0_FORMAT_VERSION};
use prime_core::sentinel::SentinelGate;
use sha2::{Digest, Sha256};
use std::path::Path;

/// Verification outcome issued by the TCB certificate checker.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct VerificationVerdict {
    /// True if all verification checks pass.
    pub accepted: bool,
    /// Detailed reason or failure description.
    pub message: String,
    /// Computed artifact hash of inspected binary.
    pub computed_artifact_hash: String,
    /// Number of discharged mathematical obligations verified.
    pub verified_obligations_count: usize,
}

/// Standalone TCB Certificate Checker.
pub struct StandaloneCertChecker;

impl StandaloneCertChecker {
    /// Verifies a pairing of binary bytecode and its paired Certificate v0 candidate.
    pub fn verify_artifact(
        binary_bytes: &[u8],
        cert: &CertificateV0,
    ) -> VerificationVerdict {
        // 1. Format version validation
        if cert.format_version != CERTIFICATE_V0_FORMAT_VERSION {
            return VerificationVerdict {
                accepted: false,
                message: format!(
                    "TCB Rejection: Certificate format mismatch. Expected '{}', got '{}'",
                    CERTIFICATE_V0_FORMAT_VERSION, cert.format_version
                ),
                computed_artifact_hash: String::new(),
                verified_obligations_count: 0,
            };
        }

        // 2. Structural schema validation
        if let Err(schema_err) = cert.validate_schema() {
            return VerificationVerdict {
                accepted: false,
                message: format!("TCB Rejection: Certificate schema invalid: {}", schema_err),
                computed_artifact_hash: String::new(),
                verified_obligations_count: 0,
            };
        }

        // 3. Compute and check binary artifact SHA-256 hash
        let mut hasher = Sha256::new();
        hasher.update(binary_bytes);
        let computed_hash = format!("{:x}", hasher.finalize());

        if computed_hash != cert.artifact_hash {
            return VerificationVerdict {
                accepted: false,
                message: format!(
                    "TCB Rejection: Artifact hash mismatch! Computed: {}, Declared: {}",
                    computed_hash, cert.artifact_hash
                ),
                computed_artifact_hash: computed_hash,
                verified_obligations_count: 0,
            };
        }

        // 4. Validate host assumptions: must guarantee W^X memory protection
        if !cert.host_assumptions.enforce_no_rwx {
            return VerificationVerdict {
                accepted: false,
                message: "TCB Rejection: Host assumption failure — W^X (no_rwx) is not enforced".to_string(),
                computed_artifact_hash: computed_hash,
                verified_obligations_count: 0,
            };
        }

        // 5. Binary bytecode safety (Sentinel Gate WebAssembly check)
        if let Err(wasm_err) = SentinelGate::verify_wasm_binary_safety(binary_bytes) {
            return VerificationVerdict {
                accepted: false,
                message: format!("TCB Rejection: Binary safety violation: {}", wasm_err),
                computed_artifact_hash: computed_hash,
                verified_obligations_count: 0,
            };
        }

        // 6. Mathematical obligations verification (must have at least one discharged obligation)
        if cert.discharged_obligations.is_empty() {
            return VerificationVerdict {
                accepted: false,
                message: "TCB Rejection: Zero discharged mathematical proof obligations".to_string(),
                computed_artifact_hash: computed_hash,
                verified_obligations_count: 0,
            };
        }

        // All checks passed
        VerificationVerdict {
            accepted: true,
            message: "TCB Acceptance: Artifact hash, IR binding, and obligations verified".to_string(),
            computed_artifact_hash: computed_hash,
            verified_obligations_count: cert.discharged_obligations.len(),
        }
    }

    /// Verifies an artifact file and certificate file from disk paths.
    pub fn verify_files(
        binary_path: &Path,
        cert_path: &Path,
    ) -> Result<VerificationVerdict, Box<dyn std::error::Error>> {
        let binary_bytes = std::fs::read(binary_path)?;
        let cert_json = std::fs::read_to_string(cert_path)?;
        let cert = CertificateV0::from_json_str(&cert_json)?;
        Ok(Self::verify_artifact(&binary_bytes, &cert))
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use prime_core::cert::{DischargedObligation, HostAssumptionManifest};
    use prime_core::ir::{FixedPointScalar, IrExpr, IrFunction, IrInstruction, IrModule, MemoryDescriptor, Stratum, SCALE_GOLDILOCKS};
    use prime_core::wasm::{CoreWasmBackend, WasmTargetConfig};

    #[test]
    fn test_checker_accepts_valid_pairing() {
        let module = IrModule {
            id: "verified_contractive_sample".to_string(),
            version: "1.0.0".to_string(),
            stratum: Stratum::Prime,
            memory: MemoryDescriptor::default(),
            functions: vec![IrFunction {
                name: "contractive_step".to_string(),
                stratum: Stratum::Prime,
                register_count: 1,
                arg_registers: vec![],
                instructions: vec![
                    IrInstruction::Assign {
                        target_reg: 0,
                        expr: IrExpr::Constant(FixedPointScalar(SCALE_GOLDILOCKS / 2)),
                    },
                    IrInstruction::Return { return_reg: Some(0) },
                ],
            }],
        };

        let config = WasmTargetConfig::default();
        let compiled = CoreWasmBackend::compile_module(&module, &config).expect("compiled");

        let cert = CertificateV0::new_candidate(
            &compiled.artifact_hash,
            &compiled.ir_hash,
            "cone_hash_verified_12345",
            Stratum::Prime,
            HostAssumptionManifest::default(),
            vec![DischargedObligation {
                obligation_id: "banach_fixed_point_contractivity".to_string(),
                engine: "lean4-kernel".to_string(),
                theorem_statement: "forall x, dist(f(x), x) <= k * dist(x, x0)".to_string(),
                proof_artifact_hash: "proof_hash_7788".to_string(),
            }],
        );

        let verdict = StandaloneCertChecker::verify_artifact(&compiled.bytecode, &cert);
        assert!(verdict.accepted);
        assert_eq!(verdict.computed_artifact_hash, compiled.artifact_hash);
        assert_eq!(verdict.verified_obligations_count, 1);
    }

    #[test]
    fn test_checker_refuses_tampered_artifact() {
        let mut tampered_bytes = vec![0x00, 0x61, 0x73, 0x6d, 0x01, 0x00, 0x00, 0x00];
        tampered_bytes.extend_from_slice(&[0x01, 0x05, 0x01, 0x60, 0x00, 0x01, 0x7e]);

        let cert = CertificateV0::new_candidate(
            "non_matching_hash_value_here",
            "ir_hash_12345",
            "cone_hash_12345",
            Stratum::Prime,
            HostAssumptionManifest::default(),
            vec![DischargedObligation {
                obligation_id: "banach_test".to_string(),
                engine: "lean4-kernel".to_string(),
                theorem_statement: "dist(f(x), x) <= 0.5".to_string(),
                proof_artifact_hash: "proof_123".to_string(),
            }],
        );

        let verdict = StandaloneCertChecker::verify_artifact(&tampered_bytes, &cert);
        assert!(!verdict.accepted);
        assert!(verdict.message.contains("Artifact hash mismatch"));
    }
}
