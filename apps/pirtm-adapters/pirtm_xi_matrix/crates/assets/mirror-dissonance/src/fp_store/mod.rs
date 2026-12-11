use async_trait::async_trait;
use serde::{Deserialize, Serialize};
use std::collections::HashMap;

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct FpEvent {
    pub rule_id: String,
    pub rule_version: String,
    pub outcome: FpOutcome,
    pub timestamp: chrono::DateTime<chrono::Utc>,
    pub finding_id: String,
    pub org_id: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "snake_case")]
pub enum FpOutcome {
    TruePositive,
    FalsePositive,
    Pending,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct FpWindow {
    pub rule_id: String,
    pub rule_version: String,
    pub window_n: usize,
    pub fp_count: usize,
    pub tp_count: usize,
    pub observed_fpr: f64,
    pub mixed_versions: bool,
}

#[async_trait]
pub trait FpStore: Send + Sync {
    async fn observe(&self, event: FpEvent) -> Result<(), FpStoreError>;
    async fn window_by_count(&self, rule_id: &str, rule_version: &str, n: usize) -> Result<FpWindow, FpStoreError>;
    async fn window_by_since(&self, rule_id: &str, rule_version: &str, since: chrono::DateTime<chrono::Utc>) -> Result<FpWindow, FpStoreError>;
}

#[derive(Debug, thiserror::Error)]
pub enum FpStoreError {
    #[error("Store unavailable: {0}")]
    Unavailable(String),
    #[error("Invalid rule version")]
    InvalidVersion,
}

/// An FP store that records nothing and reports a perfect record.
///
/// **This disables a safety mechanism.** `window_by_count` reports
/// `observed_fpr: 0.0` for every rule, so `demote_if_breached` never fires and
/// a rule whose false-positive rate has blown past its ceiling keeps blocking
/// traffic. `observe` discards every event, so the rate never recovers either.
///
/// The failure direction is towards *stricter* enforcement, so this is not a
/// safety hazard in the way `NoOpBlockCounter` is. It is still wrong, and it is
/// wrong silently: a deployment wired to this type reports healthy FP
/// observability in `meta.fpObservability` because the per-rule entries it
/// emits are all-zero and therefore all show `breach: false`.
///
/// Use it in tests that are not about FP calibration. Nothing else.
pub struct NoOpFpStore;

#[async_trait]
impl FpStore for NoOpFpStore {
    async fn observe(&self, _event: FpEvent) -> Result<(), FpStoreError> {
        Ok(())
    }
    async fn window_by_count(&self, rule_id: &str, rule_version: &str, _n: usize) -> Result<FpWindow, FpStoreError> {
        Ok(FpWindow {
            rule_id: rule_id.to_string(),
            rule_version: rule_version.to_string(),
            window_n: 0,
            fp_count: 0,
            tp_count: 0,
            observed_fpr: 0.0,
            mixed_versions: false,
        })
    }
    async fn window_by_since(&self, rule_id: &str, rule_version: &str, _since: chrono::DateTime<chrono::Utc>) -> Result<FpWindow, FpStoreError> {
        self.window_by_count(rule_id, rule_version, 0).await
    }
}

pub struct InMemoryFpStore {
    events: tokio::sync::RwLock<HashMap<String, Vec<FpEvent>>>,
}

impl Default for InMemoryFpStore {
    fn default() -> Self {
        Self::new()
    }
}

impl InMemoryFpStore {
    pub fn new() -> Self {
        Self {
            events: tokio::sync::RwLock::new(HashMap::new()),
        }
    }
}

#[async_trait]
impl FpStore for InMemoryFpStore {
    async fn observe(&self, event: FpEvent) -> Result<(), FpStoreError> {
        let key = format!("rule#{}#v#{}", event.rule_id, event.rule_version);
        let mut events = self.events.write().await;
        events.entry(key).or_default().push(event);
        Ok(())
    }

    async fn window_by_count(&self, rule_id: &str, rule_version: &str, n: usize) -> Result<FpWindow, FpStoreError> {
        let key = format!("rule#{}#v#{}", rule_id, rule_version);
        let events = self.events.read().await;
        let rule_events = events.get(&key).cloned().unwrap_or_default();
        
        let window: Vec<_> = rule_events.iter().rev().take(n).cloned().collect();
        let fp_count = window.iter().filter(|e| e.outcome == FpOutcome::FalsePositive).count();
        let tp_count = window.iter().filter(|e| e.outcome == FpOutcome::TruePositive).count();
        let total = fp_count + tp_count;
        
        Ok(FpWindow {
            rule_id: rule_id.to_string(),
            rule_version: rule_version.to_string(),
            window_n: window.len(),
            fp_count,
            tp_count,
            observed_fpr: if total > 0 { fp_count as f64 / total as f64 } else { 0.0 },
            mixed_versions: false,
        })
    }

    async fn window_by_since(&self, rule_id: &str, rule_version: &str, since: chrono::DateTime<chrono::Utc>) -> Result<FpWindow, FpStoreError> {
        let key = format!("rule#{}#v#{}", rule_id, rule_version);
        let events = self.events.read().await;
        let rule_events = events.get(&key).cloned().unwrap_or_default();
        
        let window: Vec<_> = rule_events.iter()
            .filter(|e| e.timestamp >= since)
            .cloned()
            .collect();
        let fp_count = window.iter().filter(|e| e.outcome == FpOutcome::FalsePositive).count();
        let tp_count = window.iter().filter(|e| e.outcome == FpOutcome::TruePositive).count();
        let total = fp_count + tp_count;
        
        Ok(FpWindow {
            rule_id: rule_id.to_string(),
            rule_version: rule_version.to_string(),
            window_n: window.len(),
            fp_count,
            tp_count,
            observed_fpr: if total > 0 { fp_count as f64 / total as f64 } else { 0.0 },
            mixed_versions: false,
        })
    }
}