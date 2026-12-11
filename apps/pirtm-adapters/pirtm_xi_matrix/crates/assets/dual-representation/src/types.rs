//! Core types for Dual Representation Principle

use crate::word_codec::parse_word;
use chrono::{DateTime, Utc};
use pm_core::invariants::{Evaluation, Metrics};
use pm_core::moc::Word;
use serde::{Deserialize, Serialize};
use serde::de::Error as _;

/// An operator word on the wire, rendered by `pm-core`'s own `Display`.
///
/// Round-trips exactly. The previous version parsed the string and discarded
/// it, returning a fixed `Word::Atom(2)`, so a deserialized word was a
/// different word than the one that was written and no test failed. The parse
/// now runs, and a malformed string is an error rather than a silent value.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct SerializableWord(pub Word);

impl Serialize for SerializableWord {
    fn serialize<S>(&self, serializer: S) -> Result<S::Ok, S::Error>
    where
        S: serde::Serializer,
    {
        serializer.serialize_str(&self.0.to_string())
    }
}

impl<'de> Deserialize<'de> for SerializableWord {
    fn deserialize<D>(deserializer: D) -> Result<Self, D::Error>
    where
        D: serde::Deserializer<'de>,
    {
        let s = String::deserialize(deserializer)?;
        parse_word(&s).map(SerializableWord).map_err(D::Error::custom)
    }
}

/// Serializable wrapper for Evaluation
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SerializableEvaluation {
    pub metrics: Option<SerializableMetrics>,
    pub diagnostics: Vec<SerializableDiagnostic>,
}

impl From<&Evaluation> for SerializableEvaluation {
    fn from(eval: &Evaluation) -> Self {
        Self {
            metrics: eval.metrics.as_ref().map(Into::into),
            diagnostics: eval.diagnostics.0.iter().map(Into::into).collect(),
        }
    }
}

/// Serializable wrapper for Metrics
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SerializableMetrics {
    pub c: String,
    pub rsc_cube: String,
    pub rsc_exact: Option<String>,
    pub c_decimal: String,
    pub rsc_decimal: String,
    pub depth: usize,
    pub multiplicity: String,
    pub atoms: Vec<u64>,
}

impl From<&Metrics> for SerializableMetrics {
    fn from(m: &Metrics) -> Self {
        Self {
            c: m.c.to_string(),
            rsc_cube: m.rsc_cube.to_string(),
            rsc_exact: m.rsc_exact.as_ref().map(|r| r.to_string()),
            c_decimal: m.c_decimal.0.clone(),
            rsc_decimal: m.rsc_decimal.0.clone(),
            depth: m.depth,
            multiplicity: m.multiplicity.to_string(),
            atoms: m.atoms.clone(),
        }
    }
}

/// Serializable wrapper for Diagnostic
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SerializableDiagnostic {
    pub code: String,
    pub detail: String,
}

impl From<&pm_core::diagnostics::Diagnostic> for SerializableDiagnostic {
    fn from(d: &pm_core::diagnostics::Diagnostic) -> Self {
        Self {
            code: d.code.clone(),
            detail: d.detail.clone(),
        }
    }
}

/// A dual operator pair: forward and inverted
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DualOperatorPair {
    pub forward: SerializableWord,
    pub inverted: SerializableWord,
    pub operator_id: String,
    pub version: String,
}

/// Evaluation result from both forward and inverted engines
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DualEvaluation {
    pub forward: SerializableEvaluation,
    pub inverted: SerializableEvaluation,
    pub operator_pair_id: String,
    pub timestamp: DateTime<Utc>,
}

/// Divergence metrics between forward and inverted evaluations
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct DivergenceMetrics {
    pub contraction_divergence: f64,
    pub resonance_divergence: f64,
    pub multiplicity_divergence: f64,
    pub depth_divergence: usize,
    pub overall_divergence_score: f64,
}

/// Drift gate verdict
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum DriftVerdict {
    Consensus,
    Divergent,
    MaskedDanger,
    ArithmeticRefusal,
}

/// Drift gate result with divergence metrics
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DriftGateResult {
    pub verdict: DriftVerdict,
    pub divergence: DivergenceMetrics,
    pub forward_passed: bool,
    pub inverted_passed: bool,
    pub threshold_breached: bool,
    pub details: String,
}

/// Configuration for dual evaluation
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DualConfig {
    pub divergence_threshold: f64,
    pub blend_factor: f64, // c in c*c(x) + (1-c)*d(x), 1.0 = fully pessimistic, 0.0 = fully optimistic
    pub max_depth: usize,
    pub require_both_pass: bool,
}

impl Default for DualConfig {
    fn default() -> Self {
        Self {
            divergence_threshold: 0.01, // 1% divergence threshold
            blend_factor: 0.5,          // balanced stance
            max_depth: pm_core::moc::MAX_DEPTH_LIMIT,
            require_both_pass: true,
        }
    }
}

/// Shadow twin engine trait
pub trait ShadowTwinEngine: Send + Sync {
    fn evaluate_forward(&self, word: &Word) -> Evaluation;
    fn evaluate_inverted(&self, word: &Word) -> Evaluation;
    fn evaluate_dual(&self, word: &Word) -> DualEvaluation;
}

/// Dual logging entry for audit trail
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DualLogEntry {
    pub id: String,
    pub timestamp: DateTime<Utc>,
    pub operator_pair: DualOperatorPair,
    pub dual_evaluation: DualEvaluation,
    pub divergence: DivergenceMetrics,
    pub drift_result: DriftGateResult,
    pub config_used: DualConfig,
}

/// Blended evaluation result (parameterized stance)
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BlendedEvaluation {
    pub blended_contraction: f64,
    pub blended_resonance: f64,
    pub blend_factor: f64,
    pub stance: BlendStance,
}

/// Stance interpretation
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "snake_case")]
pub enum BlendStance {
    FullyPessimistic,  // c = 1.0
    FullyOptimistic,   // c = 0.0
    Balanced,          // c = 0.5
    Custom(f64),
}