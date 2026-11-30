//! The Phase 6 package contract.
//!
//! This module is the *only* boundary between a producer (the chain, a DDC
//! pipeline, a second-party witness) and the judge. A package is versioned and
//! content-addressed; a verdict is computable from the package alone. No
//! producer, toolchain or host observation is consulted by the verifier.

use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};

/// The package format this verifier reads. A different value is an `Unreadable`
/// verdict, never a silently accepted package and never a stability failure.
pub const PACKAGE_FORMAT: &str = "phase6/package/1";

/// The canonical residual sentence from AC6.7. A `DeclaredResidual` that does
/// not carry this declaration has not declared the residual at all.
pub const RESIDUAL_TEXT: &str =
    "the chain is at a manifest-conforming fixed point; non-injection is assumed, not established";

/// A finding is a claim the package cannot support. `code` is stable and
/// machine-readable; `ac` names the acceptance criterion that owns it.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct Finding {
    pub ac: String,
    pub code: String,
    pub message: String,
}

impl Finding {
    pub fn new(ac: &str, code: &str, message: impl Into<String>) -> Self {
        Self {
            ac: ac.to_string(),
            code: code.to_string(),
            message: message.into(),
        }
    }
}

/// Per-evidence-item status. This is the unit of witnessed-vs-claimed, not the
/// package as a whole: a package may confirm its cone map while only claiming
/// byte reproducibility.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum EvidenceStatus {
    Witnessed,
    Claimed,
    Absent,
}

impl EvidenceStatus {
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Witnessed => "witnessed",
            Self::Claimed => "claimed",
            Self::Absent => "absent",
        }
    }
}

/// Who produced an evidence item and how it was independently obtained.
/// `independent` and `signature` are what can upgrade `claimed` to
/// `witnessed`; a self-produced item may never claim independence.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct Provenance {
    pub producer_id: String,
    pub independent: bool,
    pub signature: Option<String>,
    pub host_class: String,
}

impl Provenance {
    /// Self-produced evidence: no independence, no second-party signature.
    pub fn self_produced(producer_id: &str, host_class: &str) -> Self {
        Self {
            producer_id: producer_id.to_string(),
            independent: false,
            signature: None,
            host_class: host_class.to_string(),
        }
    }
}

/// An evidence item, with optional payload. An `Absent` item has no payload;
/// a `Witnessed` item must carry a payload and an independent signature.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct EvidenceItem<T> {
    pub status: EvidenceStatus,
    pub provenance: Provenance,
    pub value: Option<T>,
    pub digest: Option<String>,
}

impl<T> EvidenceItem<T> {
    pub fn absent(host_class: &str) -> Self {
        Self {
            status: EvidenceStatus::Absent,
            provenance: Provenance::self_produced("absent", host_class),
            value: None,
            digest: None,
        }
    }

    pub fn claimed(producer_id: &str, host_class: &str, value: T, digest: String) -> Self {
        Self {
            status: EvidenceStatus::Claimed,
            provenance: Provenance::self_produced(producer_id, host_class),
            value: Some(value),
            digest: Some(digest),
        }
    }

    pub fn witnessed(
        producer_id: &str,
        host_class: &str,
        signature: String,
        value: T,
        digest: String,
    ) -> Self {
        Self {
            status: EvidenceStatus::Witnessed,
            provenance: Provenance {
                producer_id: producer_id.to_string(),
                independent: true,
                signature: Some(signature),
                host_class: host_class.to_string(),
            },
            value: Some(value),
            digest: Some(digest),
        }
    }
}

/// AC6.0 — the four fixed-point notions, strongest first.
#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum FixedPointNotion {
    Byte,
    Semantic,
    Cone,
    Behavioral,
}

impl FixedPointNotion {
    pub fn strength(self) -> u8 {
        match self {
            Self::Byte => 4,
            Self::Semantic => 3,
            Self::Cone => 2,
            Self::Behavioral => 1,
        }
    }
}

/// A toolchain pin. AC6.0 requires git SHAs, not version strings: a version
/// string does not identify the bytes that produced the artifact.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct ToolchainPin {
    pub name: String,
    pub commit_sha: String,
}

/// AC6.0 — the declared scope of the claim.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct ScopeDeclaration {
    pub claimed_notion: FixedPointNotion,
    pub convergence_budget: u32,
    pub declared_host_class: String,
    pub manifest_version: String,
    /// `None` means no second pipeline exists, so DDC cannot be performed.
    pub second_pipeline: Option<String>,
    pub phase5_externally_closed: bool,
}

/// Anchors from Phases 0, 1, 2, 4 and 5. These are digests, not descriptions.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct PhaseAnchors {
    pub phase0_anchor: String,
    pub phase1_parent_register: String,
    pub phase2_package: String,
    pub phase4_package: String,
    pub phase5_package: String,
    pub pin_set: Vec<ToolchainPin>,
}

/// A §4b cone entry and its required classification (AC6.6).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum Section4bJustification {
    Necessary,
    Inherited,
    Accidental,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct Section4bEntry {
    pub name: String,
    pub justification: Section4bJustification,
}

/// The frozen manifest's cone, as consumed by the Phase 3 wrapper.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct ManifestCone {
    pub section4: Vec<String>,
    pub section4b: Vec<Section4bEntry>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum Gate3Verdict {
    Certified,
    Gate3Partial,
    Rejected,
}

/// AC6.6 — the Phase 3 wrapper's audit of this iteration's artifact.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct ManifestVerdict {
    pub gate3_verdict: Gate3Verdict,
    pub manifest_version: String,
    pub manifest: ManifestCone,
    pub observed_cone: Vec<String>,
    pub over_declared: Vec<String>,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct CorpusResult {
    pub input_id: String,
    pub output_hash: String,
}

/// One tool of the mutual triple at one iteration.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct ArtifactSnapshot {
    pub attestation_hash: String,
    pub cone_map: Vec<String>,
    pub corpus_results: Vec<CorpusResult>,
    /// Must equal the previous round's observed cone digest for this tool.
    /// This is what makes the preservation claim chain-correct rather than a
    /// set of unrelated cone maps.
    pub parent_cone_digest: String,
}

/// The v2 triple against which v3 is compared in AC6.2.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct TripleSnapshot {
    pub pirtm: ArtifactSnapshot,
    pub lexlean: ArtifactSnapshot,
    pub pmc_psi: ArtifactSnapshot,
}

/// One full mutual round: PIRTM vN+1 from LexLean vN × PMC|Ξ vN, then
/// LexLean vN+1 and PMC|Ξ vN+1 from PIRTM vN+1.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct IterationRecord {
    pub round: u32,
    pub pirtm: ArtifactSnapshot,
    pub lexlean: ArtifactSnapshot,
    pub pmc_psi: ArtifactSnapshot,
    /// Required for a semantic fixed point: explains host-dependent bytes.
    pub normalization_witness: Option<String>,
}

/// AC6.3 — two paths must produce the same child tool.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct CrossToolConsistency {
    pub lexlean_from_pirtm_hash: String,
    pub lexlean_from_lexlean_hash: String,
    pub pmc_from_pirtm_hash: String,
    pub pmc_from_pmc_hash: String,
    /// Differences are allowed only when each is classified and justified.
    pub classified_differences: Vec<ClassifiedDifference>,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct ClassifiedDifference {
    pub tool: String,
    pub justification: String,
}

/// AC6.2 — the only admissible classifications of a difference. An
/// undeclared cone expansion or a behavioral drift is never admissible.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum DifferenceClass {
    ByteIdentical,
    HostNormalized,
    ConeExpandedDeclared,
    ConeExpandedUndeclared,
    BehavioralDrift,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct DifferenceClassification {
    pub tool: String,
    pub field: String,
    pub class: DifferenceClass,
    pub witness: Option<String>,
}

/// AC6.5 / AC6.10 — supported classifications of the iteration record.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum ConvergenceClass {
    FixedPoint,
    ConvergentNotYet,
    Oscillatory,
    Divergent,
    Chaotic,
    NonConvergent,
}

impl ConvergenceClass {
    pub fn is_closed(self) -> bool {
        self == Self::FixedPoint
    }
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct TerminationRecord {
    pub declared_classification: ConvergenceClass,
    pub iteration_count: u32,
    pub budget_exhausted: bool,
    /// AC6.10: non-convergence is recorded as a verdict, not a delay.
    pub termination_recorded: bool,
}

/// AC6.7 — either DDC established non-injection, or the residual is declared.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum ThompsonMode {
    DdcEstablished,
    DeclaredResidual,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct IndependenceEvidence {
    pub description: String,
    pub digest: String,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct ThompsonDeclaration {
    pub mode: ThompsonMode,
    pub pipeline_id: Option<String>,
    pub independence_evidence: Vec<IndependenceEvidence>,
    pub residual_text: Option<String>,
    pub second_party_signature: Option<String>,
}

/// Phase 1's outside-scope register must remain attached (AC6.9).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct OutsideScopeRegister {
    pub digest: String,
    pub entry_count: u32,
}

/// What the producer says it established. The verifier recomputes all of it;
/// a mismatch between claim and record is a falsification finding.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct DeliverableClaim {
    pub stability_claimed: bool,
    pub cleanliness_claimed: bool,
    pub non_injection_claimed: bool,
    pub witnessed_claimed: bool,
    pub byte_fixed_point_claimed: bool,
    pub host_class: String,
    pub pin_set_digest: String,
}

/// The content-addressed body. Every byte the verdict depends on lives here.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct PackageBody {
    pub anchors: PhaseAnchors,
    pub scope: ScopeDeclaration,
    pub baseline: TripleSnapshot,
    pub iterations: EvidenceItem<Vec<IterationRecord>>,
    pub difference_classifications: Vec<DifferenceClassification>,
    pub cross_tool: EvidenceItem<CrossToolConsistency>,
    pub manifest: EvidenceItem<ManifestVerdict>,
    pub thompson: EvidenceItem<ThompsonDeclaration>,
    pub outside_scope: EvidenceItem<OutsideScopeRegister>,
    pub termination: TerminationRecord,
    pub claim: DeliverableClaim,
}

/// A versioned, content-addressed package. `content_digest` is SHA-256 of the
/// canonical JSON of `body`; a mismatch is `Malformed`, not a stability finding,
/// the verifier cannot know which bytes the producer intended.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct Phase6Package {
    pub format: String,
    pub content_digest: String,
    pub body: PackageBody,
}

impl Phase6Package {
    /// Seal a body under the current format. Producers call this; the judge
    /// never does.
    pub fn seal(body: PackageBody) -> Self {
        let digest = compute_digest(&body);
        Self {
            format: PACKAGE_FORMAT.to_string(),
            content_digest: digest,
            body,
        }
    }
}

/// Canonical digest: the serialization order is the struct field order, which
/// is stable for this format version.
pub fn compute_digest(body: &PackageBody) -> String {
    let bytes = serde_json::to_vec(body).expect("package body is serializable");
    let mut hasher = Sha256::new();
    hasher.update(bytes);
    format!("{:x}", hasher.finalize())
}

pub fn digest_bytes(bytes: &[u8]) -> String {
    let mut hasher = Sha256::new();
    hasher.update(bytes);
    format!("{:x}", hasher.finalize())
}

/// A digest is 64 lowercase hex characters.
pub fn is_sha256(value: &str) -> bool {
    value.len() == 64 && value.bytes().all(|b| b.is_ascii_hexdigit() && !b.is_ascii_uppercase())
}

/// A git commit is 40 lowercase hex characters. A version string such as
/// `v2.0` cannot satisfy this.
pub fn is_git_sha(value: &str) -> bool {
    value.len() == 40 && value.bytes().all(|b| b.is_ascii_hexdigit() && !b.is_ascii_uppercase())
}

/// Cone maps are sets of names; comparing as sorted deduplicated vectors makes
/// ordering differences irrelevant without hiding a missing or extra symbol.
pub fn canonical_cone(cone: &[String]) -> Vec<String> {
    let mut names = cone.to_vec();
    names.sort();
    names.dedup();
    names
}

pub fn canonical_corpus(results: &[CorpusResult]) -> Vec<(String, String)> {
    let mut rows: Vec<(String, String)> = results
        .iter()
        .map(|r| (r.input_id.clone(), r.output_hash.clone()))
        .collect();
    rows.sort();
    rows
}

/// A canonical digest of a pin set. The verifier checks that the claim names
/// exactly the pins the producer sealed into the package.
pub fn pin_set_digest(pins: &[ToolchainPin]) -> String {
    let mut rows: Vec<(String, String)> = pins
        .iter()
        .map(|p| (p.name.clone(), p.commit_sha.clone()))
        .collect();
    rows.sort();
    digest_bytes(&serde_json::to_vec(&rows).expect("pin set is serializable"))
}

/// Digest of an observed cone map, used as the parent link between rounds.
pub fn cone_digest(cone: &[String]) -> String {
    digest_bytes(&serde_json::to_vec(&canonical_cone(cone)).expect("cone is serializable"))
}

/// Digest of an evidence item's payload. The producer seals the same bytes.
pub fn item_digest<T: Serialize>(item: &EvidenceItem<T>) -> String {
    match &item.value {
        Some(value) => digest_bytes(&serde_json::to_vec(value).expect("evidence is serializable")),
        None => String::new(),
    }
}
