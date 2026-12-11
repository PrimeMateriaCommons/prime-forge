use serde::{Deserialize, Serialize};
use std::collections::HashMap;

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq, Hash)]
#[serde(rename_all = "lowercase")]
pub enum Severity {
    Critical,
    High,
    Medium,
    Low,
}

// Report wire types serialize as snake_case, matching
// `schemas/dissonance-report.schema.json`. That file is the published contract
// and it is what a consumer validates against, so the struct follows it rather
// than the reverse. The mismatch was real: `--schema` printed a schema
// describing `machine_decision` while the CLI emitted `machineDecision`, so no
// report the oracle produced could pass validation of the schema it ships.

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RuleViolation {
    pub id: String,
    pub rule_id: String,
    pub rule_version: String,
    pub severity: Severity,
    pub claim: String,
    pub evidence: Vec<Evidence>,
    pub suggested_fix: String,
    pub block_recommended: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Evidence {
    pub path: String,
    pub line: usize,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub snippet: Option<RedactedText>,
}

/// A redacted snippet on the wire.
///
/// The in-memory type carries the nonce (`brand`) and the MAC so that
/// `validate_report_redactions` can prove a snippet was produced by the holder
/// of the nonce. Neither belongs in a report: `brand` is the secret itself, and
/// publishing it hands every reader the ability to forge a valid MAC for any
/// string. `serialize_report_for_export` claimed to strip both and stripped
/// neither.
///
/// The wire form is therefore exactly what the schema declares and no more:
/// `redacted`, `value`, `redaction_hits`. The integrity material is verified
/// before emission and is not carried out of the process.
///
/// Deserialization is deliberately lossy. A report read back from the wire
/// cannot re-verify its own snippets, so `brand` and `mac` come back empty and
/// `validate_report_redactions` on such a report reports `InvalidRedaction`.
/// That is the correct answer: the wire form carries a claim that a redaction
/// happened, not the means to check it.
#[derive(Debug, Clone, Deserialize)]
pub struct RedactedText {
    #[serde(default, skip_serializing)]
    pub brand: String,
    #[serde(default, skip_serializing)]
    pub mac: String,
    #[serde(default, skip_serializing)]
    pub nonce_version: u32,
    pub value: String,
    pub redaction_hits: usize,
}

impl RedactedText {
    pub fn new(brand: impl Into<String>, mac: impl Into<String>, value: impl Into<String>, redaction_hits: usize) -> Self {
        Self {
            brand: brand.into(),
            mac: mac.into(),
            nonce_version: 1,
            value: value.into(),
            redaction_hits,
        }
    }
}

impl Serialize for RedactedText {
    fn serialize<S: serde::Serializer>(&self, serializer: S) -> Result<S::Ok, S::Error> {
        use serde::ser::SerializeStruct;
        let mut s = serializer.serialize_struct("RedactedText", 3)?;
        s.serialize_field("redacted", &true)?;
        s.serialize_field("value", &self.value)?;
        s.serialize_field("redaction_hits", &self.redaction_hits)?;
        s.end()
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct OracleInput {
    pub mode: String,
    #[serde(default)]
    pub strict: bool,
    #[serde(default)]
    pub dry_run: bool,
    /// Repository artifacts the rules read. Absent means "nothing to evaluate",
    /// which is distinct from "evaluated and found clean": with no artifacts a
    /// rule that gates on `Some(field)` cannot fire, and a report with no items
    /// is indistinguishable from a clean report unless the caller checks this.
    #[serde(default)]
    pub artifacts: crate::types::Artifacts,
    /// Permit a run that examined nothing to finish below [`Outcome::Block`].
    ///
    /// Defaults to `false`. With no artifacts the oracle cannot make a
    /// compliance claim, and the default is that it refuses to make one.
    ///
    /// This exists for callers that legitimately have nothing to supply:
    /// bootstrap, local smoke checks, a schedule mode with no drift to detect.
    /// It is an operator assertion, not a default, because the failure it
    /// tolerates is indistinguishable from a clean run to anything reading the
    /// exit code alone.
    #[serde(default)]
    pub allow_no_artifacts: bool,
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub enum Outcome {
    Pass,
    Block,
    Warn,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MachineDecision {
    pub outcome: Outcome,
    pub reasons: Vec<String>,
    pub metadata: HashMap<String, serde_json::Value>,
    #[serde(default)]
    pub degraded: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct InvocationContext {
    pub event_type: String,
    pub repo: String,
    pub branch: String,
    pub timestamp: chrono::DateTime<chrono::Utc>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DissonanceReport {
    pub meta: Meta,
    pub items: Vec<RuleViolation>,
    pub summary: Summary,
    pub machine_decision: MachineDecision,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Meta {
    pub oracle_version: String,
    pub rules_hash: String,
    pub invocation_context: InvocationContext,
    pub budget_consumed_ms: u64,
    pub fp_observability: FpObservability,
    pub degraded: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct FpObservability {
    pub window_n: usize,
    pub per_rule: Vec<FpObservabilityEntry>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct FpObservabilityEntry {
    pub rule_id: String,
    pub rule_version: String,
    pub fp_count: usize,
    pub tp_count: usize,
    pub observed_fpr: f64,
    pub breach: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[derive(Default)]
pub struct Summary {
    pub critical: usize,
    pub high: usize,
    pub medium: usize,
    pub low: usize,
}

