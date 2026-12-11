//! Divergence metrics computation

use crate::types::*;
use pm_core::invariants::Evaluation;

/// Computes divergence between forward and inverted evaluations
pub fn compute_divergence(forward: &Evaluation, inverted: &Evaluation) -> DivergenceMetrics {
    // Extract metrics
    let fwd_metrics = &forward.metrics;
    let inv_metrics = &inverted.metrics;
    
    // Contraction divergence: |c_forward - c_inverted|
    let contraction_divergence = match (fwd_metrics, inv_metrics) {
        (Some(fm), Some(im)) => {
            let fwd_c = fm.c.to_decimal_string(6).0.parse::<f64>().unwrap_or(0.0);
            let inv_c = im.c.to_decimal_string(6).0.parse::<f64>().unwrap_or(0.0);
            (fwd_c - inv_c).abs()
        }
        _ => 1.0, // Max divergence if one side failed
    };
    
    // Resonance divergence: |R_sc^3_forward - R_sc^3_inverted|
    let resonance_divergence = match (fwd_metrics, inv_metrics) {
        (Some(fm), Some(im)) => {
            let fwd_rsc = fm.rsc_cube.to_decimal_string(6).0.parse::<f64>().unwrap_or(0.0);
            let inv_rsc = im.rsc_cube.to_decimal_string(6).0.parse::<f64>().unwrap_or(0.0);
            (fwd_rsc - inv_rsc).abs()
        }
        _ => 1.0,
    };
    
    // Multiplicity divergence
    let multiplicity_divergence = match (fwd_metrics, inv_metrics) {
        (Some(fm), Some(im)) => {
            let fwd_m = fm.multiplicity.to_decimal_string(0).0.parse::<f64>().unwrap_or(0.0);
            let inv_m = im.multiplicity.to_decimal_string(0).0.parse::<f64>().unwrap_or(0.0);
            (fwd_m - inv_m).abs()
        }
        _ => 0.0,
    };
    
    // Depth divergence
    let depth_divergence = match (fwd_metrics, inv_metrics) {
        // `unsigned_abs` rather than `.abs() as usize`: the cast of a negative
        // `abs()` to `usize` is a wrapping reinterpretation, so a negative
        // difference would become an enormous positive depth rather than its
        // magnitude.
        (Some(fm), Some(im)) => (fm.depth as isize - im.depth as isize).unsigned_abs(),
        _ => 0,
    };
    
    // Overall divergence score (weighted combination)
    let overall_divergence_score = 
        0.5 * contraction_divergence +
        0.3 * resonance_divergence +
        0.1 * multiplicity_divergence +
        0.1 * (depth_divergence as f64 * 0.01);
    
    DivergenceMetrics {
        contraction_divergence,
        resonance_divergence,
        multiplicity_divergence,
        depth_divergence,
        overall_divergence_score,
    }
}

/// Computes normalized divergence score (0.0 to 1.0)
pub fn normalized_divergence(divergence: &DivergenceMetrics) -> f64 {
    // Normalize assuming max expected values
    let max_contraction = 1.0;
    let max_resonance = 10.0; // R_sc can be larger
    let max_multiplicity = 1000.0;
    let max_depth = 50;
    
    let norm_contraction = (divergence.contraction_divergence / max_contraction).min(1.0);
    let norm_resonance = (divergence.resonance_divergence / max_resonance).min(1.0);
    let norm_multiplicity = (divergence.multiplicity_divergence / max_multiplicity).min(1.0);
    let norm_depth = (divergence.depth_divergence as f64 / max_depth as f64).min(1.0);
    
    0.4 * norm_contraction + 0.3 * norm_resonance + 0.2 * norm_multiplicity + 0.1 * norm_depth
}

/// Checks if divergence exceeds threshold
pub fn is_divergent(divergence: &DivergenceMetrics, threshold: f64) -> bool {
    divergence.overall_divergence_score > threshold
}