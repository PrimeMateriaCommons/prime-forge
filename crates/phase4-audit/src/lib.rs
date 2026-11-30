//! Phase 4 Audit — LexLean v2 Generation & Preservation.
//!
//! Implements AC4.0–AC4.8 from the Phase 4 specification:
//! - AC4.0: Component matrix, fraction map, status declaration, provenance, license inheritance
//! - AC4.1: LexLean v2 builds and passes wrapper's audit
//! - AC4.2: Cone preservation per theorem (correspondence map)
//! - AC4.3: Behavior preservation at three levels (source, verdict, attestation)
//! - AC4.4: Idempotence (single-step)
//! - AC4.5: Trust-chain declaration
//! - AC4.6: Diverse double-compilation
//! - AC4.7: Expressiveness test
//! - AC4.8: Preservation package generation + handoff to Phase 5

pub mod behavior_preservation;
pub mod component_matrix;
pub mod cone_preservation;
pub mod diverse_compilation;
pub mod expressiveness;
pub mod idempotence;
pub mod preservation_package;
pub mod trust_chain;

// Re-export key types
pub use component_matrix::{
    Component, ComponentMatrix, ComponentStatus, FractionEntry, FractionMap,
    LicenseDeclaration, StatusDeclaration,
};
pub use cone_preservation::{CorrespondenceEntry, CorrespondenceMap, CorrespondenceStatus};
pub use preservation_package::PreservationPackage;
pub use trust_chain::{TrustChainDeclaration, default_trust_chain_declaration, validate_trust_chain};
