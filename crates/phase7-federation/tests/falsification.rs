//! End-to-end negative controls for Phase 7.
//!
//! Each test plants exactly one defect in a valid package and asserts the
//! stable `P7-*` finding. The judge must refuse the crossing; the producer is
//! never asked to judge anything.

use phase7_federation::checks::*;
use phase7_federation::fixtures;
use phase7_federation::package::*;
use phase7_federation::{evaluate, VerdictKind, VerifyConfig};

fn config() -> VerifyConfig {
    VerifyConfig::default()
}

fn verdict(package: &FederationPackage) -> phase7_federation::Verdict {
    evaluate(package, &config())
}

fn reseal(package: &mut FederationPackage) {
    package.body_digest = compute_digest(&package.body);
    let values: Vec<(String, serde_json::Value)> = package
        .evidence
        .iter()
        .filter_map(|(label, item)| item.value.clone().map(|value| (label.clone(), value)))
        .collect();
    for (label, value) in values {
        if let Some(item) = package.evidence.get_mut(&label) {
            item.digest = compute_digest(&value);
        }
    }
}

fn mutated(mutate: impl FnOnce(&mut PackageBody)) -> FederationPackage {
    let mut package = fixtures::valid_package();
    mutate(&mut package.body);
    reseal(&mut package);
    package
}

fn assert_failed_with(package: &FederationPackage, id: &str) {
    let result = verdict(package);
    assert_eq!(result.kind, VerdictKind::Failed);
    assert!(
        result.findings.iter().any(|finding| finding.code == id),
        "expected {} in {:?}",
        id,
        result.findings
    );
}

#[test]
fn closes_claimed_without_a_second_party() {
    let result = verdict(&fixtures::valid_package());
    assert_eq!(result.kind, VerdictKind::Claimed);
    assert!(result.sentence.contains("no second-party crossing was witnessed"));
}

#[test]
fn closes_witnessed_with_all_evidence_and_a_distinct_consumer() {
    let result = verdict(&fixtures::witnessed_package());
    assert_eq!(result.kind, VerdictKind::Witnessed);
    assert_eq!(result.assessment.phase6, "witnessed");
    assert!(result.sentence.contains("Thompson residual"));
}

#[test]
fn declared_impassable_license_boundary_is_a_verdict_not_a_silent_step() {
    let package = mutated(|body| {
        for record in &mut body.license_records {
            record.impassable = true;
            record.impassable_declared = true;
        }
    });
    let result = verdict(&package);
    assert_eq!(result.kind, VerdictKind::Impassable);
    assert!(result.sentence.contains("impassable"));
}

#[test]
fn absent_phase4_license_declaration_is_absent_not_claimed() {
    let package = mutated(|body| body.license_declaration = None);
    let result = verdict(&package);
    assert_eq!(result.kind, VerdictKind::Absent);
    assert!(result
        .findings
        .iter()
        .any(|finding| finding.code == ABSENT_LICENSE_DECLARATION));
    assert_eq!(
        result.evidence_statuses.get(EVIDENCE_LICENSE).map(String::as_str),
        Some("absent")
    );
}

#[test]
fn incomplete_phase4_license_declaration_is_absent_not_witnessed() {
    let mut package = fixtures::witnessed_package();
    package
        .body
        .license_declaration
        .as_mut()
        .expect("valid fixture declares a license")
        .artifact_license
        .clear();
    reseal(&mut package);
    let result = verdict(&package);
    assert_eq!(result.kind, VerdictKind::Absent);
    assert!(result
        .findings
        .iter()
        .any(|finding| finding.code == ABSENT_LICENSE_DECLARATION));
}

#[test]
fn phase4_license_declaration_mismatch_is_falsified() {
    let package = mutated(|body| {
        body.license_declaration.as_mut().unwrap().artifact_license = "MIT".to_string();
    });
    let result = verdict(&package);
    assert_eq!(result.kind, VerdictKind::Failed);
    assert!(result
        .findings
        .iter()
        .any(|finding| finding.code == LICENSE_DECLARATION_MISMATCH));
}

#[test]
fn blind_recheck_is_falsified() {
    assert_failed_with(
        &mutated(|body| body.protocol.blind_recheck = true),
        BLIND_RECHECK,
    );
}

#[test]
fn silent_trust_transfer_is_falsified() {
    assert_failed_with(
        &mutated(|body| {
            body.protocol
                .accepts_producer_receipt_without_recheck = true
        }),
        SILENT_TRUST_TRANSFER,
    );
}

#[test]
fn receipt_as_kernel_proof_is_falsified() {
    assert_failed_with(
        &mutated(|body| body.receipt_types[0].treated_as_kernel_proof = true),
        RECEIPT_AS_PROOF,
    );
}

#[test]
fn receipt_without_a_trust_assumption_is_falsified() {
    assert_failed_with(
        &mutated(|body| {
            body.receipt_types[0].assumption = None;
            body.receipt_types[0].evidence_status = None;
        }),
        RECEIPT_TRUST_UNDECLARED,
    );
}

#[test]
fn unexplained_cross_pin_verdict_is_falsified() {
    assert_failed_with(
        &mutated(|body| body.cross_pin_results[0].explanation = None),
        CROSS_PIN_UNEXPLAINED,
    );
}

#[test]
fn genuine_cross_pin_failure_blocks_a_crossing_claim() {
    assert_failed_with(
        &mutated(|body| {
            body.cross_pin_results[0].explanation = Some(CrossPinExplanation::GenuineFailure)
        }),
        CROSS_PIN_GENUINE_FAILURE,
    );
}

#[test]
fn pin_drift_is_not_portability() {
    assert_failed_with(
        &mutated(|body| body.protocol.stale_pin_used = true),
        PIN_DRIFT,
    );
}

#[test]
fn premature_federation_is_falsified() {
    assert_failed_with(
        &mutated(|body| body.phase6.status = Phase6Status::NotClosed),
        PREMATURE_FEDERATION,
    );
}

#[test]
fn witnessed_claim_without_a_witnessed_phase6_is_falsified() {
    assert_failed_with(
        &mutated(|body| body.claim.witnessed_claimed = true),
        WITNESSED_CLAIM_UNSUPPORTED,
    );
}

#[test]
fn hidden_transparency_absence_is_falsified() {
    assert_failed_with(
        &mutated(|body| {
            body.transparency.log = None;
            body.transparency.absent_declared = false;
        }),
        TRANSPARENCY_HIDDEN,
    );
}

#[test]
fn revocation_island_is_falsified() {
    assert_failed_with(
        &mutated(|body| {
            body.revocation.cross_pin_propagation = false;
            body.revocation.residual_declared = false;
        }),
        REVOCATION_ISLAND,
    );
}

#[test]
fn unbounded_replay_window_is_falsified() {
    assert_failed_with(
        &mutated(|body| body.revocation.freshness_bound = None),
        REPLAY_UNBOUNDED,
    );
}

#[test]
fn undeclared_impassable_license_is_falsified() {
    assert_failed_with(
        &mutated(|body| {
            body.license_records[0].impassable = true;
            body.license_records[0].impassable_declared = false;
        }),
        LICENSE_IMPASSABLE_UNDECLARED,
    );
}

#[test]
fn license_record_for_an_unknown_artifact_is_falsified() {
    assert_failed_with(
        &mutated(|body| {
            body.license_records.push(LicenseRecord {
                artifact_id: "UNKNOWN".to_string(),
                license: "MIT".to_string(),
                redistribution_right: RedistributionRight::Public,
                impassable: false,
                impassable_declared: false,
            });
        }),
        LICENSE_UNMAPPED,
    );
}

#[test]
fn witness_that_is_only_a_receipt_is_falsified() {
    assert_failed_with(
        &mutated(|body| body.witness_format.distinct_from_receipt = false),
        WITNESS_NOT_DISTINCT,
    );
}

#[test]
fn portable_artifact_without_a_named_recheck_is_falsified() {
    assert_failed_with(
        &mutated(|body| body.boundary_rows[0].recheck_id = None),
        PORTABLE_WITHOUT_RECHECK,
    );
}

#[test]
fn corrupt_body_digest_is_malformed() {
    let mut package = fixtures::valid_package();
    package.body_digest = "0".repeat(64);
    assert_eq!(verdict(&package).kind, VerdictKind::Malformed);
}

#[test]
fn corrupt_evidence_digest_is_malformed() {
    let mut package = fixtures::valid_package();
    if let Some(item) = package.evidence.get_mut(EVIDENCE_ATTESTATION) {
        item.digest = "0".repeat(64);
    }
    assert_eq!(verdict(&package).kind, VerdictKind::Malformed);
}

#[test]
fn absent_evidence_is_absent_not_failed() {
    let mut package = fixtures::valid_package();
    if let Some(item) = package.evidence.get_mut(EVIDENCE_CROSS_PIN) {
        item.status = EvidenceStatus::Absent;
        item.value = None;
        item.digest.clear();
    }
    let result = verdict(&package);
    assert_eq!(result.kind, VerdictKind::Absent);
    assert!(result
        .findings
        .iter()
        .any(|finding| finding.code == ABSENT_CROSS_PIN));
}

#[test]
fn unrecognized_format_is_unreadable() {
    let mut package = fixtures::valid_package();
    package.format = "phase7/unknown".to_string();
    assert_eq!(verdict(&package).kind, VerdictKind::Unreadable);
}

#[test]
fn unrecognized_pin_is_unreadable() {
    let package = mutated(|body| body.protocol.anchor_pin = "f".repeat(40));
    assert_eq!(verdict(&package).kind, VerdictKind::Unreadable);
}

#[test]
fn evaluation_is_pure_and_has_no_timestamps() {
    let package = fixtures::valid_package();
    let first = serde_json::to_vec(&verdict(&package)).expect("serializes");
    let second = serde_json::to_vec(&verdict(&package)).expect("serializes");
    assert_eq!(first, second);
    let text = String::from_utf8(first).expect("utf8");
    assert!(!text.contains("timestamp"));
    assert!(!text.contains("observed_at"));
}

#[test]
fn evidence_statuses_are_a_sorted_total_map() {
    let result = verdict(&fixtures::valid_package());
    assert_eq!(result.evidence_statuses.len(), EVIDENCE_LABELS.len());
    let keys: Vec<&String> = result.evidence_statuses.keys().collect();
    let mut sorted = keys.clone();
    sorted.sort();
    assert_eq!(keys, sorted);
}
