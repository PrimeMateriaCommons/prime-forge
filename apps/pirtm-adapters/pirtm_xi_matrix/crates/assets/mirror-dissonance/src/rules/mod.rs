use crate::schemas::*;
use crate::types::*;
use crate::redaction::*;
use async_trait::async_trait;

/// Per-process counter backing `finding_id()`.
///
/// The schema requires `^MD-\d{3}-\d+$`, so a UUID will not validate: UUIDs
/// carry hyphens and hex letters. A process-local counter satisfies the pattern
/// and is sufficient because an id only has to be unique within the report that
/// contains it. Two oracle instances in one process will not collide; two
/// processes writing the same id is not a case the schema describes.
static FINDING_SEQ: std::sync::atomic::AtomicU64 = std::sync::atomic::AtomicU64::new(0);

fn finding_id(rule: &str) -> String {
    let n = FINDING_SEQ.fetch_add(1, std::sync::atomic::Ordering::Relaxed);
    format!("{rule}-{n}")
}

pub struct MD001;

#[async_trait]
impl RuleDetector for MD001 {
    fn definition(&self) -> RuleDefinition {
        RuleDefinition {
            id: "MD-001".to_string(),
            version: "1.0.0".to_string(),
            tier: Tier::A,
            fp_tolerance: FpTolerance { ceiling: 0.02, min_window_n: 50 },
            promotion_criteria: Some(PromotionCriteria {
                min_window_n: 200,
                max_observed_fpr: 0.005,
                min_redteam_cases: 3,
                min_days_in_warn: 14,
                required_approvers: vec!["steward".to_string(), "security-lead".to_string()],
            }),
            status: RuleStatus::Warn,
        }
    }

    async fn detect(&self, ctx: &DetectionContext, redactor: &dyn Redactor) -> Vec<RuleViolation> {
        let mut violations = Vec::new();
        
        if let Some(protection) = &ctx.artifacts.protection_json
            && ctx.context.event_type == "merge_group" && !protection.contains("strict") {
                let snippet = redactor.redact(
                    &format!("Branch protection missing strict mode: {}", protection),
                    "branch-protection.json"
                );
                violations.push(RuleViolation {
                    id: finding_id("MD-001"),
                    rule_id: "MD-001".to_string(),
                    rule_version: "1.0.0".to_string(),
                    severity: Severity::High,
                    claim: "Required status check contexts don't match stable job name".to_string(),
                    evidence: vec![Evidence {
                        path: "branch-protection.json".to_string(),
                        line: 1,
                        snippet: Some(snippet),
                    }],
                    suggested_fix: "Enable strict mode on branch protection for merge queue".to_string(),
                    // MD-001 is advisory. The rule author records a belief; no
                    // gating decision reads this field. Whether it should be
                    // honoured under `--strict` is an open policy question about
                    // whether the rule or the policy layer holds authority, and
                    // is not resolved here. See the module docs in lib.rs.
                    block_recommended: false,
                });
            }
        
        violations
    }
}

pub struct MD002;

#[async_trait]
impl RuleDetector for MD002 {
    fn definition(&self) -> RuleDefinition {
        RuleDefinition {
            id: "MD-002".to_string(),
            version: "1.0.0".to_string(),
            tier: Tier::A,
            fp_tolerance: FpTolerance { ceiling: 0.01, min_window_n: 50 },
            promotion_criteria: Some(PromotionCriteria {
                min_window_n: 200,
                max_observed_fpr: 0.005,
                min_redteam_cases: 3,
                min_days_in_warn: 14,
                required_approvers: vec!["steward".to_string(), "security-lead".to_string()],
            }),
            status: RuleStatus::Warn,
        }
    }

    async fn detect(&self, ctx: &DetectionContext, redactor: &dyn Redactor) -> Vec<RuleViolation> {
        let mut violations = Vec::new();
        
        if let Some(workflows) = &ctx.artifacts.workflows {
            for (i, workflow) in workflows.iter().enumerate() {
                if workflow.contains("uses:") && !workflow.contains("@sha256:") && !workflow.contains("@v") {
                    let snippet = redactor.redact(
                        &format!("Unpinned binary in workflow line {}", i + 1),
                        &format!("workflow-{}.yml", i)
                    );
                    violations.push(RuleViolation {
                        id: finding_id("MD-002"),
                        rule_id: "MD-002".to_string(),
                        rule_version: "1.0.0".to_string(),
                        severity: Severity::High,
                        claim: "Workflow installs unpinned binaries".to_string(),
                        evidence: vec![Evidence {
                            path: format!("workflow-{}.yml", i),
                            line: i + 1,
                            snippet: Some(snippet),
                        }],
                        suggested_fix: "Pin all actions to SHA256 digests".to_string(),
                        block_recommended: true,
                    });
                }
            }
        }
        
        violations
    }
}

pub struct MD003;

#[async_trait]
impl RuleDetector for MD003 {
    fn definition(&self) -> RuleDefinition {
        RuleDefinition {
            id: "MD-003".to_string(),
            version: "1.0.0".to_string(),
            tier: Tier::A,
            fp_tolerance: FpTolerance { ceiling: 0.02, min_window_n: 50 },
            promotion_criteria: Some(PromotionCriteria {
                min_window_n: 200,
                max_observed_fpr: 0.005,
                min_redteam_cases: 3,
                min_days_in_warn: 14,
                required_approvers: vec!["steward".to_string(), "security-lead".to_string()],
            }),
            status: RuleStatus::Warn,
        }
    }

    async fn detect(&self, ctx: &DetectionContext, redactor: &dyn Redactor) -> Vec<RuleViolation> {
        let mut violations = Vec::new();
        
        if let (Some(manifest), Some(baseline)) = (&ctx.artifacts.manifests, &ctx.artifacts.baseline) {
            let manifest_str = manifest.join("\n");
            if manifest_str != *baseline {
                let snippet = redactor.redact(
                    "Runtime manifest differs from committed baseline",
                    "manifest.json"
                );
                violations.push(RuleViolation {
                    id: finding_id("MD-003"),
                    rule_id: "MD-003".to_string(),
                    rule_version: "1.0.0".to_string(),
                    severity: Severity::High,
                    claim: "Runtime source-of-truth differs from committed manifest".to_string(),
                    evidence: vec![Evidence {
                        path: "manifest.json".to_string(),
                        line: 1,
                        snippet: Some(snippet),
                    }],
                    suggested_fix: "Sync runtime manifest with committed baseline".to_string(),
                    block_recommended: true,
                });
            }
        }
        
        violations
    }
}

pub struct MD004;

#[async_trait]
impl RuleDetector for MD004 {
    fn definition(&self) -> RuleDefinition {
        RuleDefinition {
            id: "MD-004".to_string(),
            version: "1.0.0".to_string(),
            tier: Tier::A,
            fp_tolerance: FpTolerance { ceiling: 0.01, min_window_n: 50 },
            promotion_criteria: Some(PromotionCriteria {
                min_window_n: 200,
                max_observed_fpr: 0.005,
                min_redteam_cases: 3,
                min_days_in_warn: 14,
                required_approvers: vec!["steward".to_string(), "security-lead".to_string()],
            }),
            status: RuleStatus::Warn,
        }
    }

    async fn detect(&self, ctx: &DetectionContext, redactor: &dyn Redactor) -> Vec<RuleViolation> {
        let mut violations = Vec::new();
        
        if let Some(diffs) = &ctx.artifacts.diffs
            && diffs.contains("GITHUB_TOKEN") && diffs.contains("write") {
                let snippet = redactor.redact(
                    "Drift detection uses write-capable token",
                    "drift-detection.yml"
                );
                violations.push(RuleViolation {
                    id: finding_id("MD-004"),
                    rule_id: "MD-004".to_string(),
                    rule_version: "1.0.0".to_string(),
                    severity: Severity::Critical,
                    claim: "Drift detection uses write-capable token".to_string(),
                    evidence: vec![Evidence {
                        path: "drift-detection.yml".to_string(),
                        line: 1,
                        snippet: Some(snippet),
                    }],
                    suggested_fix: "Use read-only token for drift detection".to_string(),
                    block_recommended: true,
                });
            }
        
        violations
    }
}

pub struct MD005;

#[async_trait]
impl RuleDetector for MD005 {
    fn definition(&self) -> RuleDefinition {
        RuleDefinition {
            id: "MD-005".to_string(),
            version: "1.0.0".to_string(),
            tier: Tier::A,
            fp_tolerance: FpTolerance { ceiling: 0.01, min_window_n: 50 },
            promotion_criteria: Some(PromotionCriteria {
                min_window_n: 200,
                max_observed_fpr: 0.005,
                min_redteam_cases: 3,
                min_days_in_warn: 14,
                required_approvers: vec!["steward".to_string(), "security-lead".to_string()],
            }),
            status: RuleStatus::Warn,
        }
    }

    async fn detect(&self, ctx: &DetectionContext, redactor: &dyn Redactor) -> Vec<RuleViolation> {
        let mut violations = Vec::new();
        
        if let Some(workflows) = &ctx.artifacts.workflows {
            for (i, workflow) in workflows.iter().enumerate() {
                if workflow.contains("merge_group") && !workflow.contains("patches") {
                    let snippet = redactor.redact(
                        "Missing patches in merge_group compare",
                        &format!("workflow-{}.yml", i)
                    );
                    violations.push(RuleViolation {
                        id: finding_id("MD-005"),
                        rule_id: "MD-005".to_string(),
                        rule_version: "1.0.0".to_string(),
                        severity: Severity::High,
                        claim: "Missing patches in merge_group compare → must block".to_string(),
                        evidence: vec![Evidence {
                            path: format!("workflow-{}.yml", i),
                            line: 1,
                            snippet: Some(snippet),
                        }],
                        suggested_fix: "Add patches fetch to merge_group workflow".to_string(),
                        block_recommended: true,
                    });
                }
            }
        }
        
        violations
    }
}