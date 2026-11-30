//! Phase 6: Layer 1 (Verified Feasibility) vs Layer 2 (Empirical Selector) Separation.
//!
//! Complies with ADR-0046 §4.
//!
//! ## Architectural Invariant
//! - **Layer 1 (Verified Feasibility Oracle):** Mathematical proofs of contractivity,
//!   stratum invariants, and resource bounds. Resides strictly inside the TCB.
//!   It never evaluates or depends on empirical heuristics or cost models.
//! - **Layer 2 (Empirical Selector & Heuristics):** Performance optimization, scheduling
//!   heuristics, and empirical cost predictors. Sits outside the proof core.
//!
//! Certificate schema records the Layer 2 cost model version for provenance,
//! but Layer 1 verification succeeds or fails independently of Layer 2 cost figures.

use serde::{Deserialize, Serialize};
use crate::ir::{Stratum, SCALE_GOLDILOCKS};
use crate::composition::ModuleSpectralDescriptor;

/// Layer 1: Mathematical Feasibility Oracle (Inside TCB).
pub struct FeasibilityOracle;

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct FeasibilityVerdict {
    pub contractive: bool,
    pub stratum_admissible: bool,
    pub memory_bounds_valid: bool,
    pub feasible: bool,
    pub proof_obligations_discharged: Vec<String>,
}

impl FeasibilityOracle {
    /// Pure mathematical check of module contractivity and stratum admissibility.
    /// Does NOT take or inspect any empirical cost or scheduling metrics.
    pub fn verify_feasibility(
        module: &ModuleSpectralDescriptor,
        stratum: Stratum,
        pages_requested: u32,
    ) -> FeasibilityVerdict {
        let contractive = module.is_sentinel_contractive();
        let stratum_admissible = match stratum {
            Stratum::Prime => contractive,
            Stratum::Ward => true, // governed at runtime
            Stratum::Bot => true,  // governed by budget
        };
        let memory_bounds_valid = pages_requested <= 256; // max 16 MiB bounded memory

        let feasible = contractive && stratum_admissible && memory_bounds_valid;

        let mut obligations = Vec::new();
        if contractive {
            obligations.push(format!("contractivity_spectral_bound:{}<{}", module.spectral_radius_raw, SCALE_GOLDILOCKS));
        }
        if memory_bounds_valid {
            obligations.push(format!("linear_memory_bound:{}<=256", pages_requested));
        }

        FeasibilityVerdict {
            contractive,
            stratum_admissible,
            memory_bounds_valid,
            feasible,
            proof_obligations_discharged: obligations,
        }
    }
}

/// Layer 2: Empirical Cost Model & Scheduler (Outside TCB).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct CostModelV1 {
    pub model_version: String,
    pub cycle_cost_per_instruction: u64,
    pub cache_miss_penalty_cycles: u64,
    pub host_bridge_latency_micros: u64,
}

impl Default for CostModelV1 {
    fn default() -> Self {
        Self {
            model_version: "cost-model-v1.2.0-empirical".to_string(),
            cycle_cost_per_instruction: 1,
            cache_miss_penalty_cycles: 42,
            host_bridge_latency_micros: 250,
        }
    }
}

/// Layer 2 Selector ranking candidate execution plans based on empirical cost.
pub struct EmpiricalSelector;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SelectedExecutionPlan {
    pub candidate_id: String,
    pub estimated_cycles: u64,
    pub cost_model_version: String,
}

impl EmpiricalSelector {
    /// Select the best candidate based on Layer 2 heuristics.
    /// MUST ONLY receive candidates already certified by Layer 1 FeasibilityOracle.
    pub fn select_best_candidate(
        candidates: &[(&str, u64)], // (id, instruction_count)
        cost_model: &CostModelV1,
    ) -> Option<SelectedExecutionPlan> {
        if candidates.is_empty() {
            return None;
        }

        let mut best: Option<SelectedExecutionPlan> = None;
        for &(id, insns) in candidates {
            let estimated = insns * cost_model.cycle_cost_per_instruction;
            if let Some(ref current) = best {
                if estimated < current.estimated_cycles {
                    best = Some(SelectedExecutionPlan {
                        candidate_id: id.to_string(),
                        estimated_cycles: estimated,
                        cost_model_version: cost_model.model_version.clone(),
                    });
                }
            } else {
                best = Some(SelectedExecutionPlan {
                    candidate_id: id.to_string(),
                    estimated_cycles: estimated,
                    cost_model_version: cost_model.model_version.clone(),
                });
            }
        }
        best
    }
}
