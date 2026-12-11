//! Strongly-typed Lawfulness Tuple data models conforming to Draft 2020-12 schema.

use crate::exact_rational::ExactRational;
use serde::{Deserialize, Serialize};

/// Policy non-commutation budget evaluation status.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub enum PolicyStatus {
    /// Exact commutation: $[\Xi(P), P(\Xi)] = 0$.
    ExactCommutation,
    /// Commutation bounded within non-zero budget $\eta$.
    BudgetedNonCommutation,
    /// Commutator exceeded policy budget $\eta$, causing rejection.
    BudgetExceededReject,
}

/// Validity window specified as ISO 8601 UTC timestamps.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct ValidityWindow {
    /// Not before UTC timestamp.
    pub nbf: String,
    /// Expiration UTC timestamp.
    pub exp: String,
}

/// Lawfulness Certificate ($C$) binding state topology and declared invariants.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct LawfulnessCertificate {
    /// Prime-Weighted Execution Hash (64 lowercase hex characters).
    pub pweh_hash: String,
    /// Goldilocks scalar field Poseidon2 hash commitment (64 lowercase hex characters).
    pub poseidon_hash: String,
    /// Standard SHA-256 integrity hash (64 lowercase hex characters).
    pub sha256_hash: String,
    /// Validity window timestamps.
    pub validity_window: ValidityWindow,
    /// Declared invariants. Must contain `L0_CONTRACTIVITY`, `CSL_COMMUTATION`, `PRIME_IDENTITY_UNIQUENESS`.
    pub declared_invariants: Vec<String>,
}

/// Policy Non-Commutation Budget ($\eta$) measuring $\|\Xi(P(u)) - P(\Xi u)\| \le \eta$ in $\mathbb{Q}$.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct PolicyBudget {
    /// Maximum allowed non-commutation budget in $\mathbb{Q}$.
    pub budget: ExactRational,
    /// Measured commutator norm in $\mathbb{Q}$.
    pub measured: ExactRational,
    /// Explicit policy status verdict.
    pub status: PolicyStatus,
}

/// Contraction Witness ($q$) verifying Banach fixed-point contractivity $q \le 1 - \varepsilon$ in $\mathbb{Q}$.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct ContractionWitness {
    /// Contraction ratio $q \in \mathbb{Q}$.
    pub q: ExactRational,
    /// Strictly positive stability margin $\varepsilon > 0$.
    pub epsilon: ExactRational,
    /// Upper bound on operator spectral radius.
    pub spectral_norm_bound: ExactRational,
    /// Global Lipschitz constant $L_T$.
    pub lipschitz_constant: ExactRational,
    /// Boolean assertion that $q \le 1 - \varepsilon$ holds.
    pub is_contractive: bool,
}

/// Provenance lineage tracking prime channel, trace hashes, and cryptographic signature.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct ProvenanceLineage {
    /// Prime channel index $p \ge 2$.
    pub prime_channel_index: u64,
    /// Parent state execution trace hash.
    pub parent_trace_hash: String,
    /// L-trace audit hash.
    pub l_trace_hash: String,
    /// Cryptographic signature over the PWEH atom.
    pub pweh_signature: String,
}

/// The complete Lawfulness Tuple verified at the compilation gateway under receipt `PRISMPM-PWEH-GATE-v1.0`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct LawfulnessTuple {
    /// Receipt ID, e.g. `PRISMPM-PWEH-GATE-v1.0`.
    pub receipt_id: String,
    /// Target schema version string (`1.0.0-pirtm`).
    pub version: String,
    /// Lawfulness Certificate $C$.
    pub lawfulness_certificate: LawfulnessCertificate,
    /// Policy Budget $\eta$.
    pub policy_budget: PolicyBudget,
    /// Contraction Witness $q$.
    pub contraction_witness: ContractionWitness,
    /// Provenance Lineage tracking.
    pub provenance_lineage: ProvenanceLineage,
}
