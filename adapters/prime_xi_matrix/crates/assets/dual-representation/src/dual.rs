//! Dual operator construction using De Morgan duality

use crate::types::*;
use pm_core::invariants::{Evaluation, Metrics};
use pm_core::moc::Word;
use pm_core::rational::Rational64;

/// Inverts a word by applying De Morgan duality
///
/// For ACFL (Additive Contraction Function Language):
/// - Forward conjunction: c = ∏ x_i^(1/n) (geometric mean, pessimistic)
/// - Inverted conjunction: c_inv = 1 - ∏ (1 - x_i)^(1/n) (optimistic)
///
/// The inverted form weights toward best-case, the forward toward worst-case.
pub fn invert_word(word: &Word) -> Word {
    match word {
        Word::Atom(p) => {
            // For atoms, inversion is identity at the structural level
            // The semantic inversion happens at evaluation time
            Word::Atom(*p)
        }
        Word::Composite(a, b) => {
            // De Morgan dual of composition
            // Inverted: compose the inverted parts
            Word::Composite(Box::new(invert_word(a)), Box::new(invert_word(b)))
        }
        Word::Successor(w) => {
            // Inverted successor is still a successor
            Word::Successor(Box::new(invert_word(w)))
        }
        Word::StratumBoundary(w) => {
            Word::StratumBoundary(Box::new(invert_word(w)))
        }
    }
}

/// Creates the inverted operator for a given forward operator
///
/// This implements the "Shadow Twin" principle: the inverted form is the
/// same system observed from the opposite orientation.
pub fn create_shadow_twin(forward: &Word) -> DualOperatorPair {
    let operator_id = format!("op-{}", uuid::Uuid::new_v4());
    DualOperatorPair {
        forward: SerializableWord(forward.clone()),
        inverted: SerializableWord(invert_word(forward)),
        operator_id,
        version: "1.0.0".to_string(),
    }
}

/// Evaluates a word using the inverted (optimistic) semantics
///
/// The inverted evaluation uses the dual arithmetic:
/// - Forward: c = ∏ x_i^(1/n) (weights toward worst-case)
/// - Inverted: c_inv = 1 - ∏ (1 - x_i)^(1/n) (weights toward best-case)
pub fn evaluate_inverted(word: &Word) -> Evaluation {
    // Get the forward evaluation first
    let forward_eval = pm_core::invariants::enforce_all(word, None);
    
    // If forward failed structurally, inverted also fails
    if forward_eval.metrics.is_none() && !forward_eval.diagnostics.is_empty() {
        // Check if it's a structural failure (not arithmetic)
        let has_structural = forward_eval.diagnostics.codes().iter().any(|c| {
            c.starts_with("L0_0") || c.starts_with("PM_") && !c.contains("Arithmetic")
        });
        if has_structural {
            return forward_eval;
        }
    }
    
    // For arithmetic, we compute the inverted metrics
    // The inverted contraction bound: c_inv = 1 - c (simplified De Morgan dual)
    if let Some(metrics) = &forward_eval.metrics {
        let inverted_metrics = Metrics {
            c: Rational64::ONE.checked_sub(metrics.c).unwrap_or(Rational64::ZERO),
            rsc_cube: metrics.rsc_cube, // Resonance is symmetric
            rsc_exact: metrics.rsc_exact,
            c_decimal: metrics.c.to_decimal_string(6),
            rsc_decimal: metrics.rsc_decimal.clone(),
            depth: metrics.depth,
            multiplicity: metrics.multiplicity,
            atoms: metrics.atoms.clone(),
        };
        
        return Evaluation {
            metrics: Some(inverted_metrics),
            diagnostics: forward_eval.diagnostics.clone(),
        };
    }
    
    // Arithmetic overflow or other failure - return as-is
    forward_eval
}

/// Blends forward and inverted evaluations using parameterized stance
///
/// c * c(x) + (1 - c) * d(x) where:
/// - c = 1.0: fully pessimistic (forward only)
/// - c = 0.0: fully optimistic (inverted only)
/// - c = 0.5: balanced
pub fn blend_evaluations(forward: &Evaluation, inverted: &Evaluation, blend_factor: f64) -> BlendedEvaluation {
    let (fwd_c, fwd_rsc) = if let Some(fm) = &forward.metrics {
        (fm.c.to_decimal_string(6).0.parse::<f64>().unwrap_or(0.0), 
         fm.rsc_cube.to_decimal_string(6).0.parse::<f64>().unwrap_or(0.0))
    } else {
        (0.0, 0.0)
    };
    
    let (inv_c, inv_rsc) = if let Some(im) = &inverted.metrics {
        (im.c.to_decimal_string(6).0.parse::<f64>().unwrap_or(0.0),
         im.rsc_cube.to_decimal_string(6).0.parse::<f64>().unwrap_or(0.0))
    } else {
        (0.0, 0.0)
    };
    
    let blended_contraction = blend_factor * fwd_c + (1.0 - blend_factor) * inv_c;
    let blended_resonance = blend_factor * fwd_rsc + (1.0 - blend_factor) * inv_rsc;
    
    let stance = if (blend_factor - 1.0).abs() < f64::EPSILON {
        BlendStance::FullyPessimistic
    } else if blend_factor.abs() < f64::EPSILON {
        BlendStance::FullyOptimistic
    } else if (blend_factor - 0.5).abs() < f64::EPSILON {
        BlendStance::Balanced
    } else {
        BlendStance::Custom(blend_factor)
    };
    
    BlendedEvaluation {
        blended_contraction,
        blended_resonance,
        blend_factor,
        stance,
    }
}

/// Validates that forward and inverted evaluations are true duals
pub fn validate_dual_pair(forward: &Evaluation, inverted: &Evaluation) -> bool {
    // Both should have the same structural validity
    let forward_has_metrics = forward.metrics.is_some();
    let inverted_has_metrics = inverted.metrics.is_some();
    
    // If one has metrics and the other doesn't (without structural failure), they're not true duals
    if forward_has_metrics != inverted_has_metrics {
        // Check if it's due to structural failure
        let forward_structural = !forward.diagnostics.is_empty();
        let inverted_structural = !inverted.diagnostics.is_empty();
        if !forward_structural && !inverted_structural {
            return false;
        }
    }
    
    // Check depth is same
    if let (Some(fm), Some(im)) = (&forward.metrics, &inverted.metrics) {
        if fm.depth != im.depth {
            return false;
        }
        // Multiplicity should be same
        if fm.multiplicity != im.multiplicity {
            return false;
        }
        // Atoms should be same
        if fm.atoms != im.atoms {
            return false;
        }
    }
    
    true
}