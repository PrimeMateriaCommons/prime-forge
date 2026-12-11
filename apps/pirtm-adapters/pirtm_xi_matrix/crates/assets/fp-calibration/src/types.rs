//! Core types for FP Calibration Service (ADR-PM-AGENT-009)

use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};

/// The raw FP event as submitted by an org's CI
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct FpEvent {
    pub org_id: String,
    pub repo: String,
    pub rule_id: String,
    pub rule_version: String,
    pub finding_id: String,
    pub outcome: FpOutcome,
    pub timestamp: DateTime<Utc>,
    pub file_path: Option<String>,
}

/// FP outcome classification
#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum FpOutcome {
    TruePositive,
    FalsePositive,
    Pending,
}

/// Anonymized FP event as stored in the calibration corpus
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AnonymizedFpEvent {
    pub org_hash: String,
    pub rule_id: String,
    pub rule_version: String,
    pub finding_hash: String,
    pub outcome: FpOutcome,
    pub week_bucket: String,
    /// When this event must be removed. `None` means retained indefinitely.
    ///
    /// This is the field the deletion sweep queries. Its absence was why the
    /// sweep had to enumerate every org hash and delete all of them: with no
    /// per-event deadline stored, "which events are due" is not a question the
    /// store can answer, and the implementation answered a different one.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub deletion_scheduled_at: Option<DateTime<Utc>>,
}

/// Consent record for an organization
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CalibrationConsent {
    pub org_id: String,
    pub enabled: bool,
    pub scope: ConsentScope,
    /// Defaulted: an `all_repos` consent has no inclusion list, and requiring
    /// callers to write `[]` for a field that is meaningless under that scope
    /// makes the common case an error rather than a default.
    #[serde(default)]
    pub included_repos: Vec<String>,
    #[serde(default)]
    pub excluded_repos: Vec<String>,
    pub granted_at: DateTime<Utc>,
    #[serde(default = "default_salt_version")]
    pub salt_version: u32,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub deletion_scheduled_at: Option<DateTime<Utc>>,
}

fn default_salt_version() -> u32 {
    1
}

/// Consent scope
#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum ConsentScope {
    AllRepos,
    SelectedRepos,
}

impl ConsentScope {
    /// The name as it appears on the wire and in the ADR table.
    pub fn wire_name(&self) -> &'static str {
        match self {
            ConsentScope::AllRepos => "all_repos",
            ConsentScope::SelectedRepos => "selected_repos",
        }
    }
}

/// Pipeline input: consent records and events in one payload.
///
/// The stores are in-memory, so consent registration and ingestion have to
/// share a process to be observable. This is the payload shape for that.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PipelineInput {
    #[serde(default)]
    pub consents: Vec<CalibrationConsent>,
    pub events: Vec<FpEvent>,
}

/// Deletion-path scenario: seed, churn one org, sweep.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DeletionScenario {
    #[serde(default)]
    pub consents: Vec<CalibrationConsent>,
    #[serde(default)]
    pub events: Vec<FpEvent>,
    /// The org to mark as churned. No sweep runs when absent.
    #[serde(default)]
    pub churn_org: Option<String>,
}

/// Ingest result. Explicit return type; no silent skips.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(tag = "status", rename_all = "snake_case")]
pub enum IngestResult {
    Ingested {
        org_id: String,
        repo: String,
    },
    SkippedNoConsent {
        org_id: String,
        reason: String,
    },
    SkippedRepoExcluded {
        org_id: String,
        repo: String,
        reason: String,
    },
    SkippedQuarantined {
        org_id: String,
        reason: String,
    },
}

/// Field treatment policy
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum FieldTreatment {
    /// Replaced with rotating salted hash
    SaltedHash,
    /// Stripped entirely, never stored
    Stripped,
    /// Retained as-is; field is public knowledge
    Retained,
    /// Coarsened to week granularity
    WeekBucket,
}

/// The minimum viable anonymizer spec from ADR-009
pub const ANONYMIZER_SPEC: &[( &str, FieldTreatment)] = &[
    ("org_id", FieldTreatment::SaltedHash),
    ("repo", FieldTreatment::Stripped),
    ("file_path", FieldTreatment::Stripped),
    ("rule_id", FieldTreatment::Retained),
    ("rule_version", FieldTreatment::Retained),
    ("outcome", FieldTreatment::Retained),
    ("timestamp", FieldTreatment::WeekBucket),
    ("finding_id", FieldTreatment::SaltedHash),
];

/// k-anonymity threshold. No bucket with fewer contributing orgs is released.
pub const K_ANONYMITY_THRESHOLD: usize = 10;

/// Deletion window for churned orgs
pub const DELETION_WINDOW_DAYS: i64 = 30;

/// Salt rotation cadence
pub const SALT_ROTATION_DAYS: i64 = 30;

/// Immutable audit trail entry
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AuditEntry {
    pub id: String,
    pub timestamp: DateTime<Utc>,
    pub action: AuditAction,
    pub org_hash: String,
    pub detail: String,
}

/// Audit actions
#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum AuditAction {
    IngestAccepted,
    IngestSkippedNoConsent,
    IngestSkippedRepoExcluded,
    DeletionScheduled,
    DeletionSweep,
    ExportRequested,
    SaltRotated,
}

/// Calibration bucket: one week, one rule, aggregated counts
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CalibrationBucket {
    pub week_bucket: String,
    pub rule_id: String,
    pub rule_version: String,
    pub contributing_orgs: usize,
    pub fp_count: usize,
    pub tp_count: usize,
    pub pending_count: usize,
    pub observed_fpr: f64,
    pub k_anonymity_satisfied: bool,
}
