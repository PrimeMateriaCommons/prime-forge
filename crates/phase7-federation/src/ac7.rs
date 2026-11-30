//! AC7.0–AC7.8 falsification checks. Each function is pure over `PackageBody`.
//!
//! These checks answer "is this claim contradicted by the package?", not "is
//! the crossing safe?" The latter is a verdict classification in `verdict.rs`.

use crate::checks::*;
use crate::package::*;
use std::collections::BTreeSet;

fn finding(ac: &str, code: &str, message: impl Into<String>) -> Finding {
    Finding::new(ac, code, message)
}

pub fn check_pin_boundary(body: &PackageBody) -> Vec<Finding> {
    let mut out = Vec::new();
    if body.boundary_rows.is_empty() {
        out.push(finding(
            "AC7.0",
            PIN_MAP_INCOMPLETE,
            "no artifacts are present in the pin-boundary map",
        ));
        return out;
    }
    let mut artifacts = BTreeSet::new();
    for row in &body.boundary_rows {
        if row.artifact_id.is_empty() || !artifacts.insert(row.artifact_id.clone()) {
            out.push(finding(
                "AC7.0",
                PIN_MAP_INCOMPLETE,
                format!("artifact {} has no unique row", row.artifact_id),
            ));
        }
        if !is_git_sha(&row.birth_pin) {
            out.push(finding(
                "AC7.0",
                PIN_MAP_INCOMPLETE,
                format!("artifact {} has no 40-character git birth pin", row.artifact_id),
            ));
        }
        for pin in &row.allowed_pins {
            if !is_git_sha(pin) {
                out.push(finding(
                    "AC7.0",
                    PIN_MAP_INCOMPLETE,
                    format!("artifact {} declares a non-git consumer pin", row.artifact_id),
                ));
            }
        }
        let crosses = row
            .allowed_pins
            .iter()
            .any(|pin| pin != &row.birth_pin);
        let recheck_named = row
            .recheck_id
            .as_deref()
            .is_some_and(|id| !id.is_empty());
        if crosses && !recheck_named {
            out.push(finding(
                "AC7.0",
                PORTABLE_WITHOUT_RECHECK,
                format!("artifact {} is portable without a named re-check", row.artifact_id),
            ));
        }
    }
    out
}

pub fn check_recheck(body: &PackageBody) -> Vec<Finding> {
    let mut out = Vec::new();
    let protocol = &body.protocol;
    if protocol.id.is_empty()
        || protocol.witness_id.is_empty()
        || !is_git_sha(&protocol.anchor_pin)
        || !is_git_sha(&protocol.wrapper_pin)
        || !protocol.executable
    {
        out.push(finding(
            "AC7.1",
            RECHECK_NOT_EXECUTABLE,
            "re-check protocol lacks an id, anchor, wrapper, witness or executable step",
        ));
    }
    for required in ["cone", "behavior", "receipt", "anchor"] {
        if !protocol.reestablishes.iter().any(|item| item == required) {
            out.push(finding(
                "AC7.1",
                RECHECK_NOT_EXECUTABLE,
                format!("re-check protocol does not re-establish {}", required),
            ));
        }
    }
    if protocol.accepts_producer_receipt_without_recheck {
        out.push(finding(
            "AC7.1",
            SILENT_TRUST_TRANSFER,
            "protocol accepts the producer receipt without a consumer re-check",
        ));
    }
    if protocol.blind_recheck {
        out.push(finding(
            "AC7.1",
            BLIND_RECHECK,
            "consumer wrapper does not know the producer's declared §4b extensions",
        ));
    }
    if protocol.stale_pin_used {
        out.push(finding(
            "AC7.1",
            PIN_DRIFT,
            "protocol reuses a verdict after the consumer pin moved",
        ));
    }
    out
}

pub fn check_witness(body: &PackageBody) -> Vec<Finding> {
    let mut out = Vec::new();
    let format = &body.witness_format;
    if format.id.is_empty() || !format.distinct_from_receipt {
        out.push(finding(
            "AC7.2",
            WITNESS_NOT_DISTINCT,
            "consumer witness is not distinct from the producer receipt",
        ));
    }
    if body.consumer_environments.is_empty()
        || !format.consumer_attested
        || !format.names_anchor
        || !format.names_recheck
    {
        out.push(finding(
            "AC7.2",
            WITNESS_NOT_CONSUMER_ATTESTED,
            "consumer witness does not name its verifier, anchor and re-check",
        ));
    }
    if format
        .residual_trust
        .as_deref()
        .is_none_or(|text| text.is_empty())
    {
        out.push(finding(
            "AC7.2",
            WITNESS_RESIDUAL_UNDECLARED,
            "consumer witness does not declare its residual trust",
        ));
    }
    out
}

pub fn check_receipt_trust(body: &PackageBody) -> Vec<Finding> {
    let mut out = Vec::new();
    if body.receipt_types.is_empty() {
        out.push(finding(
            "AC7.3",
            RECEIPT_TRUST_UNDECLARED,
            "no receipt type has a declared trust assumption",
        ));
    }
    for receipt in &body.receipt_types {
        let complete = receipt
            .assumption
            .as_deref()
            .is_some_and(|text| !text.is_empty())
            && receipt.evidence_status.is_some()
            && receipt
                .verifier_identity
                .as_deref()
                .is_some_and(|text| !text.is_empty())
            && receipt.replay_resistant;
        if !complete {
            out.push(finding(
                "AC7.3",
                RECEIPT_TRUST_UNDECLARED,
                format!("{:?} has an undeclared trust assumption", receipt.receipt_type),
            ));
        }
        if receipt.treated_as_kernel_proof {
            out.push(finding(
                "AC7.3",
                RECEIPT_AS_PROOF,
                format!("{:?} is cited as a kernel theorem", receipt.receipt_type),
            ));
        }
    }
    out
}

pub fn check_license(body: &PackageBody) -> Vec<Finding> {
    let mut out = Vec::new();
    if !body.license_declaration_is_declared() {
        out.push(finding(
            "AC7.4",
            ABSENT_LICENSE_DECLARATION,
            "Phase 4 license_declaration is absent or incomplete",
        ));
    } else if !body.license_declaration_matches_phase4() {
        out.push(finding(
            "AC7.4",
            LICENSE_DECLARATION_MISMATCH,
            "license declaration is inconsistent with the corrected Phase 4 PMC/Ξ premise",
        ));
    }
    let records: BTreeSet<&str> = body
        .boundary_rows
        .iter()
        .map(|row| row.artifact_id.as_str())
        .collect();
    for row in &body.boundary_rows {
        let mapped = body.license_records.iter().any(|record| {
            record.artifact_id == row.artifact_id && !record.license.is_empty()
        });
        if !mapped {
            out.push(finding(
                "AC7.4",
                LICENSE_UNMAPPED,
                format!("artifact {} has no license record", row.artifact_id),
            ));
        }
    }
    for record in &body.license_records {
        if record.impassable && !record.impassable_declared {
            out.push(finding(
                "AC7.4",
                LICENSE_IMPASSABLE_UNDECLARED,
                format!(
                    "artifact {} is license-impassable but the boundary is undeclared",
                    record.artifact_id
                ),
            ));
        }
        if !records.contains(record.artifact_id.as_str()) {
            out.push(finding(
                "AC7.4",
                LICENSE_UNMAPPED,
                format!("license record names unknown artifact {}", record.artifact_id),
            ));
        }
    }
    out
}

pub fn check_revocation(body: &PackageBody) -> Vec<Finding> {
    let mut out = Vec::new();
    let plan = &body.revocation;
    if !is_git_sha(&plan.authority_pin) || (!plan.cross_pin_propagation && !plan.residual_declared) {
        out.push(finding(
            "AC7.5",
            REVOCATION_ISLAND,
            "revocation cannot reach other pins and no residual is declared",
        ));
    }
    if plan
        .freshness_bound
        .as_deref()
        .is_none_or(|text| text.is_empty())
    {
        out.push(finding(
            "AC7.5",
            REPLAY_UNBOUNDED,
            "no freshness bound refuses replay of an old receipt",
        ));
    }
    out
}

pub fn check_transparency(body: &PackageBody) -> Vec<Finding> {
    let mut out = Vec::new();
    let declaration = &body.transparency;
    match declaration.log.as_deref() {
        Some(log) if !log.is_empty() => {
            if declaration
                .inclusion_proof
                .as_deref()
                .is_none_or(|proof| proof.is_empty())
            {
                out.push(finding(
                    "AC7.6",
                    TRANSPARENCY_HIDDEN,
                    "a transparency log is named but no inclusion-proof format is declared",
                ));
            }
        }
        _ => {
            if !declaration.absent_declared {
                out.push(finding(
                    "AC7.6",
                    TRANSPARENCY_HIDDEN,
                    "receipts are not publicly auditable and the absence is undeclared",
                ));
            }
        }
    }
    out
}

pub fn check_cross_pin(body: &PackageBody) -> Vec<Finding> {
    let mut out = Vec::new();
    let distinct_pins: BTreeSet<&str> = body
        .cross_pin_results
        .iter()
        .map(|result| result.pin.as_str())
        .collect();
    if distinct_pins.len() < 2 {
        out.push(finding(
            "AC7.7",
            CROSS_PIN_INSUFFICIENT,
            "fewer than two distinct consumer pins were re-checked",
        ));
    }
    for result in &body.cross_pin_results {
        let known_consumer = body.consumer_environments.iter().any(|consumer| {
            consumer.pin == result.pin && consumer.verifier_id == result.verifier_id
        });
        let explanation = match result.explanation.as_ref() {
            None => {
                out.push(finding(
                    "AC7.7",
                    CROSS_PIN_UNEXPLAINED,
                    format!("verdict under {} has no pin-map explanation", result.pin),
                ));
                None
            }
            Some(explanation) => Some(explanation),
        };
        if !known_consumer {
            out.push(finding(
                "AC7.7",
                CROSS_PIN_UNEXPLAINED,
                format!("verdict under {} names no declared consumer verifier", result.pin),
            ));
        }
        if explanation == Some(&CrossPinExplanation::GenuineFailure) && body.claim.crossing_claimed {
            out.push(finding(
                "AC7.7",
                CROSS_PIN_GENUINE_FAILURE,
                format!("genuine failure under {} cannot support a crossing claim", result.pin),
            ));
        }
        if result.pin_drift {
            out.push(finding(
                "AC7.7",
                PIN_DRIFT,
                format!("verdict under {} was reused after pin drift", result.pin),
            ));
        }
    }
    out
}

pub fn check_attestation(body: &PackageBody) -> Vec<Finding> {
    let mut out = Vec::new();
    let attestation = &body.attestation;
    if !is_sha256(&attestation.phase6_attestation_digest)
        || attestation.phase6_attestation_digest != body.phase6.attestation_digest
        || !attestation.reproducible
    {
        out.push(finding(
            "AC7.8",
            ATTESTATION_UNLINKED,
            "federation attestation does not reproduce the Phase 6 attestation",
        ));
    }
    let anchors: BTreeSet<&str> = attestation
        .consumer_anchors
        .iter()
        .map(String::as_str)
        .collect();
    for consumer in &body.consumer_environments {
        if !anchors.contains(consumer.anchor_pin.as_str()) {
            out.push(finding(
                "AC7.8",
                ATTESTATION_UNLINKED,
                format!("consumer {} anchor is not attested", consumer.consumer_id),
            ));
        }
    }
    out
}

pub fn check_precondition(body: &PackageBody) -> Vec<Finding> {
    let mut out = Vec::new();
    if body.phase6.status == Phase6Status::NotClosed && body.claim.crossing_claimed {
        out.push(finding(
            "AC7.0",
            PREMATURE_FEDERATION,
            "Phase 6 is not closed but a crossing is claimed",
        ));
    }
    if body.claim.witnessed_claimed && body.phase6.status != Phase6Status::Witnessed {
        out.push(finding(
            "AC7.2",
            WITNESSED_CLAIM_UNSUPPORTED,
            "Phase 6 is not witnessed but the crossing is claimed as witnessed",
        ));
    }
    out
}

pub fn all_findings(body: &PackageBody) -> Vec<Finding> {
    let mut out = check_pin_boundary(body);
    out.extend(check_recheck(body));
    out.extend(check_witness(body));
    out.extend(check_receipt_trust(body));
    out.extend(check_license(body));
    out.extend(check_revocation(body));
    out.extend(check_transparency(body));
    out.extend(check_cross_pin(body));
    out.extend(check_attestation(body));
    out.extend(check_precondition(body));
    out
}
