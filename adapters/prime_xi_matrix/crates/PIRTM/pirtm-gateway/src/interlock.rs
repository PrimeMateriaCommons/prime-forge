//! Non-bypassable compilation gateway interlock.
//!
//! Enforces exact rational Banach contractivity $q \le 1 - \varepsilon$, policy non-commutation
//! budget constraints, Cognitive Sovereignty Logic (CSL) modulo-24 prime channel verification,
//! and fail-closed rejection semantics matching Lean 4 `Multiplicity.MOC.Core` and `Multiplicity.MOC.GeniusWrapper`.

use crate::exact_rational::ExactRational;
use crate::lawfulness_tuple::{LawfulnessTuple, PolicyStatus};
use crate::schema_validator::LawfulnessSchemaValidator;
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};

/// Verification verdict emitted by the Gateway Interlock.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(tag = "verdict", content = "details")]
pub enum VerificationVerdict {
    /// State transition satisfies all lawfulness, contractivity, and budget criteria.
    Accept {
        /// Pinned receipt ID.
        receipt_id: String,
        /// Witness contraction ratio.
        q: ExactRational,
        /// Certified margin.
        epsilon: ExactRational,
    },
    /// Rejection due to violation of Banach contractivity ($q > 1 - \varepsilon$ or non-positive margin).
    RejectNonContractive {
        /// Rationale for rejection.
        reason: String,
        /// Attempted contraction ratio.
        q: ExactRational,
        /// Required upper bound ($1 - \varepsilon$).
        bound: ExactRational,
    },
    /// Rejection due to measured non-commutation exceeding policy budget $\eta$.
    RejectBudgetExceeded {
        /// Rationale for rejection.
        reason: String,
        /// Measured non-commutation norm.
        measured: ExactRational,
        /// Allowed budget.
        budget: ExactRational,
    },
    /// Rejection due to invalid witness structure (e.g. non-positive $\varepsilon$).
    RejectInvalidWitness {
        /// Specific reason witness was rejected.
        reason: String,
    },
    /// Rejection due to JSON Schema non-conformance.
    RejectSchemaViolation {
        /// Detailed list of schema errors.
        errors: Vec<String>,
    },
    /// Rejection due to invalid provenance, missing invariants, or QLM prime filter failure.
    RejectInvalidProvenance {
        /// Reason provenance was deemed invalid.
        reason: String,
    },
}

impl VerificationVerdict {
    /// Returns true if the verdict is [`VerificationVerdict::Accept`].
    pub fn is_accepted(&self) -> bool {
        matches!(self, VerificationVerdict::Accept { .. })
    }
}

/// Compilation Gateway Interlock.
pub struct GatewayInterlock {
    validator: LawfulnessSchemaValidator,
}

impl Default for GatewayInterlock {
    fn default() -> Self {
        Self::new()
    }
}

impl GatewayInterlock {
    /// Creates a new `GatewayInterlock`.
    pub fn new() -> Self {
        Self {
            validator: LawfulnessSchemaValidator::default(),
        }
    }

    /// Verifies a raw JSON payload string through schema validation, contractivity checks,
    /// and policy budget audits.
    pub fn verify_raw_json(&self, json_str: &str) -> VerificationVerdict {
        let value = match self.validator.validate_json_str(json_str) {
            Ok(v) => v,
            Err(e) => return VerificationVerdict::RejectSchemaViolation { errors: e.errors },
        };

        let tuple: LawfulnessTuple = match serde_json::from_value(value) {
            Ok(t) => t,
            Err(e) => {
                return VerificationVerdict::RejectSchemaViolation {
                    errors: vec![format!("Failed to deserialize tuple: {e}")],
                }
            }
        };

        self.verify_tuple(&tuple)
    }

    /// Verifies a strongly-typed [`LawfulnessTuple`].
    pub fn verify_tuple(&self, tuple: &LawfulnessTuple) -> VerificationVerdict {
        // 1. Audit mandatory invariants
        let invariants = &tuple.lawfulness_certificate.declared_invariants;
        for required in &["L0_CONTRACTIVITY", "CSL_COMMUTATION", "PRIME_IDENTITY_UNIQUENESS"] {
            if !invariants.iter().any(|i| i == *required) {
                return VerificationVerdict::RejectInvalidProvenance {
                    reason: format!("Missing mandatory invariant: {required}"),
                };
            }
        }

        // 2. Audit prime channel index and QLM modulo-24 filter
        let p = tuple.provenance_lineage.prime_channel_index;
        if p < 2 {
            return VerificationVerdict::RejectInvalidProvenance {
                reason: format!("Prime channel index must be >= 2, got {p}"),
            };
        }
        if p >= 5 && !pirtm_lawfulness::qlm_filter(p) {
            return VerificationVerdict::RejectInvalidProvenance {
                reason: format!("Prime channel index {p} failed QLM mod-24 prime lattice filter"),
            };
        }

        // 3. Audit stability margin epsilon > 0
        let eps = tuple.contraction_witness.epsilon;
        if !eps.is_positive() {
            return VerificationVerdict::RejectInvalidWitness {
                reason: format!("Stability margin epsilon must be strictly positive, got {eps}"),
            };
        }

        // 4. Evaluate Banach contractivity bound q <= 1 - epsilon
        let one = ExactRational::one();
        let bound = match one.checked_sub(&eps) {
            Ok(b) => b,
            Err(e) => {
                return VerificationVerdict::RejectInvalidWitness {
                    reason: format!("Failed to compute contractivity bound (1 - eps): {e}"),
                }
            }
        };

        let q = tuple.contraction_witness.q;
        if q > bound {
            return VerificationVerdict::RejectNonContractive {
                reason: format!("Contraction ratio q ({q}) exceeds upper bound 1 - epsilon ({bound})"),
                q,
                bound,
            };
        }

        if !tuple.contraction_witness.is_contractive {
            return VerificationVerdict::RejectInvalidWitness {
                reason: "Contraction witness explicitly asserted is_contractive = false".to_string(),
            };
        }

        // 5. Evaluate policy non-commutation budget ||Xi(P(u)) - P(Xi u)|| <= eta
        let measured = tuple.policy_budget.measured;
        let budget = tuple.policy_budget.budget;
        if measured > budget {
            return VerificationVerdict::RejectBudgetExceeded {
                reason: format!("Measured non-commutation {measured} exceeds authorized budget {budget}"),
                measured,
                budget,
            };
        }

        if tuple.policy_budget.status == PolicyStatus::BudgetExceededReject {
            return VerificationVerdict::RejectBudgetExceeded {
                reason: "Policy budget status explicitly flagged as BUDGET_EXCEEDED_REJECT".to_string(),
                measured,
                budget,
            };
        }

        VerificationVerdict::Accept {
            receipt_id: tuple.receipt_id.clone(),
            q,
            epsilon: eps,
        }
    }
}

// =========================================================================
// Genius v2 Candidate Proposal & 128-bit Salted PWEH Leaf Logging Interlock
// =========================================================================

/// Candidate proposal synthesized by the Genius v2 layer.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct CandidateProposal {
    /// Human-readable or symbolic AST description.
    pub term_description: String,
    /// Depth of the operator syntax tree.
    pub term_depth: usize,
    /// Prime harmonic channel index $p \ge 2$.
    pub prime_channel: u64,
    /// Contraction ratio witness $q \in \mathbb{Q}$.
    pub q: ExactRational,
    /// Certified stability margin $\varepsilon \in \mathbb{Q}_{>0}$.
    pub eps: ExactRational,
    /// Measured policy non-commutation norm.
    pub measured: ExactRational,
    /// Authorized non-commutation budget $\eta$.
    pub budget: ExactRational,
}

/// 128-bit entropy salt tuple.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub struct Salt128 {
    pub hi: u64,
    pub lo: u64,
}

impl Salt128 {
    pub fn new(hi: u64, lo: u64) -> Self {
        Self { hi, lo }
    }
}

/// Verified PWEH linear trace atom leaf emitted upon acceptance.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct PwehLeaf {
    /// Monotonically increasing sequential step index.
    pub step: usize,
    /// 128-bit entropy salt.
    pub salt: Salt128,
    /// Depth of the committed operator syntax tree.
    pub term_depth: usize,
    /// Prime channel index.
    pub prime_channel: u64,
    /// Preceding state hash.
    pub prev_hash: String,
    /// Deterministic leaf digest.
    pub leaf_hash: String,
    /// Goldilocks field accumulator commitment ($C \in \mathbb{F}_{2^{64}-2^{32}+1}$).
    pub goldilocks_commitment: u64,
}

/// Outcome of candidate proposal evaluation through the verification interlock.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct ProposalResult {
    /// Verification verdict emitted by the interlock.
    pub verdict: VerificationVerdict,
    /// Emitted PWEH leaf if verdict was ACCEPT, or None on rejection.
    pub emitted_leaf: Option<PwehLeaf>,
    /// Total length of the trace after evaluation.
    pub trace_len: usize,
}

/// Non-bypassable compilation gate evaluating candidate proposals.
///
/// Implements the exact Lean 4 `Multiplicity.MOC.process_candidate_proposal` semantics:
/// - If all criteria hold: emits a 128-bit salted PWEH leaf, commits to trace, returns [`VerificationVerdict::Accept`].
/// - If any criterion fails: enforces fail-closed zero side-effect drop (trace unmodified, emitted leaf is None).
pub fn process_candidate_proposal(
    trace: &mut Vec<PwehLeaf>,
    proposal: &CandidateProposal,
    salt: Salt128,
    current_state_hash: &str,
) -> ProposalResult {
    // 1. Audit stability margin epsilon > 0
    if !proposal.eps.is_positive() {
        return ProposalResult {
            verdict: VerificationVerdict::RejectInvalidWitness {
                reason: format!("Stability margin epsilon must be strictly positive, got {}", proposal.eps),
            },
            emitted_leaf: None,
            trace_len: trace.len(),
        };
    }

    // 2. Audit prime channel index and QLM modulo-24 filter
    let p = proposal.prime_channel;
    if p < 2 {
        return ProposalResult {
            verdict: VerificationVerdict::RejectInvalidProvenance {
                reason: format!("Prime channel index must be >= 2, got {p}"),
            },
            emitted_leaf: None,
            trace_len: trace.len(),
        };
    }
    if p >= 5 && !pirtm_lawfulness::qlm_filter(p) {
        return ProposalResult {
            verdict: VerificationVerdict::RejectInvalidProvenance {
                reason: format!("Prime channel index {p} failed QLM mod-24 prime lattice filter"),
            },
            emitted_leaf: None,
            trace_len: trace.len(),
        };
    }

    // 3. Evaluate Banach contractivity bound q <= 1 - epsilon
    let one = ExactRational::one();
    let bound = match one.checked_sub(&proposal.eps) {
        Ok(b) => b,
        Err(e) => {
            return ProposalResult {
                verdict: VerificationVerdict::RejectInvalidWitness {
                    reason: format!("Failed to compute contractivity bound (1 - eps): {e}"),
                },
                emitted_leaf: None,
                trace_len: trace.len(),
            };
        }
    };

    if proposal.q > bound {
        return ProposalResult {
            verdict: VerificationVerdict::RejectNonContractive {
                reason: format!(
                    "Contraction ratio q ({}) exceeds upper bound 1 - epsilon ({})",
                    proposal.q, bound
                ),
                q: proposal.q,
                bound,
            },
            emitted_leaf: None,
            trace_len: trace.len(),
        };
    }

    // 4. Evaluate policy non-commutation budget ||Xi(P(u)) - P(Xi u)|| <= eta
    if proposal.measured > proposal.budget {
        return ProposalResult {
            verdict: VerificationVerdict::RejectBudgetExceeded {
                reason: format!(
                    "Measured non-commutation {} exceeds authorized budget {}",
                    proposal.measured, proposal.budget
                ),
                measured: proposal.measured,
                budget: proposal.budget,
            },
            emitted_leaf: None,
            trace_len: trace.len(),
        };
    }

    // 5. Verification ACCEPTED: construct 128-bit salted PWEH leaf and commit
    let step = trace.len() + 1;
    let mut hasher = Sha256::new();
    hasher.update(salt.hi.to_be_bytes());
    hasher.update(salt.lo.to_be_bytes());
    hasher.update((step as u64).to_be_bytes());
    hasher.update((proposal.term_depth as u64).to_be_bytes());
    hasher.update(proposal.prime_channel.to_be_bytes());
    hasher.update(current_state_hash.as_bytes());
    hasher.update(proposal.q.num().to_be_bytes());
    hasher.update(proposal.q.den().to_be_bytes());
    hasher.update(proposal.eps.num().to_be_bytes());
    hasher.update(proposal.eps.den().to_be_bytes());
    let leaf_hash = format!("{:x}", hasher.finalize());

    // Compute Goldilocks field commitment
    let f_salt = crate::pweh_sealer::GoldilocksField::new(salt.hi ^ salt.lo);
    let f_seven = crate::pweh_sealer::GoldilocksField::new(7);
    let f_p = crate::pweh_sealer::GoldilocksField::new(proposal.prime_channel);
    let q_scalar = proposal.q.num().unsigned_abs() as u64;
    let f_q = crate::pweh_sealer::GoldilocksField::new(q_scalar);

    let term1 = f_salt.mul(&f_seven);
    let term2 = f_p.add(&f_q);
    let commitment = term1.add(&term2).as_u64();

    let leaf = PwehLeaf {
        step,
        salt,
        term_depth: proposal.term_depth,
        prime_channel: proposal.prime_channel,
        prev_hash: current_state_hash.to_string(),
        leaf_hash,
        goldilocks_commitment: commitment,
    };

    trace.push(leaf.clone());

    ProposalResult {
        verdict: VerificationVerdict::Accept {
            receipt_id: "PRISMPM-PWEH-GATE-v1.0".to_string(),
            q: proposal.q,
            epsilon: proposal.eps,
        },
        emitted_leaf: Some(leaf),
        trace_len: trace.len(),
    }
}

#[cfg(test)]
pub(crate) mod tests {
    use super::*;
    use crate::lawfulness_tuple::{
        ContractionWitness, LawfulnessCertificate, PolicyBudget, PolicyStatus, ProvenanceLineage,
        ValidityWindow,
    };

    pub(crate) fn make_valid_test_tuple() -> LawfulnessTuple {
        LawfulnessTuple {
            receipt_id: "PRISMPM-PWEH-GATE-v1.0".to_string(),
            version: "1.0.0-pirtm".to_string(),
            lawfulness_certificate: LawfulnessCertificate {
                pweh_hash: "a1b2c3d4e5f60718293a4b5c6d7e8f90a1b2c3d4e5f60718293a4b5c6d7e8f90".to_string(),
                poseidon_hash: "b1b2c3d4e5f60718293a4b5c6d7e8f90a1b2c3d4e5f60718293a4b5c6d7e8f90".to_string(),
                sha256_hash: "c1b2c3d4e5f60718293a4b5c6d7e8f90a1b2c3d4e5f60718293a4b5c6d7e8f90".to_string(),
                validity_window: ValidityWindow {
                    nbf: "2026-10-25T00:00:00Z".to_string(),
                    exp: "2026-10-26T00:00:00Z".to_string(),
                },
                declared_invariants: vec![
                    "L0_CONTRACTIVITY".to_string(),
                    "CSL_COMMUTATION".to_string(),
                    "PRIME_IDENTITY_UNIQUENESS".to_string(),
                ],
            },
            policy_budget: PolicyBudget {
                budget: ExactRational::new(1, 10).unwrap(),
                measured: ExactRational::new(1, 20).unwrap(),
                status: PolicyStatus::BudgetedNonCommutation,
            },
            contraction_witness: ContractionWitness {
                q: ExactRational::new(3, 4).unwrap(), // 0.75
                epsilon: ExactRational::new(1, 10).unwrap(), // 0.10 -> bound = 0.90
                spectral_norm_bound: ExactRational::new(7, 10).unwrap(),
                lipschitz_constant: ExactRational::new(8, 10).unwrap(),
                is_contractive: true,
            },
            provenance_lineage: ProvenanceLineage {
                prime_channel_index: 3,
                parent_trace_hash: "d1b2c3d4e5f60718293a4b5c6d7e8f90a1b2c3d4e5f60718293a4b5c6d7e8f90".to_string(),
                l_trace_hash: "e1b2c3d4e5f60718293a4b5c6d7e8f90a1b2c3d4e5f60718293a4b5c6d7e8f90".to_string(),
                pweh_signature: "0x1234567890abcdef1234567890abcdef".to_string(),
            },
        }
    }

    #[test]
    fn test_valid_tuple_accepted() {
        let interlock = GatewayInterlock::new();
        let tuple = make_valid_test_tuple();
        let verdict = interlock.verify_tuple(&tuple);
        assert!(verdict.is_accepted());
    }

    #[test]
    fn test_non_contractive_rejected() {
        let interlock = GatewayInterlock::new();
        let mut tuple = make_valid_test_tuple();
        tuple.contraction_witness.q = ExactRational::new(95, 100).unwrap();
        let verdict = interlock.verify_tuple(&tuple);
        assert!(matches!(verdict, VerificationVerdict::RejectNonContractive { .. }));
    }

    #[test]
    fn test_budget_exceeded_rejected() {
        let interlock = GatewayInterlock::new();
        let mut tuple = make_valid_test_tuple();
        tuple.policy_budget.measured = ExactRational::new(2, 10).unwrap();
        let verdict = interlock.verify_tuple(&tuple);
        assert!(matches!(verdict, VerificationVerdict::RejectBudgetExceeded { .. }));
    }

    #[test]
    fn test_missing_invariant_rejected() {
        let interlock = GatewayInterlock::new();
        let mut tuple = make_valid_test_tuple();
        tuple.lawfulness_certificate.declared_invariants = vec![
            "CSL_COMMUTATION".to_string(),
            "PRIME_IDENTITY_UNIQUENESS".to_string(),
        ];
        let verdict = interlock.verify_tuple(&tuple);
        assert!(matches!(verdict, VerificationVerdict::RejectInvalidProvenance { .. }));
    }

    #[test]
    fn test_composite_prime_channel_rejected() {
        let interlock = GatewayInterlock::new();
        let mut tuple = make_valid_test_tuple();
        tuple.provenance_lineage.prime_channel_index = 9; // Composite >= 5, violates QLM
        let verdict = interlock.verify_tuple(&tuple);
        assert!(matches!(verdict, VerificationVerdict::RejectInvalidProvenance { .. }));
    }

    #[test]
    fn test_process_candidate_proposal_accept_path() {
        let mut trace = Vec::new();
        let proposal = CandidateProposal {
            term_description: "A_3^1 ∘ P_ACE".to_string(),
            term_depth: 2,
            prime_channel: 3,
            q: ExactRational::new(3, 4).unwrap(),       // 0.75 <= 1 - 0.10 = 0.90
            eps: ExactRational::new(1, 10).unwrap(),     // 0.10
            measured: ExactRational::new(1, 20).unwrap(),// 0.05 <= 0.10
            budget: ExactRational::new(1, 10).unwrap(),  // 0.10
        };
        let salt = Salt128::new(0x1234567890ABCDEF, 0xFEDCBA0987654321);
        let parent_hash = "genesis_hash_0000000000000000000000000000000000000000000000000000000000000000";

        let result = process_candidate_proposal(&mut trace, &proposal, salt, parent_hash);

        assert!(result.verdict.is_accepted());
        assert_eq!(result.trace_len, 1);
        assert_eq!(trace.len(), 1);

        let leaf = result.emitted_leaf.expect("Leaf must be emitted on ACCEPT");
        assert_eq!(leaf.step, 1);
        assert_eq!(leaf.salt, salt);
        assert_eq!(leaf.prime_channel, 3);
        assert_eq!(leaf.term_depth, 2);
        assert!(!leaf.leaf_hash.is_empty());
        assert_eq!(leaf.prev_hash, parent_hash);
    }

    #[test]
    fn test_process_candidate_proposal_reject_non_contractive_preserves_trace() {
        let mut trace = Vec::new();
        let proposal = CandidateProposal {
            term_description: "Non-contractive expansion".to_string(),
            term_depth: 3,
            prime_channel: 3,
            q: ExactRational::new(95, 100).unwrap(),     // 0.95 > 1 - 0.10 = 0.90
            eps: ExactRational::new(1, 10).unwrap(),     // 0.10
            measured: ExactRational::new(1, 20).unwrap(),
            budget: ExactRational::new(1, 10).unwrap(),
        };
        let salt = Salt128::new(0xAAAA, 0xBBBB);
        let parent_hash = "genesis_hash";

        let result = process_candidate_proposal(&mut trace, &proposal, salt, parent_hash);

        // Fail-closed invariants:
        assert!(matches!(result.verdict, VerificationVerdict::RejectNonContractive { .. }));
        assert!(result.emitted_leaf.is_none());
        assert_eq!(result.trace_len, 0);
        assert_eq!(trace.len(), 0); // Trace unmodified!
    }

    #[test]
    fn test_process_candidate_proposal_reject_budget_exceeded_preserves_trace() {
        let mut trace = Vec::new();
        let proposal = CandidateProposal {
            term_description: "Excessive non-commutation".to_string(),
            term_depth: 2,
            prime_channel: 3,
            q: ExactRational::new(1, 2).unwrap(),
            eps: ExactRational::new(1, 10).unwrap(),
            measured: ExactRational::new(25, 100).unwrap(), // 0.25 > 0.10
            budget: ExactRational::new(1, 10).unwrap(),
        };
        let salt = Salt128::new(0x1111, 0x2222);

        let result = process_candidate_proposal(&mut trace, &proposal, salt, "prev_hash");

        assert!(matches!(result.verdict, VerificationVerdict::RejectBudgetExceeded { .. }));
        assert!(result.emitted_leaf.is_none());
        assert_eq!(trace.len(), 0);
    }

    #[test]
    fn test_process_candidate_proposal_reject_invalid_witness_preserves_trace() {
        let mut trace = Vec::new();
        let proposal = CandidateProposal {
            term_description: "Zero margin witness".to_string(),
            term_depth: 1,
            prime_channel: 3,
            q: ExactRational::new(1, 2).unwrap(),
            eps: ExactRational::zero(), // eps = 0 is invalid
            measured: ExactRational::new(1, 20).unwrap(),
            budget: ExactRational::new(1, 10).unwrap(),
        };
        let salt = Salt128::new(0x3333, 0x4444);

        let result = process_candidate_proposal(&mut trace, &proposal, salt, "prev_hash");

        assert!(matches!(result.verdict, VerificationVerdict::RejectInvalidWitness { .. }));
        assert!(result.emitted_leaf.is_none());
        assert_eq!(trace.len(), 0);
    }

    #[test]
    fn test_process_candidate_proposal_reject_composite_prime_preserves_trace() {
        let mut trace = Vec::new();
        let proposal = CandidateProposal {
            term_description: "Composite channel 9".to_string(),
            term_depth: 1,
            prime_channel: 9, // Composite violates QLM
            q: ExactRational::new(1, 2).unwrap(),
            eps: ExactRational::new(1, 10).unwrap(),
            measured: ExactRational::new(1, 20).unwrap(),
            budget: ExactRational::new(1, 10).unwrap(),
        };
        let salt = Salt128::new(0x5555, 0x6666);

        let result = process_candidate_proposal(&mut trace, &proposal, salt, "prev_hash");

        assert!(matches!(result.verdict, VerificationVerdict::RejectInvalidProvenance { .. }));
        assert!(result.emitted_leaf.is_none());
        assert_eq!(trace.len(), 0);
    }
}
