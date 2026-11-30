//! PRIME Certificate v0 Specification and Serialization.
//!
//! Complies with ADR-0040 (Phase 0 Foundations, Threat Model & TCB Boundary Declaration).
//! Defines `CertificateV0`, obligation records, host-assumption manifests, and verifiable hashes.

use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use crate::ir::Stratum;

/// Canonical format version identifier for Certificate v0 as defined in ADR-0040.
pub const CERTIFICATE_V0_FORMAT_VERSION: &str = "uor/prime-cert/v0";

/// Mathematical obligation discharged by formal verifier or proof assistant.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct DischargedObligation {
    /// Identifier or theorem name (e.g., `contractivity_banach_bound_valid`).
    pub obligation_id: String,
    /// Formal verification engine that discharged the obligation (e.g., `lean4-kernel`, `kani`, `z3`).
    pub engine: String,
    /// Summary of the proved property or theorem statement.
    pub theorem_statement: String,
    /// Cryptographic hash of the formal proof transcript or Lean 4 export artifact.
    pub proof_artifact_hash: String,
}

/// Operational host assumptions declared outside the Trusted Computing Base (TCB).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct HostAssumptionManifest {
    /// Enforce W^X memory execution invariants in the runtime host.
    pub enforce_no_rwx: bool,
    /// Assume monotonic non-decreasing system clock without backwards jumps.
    pub monotonic_clock: bool,
    /// Hermetic process isolation without shared write-memory regions.
    pub process_isolation: bool,
    /// Additional custom host environment invariants.
    pub declared_assumptions: Vec<String>,
}

impl Default for HostAssumptionManifest {
    fn default() -> Self {
        Self {
            enforce_no_rwx: true,
            monotonic_clock: true,
            process_isolation: true,
            declared_assumptions: vec![
                "no_uncontrolled_signals".to_string(),
                "bounded_stack_depth".to_string(),
            ],
        }
    }
}

/// Certificate v0 structure representing formal safety and contractivity guarantees.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct CertificateV0 {
    /// Format version string (`"uor/prime-cert/v0"`).
    pub format_version: String,
    /// Content hash (hex-encoded SHA-256) of target binary/wasm artifact.
    pub artifact_hash: String,
    /// Content hash (hex-encoded SHA-256) of PRIME IR code module.
    pub ir_hash: String,
    /// Content-addressed hash of the verified source cone (repository dependencies & specifications).
    pub source_cone_hash: String,
    /// Target privilege level (`prime`, `ward`, or `bot`).
    pub stratum: Stratum,
    /// Declared host assumptions under which the certificate guarantees hold.
    pub host_assumptions: HostAssumptionManifest,
    /// List of mathematical theorems and proof obligations successfully discharged.
    pub discharged_obligations: Vec<DischargedObligation>,
    /// Verdict issued by the independent TCB certificate checker.
    pub checker_verdict: bool,
}

impl CertificateV0 {
    /// Creates a new certificate candidate before checker signing.
    pub fn new_candidate(
        artifact_hash: impl Into<String>,
        ir_hash: impl Into<String>,
        source_cone_hash: impl Into<String>,
        stratum: Stratum,
        host_assumptions: HostAssumptionManifest,
        discharged_obligations: Vec<DischargedObligation>,
    ) -> Self {
        Self {
            format_version: CERTIFICATE_V0_FORMAT_VERSION.to_string(),
            artifact_hash: artifact_hash.into(),
            ir_hash: ir_hash.into(),
            source_cone_hash: source_cone_hash.into(),
            stratum,
            host_assumptions,
            discharged_obligations,
            checker_verdict: false, // Must be evaluated and witnessed by TCB checker
        }
    }

    /// Serializes the certificate into canonical formatted JSON bytes.
    pub fn to_canonical_json_bytes(&self) -> Result<Vec<u8>, serde_json::Error> {
        serde_json::to_vec_pretty(self)
    }

    /// Deserializes a CertificateV0 instance from JSON string.
    pub fn from_json_str(json: &str) -> Result<Self, serde_json::Error> {
        let cert: Self = serde_json::from_str(json)?;
        Ok(cert)
    }

    /// Computes the cryptographic checksum (SHA-256) of the certificate itself.
    pub fn compute_cert_hash(&self) -> Result<String, serde_json::Error> {
        let bytes = serde_json::to_vec(self)?;
        let mut hasher = Sha256::new();
        hasher.update(&bytes);
        Ok(format!("{:x}", hasher.finalize()))
    }

    /// Validates structural format compliance of Certificate v0.
    pub fn validate_schema(&self) -> Result<(), &'static str> {
        if self.format_version != CERTIFICATE_V0_FORMAT_VERSION {
            return Err("Invalid format version for Certificate v0");
        }
        if self.artifact_hash.is_empty() {
            return Err("artifact_hash cannot be empty");
        }
        if self.ir_hash.is_empty() {
            return Err("ir_hash cannot be empty");
        }
        if self.source_cone_hash.is_empty() {
            return Err("source_cone_hash cannot be empty");
        }
        if !self.host_assumptions.enforce_no_rwx {
            return Err("host_assumptions must enforce W^X memory protection");
        }
        Ok(())
    }
}
