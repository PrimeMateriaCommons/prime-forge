//! Drift gate implementation using shadow twin validation

use crate::divergence::{compute_divergence, is_divergent};
use crate::dual::{evaluate_inverted, validate_dual_pair};
use crate::types::*;
use pm_core::moc::Word;
use serde::{Deserialize, Serialize};

/// Runs the drift gate: evaluates both forward and inverted, computes divergence
pub fn run_drift_gate(word: &Word, config: &DualConfig) -> DriftGateResult {
    // Forward evaluation
    let forward = pm_core::invariants::enforce_all(word, None);
    
    // Inverted evaluation
    let inverted = evaluate_inverted(word);
    
    // Check if both passed (no diagnostics = passed all gates)
    let forward_passed = forward.diagnostics.is_empty() && forward.metrics.is_some();
    let inverted_passed = inverted.diagnostics.is_empty() && inverted.metrics.is_some();
    
    // Validate they're true duals
    let duals_valid = validate_dual_pair(&forward, &inverted);
    
    // Compute divergence
    let divergence = compute_divergence(&forward, &inverted);
    
    // Check threshold
    let threshold_breached = is_divergent(&divergence, config.divergence_threshold);
    
    // Determine verdict
    let verdict = if !duals_valid {
        DriftVerdict::ArithmeticRefusal
    } else if forward_passed && inverted_passed {
        if threshold_breached {
            DriftVerdict::Divergent
        } else {
            DriftVerdict::Consensus
        }
    } else if !forward_passed && !inverted_passed {
        // Both failed - could be masked danger if they failed differently
        if threshold_breached {
            DriftVerdict::MaskedDanger
        } else {
            DriftVerdict::Divergent
        }
    } else {
        // One passed, one failed - asymmetric failure
        DriftVerdict::MaskedDanger
    };
    
    let details = format!(
        "Forward: {} | Inverted: {} | Duals valid: {} | Contraction div: {:.6} | Resonance div: {:.6} | Overall: {:.6} | Threshold: {:.6}",
        if forward_passed { "PASS" } else { "FAIL" },
        if inverted_passed { "PASS" } else { "FAIL" },
        duals_valid,
        divergence.contraction_divergence,
        divergence.resonance_divergence,
        divergence.overall_divergence_score,
        config.divergence_threshold
    );
    
    DriftGateResult {
        verdict,
        divergence,
        forward_passed,
        inverted_passed,
        threshold_breached,
        details,
    }
}

/// Runs blended evaluation with parameterized stance
pub fn run_blended_evaluation(word: &Word, config: &DualConfig) -> BlendedEvaluation {
    let forward = pm_core::invariants::enforce_all(word, None);
    let inverted = evaluate_inverted(word);
    
    crate::dual::blend_evaluations(&forward, &inverted, config.blend_factor)
}

/// Batch drift gate for multiple operator words
pub fn run_batch_drift_gate(words: &[Word], config: &DualConfig) -> Vec<DriftGateResult> {
    words.iter().map(|w| run_drift_gate(w, config)).collect()
}

/// Summary statistics for batch drift evaluation
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BatchDriftSummary {
    pub total: usize,
    pub consensus: usize,
    pub divergent: usize,
    pub masked_danger: usize,
    pub arithmetic_refusal: usize,
    pub avg_divergence: f64,
    pub max_divergence: f64,
}

impl BatchDriftSummary {
    pub fn from_results(results: &[DriftGateResult]) -> Self {
        let total = results.len();
        let consensus = results.iter().filter(|r| r.verdict == DriftVerdict::Consensus).count();
        let divergent = results.iter().filter(|r| r.verdict == DriftVerdict::Divergent).count();
        let masked_danger = results.iter().filter(|r| r.verdict == DriftVerdict::MaskedDanger).count();
        let arithmetic_refusal = results.iter().filter(|r| r.verdict == DriftVerdict::ArithmeticRefusal).count();
        
        let avg_divergence = if total > 0 {
            results.iter().map(|r| r.divergence.overall_divergence_score).sum::<f64>() / total as f64
        } else { 0.0 };
        
        let max_divergence = results.iter()
            .map(|r| r.divergence.overall_divergence_score)
            .fold(0.0, f64::max);
        
        Self {
            total,
            consensus,
            divergent,
            masked_danger,
            arithmetic_refusal,
            avg_divergence,
            max_divergence,
        }
    }
}