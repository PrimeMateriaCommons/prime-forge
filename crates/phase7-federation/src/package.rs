//! The versioned, content-addressed Phase 7 federation package.
//!
//! The package is data only. `evaluate` judges it; `ExternalObservationProducer`
//! merely seals an observation into it. Canonicalization is fixed struct order
//! plus `BTreeMap` evidence keys; no timestamp or host-derived field exists.

use serde::{Deserialize, Serialize};
use serde_json::Value;
use sha2::{Digest, Sha256};
use std::collections::{BTreeMap, BTreeSet};

pub const PACKAGE_FORMAT: &str = "phase7/package/1";

pub const EVIDENCE_PIN_MAP: &str = "pin_map";
pub const EVIDENCE_PROTOCOL: &str = "recheck_protocol";
pub const EVIDENCE_WITNESS_FORMAT: &str = "witness_format";
pub const EVIDENCE_RECEIPT_TRUST: &str = "receipt_trust";
pub const EVIDENCE_LICENSE: &str = "license_boundary";
pub const EVIDENCE_REVOCATION: &str = "revocation_plan";
pub const EVIDENCE_TRANSPARENCY: &str = "transparency_status";
pub const EVIDENCE_CROSS_PIN: &str = "cross_pin_results";
pub const EVIDENCE_ATTESTATION: &str = "federation_attestation";

pub const EVIDENCE_LABELS: &[&str] = &[
    EVIDENCE_PIN_MAP,
    EVIDENCE_PROTOCOL,
    EVIDENCE_WITNESS_FORMAT,
    EVIDENCE_RECEIPT_TRUST,
    EVIDENCE_LICENSE,
    EVIDENCE_REVOCATION,
    EVIDENCE_TRANSPARENCY,
    EVIDENCE_CROSS_PIN,
    EVIDENCE_ATTESTATION,
];

pub const BIRTH_PIN: &str = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa";
pub const CONSUMER_PIN_B: &str = "bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb";
pub const CONSUMER_PIN_C: &str = "cccccccccccccccccccccccccccccccccccccccc";
pub const ANCHOR_PIN: &str = "dddddddddddddddddddddddddddddddddddddddd";
pub const REVOCATION_PIN: &str = "eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee";

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct Finding {
    pub ac: String,
    pub code: String,
    pub message: String,
}

impl Finding {
    pub fn new(ac: impl Into<String>, code: impl Into<String>, message: impl Into<String>) -> Self {
        Self {
            ac: ac.into(),
            code: code.into(),
            message: message.into(),
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum EvidenceStatus {
    Absent,
    Claimed,
    Witnessed,
}

impl EvidenceStatus {
    pub fn digit(self) -> u32 {
        match self {
            Self::Absent => 0,
            Self::Claimed => 1,
            Self::Witnessed => 2,
        }
    }
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct Provenance {
    pub producer_id: String,
    pub host_class: String,
    pub independent: bool,
    pub signature: Option<String>,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct EvidenceItem {
    pub status: EvidenceStatus,
    pub provenance: Option<Provenance>,
    pub value: Option<Value>,
    pub digest: String,
}

impl EvidenceItem {
    pub fn absent() -> Self {
        Self {
            status: EvidenceStatus::Absent,
            provenance: None,
            value: None,
            digest: String::new(),
        }
    }

    pub fn claimed(producer_id: &str, host_class: &str, value: Value, digest: String) -> Self {
        Self {
            status: EvidenceStatus::Claimed,
            provenance: Some(Provenance {
                producer_id: producer_id.to_string(),
                host_class: host_class.to_string(),
                independent: false,
                signature: None,
            }),
            value: Some(value),
            digest,
        }
    }

    pub fn witnessed(
        producer_id: &str,
        host_class: &str,
        independent: bool,
        signature: Option<String>,
        value: Value,
        digest: String,
    ) -> Self {
        Self {
            status: EvidenceStatus::Witnessed,
            provenance: Some(Provenance {
                producer_id: producer_id.to_string(),
                host_class: host_class.to_string(),
                independent,
                signature,
            }),
            value: Some(value),
            digest,
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum Phase6Status {
    NotClosed,
    Closed,
    Witnessed,
}

impl Phase6Status {
    pub fn digit(self) -> u32 {
        match self {
            Self::NotClosed => 0,
            Self::Closed => 1,
            Self::Witnessed => 2,
        }
    }
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct Phase6Closure {
    pub attestation_digest: String,
    pub birth_pin: String,
    pub status: Phase6Status,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct PinBoundaryRow {
    pub artifact_id: String,
    pub birth_pin: String,
    pub allowed_pins: Vec<String>,
    pub recheck_id: Option<String>,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct RecheckProtocol {
    pub id: String,
    pub anchor_pin: String,
    pub wrapper_pin: String,
    pub reestablishes: Vec<String>,
    pub witness_id: String,
    pub executable: bool,
    pub accepts_producer_receipt_without_recheck: bool,
    pub blind_recheck: bool,
    pub stale_pin_used: bool,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct ConsumerEnvironment {
    pub consumer_id: String,
    pub pin: String,
    pub verifier_id: String,
    pub producer_verifier_id: String,
    pub anchor_pin: String,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct WitnessFormat {
    pub id: String,
    pub distinct_from_receipt: bool,
    pub consumer_attested: bool,
    pub names_anchor: bool,
    pub names_recheck: bool,
    pub residual_trust: Option<String>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum ReceiptType {
    Poseidon2Zk,
    Sha256Contractivity,
    SlSaProvenance,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum ReceiptEvidenceStatus {
    Assumed,
    Tested,
    Proved,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct ReceiptTrust {
    pub receipt_type: ReceiptType,
    pub assumption: Option<String>,
    pub evidence_status: Option<ReceiptEvidenceStatus>,
    pub verifier_identity: Option<String>,
    pub replay_resistant: bool,
    pub treated_as_kernel_proof: bool,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum RedistributionRight {
    Public,
    WitnessOnly,
    Restricted,
}

/// Relicensing status carried forward from Phase 4's `license_declaration`.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum RelicensingStatus {
    Relicensed,
    LegacyPending,
    Hybrid,
}

/// Phase 4's generation-chain license declaration, required in Phase 7.
///
/// This is a statement of fact about the chain, not a legal resolution. It is
/// canonically serialized with the rest of the package body. An absent or
/// incomplete declaration is an `Absent` finding, never a silent crossing.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct LicenseDeclaration {
    pub generator_license: String,
    pub source_license: String,
    pub artifact_license: String,
    pub relicensing_status: RelicensingStatus,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct LicenseRecord {
    pub artifact_id: String,
    pub license: String,
    pub redistribution_right: RedistributionRight,
    pub impassable: bool,
    pub impassable_declared: bool,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct RevocationPlan {
    pub authority_pin: String,
    pub cross_pin_propagation: bool,
    pub residual_declared: bool,
    pub freshness_bound: Option<String>,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct TransparencyDeclaration {
    pub log: Option<String>,
    pub inclusion_proof: Option<String>,
    pub absent_declared: bool,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum CrossPinExplanation {
    DeclaredExtension,
    GenuineFailure,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct CrossPinResult {
    pub consumer_id: String,
    pub pin: String,
    pub verifier_id: String,
    pub verdict: String,
    pub explanation: Option<CrossPinExplanation>,
    pub pin_drift: bool,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct FederationAttestation {
    pub phase6_attestation_digest: String,
    pub consumer_anchors: Vec<String>,
    pub reproducible: bool,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct FederationClaim {
    pub crossing_claimed: bool,
    pub witnessed_claimed: bool,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct PackageBody {
    pub phase6: Phase6Closure,
    pub boundary_rows: Vec<PinBoundaryRow>,
    pub protocol: RecheckProtocol,
    pub consumer_environments: Vec<ConsumerEnvironment>,
    pub witness_format: WitnessFormat,
    pub receipt_types: Vec<ReceiptTrust>,
    /// Phase 4 AC4.0 declaration; omitted only by an undeclared package.
    #[serde(default)]
    pub license_declaration: Option<LicenseDeclaration>,
    pub license_records: Vec<LicenseRecord>,
    pub revocation: RevocationPlan,
    pub transparency: TransparencyDeclaration,
    pub cross_pin_results: Vec<CrossPinResult>,
    pub attestation: FederationAttestation,
    pub claim: FederationClaim,
}

impl PackageBody {
    /// True only when the Phase 4 declaration is present and non-empty.
    ///
    /// The relicensing status is an enum, so any decoded value is one of the
    /// three Phase 4 states. Empty license strings are treated as undeclared.
    pub fn license_declaration_is_declared(&self) -> bool {
        self.license_declaration.as_ref().is_some_and(|declaration| {
            !declaration.generator_license.trim().is_empty()
                && !declaration.source_license.trim().is_empty()
                && !declaration.artifact_license.trim().is_empty()
        })
    }

    /// True when the declaration is consistent with this chain's corrected
    /// Phase 4 premise: generator and artifact declare PMC/Ξ; the source
    /// declares PMC/Ξ or the declared legacy MIT/Apache; relicensing status
    /// constrains which source license is admissible. This is a token-level
    /// value check on the declared strings, not an exact-title allowlist.
    ///
    /// This is declaration consistency, not a legal determination. A mismatch
    /// is a falsifiable claim about the package, not a resolution of rights.
    pub fn license_declaration_matches_phase4(&self) -> bool {
        self.license_declaration_is_declared()
            && self.license_declaration.as_ref().is_some_and(|declaration| {
                let generator = declaration.generator_license.to_lowercase();
                let source = declaration.source_license.to_lowercase();
                let artifact = declaration.artifact_license.to_lowercase();
                let pmc_xi = |text: &str| text.contains("pmc/ξ");
                let legacy = |text: &str| text.contains("mit") || text.contains("apache");
                pmc_xi(&generator)
                    && pmc_xi(&artifact)
                    && match declaration.relicensing_status {
                        RelicensingStatus::Relicensed => pmc_xi(&source),
                        RelicensingStatus::LegacyPending | RelicensingStatus::Hybrid => {
                            pmc_xi(&source) || legacy(&source)
                        }
                    }
            })
    }
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct FederationPackage {
    pub format: String,
    pub body: PackageBody,
    pub body_digest: String,
    pub evidence: BTreeMap<String, EvidenceItem>,
}

impl FederationPackage {
    pub fn seal(body: PackageBody) -> Self {
        Self {
            format: PACKAGE_FORMAT.to_string(),
            body_digest: compute_digest(&body),
            body,
            evidence: BTreeMap::new(),
        }
    }
}

pub fn compute_digest<T: Serialize>(value: &T) -> String {
    let bytes = to_canonical_json(value);
    digest_bytes(&bytes)
}

/// RFC 8785 (JSON Canonicalization Scheme) style canonical serialization:
/// object keys sorted lexicographically, compact separators, no whitespace.
pub fn to_canonical_json<T: Serialize>(value: &T) -> Vec<u8> {
    let v = serde_json::to_value(value).expect("package values serialize");
    assert_canonical_corpus_shape(&v);
    let mut buf = Vec::new();
    write_canonical(&v, &mut buf);
    buf
}

/// Guard: RFC 8785 conformance for this implementation is bounded to the corpus's
/// syntactic properties — no astral-plane (non-BMP) object keys and no JSON
/// numbers with a fractional or exponent component that would exercise ECMA-262
/// number serialization edge cases. Fails loudly before digest divergence rather
/// than silently producing a non-conformant digest.
pub fn assert_canonical_corpus_shape(value: &serde_json::Value) {
    use serde_json::Value;
    match value {
        Value::Object(map) => {
            for (k, v) in map {
                assert!(
                    k.chars().all(|c| (c as u32) < 0x10000),
                    "non-BMP object key is outside the canonicalization bound: {k:?}"
                );
                assert_canonical_corpus_shape(v);
            }
        }
        Value::Array(arr) => {
            for v in arr {
                assert_canonical_corpus_shape(v);
            }
        }
        Value::Number(n) => {
            let s = n.to_string();
            assert!(
                !s.contains('.') && !s.contains('e') && !s.contains('E'),
                "float/exponent number is outside the canonicalization bound: {s}"
            );
        }
        _ => {}
    }
}

fn write_canonical(value: &serde_json::Value, out: &mut Vec<u8>) {
    use serde_json::Value;
    match value {
        Value::Null => out.extend_from_slice(b"null"),
        Value::Bool(b) => out.extend_from_slice(if *b { b"true" } else { b"false" }),
        Value::Number(n) => out.extend_from_slice(n.to_string().as_bytes()),
        Value::String(s) => {
            let escaped = serde_json::to_string(s).expect("string serializes");
            out.extend_from_slice(escaped.as_bytes());
        }
        Value::Array(arr) => {
            out.push(b'[');
            for (i, item) in arr.iter().enumerate() {
                if i > 0 {
                    out.push(b',');
                }
                write_canonical(item, out);
            }
            out.push(b']');
        }
        Value::Object(map) => {
            out.push(b'{');
            let mut keys: Vec<&String> = map.keys().collect();
            keys.sort();
            for (i, key) in keys.iter().enumerate() {
                if i > 0 {
                    out.push(b',');
                }
                let escaped = serde_json::to_string(key).expect("key serializes");
                out.extend_from_slice(escaped.as_bytes());
                out.push(b':');
                write_canonical(map.get(*key).expect("key present"), out);
            }
            out.push(b'}');
        }
    }
}

pub fn digest_bytes(bytes: &[u8]) -> String {
    let mut hasher = Sha256::new();
    hasher.update(bytes);
    format!("{:x}", hasher.finalize())
}

pub fn is_sha256(value: &str) -> bool {
    value.len() == 64 && value.bytes().all(|b| b.is_ascii_hexdigit() && !b.is_ascii_uppercase())
}

pub fn is_git_sha(value: &str) -> bool {
    value.len() == 40 && value.bytes().all(|b| b.is_ascii_hexdigit() && !b.is_ascii_uppercase())
}

pub fn all_pins(body: &PackageBody) -> BTreeSet<String> {
    let mut pins = BTreeSet::new();
    pins.insert(body.phase6.birth_pin.clone());
    for row in &body.boundary_rows {
        pins.insert(row.birth_pin.clone());
        for pin in &row.allowed_pins {
            pins.insert(pin.clone());
        }
    }
    pins.insert(body.protocol.anchor_pin.clone());
    pins.insert(body.protocol.wrapper_pin.clone());
    for consumer in &body.consumer_environments {
        pins.insert(consumer.pin.clone());
        pins.insert(consumer.anchor_pin.clone());
    }
    for result in &body.cross_pin_results {
        pins.insert(result.pin.clone());
    }
    pins.insert(body.revocation.authority_pin.clone());
    pins
}

pub fn artifact_ids(body: &PackageBody) -> BTreeSet<String> {
    body.boundary_rows
        .iter()
        .map(|row| row.artifact_id.clone())
        .collect()
}
