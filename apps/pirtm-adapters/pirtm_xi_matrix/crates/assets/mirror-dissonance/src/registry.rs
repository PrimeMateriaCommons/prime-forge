use crate::rules::{MD001, MD002, MD003, MD004, MD005};
use crate::schemas::{Severity, Outcome, MachineDecision, RuleViolation, OracleInput, DissonanceReport, Meta, FpObservability, FpObservabilityEntry, Summary, RedactedText};
use crate::types::{DetectionContext, InvocationContext, RiskProfile, RuleDetector, RuleSet, RuleStatus};
use crate::redaction::{Redactor, hmac_sha256, validate_report_redactions, ValidationMode};
use crate::fp_store::FpStore;
use crate::block_counter::BlockCounter;
use crate::promotion::demote_if_breached;
use crate::policy::{get_thresholds, should_block};
use sha2::{Sha256, Digest};
use std::sync::Arc;
use std::collections::HashMap;

pub struct RuleRegistry {
    rules: Vec<Box<dyn RuleDetector>>,
    rules_hash: String,
}

impl RuleRegistry {
    pub fn new(_redactor: Arc<dyn Redactor>) -> Self {
        let rules: Vec<Box<dyn RuleDetector>> = vec![
            Box::new(MD001),
            Box::new(MD002),
            Box::new(MD003),
            Box::new(MD004),
            Box::new(MD005),
        ];
        
        let mut hasher = Sha256::new();
        for rule in &rules {
            let def = rule.definition();
            hasher.update(def.id.as_bytes());
            hasher.update(def.version.as_bytes());
        }
        let rules_hash = format!("sha256:{}", hex::encode(hasher.finalize()));
        
        Self { rules, rules_hash }
    }

    pub fn rules_hash(&self) -> &str {
        &self.rules_hash
    }

    /// The rule set as data, for a caller that has to publish it.
    ///
    /// An accessor rather than a public field because the field is the source of
    /// truth for `evaluate_all` and `rules_hash`, and widening its visibility
    /// would let a caller mutate the registry out from under both. The MCP
    /// surface added by ADR-PM-AGENT-022 §3.4 needs to answer "which rules
    /// exist, at what version, with what status", and that question should not
    /// require the field to be public.
    pub fn rule_set(&self) -> RuleSet {
        RuleSet {
            rules: self.rules.iter().map(|r| r.definition()).collect(),
            rules_hash: self.rules_hash.clone(),
        }
    }

    pub async fn evaluate_all(
        &self,
        ctx: &DetectionContext,
        redactor: &dyn Redactor,
        fp_store: &dyn FpStore,
    ) -> Vec<RuleViolation> {
        let mut all_violations = Vec::new();
        
        for rule in &self.rules {
            let violations = rule.detect(ctx, redactor).await;
            all_violations.extend(violations);
        }
        
        // Apply FP-based demotion
        for violation in &mut all_violations {
            if let Some(rule) = self.rules.iter().find(|r| r.definition().id == violation.rule_id) {
                let def = rule.definition();
                if def.status == RuleStatus::Blocking {
                    let window = fp_store.window_by_count(&violation.rule_id, &violation.rule_version, def.fp_tolerance.min_window_n).await.unwrap_or_default();
                    let demoted = demote_if_breached(&def, &window);
                    if demoted.status == RuleStatus::Warn {
                        violation.block_recommended = false;
                    }
                }
            }
        }
        
        all_violations
    }

    pub fn get_rule(&self, rule_id: &str) -> Option<&dyn RuleDetector> {
        self.rules.iter().find(|r| r.definition().id == rule_id).map(|r| r.as_ref())
    }
}

impl Default for RuleRegistry {
    fn default() -> Self {
        // This will fail if redactor not initialized - use new() instead
        Self::new(Arc::new(NoOpRedactor))
    }
}

pub struct NoOpRedactor;

impl Redactor for NoOpRedactor {
    fn redact(&self, text: &str, _path: &str) -> RedactedText {
        let nonce = "test-nonce-32-characters-minimum!!";
        let mac = hmac_sha256(nonce, text);
        RedactedText {
            brand: nonce.to_string(),
            mac,
            nonce_version: 1,
            value: text.to_string(),
            redaction_hits: 0,
        }
    }
}

/// The counter key for the current hour bucket.
///
/// Exposed because the key is part of the contract between the oracle and
/// whatever holds the counter. A test that hard-codes the bucket string is
/// testing a key the oracle never reads, which passes whether or not the
/// circuit breaker works.
pub fn block_key(repo: &str, at: chrono::DateTime<chrono::Utc>) -> String {
    format!("blocks:{repo}:{}", at.format("%Y-%m-%dT%H"))
}

#[derive(Debug, Clone)]
pub struct OracleConfig {
    pub oracle_version: String,
    pub max_budget_ms: u64,
    pub circuit_breaker_threshold: u64,
    pub default_mode: String,
}

impl Default for OracleConfig {
    fn default() -> Self {
        Self {
            oracle_version: "1.0.0".to_string(),
            max_budget_ms: 30000,
            circuit_breaker_threshold: 10,
            default_mode: "warn-only".to_string(),
        }
    }
}

pub struct MirrorDissonanceOracle {
    config: OracleConfig,
    registry: RuleRegistry,
    fp_store: Arc<dyn FpStore>,
    block_counter: Arc<dyn BlockCounter>,
    redactor: Arc<dyn Redactor>,
}

impl MirrorDissonanceOracle {
    pub fn new(
        config: OracleConfig,
        fp_store: Arc<dyn FpStore>,
        block_counter: Arc<dyn BlockCounter>,
        redactor: Arc<dyn Redactor>,
    ) -> Self {
        let registry = RuleRegistry::new(redactor.clone());
        Self {
            config,
            registry,
            fp_store,
            block_counter,
            redactor,
        }
    }

    pub async fn run(&self, input: OracleInput) -> Result<DissonanceReport, OracleError> {
        let start = std::time::Instant::now();

        // Read before `input.artifacts` is moved into the detection context.
        let no_evidence = input.artifacts.is_empty();

        let ctx = DetectionContext {
            artifacts: input.artifacts,
            declared_invariants: vec![
                "required check names must match".to_string(),
                "runner digest pinned".to_string(),
                "no bypass without ticket".to_string(),
            ],
            context: InvocationContext {
                event_type: input.mode.clone(),
                repo: "org/repo".to_string(),
                branch: "main".to_string(),
            },
            risk_profile: RiskProfile::Production,
        };

        let violations = self.registry.evaluate_all(&ctx, self.redactor.as_ref(), self.fp_store.as_ref()).await;

        // Check circuit breaker
        let block_key = block_key("org/repo", chrono::Utc::now());
        let block_count = self.block_counter.increment(&block_key, 7200).await.unwrap_or(0);
        let circuit_breaker_tripped = block_count > self.config.circuit_breaker_threshold;

        // Build summary
        let mut summary = Summary::default();
        for v in &violations {
            match v.severity {
                Severity::Critical => summary.critical += 1,
                Severity::High => summary.high += 1,
                Severity::Medium => summary.medium += 1,
                Severity::Low => summary.low += 1,
            }
        }

        // FP observability
        let mut fp_observability = Vec::new();
        for rule in &self.registry.rules {
            let def = rule.definition();
            let window = self.fp_store.window_by_count(&def.id, &def.version, def.fp_tolerance.min_window_n).await.unwrap_or_default();
            fp_observability.push(FpObservabilityEntry {
                rule_id: def.id,
                rule_version: def.version,
                fp_count: window.fp_count,
                tp_count: window.tp_count,
                observed_fpr: window.observed_fpr,
                breach: window.observed_fpr > def.fp_tolerance.ceiling,
            });
        }

        // Machine decision
        let mut reasons = Vec::new();
        let mut outcome = Outcome::Pass;
        
        if circuit_breaker_tripped {
            reasons.push("Circuit breaker tripped - too many blocks in current hour".to_string());
            outcome = Outcome::Warn;
        }
        
        let thresholds = get_thresholds(input.strict);
        if should_block(&summary, &thresholds) {
            reasons.push(format!(
                "Critical: {}, High: {}, Medium: {}",
                summary.critical, summary.high, summary.medium
            ));
            outcome = Outcome::Block;
        }
        
        // No evidence is not a clean bill of health.
        //
        // With no artifacts every rule takes its absent-input branch and finds
        // nothing, which is indistinguishable from a genuine pass unless the
        // report says otherwise. A misconfigured runner and a compliant
        // repository otherwise produce the same exit code, and a gate reading
        // exit 0 would certify a repository it never examined. This is the
        // exact substitution the protocol exists to catch.
        //
        // Severity is `Block`, not `Warn`, and that is a deliberate asymmetry.
        // `Warn` exits 1, which many gate policies treat as non-blocking, so
        // `Warn` leaves the substitution alive one level up. The two errors are
        // not symmetric in cost: a blocked pull request caused by a
        // misconfigured runner is noticed and fixed in minutes, while a
        // certified repository nobody examined is silent and persists. When a
        // choice is ambiguous, the recoverable error is the correct one.
        //
        // Ordered before the `dry_run` downgrade so that `--dry-run` still
        // softens it, as it does every other blocking condition. Placed after
        // it, the downgrade would rewrite the outcome to `Warn` first and this
        // branch, which only acts on `Pass`, would never be reached.
        if no_evidence && matches!(outcome, Outcome::Pass) {
            if input.allow_no_artifacts {
                reasons.push(
                    "No artifacts supplied; no compliance is claimed. \
                     Permitted by allow_no_artifacts."
                        .to_string(),
                );
                outcome = Outcome::Warn;
            } else {
                reasons.push(
                    "No artifacts supplied: no invariant could be evaluated, so the repository \
                     cannot be certified. Set allow_no_artifacts if this run is expected to have \
                     no evidence."
                        .to_string(),
                );
                outcome = Outcome::Block;
            }
        }

        if input.dry_run && matches!(outcome, Outcome::Block) {
            reasons.push("Dry-run mode: would block but allowing with warning".to_string());
            outcome = Outcome::Warn;
        }

        // Surface a rule author's block recommendation that policy did not honour.
        //
        // Every rule in the shipped set declares `block_recommended: true`, and
        // no gating decision anywhere reads the field. The four `High` rules
        // report `pass` in default mode because `should_block` counts severities
        // rather than consulting the recommendation. Both signals are present
        // and neither is authoritative, which is the worst arrangement: the
        // author believes they asked for a block and the policy layer never
        // says no.
        //
        // This surfaces the tension and changes no gating. Making the field
        // authoritative would block every Tier A `High` finding on every pull
        // request, which is a policy decision rather than a fix, so it is left
        // to be made deliberately with evidence behind it. The metadata key is
        // the collectible form; the reason line is for whoever reads a failure.
        let mut recommended: Vec<String> = violations
            .iter()
            .filter(|v| v.block_recommended)
            .map(|v| v.rule_id.clone())
            .collect();
        recommended.sort();
        recommended.dedup();
        let recommended_not_enforced: Vec<String> = if matches!(outcome, Outcome::Block) {
            Vec::new()
        } else {
            recommended.clone()
        };

        if !recommended_not_enforced.is_empty() {
            reasons.push(format!(
                "Block recommended by {} but not enforced: severity thresholds were not met. \
                 The recommendation is currently advisory and does not affect the outcome.",
                recommended_not_enforced.join(", ")
            ));
        }

        if matches!(outcome, Outcome::Pass) && violations.is_empty() {
            reasons.push("No violations detected".to_string());
        } else if matches!(outcome, Outcome::Pass) && !violations.is_empty() {
            // Report the composition that actually occurred. This previously
            // read "Minor violations within thresholds: Low: {low}", naming
            // only the Low count, so a run carrying a High violation that
            // landed under the threshold emitted a line reading
            // "Minor violations within thresholds: Low: 0". A reader taking
            // that at face value concludes nothing was found, on a report that
            // contains a finding the rule author marked `block_recommended`.
            // Same defect family as `rules_evaluated` naming the wrong list: a
            // diagnostic that describes something other than what happened.
            reasons.push(format!(
                "Within thresholds: Critical: {}, High: {}, Medium: {}, Low: {}",
                summary.critical, summary.high, summary.medium, summary.low
            ));
        }

        let mut metadata = HashMap::new();
        metadata.insert("timestamp".to_string(), serde_json::json!(chrono::Utc::now().to_rfc3339()));
        metadata.insert("mode".to_string(), serde_json::json!(input.mode));

        // `rules_evaluated` is what the registry ran, not what fired. It was
        // previously built from the violation list, so it was empty whenever
        // nothing fired and read as "no rules exist" rather than "nothing was
        // wrong". `rules_triggered` carries the old meaning.
        let mut evaluated: Vec<String> = self.registry.rules.iter().map(|r| r.definition().id).collect();
        evaluated.sort();
        metadata.insert("rules_evaluated".to_string(), serde_json::json!(evaluated));

        let mut triggered: Vec<String> = violations.iter().map(|v| v.rule_id.clone()).collect();
        triggered.sort();
        triggered.dedup();
        metadata.insert("rules_triggered".to_string(), serde_json::json!(triggered));
        metadata.insert("no_evidence".to_string(), serde_json::json!(no_evidence));
        metadata.insert("allow_no_artifacts".to_string(), serde_json::json!(input.allow_no_artifacts));
        metadata.insert(
            "block_recommended_not_enforced".to_string(),
            serde_json::json!(recommended_not_enforced),
        );
        metadata.insert("block_recommended_rules".to_string(), serde_json::json!(recommended));

        let machine_decision = MachineDecision {
            outcome,
            reasons,
            metadata,
            degraded: circuit_breaker_tripped || no_evidence,
        };

        let budget_consumed_ms = start.elapsed().as_millis() as u64;

        let report = DissonanceReport {
            meta: Meta {
                oracle_version: self.config.oracle_version.clone(),
                rules_hash: self.registry.rules_hash().to_string(),
                invocation_context: crate::schemas::InvocationContext {
                    event_type: input.mode,
                    repo: "org/repo".to_string(),
                    branch: "main".to_string(),
                    timestamp: chrono::Utc::now(),
                },
                budget_consumed_ms,
                fp_observability: FpObservability {
                    window_n: 50,
                    per_rule: fp_observability,
                },
                degraded: if circuit_breaker_tripped {
                    "ssm_unreachable".to_string()
                } else if no_evidence {
                    "no_artifacts_supplied".to_string()
                } else {
                    "none".to_string()
                },
            },
            items: violations,
            summary,
            machine_decision,
        };

        // Validate redactions before returning
        validate_report_redactions(&report, ValidationMode::FailOpen)?;

        Ok(report)
    }
}

#[derive(Debug, thiserror::Error)]
pub enum OracleError {
    #[error("Redaction error: {0}")]
    Redaction(#[from] crate::redaction::RedactorError),
    #[error("FP store error: {0}")]
    FpStore(#[from] crate::fp_store::FpStoreError),
    #[error("Block counter error: {0}")]
    BlockCounter(#[from] crate::block_counter::BlockCounterError),
}