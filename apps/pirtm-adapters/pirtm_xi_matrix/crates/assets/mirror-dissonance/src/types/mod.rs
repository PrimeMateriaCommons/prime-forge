use crate::schemas::*;
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct RuleDefinition {
    pub id: String,
    pub version: String,
    pub tier: Tier,
    pub fp_tolerance: FpTolerance,
    pub promotion_criteria: Option<PromotionCriteria>,
    pub status: RuleStatus,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq, Hash)]
#[serde(rename_all = "lowercase")]
pub enum Tier {
    A,
    B,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct FpTolerance {
    pub ceiling: f64,
    pub min_window_n: usize,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct PromotionCriteria {
    pub min_window_n: usize,
    pub max_observed_fpr: f64,
    pub min_redteam_cases: usize,
    pub min_days_in_warn: usize,
    pub required_approvers: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub enum RuleStatus {
    Draft,
    Warn,
    Blocking,
    Deprecated,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RuleSet {
    pub rules: Vec<RuleDefinition>,
    pub rules_hash: String,
}

#[async_trait::async_trait]
pub trait RuleDetector: Send + Sync {
    async fn detect(&self, ctx: &DetectionContext, redactor: &dyn Redactor) -> Vec<RuleViolation>;
    fn definition(&self) -> RuleDefinition;
}

#[derive(Debug, Clone)]
pub struct DetectionContext {
    pub artifacts: Artifacts,
    pub declared_invariants: Vec<String>,
    pub context: InvocationContext,
    pub risk_profile: RiskProfile,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct Artifacts {
    pub diffs: Option<String>,
    pub workflows: Option<Vec<String>>,
    pub protection_json: Option<String>,
    pub manifests: Option<Vec<String>>,
    pub baseline: Option<String>,
    pub schema: Option<String>,
}

impl Artifacts {
    /// True when no evidence of any kind was supplied.
    ///
    /// This is distinct from "the evidence showed no violations". With no
    /// artifacts, every rule takes its absent-input branch, so the absence of
    /// findings carries no information about the repository. The oracle
    /// distinguishes the two rather than reporting both as a pass.
    pub fn is_empty(&self) -> bool {
        self.diffs.is_none()
            && self.workflows.as_ref().is_none_or(|w| w.is_empty())
            && self.protection_json.is_none()
            && self.manifests.as_ref().is_none_or(|m| m.is_empty())
            && self.baseline.is_none()
            && self.schema.is_none()
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct InvocationContext {
    pub event_type: String,
    pub repo: String,
    pub branch: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum RiskProfile {
    Pilot,
    Production,
}

// Re-export Redactor trait from redaction module
pub use crate::redaction::Redactor;