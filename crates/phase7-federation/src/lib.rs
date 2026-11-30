//! Phase 7 Federation Boundary — pure audit judge.
//!
//! `evaluate(&package, &config)` is the only verdict function. It reads a
//! content-addressed package and a verifier configuration; it never regenerates
//! a chain, reads the filesystem, reads the environment, opens a network
//! connection or reads a clock. The producer adapter in `producer` has no
//! `verify()` method, not even a convenience one.
//!
//! The concrete Rust judge is authoritative for real packages. The finite
//! projection in `abstraction` is proved in the companion Prism app and tied to
//! this judge by the deterministic replay emitted by `differential`.

pub mod abstraction;
pub mod ac7;
pub mod checks;
pub mod differential;
pub mod fixtures;
pub mod governance;
pub mod package;
pub mod producer;
pub mod verdict;

#[cfg(kani)]
pub mod proofs;

pub use abstraction::{abstract_package, kind_from_code, verdict_from_digits, Abstracted, DIGITS};
pub use package::{
    Finding, FederationPackage, LicenseDeclaration, LicenseRecord, PACKAGE_FORMAT,
    RelicensingStatus,
};
pub use producer::{
    EvidenceStatuses, ExternalObservationProducer, FederationObservation, PackageProducer,
    ProducerError,
};
pub use verdict::{evaluate, ClaimAssessment, Verdict, VerdictKind, VerifyConfig};
