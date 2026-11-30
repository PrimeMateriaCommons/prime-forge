use serde::{Deserialize, Serialize};
use std::fmt;

/// The four sovereign surfaces defined in ADR-002.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "kebab-case")]
pub enum SurfaceState {
    ChromiumExtension,
    VSCodeExtension,
    ESP32Edge,
    LocalFirstData,
}

impl fmt::Display for SurfaceState {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            SurfaceState::ChromiumExtension => write!(f, "ChromiumExtension"),
            SurfaceState::VSCodeExtension => write!(f, "VSCodeExtension"),
            SurfaceState::ESP32Edge => write!(f, "ESP32Edge"),
            SurfaceState::LocalFirstData => write!(f, "LocalFirstData"),
        }
    }
}

/// The four phases of the Triple-Lock sequence.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "kebab-case")]
pub enum TripleLockPhase {
    Genius,
    Guardian,
    Examiner,
    Completed,
    Failed,
}

impl fmt::Display for TripleLockPhase {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            TripleLockPhase::Genius => write!(f, "Genius"),
            TripleLockPhase::Guardian => write!(f, "Guardian"),
            TripleLockPhase::Examiner => write!(f, "Examiner"),
            TripleLockPhase::Completed => write!(f, "Completed"),
            TripleLockPhase::Failed => write!(f, "Failed"),
        }
    }
}

/// The outcome of a governance check.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum GovernanceOutcome {
    Admissible,
    Blocked(Vec<String>),
    Degraded(String),
}

/// Unified receipt envelope emitted by every governed action.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ContractivityReceipt {
    pub status: String,
    pub witness_id: String,
    pub lambda_trace: LambdaTrace,
    pub proof_hash: String,
    pub lean_manifest_hash: String,
    pub surface: SurfaceState,
    pub archivum_log: String,
    pub triple_lock_phase: TripleLockPhase,
}

impl ContractivityReceipt {
    pub fn ok(
        witness_id: String,
        surface: SurfaceState,
        archivum_log: String,
        lambda_p: f64,
        l_p: f64,
        zero_spacings: Vec<u64>,
    ) -> Self {
        Self {
            status: "OK".to_string(),
            witness_id,
            lambda_trace: LambdaTrace {
                lambda_p,
                l_p,
                zero_spacings,
            },
            proof_hash: String::new(),
            lean_manifest_hash: String::new(),
            surface,
            archivum_log,
            triple_lock_phase: TripleLockPhase::Completed,
        }
    }

    pub fn blocked(witness_id: String, surface: SurfaceState, _reasons: Vec<String>) -> Self {
        Self {
            status: "BLOCKED".to_string(),
            witness_id,
            lambda_trace: LambdaTrace {
                lambda_p: 0.0,
                l_p: 0.0,
                zero_spacings: Vec::new(),
            },
            proof_hash: String::new(),
            lean_manifest_hash: String::new(),
            surface,
            archivum_log: String::new(),
            triple_lock_phase: TripleLockPhase::Failed,
        }
    }
}

/// Lambda trace embedded in every ContractivityReceipt.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LambdaTrace {
    pub lambda_p: f64,
    pub l_p: f64,
    pub zero_spacings: Vec<u64>,
}

impl LambdaTrace {
    pub fn is_contractive(&self) -> bool {
        self.lambda_p * self.l_p < 1.0 && !self.zero_spacings.is_empty()
    }
}

/// Canonical append-only event stored in the local-first Archivum.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ArchivumEvent {
    pub id: String,
    pub timestamp_ms: i64,
    pub surface: SurfaceState,
    pub witness_id: String,
    pub receipt_json: String,
    pub signature: String,
}

impl ArchivumEvent {
    pub fn new(
        surface: SurfaceState,
        witness_id: String,
        receipt_json: String,
        signature: String,
        timestamp_ms: i64,
    ) -> Self {
        let id = uuid::Uuid::new_v4().to_string();
        Self {
            id,
            timestamp_ms,
            surface,
            witness_id,
            receipt_json,
            signature,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct PiCslCheck {
    pub is_admissible: bool,
    pub prime_indices: Vec<u64>,
    pub contraction_bound: f64,
    pub resonance_tension: f64,
    pub residual: f64,
}

impl PiCslCheck {
    pub fn is_valid(&self) -> bool {
        self.is_admissible && self.contraction_bound < 1.0
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct EmpiricalTestReceipt {
    pub patch_sha256: String,
    pub baseline_exit_code: i32,
    pub patched_exit_code: i32,
    pub test_delta_non_empty: bool,
    pub stdout_summary: String,
    pub test_command: String,
    pub worktree_path: String,
    pub passed: bool,
}

impl EmpiricalTestReceipt {
    pub fn is_valid_transition(&self) -> bool {
        self.baseline_exit_code != 0 && self.patched_exit_code == 0 && self.test_delta_non_empty
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct PrismProofDigest {
    pub theorem_name: String,
    pub proof_digest: String,
    pub tier: u8,
    pub status: String,
    pub findings: Vec<String>,
}

impl PrismProofDigest {
    pub fn is_accepted(&self) -> bool {
        self.status == "ACCEPTED" && self.proof_digest.starts_with("sha256:")
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct UnifiedCoderWitness {
    pub witness_id: String,
    pub timestamp_ms: i64,
    pub patch_sha256: String,
    pub pi_csl_check: PiCslCheck,
    pub empirical_receipt: EmpiricalTestReceipt,
    pub prism_proof: PrismProofDigest,
    pub contractivity_receipt: ContractivityReceipt,
    pub signature: String,
    pub goldworm_manifest_sha256: String,
    pub candidate_bpc: f64,
    pub pqc_signature: String,
}

impl UnifiedCoderWitness {
    pub fn is_fully_verified(&self) -> bool {
        self.pi_csl_check.is_valid()
            && self.empirical_receipt.is_valid_transition()
            && self.prism_proof.is_accepted()
            && self.contractivity_receipt.lambda_trace.is_contractive()
    }
}

/// Surface-agnostic L0 check contract.
pub trait L0Check {
    type Input;
    type Output;
    fn check(state: Self::Input) -> Self::Output;
}

pub trait TripleLockMachine {
    type Receipt;
    fn advance(&mut self, witness: &Self::Receipt) -> Result<TripleLockPhase, LockError>;
    fn current_phase(&self) -> TripleLockPhase;
}

#[derive(Debug, Clone, PartialEq, Eq, thiserror::Error)]
#[error("Lock error: {message}")]
pub struct LockError {
    pub message: String,
}

impl LockError {
    pub fn new(message: impl Into<String>) -> Self {
        Self {
            message: message.into(),
        }
    }
}

pub trait SurfaceAdapter {
    fn surface_id(&self) -> SurfaceState;
    fn emit_receipt(&self, receipt: &ContractivityReceipt) -> Result<(), SurfaceError>;
    fn read_receipts(&self, since_ms: i64) -> Result<Vec<ContractivityReceipt>, SurfaceError>;
    fn triple_lock_status(&self) -> Result<TripleLockPhase, SurfaceError>;
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct CopilotSurfaceBridge {
    pub surface: SurfaceState,
    pub copilot_active: bool,
    pub virtual_mcp_ready: bool,
    pub model_id: String,
    pub last_receipt_id: String,
}

impl Default for CopilotSurfaceBridge {
    fn default() -> Self {
        Self {
            surface: SurfaceState::ChromiumExtension,
            copilot_active: true,
            virtual_mcp_ready: true,
            model_id: "hologram-copilot-3b".to_string(),
            last_receipt_id: String::new(),
        }
    }
}

#[derive(Debug, Clone, PartialEq, Eq, thiserror::Error)]
#[error("Surface error: {message}")]
pub struct SurfaceError {
    pub message: String,
}

impl SurfaceError {
    pub fn new(message: impl Into<String>) -> Self {
        Self {
            message: message.into(),
        }
    }
}
