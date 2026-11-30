//! The pure Phase 7 judge.
//!
//! `evaluate` reads only the packet and verifier configuration. It never
//! regenerates a chain, reads a file, calls a clock or constructs a receipt.
//! Refusal classes are distinct constructors, not booleans on a success struct.

use crate::ac7;
use crate::checks::{self, ABSENT_IDS, MALFORMED_IDS};
use crate::package::*;
use serde::{Deserialize, Serialize};
use std::collections::{BTreeMap, BTreeSet};

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
pub enum VerdictKind {
    Unreadable,
    Failed,
    Claimed,
    Witnessed,
    Malformed,
    Absent,
    Impassable,
}

impl VerdictKind {
    pub fn as_code(self) -> u32 {
        match self {
            Self::Unreadable => 0,
            Self::Failed => 1,
            Self::Claimed => 2,
            Self::Witnessed => 3,
            Self::Malformed => 4,
            Self::Absent => 5,
            Self::Impassable => 6,
        }
    }

    pub fn is_closed(self) -> bool {
        matches!(self, Self::Claimed | Self::Witnessed)
    }

    pub fn exit_code(self) -> i32 {
        match self {
            Self::Unreadable => 2,
            Self::Claimed | Self::Witnessed => 0,
            Self::Failed | Self::Malformed | Self::Absent | Self::Impassable => 1,
        }
    }
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct ClaimAssessment {
    pub phase6: String,
    pub pin_map: String,
    pub recheck: String,
    pub consumer_witness: String,
    pub receipt_trust: String,
    pub license: String,
    pub revocation: String,
    pub transparency: String,
    pub cross_pin: String,
    pub attestation: String,
    pub crossing: String,
}

impl Default for ClaimAssessment {
    fn default() -> Self {
        let unknown = "not assessed".to_string();
        Self {
            phase6: unknown.clone(),
            pin_map: unknown.clone(),
            recheck: unknown.clone(),
            consumer_witness: unknown.clone(),
            receipt_trust: unknown.clone(),
            license: unknown.clone(),
            revocation: unknown.clone(),
            transparency: unknown.clone(),
            cross_pin: unknown.clone(),
            attestation: unknown.clone(),
            crossing: unknown,
        }
    }
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct Verdict {
    pub kind: VerdictKind,
    pub findings: Vec<Finding>,
    pub evidence_statuses: BTreeMap<String, String>,
    pub assessment: ClaimAssessment,
    pub sentence: String,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct VerifyConfig {
    pub supported_formats: Vec<String>,
    pub supported_pin_shas: Vec<String>,
}

impl Default for VerifyConfig {
    fn default() -> Self {
        Self {
            supported_formats: vec![PACKAGE_FORMAT.to_string()],
            supported_pin_shas: vec![
                BIRTH_PIN.to_string(),
                CONSUMER_PIN_B.to_string(),
                CONSUMER_PIN_C.to_string(),
                ANCHOR_PIN.to_string(),
                REVOCATION_PIN.to_string(),
            ],
        }
    }
}

#[derive(Debug, Clone, Copy)]
struct Facts {
    phase6_status: u32,
    pin_map_complete: bool,
    recheck_executable: bool,
    witness_distinct: bool,
    witness_consumer_attested: bool,
    witness_residual_declared: bool,
    receipt_trust_declared: bool,
    license_mapped: bool,
    license_impassable: bool,
    license_impassable_declared: bool,
    revocation_declared: bool,
    replay_bounded: bool,
    transparency_declared: bool,
    cross_pin_two_distinct: bool,
    cross_pin_explained: bool,
    attestation_linked: bool,
    consumer_identity_distinct: bool,
    silent_trust_transfer: bool,
    blind_recheck: bool,
    receipt_as_proof: bool,
    pin_drift: bool,
    witnessed_claimed: bool,
    all_evidence_witnessed: bool,
}

fn evidence_status(package: &FederationPackage, label: &str) -> EvidenceStatus {
    package
        .evidence
        .get(label)
        .map(|item| item.status)
        .unwrap_or(EvidenceStatus::Absent)
}

/// The Phase 4 declaration is part of the license evidence: without it the
/// license boundary cannot be witnessed even if per-artifact rows exist.
fn effective_evidence_status(package: &FederationPackage, label: &str) -> EvidenceStatus {
    if label == EVIDENCE_LICENSE && !package.body.license_declaration_is_declared() {
        EvidenceStatus::Absent
    } else {
        evidence_status(package, label)
    }
}

fn evidence_statuses(package: &FederationPackage) -> BTreeMap<String, String> {
    EVIDENCE_LABELS
        .iter()
        .map(|label| {
            let status = match effective_evidence_status(package, label) {
                EvidenceStatus::Absent => "absent",
                EvidenceStatus::Claimed => "claimed",
                EvidenceStatus::Witnessed => "witnessed",
            };
            (label.to_string(), status.to_string())
        })
        .collect()
}

fn read_checks(package: &FederationPackage, config: &VerifyConfig) -> Option<(Verdict, Finding)> {
    if !config.supported_formats.iter().any(|f| f == &package.format) {
        let finding = Finding::new(
            "FORMAT",
            checks::UNREADABLE_FORMAT,
            format!("unrecognized package format {}", package.format),
        );
        let mut verdict = preliminary(VerdictKind::Unreadable, &finding);
        verdict.sentence =
            "The package format is unrecognized; no federation verdict was reached.".to_string();
        return Some((verdict, finding));
    }
    if package.body_digest != compute_digest(&package.body) {
        let finding = Finding::new(
            "FORMAT",
            checks::MALFORMED_BODY_DIGEST,
            "body digest does not match the canonical body",
        );
        let mut verdict = preliminary(VerdictKind::Malformed, &finding);
        verdict.sentence =
            "The federation body is corrupt; nothing crossed and no claim was assessed.".to_string();
        return Some((verdict, finding));
    }
    if !config.supported_pin_shas.is_empty() {
        for pin in all_pins(&package.body) {
            if !config.supported_pin_shas.iter().any(|known| known == &pin) {
                let finding = Finding::new(
                    "FORMAT",
                    checks::UNREADABLE_PIN,
                    format!("unrecognized pin {}", pin),
                );
                let mut verdict = preliminary(VerdictKind::Unreadable, &finding);
                verdict.sentence = format!(
                    "Pin {} is not understood under this verifier; no federation verdict was reached.",
                    pin
                );
                return Some((verdict, finding));
            }
        }
    }
    None
}

fn preliminary(kind: VerdictKind, finding: &Finding) -> Verdict {
    Verdict {
        kind,
        findings: vec![finding.clone()],
        evidence_statuses: BTreeMap::new(),
        assessment: ClaimAssessment::default(),
        sentence: String::new(),
    }
}

fn evidence_findings(package: &FederationPackage) -> Vec<Finding> {
    let mut out = Vec::new();
    let absent_ids = [
        checks::ABSENT_PIN_MAP,
        checks::ABSENT_PROTOCOL,
        checks::ABSENT_WITNESS_FORMAT,
        checks::ABSENT_RECEIPT_TRUST,
        checks::ABSENT_LICENSE,
        checks::ABSENT_REVOCATION,
        checks::ABSENT_TRANSPARENCY,
        checks::ABSENT_CROSS_PIN,
        checks::ABSENT_ATTESTATION,
    ];
    for (label, id) in EVIDENCE_LABELS.iter().zip(absent_ids) {
        let item = match package.evidence.get(*label) {
            Some(item) => item,
            None => {
                out.push(Finding::new("EVIDENCE", id, format!("{} is absent", label)));
                continue;
            }
        };
        if item.status == EvidenceStatus::Absent {
            out.push(Finding::new("EVIDENCE", id, format!("{} is absent", label)));
            continue;
        }
        match item.value.as_ref() {
            Some(value) if compute_digest(value) != item.digest => out.push(Finding::new(
                "EVIDENCE",
                checks::MALFORMED_EVIDENCE_DIGEST,
                format!("{} body is corrupt", label),
            )),
            None => out.push(Finding::new("EVIDENCE", id, format!("{} is absent", label))),
            _ => {}
        }
    }
    out
}

fn facts(package: &FederationPackage) -> Facts {
    let body = &package.body;
    let boundary_ids: BTreeSet<&str> = body
        .boundary_rows
        .iter()
        .map(|row| row.artifact_id.as_str())
        .collect();
    let pin_map_complete = !body.boundary_rows.is_empty()
        && boundary_ids.len() == body.boundary_rows.len()
        && body.boundary_rows.iter().all(|row| {
            !row.artifact_id.is_empty()
                && is_git_sha(&row.birth_pin)
                && row.allowed_pins.iter().all(|pin| is_git_sha(pin))
                && (!row.allowed_pins.iter().any(|pin| pin != &row.birth_pin)
                    || row.recheck_id.as_deref().is_some_and(|id| !id.is_empty()))
        });
    let protocol = &body.protocol;
    let recheck_executable = !protocol.id.is_empty()
        && !protocol.witness_id.is_empty()
        && is_git_sha(&protocol.anchor_pin)
        && is_git_sha(&protocol.wrapper_pin)
        && protocol.executable
        && ["cone", "behavior", "receipt", "anchor"]
            .iter()
            .all(|need| protocol.reestablishes.iter().any(|item| item == need));
    let witness_format = &body.witness_format;
    let witness_distinct = !witness_format.id.is_empty() && witness_format.distinct_from_receipt;
    let witness_consumer_attested = !body.consumer_environments.is_empty()
        && witness_format.consumer_attested
        && witness_format.names_anchor
        && witness_format.names_recheck;
    let witness_residual_declared = witness_format
        .residual_trust
        .as_deref()
        .is_some_and(|text| !text.is_empty());
    let receipt_trust_declared = !body.receipt_types.is_empty()
        && body.receipt_types.iter().all(|receipt| {
            receipt.assumption.as_deref().is_some_and(|s| !s.is_empty())
                && receipt.evidence_status.is_some()
                && receipt
                    .verifier_identity
                    .as_deref()
                    .is_some_and(|s| !s.is_empty())
                && receipt.replay_resistant
        });
    let license_mapped = body.license_declaration_matches_phase4()
        && body.boundary_rows.iter().all(|row| {
            body.license_records
                .iter()
                .any(|record| record.artifact_id == row.artifact_id && !record.license.is_empty())
        })
        && body
            .license_records
            .iter()
            .all(|record| boundary_ids.contains(record.artifact_id.as_str()));
    let license_impassable = body
        .license_records
        .iter()
        .any(|record| record.impassable);
    let license_impassable_declared = body
        .license_records
        .iter()
        .all(|record| !record.impassable || record.impassable_declared);
    let revocation = &body.revocation;
    let revocation_declared = is_git_sha(&revocation.authority_pin)
        && (revocation.cross_pin_propagation || revocation.residual_declared);
    let replay_bounded = revocation
        .freshness_bound
        .as_deref()
        .is_some_and(|text| !text.is_empty());
    let transparency = &body.transparency;
    let transparency_declared = match transparency.log.as_deref() {
        Some(log) if !log.is_empty() => transparency
            .inclusion_proof
            .as_deref()
            .is_some_and(|proof| !proof.is_empty()),
        _ => transparency.absent_declared,
    };
    let distinct_pins: BTreeSet<&str> = body
        .cross_pin_results
        .iter()
        .map(|result| result.pin.as_str())
        .collect();
    let cross_pin_two_distinct = distinct_pins.len() >= 2;
    let cross_pin_explained = !body.cross_pin_results.is_empty()
        && body.cross_pin_results.iter().all(|result| {
            let known = body.consumer_environments.iter().any(|consumer| {
                consumer.pin == result.pin && consumer.verifier_id == result.verifier_id
            });
            let genuine_failure = result.explanation == Some(CrossPinExplanation::GenuineFailure);
            known
                && result.explanation.is_some()
                && !(genuine_failure && body.claim.crossing_claimed)
        });
    let anchors: BTreeSet<&str> = body
        .attestation
        .consumer_anchors
        .iter()
        .map(String::as_str)
        .collect();
    let attestation_linked = is_sha256(&body.attestation.phase6_attestation_digest)
        && body.attestation.phase6_attestation_digest == body.phase6.attestation_digest
        && body.attestation.reproducible
        && body
            .consumer_environments
            .iter()
            .all(|consumer| anchors.contains(consumer.anchor_pin.as_str()));
    let consumer_identity_distinct = body.consumer_environments.iter().any(|consumer| {
        consumer.pin != body.phase6.birth_pin
            && consumer.verifier_id != consumer.producer_verifier_id
    });
    let all_evidence_witnessed = EVIDENCE_LABELS
        .iter()
        .all(|label| effective_evidence_status(package, label) == EvidenceStatus::Witnessed);

    Facts {
        phase6_status: body.phase6.status.digit(),
        pin_map_complete,
        recheck_executable,
        witness_distinct,
        witness_consumer_attested,
        witness_residual_declared,
        receipt_trust_declared,
        license_mapped,
        license_impassable,
        license_impassable_declared,
        revocation_declared,
        replay_bounded,
        transparency_declared,
        cross_pin_two_distinct,
        cross_pin_explained,
        attestation_linked,
        consumer_identity_distinct,
        silent_trust_transfer: protocol.accepts_producer_receipt_without_recheck,
        blind_recheck: protocol.blind_recheck,
        receipt_as_proof: body
            .receipt_types
            .iter()
            .any(|receipt| receipt.treated_as_kernel_proof),
        pin_drift: protocol.stale_pin_used
            || body.cross_pin_results.iter().any(|result| result.pin_drift),
        witnessed_claimed: body.claim.witnessed_claimed,
        all_evidence_witnessed,
    }
}

fn witnessed_core(f: &Facts) -> bool {
    f.phase6_status == 2
        && f.all_evidence_witnessed
        && f.pin_map_complete
        && f.recheck_executable
        && f.witness_distinct
        && f.witness_consumer_attested
        && f.witness_residual_declared
        && f.receipt_trust_declared
        && f.license_mapped
        && !f.license_impassable
        && f.revocation_declared
        && f.replay_bounded
        && f.transparency_declared
        && f.cross_pin_two_distinct
        && f.cross_pin_explained
        && f.attestation_linked
        && f.consumer_identity_distinct
        && !f.silent_trust_transfer
        && !f.blind_recheck
        && !f.receipt_as_proof
        && !f.pin_drift
}

fn assessment(f: &Facts, kind: VerdictKind) -> ClaimAssessment {
    let word = |value: bool| -> String {
        if value {
            "established".to_string()
        } else {
            "not established".to_string()
        }
    };
    let phase6 = match f.phase6_status {
        2 => "witnessed".to_string(),
        1 => "closed".to_string(),
        _ => "not closed".to_string(),
    };
    let license = if f.license_impassable {
        if f.license_impassable_declared {
            "impassable declared".to_string()
        } else {
            "impassable undeclared".to_string()
        }
    } else {
        word(f.license_mapped)
    };
    let crossing = match kind {
        VerdictKind::Witnessed => "crossing witnessed by a second party".to_string(),
        VerdictKind::Claimed => "boundary claimed; crossing not witnessed".to_string(),
        VerdictKind::Impassable => "no crossing at the declared license boundary".to_string(),
        VerdictKind::Failed => "crossing contradicted".to_string(),
        VerdictKind::Absent => "not assessed: evidence absent".to_string(),
        VerdictKind::Malformed => "not assessed: evidence corrupt".to_string(),
        VerdictKind::Unreadable => "not assessed: package unreadable".to_string(),
    };
    ClaimAssessment {
        phase6,
        pin_map: word(f.pin_map_complete),
        recheck: word(f.recheck_executable),
        consumer_witness: word(
            f.witness_distinct && f.witness_consumer_attested && f.witness_residual_declared,
        ),
        receipt_trust: word(f.receipt_trust_declared && !f.receipt_as_proof),
        license,
        revocation: word(f.revocation_declared && f.replay_bounded),
        transparency: word(f.transparency_declared),
        cross_pin: word(f.cross_pin_two_distinct && f.cross_pin_explained),
        attestation: word(f.attestation_linked),
        crossing,
    }
}

fn joined(values: BTreeSet<&str>) -> String {
    values.into_iter().collect::<Vec<_>>().join(", ")
}

fn receipt_sentence(body: &PackageBody) -> String {
    let mut entries = Vec::new();
    for receipt in &body.receipt_types {
        let assumption = receipt.assumption.as_deref().unwrap_or("undeclared");
        let status = match receipt.evidence_status {
            Some(ReceiptEvidenceStatus::Assumed) => "assumed",
            Some(ReceiptEvidenceStatus::Tested) => "tested",
            Some(ReceiptEvidenceStatus::Proved) => "proved",
            None => "undeclared",
        };
        entries.push(format!("{:?} [{}, {}]", receipt.receipt_type, assumption, status));
    }
    if entries.is_empty() {
        "no receipt types were declared".to_string()
    } else {
        format!("receipt types {} carry declared trust", entries.join("; "))
    }
}

fn sentence(kind: VerdictKind, f: &Facts, body: &PackageBody) -> String {
    match kind {
        VerdictKind::Unreadable => {
            "The format or a pin is unrecognized; no federation verdict was reached.".to_string()
        }
        VerdictKind::Malformed => {
            "The federation body or an evidence body is corrupt; no claim was assessed.".to_string()
        }
        VerdictKind::Absent => {
            "Required crossing evidence is absent; the artifacts do not cross.".to_string()
        }
        VerdictKind::Failed => {
            "A federation claim was contradicted by the package; the artifacts do not cross."
                .to_string()
        }
        VerdictKind::Impassable => format!(
            "The license boundary is mapped and impassable at {}. No redistribution right is assumed there; the artifacts do not cross that step. {} The Thompson residual from Phase 6 remains.",
            joined(
                body.license_records
                    .iter()
                    .filter(|record| record.impassable)
                    .map(|record| record.artifact_id.as_str())
                    .collect()
            ),
            receipt_sentence(body)
        ),
        VerdictKind::Claimed => format!(
            "The pin-boundary map, re-check protocol {} and declarations exist under birth pin {}, but no second-party crossing was witnessed: cross-pin verdicts {} were produced by the producer side only, so the consumer verifier's correctness and receipt soundness remain assumed rather than established. {} License boundary: {}; revocation: {}; transparency: {}. The Thompson residual from Phase 6 remains and is not addressed by the crossing.",
            body.protocol.id,
            body.phase6.birth_pin,
            body.cross_pin_results
                .iter()
                .map(|result| result.verdict.as_str())
                .collect::<BTreeSet<_>>()
                .into_iter()
                .collect::<Vec<_>>()
                .join(", "),
            receipt_sentence(body),
            if f.license_impassable {
                "impassable declared"
            } else {
                "passable mapped"
            },
            if f.revocation_declared {
                "cross-pin propagation declared"
            } else {
                "within-pin residual declared"
            },
            if f.transparency_declared {
                "log status explicit"
            } else {
                "absence declared"
            }
        ),
        VerdictKind::Witnessed => format!(
            "Artifacts {}, born under pin {}, were re-checked under pins {} by consumers {} using protocol {}. The verdicts were {}, explained by the pin-boundary map. {}. The license boundary is {}; revocation propagates {}. The Thompson residual from Phase 6 remains and is not addressed by the crossing.",
            joined(
                body.boundary_rows
                    .iter()
                    .map(|row| row.artifact_id.as_str())
                    .collect()
            ),
            body.phase6.birth_pin,
            joined(
                body.cross_pin_results
                    .iter()
                    .map(|result| result.pin.as_str())
                    .collect()
            ),
            joined(
                body.consumer_environments
                    .iter()
                    .map(|consumer| consumer.consumer_id.as_str())
                    .collect()
            ),
            body.protocol.id,
            body.cross_pin_results
                .iter()
                .map(|result| result.verdict.as_str())
                .collect::<BTreeSet<_>>()
                .into_iter()
                .collect::<Vec<_>>()
                .join(", "),
            receipt_sentence(body),
            if f.license_impassable {
                "impassable declared"
            } else {
                "resolved at the passable step"
            },
            if body.revocation.cross_pin_propagation {
                "across pins"
            } else {
                "within pin only, declared residual"
            }
        ),
    }
}

pub fn evaluate(package: &FederationPackage, config: &VerifyConfig) -> Verdict {
    if let Some((verdict, _)) = read_checks(package, config) {
        return verdict;
    }

    let mut findings = evidence_findings(package);
    findings.extend(ac7::all_findings(&package.body));

    let f = facts(package);
    if f.witnessed_claimed && !witnessed_core(&f) {
        findings.push(Finding::new(
            "AC7.2",
            checks::WITNESSED_CLAIM_UNSUPPORTED,
            "a witnessed crossing is claimed without all witnessed facts",
        ));
    }
    if f.witnessed_claimed && !f.consumer_identity_distinct {
        findings.push(Finding::new(
            "AC7.2",
            checks::CONSUMER_NOT_SECOND_PARTY,
            "a witnessed crossing is claimed without a distinct consumer verifier",
        ));
    }
    if f.witnessed_claimed && f.license_impassable {
        findings.push(Finding::new(
            "AC7.4",
            checks::LICENSE_IMPASSABLE_UNDECLARED,
            "a witnessed crossing is claimed across an impassable license boundary",
        ));
    }

    let kind = if findings.iter().any(|finding| MALFORMED_IDS.contains(&finding.code.as_str())) {
        VerdictKind::Malformed
    } else if findings.iter().any(|finding| ABSENT_IDS.contains(&finding.code.as_str())) {
        VerdictKind::Absent
    } else if !findings.is_empty() {
        VerdictKind::Failed
    } else if f.license_impassable && f.license_impassable_declared {
        VerdictKind::Impassable
    } else if witnessed_core(&f) {
        VerdictKind::Witnessed
    } else {
        VerdictKind::Claimed
    };

    let sentence = sentence(kind, &f, &package.body);
    Verdict {
        kind,
        findings,
        evidence_statuses: evidence_statuses(package),
        assessment: assessment(&f, kind),
        sentence,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn all_codes_are_distinct_and_exhaustive() {
        let kinds = [
            VerdictKind::Unreadable,
            VerdictKind::Failed,
            VerdictKind::Claimed,
            VerdictKind::Witnessed,
            VerdictKind::Malformed,
            VerdictKind::Absent,
            VerdictKind::Impassable,
        ];
        let mut codes = BTreeSet::new();
        for kind in kinds {
            assert!(codes.insert(kind.as_code()));
        }
        assert_eq!(codes.len(), 7);
    }
}
