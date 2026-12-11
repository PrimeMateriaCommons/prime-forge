//! FP Calibration Service
//!
//! Implements consent management, anonymization, and calibration aggregation
//! with k-anonymity enforcement as specified in ADR-PM-AGENT-009.

pub mod anonymizer;
pub mod calibration_store;
pub mod consent;
pub mod types;

pub use anonymizer::*;
pub use calibration_store::*;
pub use consent::*;
pub use types::*;