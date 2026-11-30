//! Diverse Double-Compilation (DDC) verification engine for Gate G2.
//!
//! Evaluates the outputs of two disjoint compiler toolchains:
//! - Toolchain Alpha (Primary In-Tree): PRIME compiler pipeline
//! - Toolchain Beta (Diverse Second-Party): PHASE MIRROR pipeline
//!
//! Compares intermediate ASTs, IR, or final binaries to address the Thompson
//! compiler injection residual.

use serde::{Deserialize, Serialize};
use std::path::PathBuf;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DdcToolchainProfile {
    pub name: String,
    pub path: PathBuf,
    pub commit_sha: String,
    pub rustc_version: String,
    pub lean_version: String,
    pub lexlean_digest: String,
    pub prismpm_digest: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DdcArtifactComparison {
    pub artifact_name: String,
    pub alpha_digest: String,
    pub beta_digest: String,
    pub match_status: bool,
    pub semantic_equivalence_notes: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DdcWitnessEvaluation {
    pub pipeline_alpha: DdcToolchainProfile,
    pub pipeline_beta: DdcToolchainProfile,
    pub comparison_results: Vec<DdcArtifactComparison>,
    pub overall_agreement: bool,
    pub second_party_signature: Option<String>,
}

impl DdcWitnessEvaluation {
    pub fn is_witnessed(&self) -> bool {
        self.overall_agreement && self.second_party_signature.is_some()
    }
}
