//! Consent store and the consent gate that must run before any ingestion.

use crate::types::{CalibrationConsent, ConsentScope};
use async_trait::async_trait;
use chrono::{Duration, Utc};
use std::collections::HashMap;
use std::sync::Arc;

#[async_trait]
pub trait ConsentStore: Send + Sync {
    async fn get(&self, org_id: &str) -> Result<Option<CalibrationConsent>, ConsentError>;
    async fn put(&self, consent: CalibrationConsent) -> Result<(), ConsentError>;
    /// Schedule deletion for a churned org.
    ///
    /// Takes the anonymized `org_hash` rather than deriving it, because the
    /// events carry the hash and the consent record carries the plaintext id,
    /// and the store cannot map one to the other without the salt. Deriving it
    /// by taking the first event's hash would stamp whichever org happened to
    /// be first in the vector, which is a wrong-org deletion.
    async fn schedule_deletion(
        &self,
        org_id: &str,
        org_hash: &str,
        events: &mut [crate::types::AnonymizedFpEvent],
    ) -> Result<chrono::DateTime<Utc>, ConsentError>;
}

pub struct InMemoryConsentStore {
    records: tokio::sync::RwLock<HashMap<String, CalibrationConsent>>,
}

impl InMemoryConsentStore {
    pub fn new() -> Self {
        Self { records: tokio::sync::RwLock::new(HashMap::new()) }
    }
}

impl Default for InMemoryConsentStore {
    fn default() -> Self {
        Self::new()
    }
}

#[async_trait]
impl ConsentStore for InMemoryConsentStore {
    async fn get(&self, org_id: &str) -> Result<Option<CalibrationConsent>, ConsentError> {
        Ok(self.records.read().await.get(org_id).cloned())
    }

    async fn put(&self, consent: CalibrationConsent) -> Result<(), ConsentError> {
        self.records
            .write()
            .await
            .insert(consent.org_id.clone(), consent);
        Ok(())
    }

    async fn schedule_deletion(
        &self,
        org_id: &str,
        org_hash: &str,
        events: &mut [crate::types::AnonymizedFpEvent],
    ) -> Result<chrono::DateTime<Utc>, ConsentError> {
        let at = Utc::now() + Duration::days(crate::types::DELETION_WINDOW_DAYS);
        if let Some(consent) = self.records.write().await.get_mut(org_id) {
            consent.deletion_scheduled_at = Some(at);
        }
        // Stamp the events. The sweep selects on this field; without it the
        // deadline would live only on the consent record and the sweep would
        // find nothing to delete.
        //
        // The caller owns the slice, so the write is made in the one place the
        // data is. Mutating a store's events in place would require the store
        // to be handed back to, and a schedule that lands in memory and is never
        // persisted is a schedule that silently did not happen.
        for e in events.iter_mut() {
            if e.org_hash == org_hash {
                e.deletion_scheduled_at = Some(at);
            }
        }
        Ok(at)
    }
}

/// The consent gate. Runs before `aggregator.ingest()`.
///
/// Returns an explicit signal in every branch. A skipped event is not an error
/// and not a success; it is its own outcome, so a caller can never mistake
/// "we pooled your data" for "we dropped it."
pub async fn check_consent(
    store: &dyn ConsentStore,
    org_id: &str,
    repo: &str,
) -> IngestDecision {
    let consent = match store.get(org_id).await {
        Ok(Some(c)) => c,
        Ok(None) => {
            return IngestDecision::SkipNoConsent("org_not_registered".to_string());
        }
        Err(e) => {
            // Fail closed on store error. If we cannot read consent we do not
            // have consent. A fail-open here would ingest data from an org that
            // may have withdrawn.
            return IngestDecision::SkipNoConsent(format!("consent_store_error:{e}"));
        }
    };

    if consent.deletion_scheduled_at.is_some() {
        return IngestDecision::SkipNoConsent("org_scheduled_for_deletion".to_string());
    }

    if !consent.enabled {
        return IngestDecision::SkipNoConsent("org_consent_disabled".to_string());
    }

    match consent.scope {
        ConsentScope::SelectedRepos => {
            if !consent.included_repos.iter().any(|r| r == repo) {
                return IngestDecision::SkipRepoExcluded("repo_not_in_selected_list".to_string());
            }
        }
        ConsentScope::AllRepos => {
            if consent.excluded_repos.iter().any(|r| r == repo) {
                return IngestDecision::SkipRepoExcluded("repo_in_exclusion_list".to_string());
            }
        }
    }

    IngestDecision::Proceed
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub enum IngestDecision {
    Proceed,
    SkipNoConsent(String),
    SkipRepoExcluded(String),
}

#[derive(Debug, thiserror::Error)]
pub enum ConsentError {
    #[error("consent store unavailable: {0}")]
    Unavailable(String),
    #[error("consent record malformed: {0}")]
    Malformed(String),
}

/// Helper to build a consent record with the current clock
pub fn consent_all_repos(org_id: impl Into<String>, enabled: bool) -> CalibrationConsent {
    CalibrationConsent {
        org_id: org_id.into(),
        enabled,
        scope: ConsentScope::AllRepos,
        included_repos: Vec::new(),
        excluded_repos: Vec::new(),
        granted_at: Utc::now(),
        salt_version: 1,
        deletion_scheduled_at: None,
    }
}

/// Helper to build a selected-repos consent record
pub fn consent_selected_repos(
    org_id: impl Into<String>,
    repos: Vec<String>,
) -> CalibrationConsent {
    CalibrationConsent {
        org_id: org_id.into(),
        enabled: true,
        scope: ConsentScope::SelectedRepos,
        included_repos: repos,
        excluded_repos: Vec::new(),
        granted_at: Utc::now(),
        salt_version: 1,
        deletion_scheduled_at: None,
    }
}

/// Shared handle type for the store
pub type SharedConsentStore = Arc<dyn ConsentStore>;
