//! Calibration store: k-anonymity aggregation, deletion sweep, audit trail.

use crate::anonymizer::Anonymizer;
use crate::consent::{check_consent, ConsentStore, IngestDecision};
use crate::types::*;
use async_trait::async_trait;
use chrono::Utc;
use serde::{Deserialize, Serialize};
use std::collections::{BTreeMap, HashSet};

#[async_trait]
pub trait CalibrationStore: Send + Sync {
    async fn append(&self, event: AnonymizedFpEvent) -> Result<(), CalibrationError>;
    async fn buckets(&self) -> Result<Vec<CalibrationBucket>, CalibrationError>;
    async fn all_events(&self) -> Result<Vec<AnonymizedFpEvent>, CalibrationError>;
    /// Events whose deletion deadline has passed. This is the query the sweep
    /// is defined in terms of. A store that cannot answer it must return an
    /// error rather than substituting a broader set.
    async fn events_due_for_deletion(
        &self,
        now: chrono::DateTime<Utc>,
    ) -> Result<Vec<AnonymizedFpEvent>, CalibrationError>;
    /// Set the deletion deadline on every event of one org. Returns the count
    /// stamped.
    ///
    /// This is an update, not an append. Writing the events again would
    /// duplicate every row and leave the original undated, so the corpus would
    /// grow while appearing to be scheduled.
    async fn mark_for_deletion(
        &self,
        org_hash: &str,
        at: chrono::DateTime<Utc>,
    ) -> Result<usize, CalibrationError>;
    async fn remove_events(
        &self,
        keys: &[(String, String)],
    ) -> Result<usize, CalibrationError>;
}

/// Identity of a stored event: (org_hash, finding_hash).
pub fn event_key(e: &AnonymizedFpEvent) -> (String, String) {
    (e.org_hash.clone(), e.finding_hash.clone())
}

pub struct InMemoryCalibrationStore {
    events: tokio::sync::RwLock<Vec<AnonymizedFpEvent>>,
}

impl InMemoryCalibrationStore {
    pub fn new() -> Self {
        Self { events: tokio::sync::RwLock::new(Vec::new()) }
    }
}

impl Default for InMemoryCalibrationStore {
    fn default() -> Self {
        Self::new()
    }
}

#[async_trait]
impl CalibrationStore for InMemoryCalibrationStore {
    async fn append(&self, event: AnonymizedFpEvent) -> Result<(), CalibrationError> {
        self.events.write().await.push(event);
        Ok(())
    }

    async fn all_events(&self) -> Result<Vec<AnonymizedFpEvent>, CalibrationError> {
        Ok(self.events.read().await.clone())
    }

    async fn events_due_for_deletion(
        &self,
        now: chrono::DateTime<Utc>,
    ) -> Result<Vec<AnonymizedFpEvent>, CalibrationError> {
        Ok(self
            .events
            .read()
            .await
            .iter()
            .filter(|e| matches!(e.deletion_scheduled_at, Some(at) if at <= now))
            .cloned()
            .collect())
    }

    async fn mark_for_deletion(
        &self,
        org_hash: &str,
        at: chrono::DateTime<Utc>,
    ) -> Result<usize, CalibrationError> {
        let mut events = self.events.write().await;
        let mut n = 0;
        for e in events.iter_mut() {
            if e.org_hash == org_hash {
                e.deletion_scheduled_at = Some(at);
                n += 1;
            }
        }
        Ok(n)
    }

    async fn remove_events(&self, keys: &[(String, String)]) -> Result<usize, CalibrationError> {
        let want: std::collections::HashSet<&(String, String)> = keys.iter().collect();
        let mut events = self.events.write().await;
        let before = events.len();
        events.retain(|e| !want.contains(&event_key(e)));
        Ok(before - events.len())
    }

    async fn buckets(&self) -> Result<Vec<CalibrationBucket>, CalibrationError> {
        Ok(aggregate(self.events.read().await.clone()))
    }
}

/// Aggregate raw events into weekly per-rule buckets.
///
/// A bucket that does not reach the k-anonymity threshold is still returned,
/// but flagged `k_anonymity_satisfied: false`. Downstream consumers must not
/// read an unsatisfied bucket as a rate. Quarantine is a release-time decision;
/// the flag is what makes it possible.
pub fn aggregate(events: Vec<AnonymizedFpEvent>) -> Vec<CalibrationBucket> {
    let mut groups: BTreeMap<(String, String, String), Vec<&AnonymizedFpEvent>> = BTreeMap::new();
    for e in &events {
        groups
            .entry((e.week_bucket.clone(), e.rule_id.clone(), e.rule_version.clone()))
            .or_default()
            .push(e);
    }

    groups
        .into_iter()
        .map(|((week, rule_id, rule_version), items)| {
            let contributing_orgs: HashSet<&str> =
                items.iter().map(|e| e.org_hash.as_str()).collect();
            let fp_count = items.iter().filter(|e| e.outcome == FpOutcome::FalsePositive).count();
            let tp_count = items.iter().filter(|e| e.outcome == FpOutcome::TruePositive).count();
            let pending_count = items.iter().filter(|e| e.outcome == FpOutcome::Pending).count();
            let resolved = fp_count + tp_count;
            CalibrationBucket {
                week_bucket: week,
                rule_id,
                rule_version,
                contributing_orgs: contributing_orgs.len(),
                fp_count,
                tp_count,
                pending_count,
                observed_fpr: if resolved > 0 { fp_count as f64 / resolved as f64 } else { 0.0 },
                k_anonymity_satisfied: contributing_orgs.len() >= K_ANONYMITY_THRESHOLD,
            }
        })
        .collect()
}

/// The ingest pipeline. Consent gate, then anonymize, then append.
pub struct Aggregator {
    consent_store: std::sync::Arc<dyn ConsentStore>,
    calibration_store: std::sync::Arc<dyn CalibrationStore>,
    anonymizer: std::sync::Arc<Anonymizer>,
    audit: std::sync::Arc<AuditTrail>,
}

impl Aggregator {
    pub fn new(
        consent_store: std::sync::Arc<dyn ConsentStore>,
        calibration_store: std::sync::Arc<dyn CalibrationStore>,
        anonymizer: std::sync::Arc<Anonymizer>,
        audit: std::sync::Arc<AuditTrail>,
    ) -> Self {
        Self { consent_store, calibration_store, anonymizer, audit }
    }

    pub async fn ingest(&self, event: FpEvent) -> Result<IngestResult, CalibrationError> {
        let decision = check_consent(self.consent_store.as_ref(), &event.org_id, &event.repo).await;

        let result = match decision {
            IngestDecision::Proceed => {
                let anonymized = self.anonymizer.process(&event);
                self.calibration_store.append(anonymized).await?;
                self.audit.record(AuditAction::IngestAccepted, &event.org_id, &event.repo).await;
                IngestResult::Ingested { org_id: event.org_id, repo: event.repo }
            }
            IngestDecision::SkipNoConsent(reason) => {
                self.audit.record(AuditAction::IngestSkippedNoConsent, &event.org_id, &reason).await;
                IngestResult::SkippedNoConsent { org_id: event.org_id, reason }
            }
            IngestDecision::SkipRepoExcluded(reason) => {
                self.audit
                    .record(AuditAction::IngestSkippedRepoExcluded, &event.org_id, &reason)
                    .await;
                IngestResult::SkippedRepoExcluded {
                    org_id: event.org_id,
                    repo: event.repo,
                    reason,
                }
            }
        };

        Ok(result)
    }

    /// The anonymized hash of an org id, under the current salt.
    pub fn anonymizer_hash(&self, org_id: &str) -> String {
        self.anonymizer.org_hash(org_id)
    }

    /// The audit trail, for callers that need to assert on it.
    pub async fn audit_entries(&self) -> Vec<AuditEntry> {
        self.audit.entries().await
    }

    /// Churn event. Marks one org's stored events for deletion in 30 days.
    ///
    /// Returns the org's anonymized hash and the scheduled instant so the
    /// caller can log both. The hash is returned because the store cannot
    /// derive it: the consent record holds a plaintext id and the events hold a
    /// salted hash, and the salt lives in the Anonymizer.
    pub async fn on_churn(&self, org_id: &str) -> Result<ChurnSchedule, CalibrationError> {
        let hash = self.anonymizer.org_hash(org_id);
        let at = self
            .consent_store
            .schedule_deletion(org_id, &hash, &mut [])
            .await?;
        let stamped = self.calibration_store.mark_for_deletion(&hash, at).await?;
        self.audit
            .record(
                AuditAction::DeletionScheduled,
                &hash,
                &format!("scheduled_at={at} events={stamped}"),
            )
            .await;
        Ok(ChurnSchedule { org_hash: hash, deletion_scheduled_at: at, events_stamped: stamped })
    }

    /// Daily deletion sweep.
    ///
    /// Selects events whose `deletion_scheduled_at` has passed and removes
    /// exactly those. The previous version enumerated every org hash in the
    /// store and removed all of them, which emptied the corpus; the store
    /// carried no per-event deadline, so there was no narrower question
    /// available to ask.
    ///
    /// Two guards, because the failure mode is unrecoverable:
    ///
    /// * `dry_run` reports the selection and removes nothing. It is the default
    ///   for a reason: a sweep that cannot be inspected first should not run
    ///   first.
    /// * Deleting anything at all requires an explicit `Destructive::Confirmed`.
    ///   The unconfirmed branch returns `Armed` with the would-be count rather
    ///   than proceeding, so a call site that forgets the flag loses no data
    ///   and is told why.
    pub async fn deletion_sweep(
        &self,
        mode: SweepMode,
        destructive: Destructive,
        now: chrono::DateTime<Utc>,
    ) -> Result<DeletionSweepResult, CalibrationError> {
        let due = self.calibration_store.events_due_for_deletion(now).await?;
        let keys: Vec<(String, String)> = due.iter().map(event_key).collect();
        let orgs: HashSet<String> = due.iter().map(|e| e.org_hash.clone()).collect();

        if mode == SweepMode::DryRun || destructive == Destructive::Refused {
            return Ok(DeletionSweepResult {
                removed: 0,
                would_remove: keys.len(),
                orgs_due: orgs.clone(),
                outcome: if mode == SweepMode::DryRun {
                    SweepOutcome::DryRun
                } else {
                    SweepOutcome::Armed
                },
            });
        }

        let removed = self.calibration_store.remove_events(&keys).await?;
        self.audit
            .record(
                AuditAction::DeletionSweep,
                &orgs.iter().cloned().collect::<Vec<_>>().join(","),
                &format!("removed={removed}"),
            )
            .await;

        Ok(DeletionSweepResult {
            removed,
            would_remove: keys.len(),
            orgs_due: orgs,
            outcome: SweepOutcome::Swept,
        })
    }
}

/// Whether a sweep reports or deletes.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum SweepMode {
    DryRun,
    Live,
}

/// Explicit confirmation that a caller intends to lose data.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Destructive {
    Confirmed,
    Refused,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum SweepOutcome {
    /// Selection reported, nothing removed.
    DryRun,
    /// Selection reported, removal refused for want of confirmation.
    Armed,
    /// Selection removed.
    Swept,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct DeletionSweepResult {
    pub removed: usize,
    pub would_remove: usize,
    pub orgs_due: HashSet<String>,
    pub outcome: SweepOutcome,
}

/// What a churn event scheduled.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct ChurnSchedule {
    pub org_hash: String,
    pub deletion_scheduled_at: chrono::DateTime<Utc>,
    pub events_stamped: usize,
}

/// Append-only audit trail. Compliance proof requires that a deletion
/// happened, not merely that it was scheduled, so the sweep writes here.
pub struct AuditTrail {
    entries: tokio::sync::RwLock<Vec<AuditEntry>>,
}

impl AuditTrail {
    pub fn new() -> Self {
        Self { entries: tokio::sync::RwLock::new(Vec::new()) }
    }

    pub async fn record(&self, action: AuditAction, org_id: &str, detail: &str) {
        self.entries.write().await.push(AuditEntry {
            id: uuid::Uuid::new_v4().to_string(),
            timestamp: Utc::now(),
            action,
            org_hash: org_id.to_string(),
            detail: detail.to_string(),
        });
    }

    pub async fn entries(&self) -> Vec<AuditEntry> {
        self.entries.read().await.clone()
    }
}

impl Default for AuditTrail {
    fn default() -> Self {
        Self::new()
    }
}

#[derive(Debug, thiserror::Error)]
pub enum CalibrationError {
    #[error("calibration store unavailable: {0}")]
    Unavailable(String),
    #[error("consent error: {0}")]
    Consent(#[from] crate::consent::ConsentError),
}
