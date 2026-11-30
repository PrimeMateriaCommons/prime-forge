//! Phase 5 Audit — PMC|Ξ Generator Equivalence & Attestation.
//!
//! Phase 5 audits PMC|Ξ (the generated build/synthesis layer, corresponding to
//! PrismPM/PMC v2) — not a checker, but the thing that writes checkers.
//!
//! Implements AC5.0–AC5.7 from the Phase 5 specification:
//! - AC5.0: Scope declaration (what PMC|Ξ contains/excludes, generated vs hand-written)
//! - AC5.1: Build and external Gate 3 audit
//! - AC5.2: Cone preservation with generator traceability
//! - AC5.3: Behavioral differential on a fixed corpus
//! - AC5.4: Generator negative controls
//! - AC5.5: Attestation package generation
//! - AC5.6: Idempotence precheck
//! - AC5.7: No auditor capture

pub mod ac50_scope;
pub mod ac51_external_audit;
pub mod ac52_cone_preservation;
pub mod ac53_behavioral_differential;
pub mod ac54_negative_controls;
pub mod ac55_attestation;
pub mod ac56_idempotence;
pub mod ac57_auditor_capture;

// Re-export key types
pub use ac50_scope::{
    ComponentOrigin, ScopeDeclaration,
};
pub use ac51_external_audit::ExternalAuditResult;
pub use ac52_cone_preservation::{
    ConePreservationResult, TheoremConeResult, TraceabilitySource,
};
pub use ac53_behavioral_differential::{
    BehaviorClass, BehavioralDifferential, CorpusEntry,
};
pub use ac54_negative_controls::{
    NegativeControl, NegativeControlResult, NegativeControlVerdict,
};
pub use ac55_attestation::{
    AttestationPackage, CoverageDeclaration, ToolchainPin,
};
pub use ac56_idempotence::IdempotencePrecheck;
pub use ac57_auditor_capture::AuditorCaptureCheck;

// Complete Phase 5 result
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Phase5Result {
    pub scope: ScopeDeclaration,
    pub external_audit: ExternalAuditResult,
    pub cone_preservation: ConePreservationResult,
    pub behavioral_differential: BehavioralDifferential,
    pub negative_controls: NegativeControlResult,
    pub attestation: AttestationPackage,
    pub idempotence: IdempotencePrecheck,
    pub auditor_capture: AuditorCaptureCheck,
    pub all_passed: bool,
    pub findings: Vec<String>,
}

use serde::{Deserialize, Serialize};

impl Phase5Result {
    pub fn new() -> Self {
        Self {
            scope: ScopeDeclaration::default(),
            external_audit: ExternalAuditResult::default(),
            cone_preservation: ConePreservationResult::default(),
            behavioral_differential: BehavioralDifferential::default(),
            negative_controls: NegativeControlResult::default(),
            attestation: AttestationPackage::default(),
            idempotence: IdempotencePrecheck::default(),
            auditor_capture: AuditorCaptureCheck::default(),
            all_passed: false,
            findings: Vec::new(),
        }
    }
}
