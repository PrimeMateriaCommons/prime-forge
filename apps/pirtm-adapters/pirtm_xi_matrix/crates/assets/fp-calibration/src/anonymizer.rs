//! Anonymizer: rotating salted hash with HMAC-SHA256
//!
//! Per ADR-009, org_id and finding_id are replaced with rotating salted hashes.
//! repo and file_path are stripped entirely. timestamp is bucketed to weeks.
//! The salt rotates every 30 days, which bounds re-identification from
//! longitudinal tracking but does not eliminate it within a rotation window.
//! That residual is disclosed, not hidden.

use crate::types::{AnonymizedFpEvent, FpEvent};
use chrono::{DateTime, Datelike, Duration, Utc};
use hmac::{Hmac, Mac};
use sha2::Sha256;
use std::sync::RwLock;

type HmacSha256 = Hmac<Sha256>;

/// Anonymizer with a rotating salt
pub struct Anonymizer {
    salt: RwLock<String>,
    salt_version: RwLock<u32>,
    rotated_at: RwLock<DateTime<Utc>>,
}

impl Anonymizer {
    pub fn new(initial_salt: impl Into<String>) -> Result<Self, AnonymizerError> {
        let salt = initial_salt.into();
        if salt.len() < 32 {
            return Err(AnonymizerError::SaltTooShort(salt.len()));
        }
        Ok(Self {
            salt: RwLock::new(salt),
            salt_version: RwLock::new(1),
            rotated_at: RwLock::new(Utc::now()),
        })
    }

    pub fn current_salt_version(&self) -> u32 {
        *self.salt_version.read().expect("salt_version lock")
    }

    /// Rotate the salt. Called on the 30-day cadence or on incident.
    /// Old events retain their old hash; the corpus is not rewritten, because
    /// rewriting would require knowing the old salt and that is the property
    /// that makes rotation meaningful.
    pub fn rotate_salt(&self, new_salt: impl Into<String>) -> Result<u32, AnonymizerError> {
        let salt = new_salt.into();
        if salt.len() < 32 {
            return Err(AnonymizerError::SaltTooShort(salt.len()));
        }
        *self.salt.write().expect("salt lock") = salt;
        let mut version = self.salt_version.write().expect("salt_version lock");
        *version += 1;
        *self.rotated_at.write().expect("rotated_at lock") = Utc::now();
        Ok(*version)
    }

    /// Whether the salt is past its rotation window
    pub fn rotation_due(&self) -> bool {
        let rotated = *self.rotated_at.read().expect("rotated_at lock");
        Utc::now() - rotated > Duration::days(crate::types::SALT_ROTATION_DAYS)
    }

    pub fn salt_version_for(&self, at: DateTime<Utc>) -> u32 {
        let rotated = *self.rotated_at.read().expect("rotated_at lock");
        if at < rotated { 1 } else { *self.salt_version.read().expect("salt_version lock") }
    }

    fn hash(&self, value: &str) -> String {
        let salt = self.salt.read().expect("salt lock");
        let mut mac = HmacSha256::new_from_slice(salt.as_bytes()).expect("HMAC key");
        mac.update(value.as_bytes());
        hex::encode(mac.finalize().into_bytes())
    }

    /// The anonymized identity of an org, under the current salt.
    ///
    /// Exposed so a caller holding only a plaintext org id can name that org's
    /// stored events. Without it, `on_churn` would have to guess which rows
    /// belong to the churned org by taking the first row's hash, which dates
    /// whichever org happens to sort first.
    pub fn org_hash(&self, org_id: &str) -> String {
        self.hash(org_id)
    }

    /// Anonymize one event. repo and file_path never reach the output.
    pub fn process(&self, event: &FpEvent) -> AnonymizedFpEvent {
        AnonymizedFpEvent {
            org_hash: self.hash(&event.org_id),
            rule_id: event.rule_id.clone(),
            rule_version: event.rule_version.clone(),
            finding_hash: self.hash(&event.finding_id),
            outcome: event.outcome,
            week_bucket: week_bucket(event.timestamp),
            deletion_scheduled_at: None,
        }
    }
}

/// ISO week bucket: the coarsest granularity that still supports
/// time-to-detect analysis without pinning an event to a day.
pub fn week_bucket(ts: DateTime<Utc>) -> String {
    let iso = ts.iso_week();
    format!("{}-W{:02}", iso.year(), iso.week())
}

#[derive(Debug, thiserror::Error)]
pub enum AnonymizerError {
    #[error("salt must be at least 32 characters, got {0}")]
    SaltTooShort(usize),
}
