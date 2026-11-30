//! Phase 6 — Fixed Point / Convergence verdict engine.
//!
//! The engine judges; the driver produces; the package is the boundary.
//! AC6.0–AC6.10 are implemented as independent falsifiers over a versioned,
//! content-addressed package. No regeneration happens in this crate's judge.

pub mod ac60_scope;
pub mod checks;
pub mod ac61_iteration;
pub mod ac62_comparison;
pub mod ac63_cross_tool;
pub mod ac64_convergence;
pub mod ac65_manifest;
pub mod ac66_thompson;
pub mod ac67_host;
pub mod ac68_attestation;
pub mod ac69_termination;
pub mod abstraction;
pub mod differential;
pub mod package;
pub mod producer;
pub mod verdict;

pub mod tests_support;

#[cfg(kani)]
pub mod proofs;

pub use abstraction::{abstract_package, kind_from_code, verdict_from_digits, Abstracted};
pub use package::{Finding, Phase6Package, PACKAGE_FORMAT};
pub use producer::{ExternalObservationProducer, PackageProducer, RegenerationObservation};
pub use verdict::{evaluate, ClaimAssessment, Verdict, VerdictKind, VerifyConfig};

/// Build the aggregate result for a package under a verifier configuration.
pub fn verify(package: &Phase6Package, config: &VerifyConfig) -> Verdict {
    verdict::evaluate(package, config)
}
pub mod ddc;
