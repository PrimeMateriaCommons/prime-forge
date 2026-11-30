//! Gate 3 Scanner — manifest-aware audit wrapper for LexLean/PrismPM.
//!
//! The scanner reads LexLean's `process.json` audit output and applies the
//! §4/§4b policy manifest to produce an independent verdict:
//! `certified` / `gate3_partial` / `rejected` / `unknown_escalated`.
//!
//! This is Phase 3a of the PRIME architecture: the executor that makes the
//! manifest enforceable without modifying LexLean itself.

pub mod audit;
pub mod phase2;
pub mod verdict;

pub use audit::{
    load_process_audit, extract_cone, is_forbidden, parse_process_audit, scan_module, AxiomCone,
    ProcessAudit,
};
pub use phase2::{
    run_phase2_audit, AuditScope, CorrespondenceMap, ControlSuiteResults, ExpansionReport,
    FaithfulnessReport, PreservationPackage, ScopeRecord,
};
pub use verdict::{
    ExtensionClassification, ForbiddenSet, LexLeanVerdict, PolicyManifest, PolicyRegime,
    ScanResult, ScannerVerdict,
};
