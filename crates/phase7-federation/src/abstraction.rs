//! The finite projection shared with the Prism app.
//!
//! Thirty-five digits in `{0,1,2}`. This module deliberately recomputes facts
//! from the package instead of calling `verdict::evaluate`; agreement between
//! the two implementations is asserted on every differential case.

use crate::package::*;
use crate::verdict::{Verdict, VerifyConfig};
use std::collections::BTreeSet;

/// Digit layout (all values are 0, 1 or 2):
/// 0–8 evidence status; 9 Phase 6 status; 10 pin map complete; 11 re-check
/// executable; 12 witness distinct; 13 consumer attested; 14 residual declared;
/// 15 receipt trust declared; 16 license boundary mapped and Phase 4
/// declaration present; 17 license impassable;
/// 18 impassable declared; 19 revocation declared; 20 replay bounded;
/// 21 transparency declared; 22 two distinct consumer pins; 23 cross-pin
/// explained; 24 attestation linked; 25 consumer is a distinct second party;
/// 26 silent trust transfer; 27 blind re-check; 28 receipt-as-proof; 29 pin
/// drift; 30 crossing claimed; 31 readable; 32 malformed; 33 witnessed claimed;
/// 34 all evidence witnessed.
pub const DIGITS: usize = 35;

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Abstracted {
    pub vector: String,
    pub code: u32,
    pub verdict: Verdict,
}

fn digit(value: bool) -> u32 {
    u32::from(value)
}

fn status_digit(status: EvidenceStatus) -> u32 {
    match status {
        EvidenceStatus::Absent => 0,
        EvidenceStatus::Claimed => 1,
        EvidenceStatus::Witnessed => 2,
    }
}

fn status(package: &FederationPackage, label: &str) -> EvidenceStatus {
    package
        .evidence
        .get(label)
        .map(|item| item.status)
        .unwrap_or(EvidenceStatus::Absent)
}

/// Mirrors `verdict::effective_evidence_status` without calling `evaluate`.
fn effective_status(package: &FederationPackage, label: &str) -> EvidenceStatus {
    if label == EVIDENCE_LICENSE && !package.body.license_declaration_is_declared() {
        EvidenceStatus::Absent
    } else {
        status(package, label)
    }
}

pub fn abstract_package(package: &FederationPackage, config: &VerifyConfig) -> Abstracted {
    let body = &package.body;
    let readable = config
        .supported_formats
        .iter()
        .any(|format| format == &package.format)
        && (config.supported_pin_shas.is_empty()
            || all_pins(body)
                .iter()
                .all(|pin| config.supported_pin_shas.iter().any(|known| known == pin)));
    let malformed = package.body_digest != compute_digest(body)
        || EVIDENCE_LABELS.iter().any(|label| {
            package.evidence.get(*label).is_some_and(|item| {
                item.status != EvidenceStatus::Absent
                    && item
                        .value
                        .as_ref()
                        .is_some_and(|value| compute_digest(value) != item.digest)
            })
        });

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
    let revocation_declared = is_git_sha(&body.revocation.authority_pin)
        && (body.revocation.cross_pin_propagation || body.revocation.residual_declared);
    let replay_bounded = body
        .revocation
        .freshness_bound
        .as_deref()
        .is_some_and(|text| !text.is_empty());
    let transparency_declared = match body.transparency.log.as_deref() {
        Some(log) if !log.is_empty() => body
            .transparency
            .inclusion_proof
            .as_deref()
            .is_some_and(|proof| !proof.is_empty()),
        _ => body.transparency.absent_declared,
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
        .all(|label| effective_status(package, label) == EvidenceStatus::Witnessed);

    let digits = [
        status_digit(effective_status(package, EVIDENCE_PIN_MAP)),
        status_digit(effective_status(package, EVIDENCE_PROTOCOL)),
        status_digit(effective_status(package, EVIDENCE_WITNESS_FORMAT)),
        status_digit(effective_status(package, EVIDENCE_RECEIPT_TRUST)),
        status_digit(effective_status(package, EVIDENCE_LICENSE)),
        status_digit(effective_status(package, EVIDENCE_REVOCATION)),
        status_digit(effective_status(package, EVIDENCE_TRANSPARENCY)),
        status_digit(effective_status(package, EVIDENCE_CROSS_PIN)),
        status_digit(effective_status(package, EVIDENCE_ATTESTATION)),
        body.phase6.status.digit(),
        digit(pin_map_complete),
        digit(recheck_executable),
        digit(witness_distinct),
        digit(witness_consumer_attested),
        digit(witness_residual_declared),
        digit(receipt_trust_declared),
        digit(license_mapped),
        digit(license_impassable),
        digit(license_impassable_declared),
        digit(revocation_declared),
        digit(replay_bounded),
        digit(transparency_declared),
        digit(cross_pin_two_distinct),
        digit(cross_pin_explained),
        digit(attestation_linked),
        digit(consumer_identity_distinct),
        digit(protocol.accepts_producer_receipt_without_recheck),
        digit(protocol.blind_recheck),
        digit(body.receipt_types.iter().any(|r| r.treated_as_kernel_proof)),
        digit(
            protocol.stale_pin_used
                || body.cross_pin_results.iter().any(|result| result.pin_drift),
        ),
        digit(body.claim.crossing_claimed),
        digit(readable),
        digit(malformed),
        digit(body.claim.witnessed_claimed),
        digit(all_evidence_witnessed),
    ];
    assert_eq!(digits.len(), DIGITS);
    let vector = digits
        .iter()
        .map(|value| char::from(b'0' + *value as u8))
        .collect();
    let code = verdict_from_digits(&digits);
    Abstracted {
        vector,
        code,
        verdict: Verdict {
            kind: kind_from_code(code),
            findings: Vec::new(),
            evidence_statuses: std::collections::BTreeMap::new(),
            assessment: Default::default(),
            sentence: String::new(),
        },
    }
}

pub fn verdict_from_digits(digits: &[u32]) -> u32 {
    let at = |index: usize| -> u32 { digits.get(index).copied().unwrap_or(9) };
    let absent = (0..=8).any(|index| at(index) == 0);
    let falsified = (at(9) == 0 && at(30) == 1)
        || at(26) == 1
        || at(27) == 1
        || at(28) == 1
        || at(29) == 1
        || at(10) != 1
        || at(11) != 1
        || at(12) != 1
        || at(13) != 1
        || at(14) != 1
        || at(15) != 1
        || at(16) != 1
        || at(24) != 1
        || (at(17) == 1 && at(18) != 1)
        || at(19) != 1
        || at(20) != 1
        || at(21) != 1
        || at(22) != 1
        || at(23) != 1
        || (at(33) == 1
            && (at(34) != 1 || at(25) != 1 || at(9) != 2 || at(17) == 1));
    let impassable = at(17) == 1 && at(18) == 1;
    let witnessed = at(9) == 2
        && at(34) == 1
        && at(10) == 1
        && at(11) == 1
        && at(12) == 1
        && at(13) == 1
        && at(14) == 1
        && at(15) == 1
        && at(16) == 1
        && at(17) == 0
        && at(19) == 1
        && at(20) == 1
        && at(21) == 1
        && at(22) == 1
        && at(23) == 1
        && at(24) == 1
        && at(25) == 1
        && at(26) == 0
        && at(27) == 0
        && at(28) == 0
        && at(29) == 0;

    if at(31) != 1 {
        0
    } else if at(32) == 1 {
        4
    } else if absent {
        5
    } else if falsified {
        1
    } else if impassable {
        6
    } else if witnessed {
        3
    } else {
        2
    }
}

pub fn kind_from_code(code: u32) -> crate::verdict::VerdictKind {
    use crate::verdict::VerdictKind::*;
    match code {
        0 => Unreadable,
        1 => Failed,
        2 => Claimed,
        3 => Witnessed,
        4 => Malformed,
        5 => Absent,
        6 => Impassable,
        _ => Unreadable,
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::fixtures::{valid_body, HEAD};

    #[test]
    fn abstraction_has_thirty_five_digits() {
        let mut package = FederationPackage::seal(valid_body());
        for label in EVIDENCE_LABELS {
            package.evidence.insert(
                label.to_string(),
                EvidenceItem::claimed(
                    "chain",
                    HEAD,
                    serde_json::to_value(&package.body).expect("serializes"),
                    compute_digest(&package.body),
                ),
            );
        }
        let projected = abstract_package(&package, &VerifyConfig::default());
        assert_eq!(projected.vector.len(), DIGITS);
        assert!(projected.vector.bytes().all(|b| (b'0'..=b'2').contains(&b)));
    }
}
