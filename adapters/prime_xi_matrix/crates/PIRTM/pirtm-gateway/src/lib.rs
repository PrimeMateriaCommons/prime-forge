//! # PIRTM Gateway & Hybrid-Quantum Calculator Core (ADR-0201 to ADR-0205)
//!
//! Production-grade implementation of the Gateway Verification Boundary and Core Engine
//! specified under receipt `PRISMPM-PWEH-GATE-v1.0`.
//!
//! ## Subsystems
//!
//! 1. **Exact Rational Substrate** ([`exact_rational`]):
//!    Guarantees bit-exact floating-point independence across fp16, bf16, fp32, and fp64.
//! 2. **Lawfulness Tuple Schema & Models** ([`lawfulness_tuple`], [`schema_validator`]):
//!    Draft 2020-12 non-bypassable compilation gate validating certificates $C$, policy budgets $\eta$,
//!    and Banach contraction witnesses $q \le 1 - \varepsilon$.
//! 3. **Gateway Interlock** ([`interlock`]):
//!    Executable fail-closed gate mirroring the Lean 4 `Multiplicity.MOC.Core` kernel.
//! 4. **Genius v2 Refinement Engine** ([`genius_v2`]):
//!    Untrusted construction layer guiding user intent through the 6-step Genius loop
//!    and 5-step Phase Mirror diagnostic engine.
//! 5. **PWEH Runtime Sealer** ([`pweh_sealer`]):
//!    Goldilocks prime field commitments and tamper-evident execution trace sealing with `L0_HALT`.

#![forbid(unsafe_code)]

pub mod cnl_compiler;
pub mod csl_lattice;
pub mod exact_rational;
pub mod genius_v2;
pub mod interlock;
pub mod lawfulness_tuple;
pub mod opfs_vault;
pub mod poseidon2;
pub mod pweh_sealer;
pub mod quiver_cycle;
pub mod schema_validator;
pub mod shd_ccp;
pub mod threshold_pweh;
pub mod transpiler;

// Re-exports
pub use cnl_compiler::{
    compile_cnl, lookup_lexical_anchor, CNLError, CompiledCNLPlan, LEXICAL_ANCHORS, TARGET_NOUNS,
};
pub use csl_lattice::{
    is_fully_sovereign, CslClause, CslDerivationPath, CslDerivationStep, CslResidue,
    DivisorLattice24, CSL_UNITS_24, DIVISORS_24,
};
pub use exact_rational::{ExactRational, RationalError};
pub use genius_v2::{GeniusV2Workspace, PhaseMirrorDiagnostic, SymbolicMOCOp};
pub use interlock::{
    process_candidate_proposal, CandidateProposal, GatewayInterlock, ProposalResult, PwehLeaf,
    Salt128, VerificationVerdict,
};
pub use lawfulness_tuple::{
    ContractionWitness, LawfulnessCertificate, LawfulnessTuple, PolicyBudget, PolicyStatus,
    ProvenanceLineage, ValidityWindow,
};
pub use opfs_vault::{
    wasm_compile_cnl, wasm_vault_store_leaf, wasm_vault_verify, EncryptedEnvelope,
    OpfsVaultManager, OpfsVaultRecord, VaultError, VaultManifest,
};
pub use poseidon2::{
    format_commitment_hex, poseidon2_compress_7_to_4, poseidon2_permute,
    DOMAIN_TAG_PM_CRMF, POSEIDON2_ROUND_CONSTANTS,
};
pub use pweh_sealer::{ExecutionLatchState, GoldilocksField, PwehRuntimeSealer, PwehTraceAtom};
pub use quiver_cycle::{
    apply_cycle_attenuation, evaluate_tits_quadratic_form, propagate_cyclic_path_contractive,
    verify_quiver_kernel_invariants, ContractiveArrow, PathAlgebraError, QuiverGraph,
    RationalAttenuation, RepresentationType, DEFAULT_MAX_HOPS, GOLDEN_INVERSE_SQRT_PPM, SCALE,
};
pub use schema_validator::LawfulnessSchemaValidator;
pub use shd_ccp::{
    f16_to_f32, ShdCcpCubeView, ShdCcpError, ShdCcpSlab, BYTES_PER_SLAB, CANONICAL_SHA256,
    ELEMENTS_PER_SLAB, ROUTING_FEATURE_DIM, SLAB_HEIGHT, SLAB_WIDTH, TOTAL_BYTES, TOTAL_ELEMENTS,
    TOTAL_SLABS,
};
pub use threshold_pweh::{
    ParticipantShare, PartialSignature, ThresholdConfig, ThresholdSealer, ThresholdSignature,
};
pub use transpiler::{
    transpile_candidate_proposal, transpile_moc_to_photonic, transpile_moc_to_pulse,
    FockPhotonicTable, HardwareSubstrate, PhotonicElement, PhysicalChannel, PulseInstruction,
    PulseSchedule, PulseShape, TranspilationReceipt,
};

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_full_pipeline_from_genius_to_sealed_trace() {
        // Step 1: User prompt processed by Genius v2 workspace
        let mut ws = GeniusV2Workspace::new("Synthesize contractive state update on prime 3");
        ws.step1_shelf(3).unwrap();
        ws.step2_3_idea_and_work(
            3,
            vec![
                SymbolicMOCOp::PrimeFactor { prime: 3, exponent: 1 },
                SymbolicMOCOp::AceProjector { subspace: 1 },
            ],
        )
        .unwrap();
        ws.step4_check_plan(
            ExactRational::new(1, 10).unwrap(), // epsilon = 0.10
            ExactRational::new(1, 10).unwrap(), // budget = 0.10
        )
        .unwrap();

        let candidate = ws.candidate.clone().unwrap();
        let diagnostic = ws.execute_phase_mirror_loop(&candidate);
        let candidate_tuple = ws.step6_next_stabilize(&candidate, &diagnostic);

        // Step 2: Gateway verification interlock
        let interlock = GatewayInterlock::new();
        let verdict = interlock.verify_tuple(&candidate_tuple);
        assert!(verdict.is_accepted());

        // Step 3: PIRTM Goldilocks state transition and PWEH sealing
        let mut sealer = PwehRuntimeSealer::default();
        let atom = sealer
            .seal_transition(
                candidate_tuple.provenance_lineage.prime_channel_index,
                candidate_tuple.contraction_witness.q,
                verdict,
            )
            .unwrap();

        assert_eq!(atom.step, 1);
        assert_eq!(atom.prime_channel, 3);
        assert!(!atom.sealed_hash.is_empty());
        assert_eq!(sealer.latch_state(), ExecutionLatchState::Active);
    }
}
