//! Deterministic Rust-generated vectors for the Prism replay bridge.
//!
//! Every case calls both `evaluate` and `abstract_package` and refuses to emit
//! a vector when they disagree. Curated cases cover each verdict code and each
//! Phase 7 failure taxonomy item; seeded cases perturb a valid package over the
//! boolean and status fields that the finite projection tracks.

use crate::abstraction::{abstract_package, DIGITS};
use crate::fixtures::{self, HEAD};
use crate::package::*;
use crate::producer::{EvidenceStatuses, ExternalObservationProducer, FederationObservation, PackageProducer};
use crate::verdict::{evaluate, VerifyConfig};
use serde::Serialize;

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct DifferentialCase {
    pub name: String,
    pub vector: String,
    pub code: u32,
    pub expected_text: String,
    pub package_digest: String,
}

pub fn expected_text(code: u32) -> &'static str {
    match code {
        0 => "phase7 unreadable",
        1 => "phase7 failed",
        2 => "boundary claimed",
        3 => "crossing witnessed",
        4 => "phase7 malformed",
        5 => "phase7 absent",
        6 => "license impassable",
        _ => "unknown verdict",
    }
}

pub fn case_from_package(
    name: &str,
    package: &FederationPackage,
    config: &VerifyConfig,
) -> DifferentialCase {
    let verdict = evaluate(package, config);
    let projected = abstract_package(package, config);
    assert_eq!(
        projected.code,
        verdict.kind.as_code(),
        "{}: Rust judge and finite projection disagree ({:?} vs code {})",
        name,
        verdict.kind,
        projected.code
    );
    assert_eq!(projected.vector.len(), DIGITS);
    DifferentialCase {
        name: name.to_string(),
        vector: projected.vector,
        code: verdict.kind.as_code(),
        expected_text: expected_text(verdict.kind.as_code()).to_string(),
        package_digest: compute_digest(package),
    }
}

fn seal(body: PackageBody, statuses: EvidenceStatuses, independent: bool) -> FederationPackage {
    let producer = ExternalObservationProducer {
        producer_id: if independent {
            "pipeline-q".to_string()
        } else {
            "chain".to_string()
        },
        host_class: HEAD.to_string(),
        independent,
        signature: if independent {
            Some("signature-digest-v1".to_string())
        } else {
            None
        },
    };
    producer
        .produce(FederationObservation { body, statuses })
        .expect("generated package seals")
}

fn with_body(name: &str, mutate: impl FnOnce(&mut PackageBody)) -> FederationPackage {
    let mut package = fixtures::valid_package();
    mutate(&mut package.body);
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
    let _ = name;
    package
}

fn absent_evidence(package: &mut FederationPackage, label: &str) {
    if let Some(item) = package.evidence.get_mut(label) {
        item.status = EvidenceStatus::Absent;
        item.value = None;
        item.digest.clear();
    }
}

fn curated_cases() -> Vec<DifferentialCase> {
    let config = VerifyConfig::default();
    let mut cases = Vec::new();
    let mut push = |name: &str, package: FederationPackage| {
        cases.push(case_from_package(name, &package, &config));
    };

    push("unrecognized-format", {
        let mut package = fixtures::valid_package();
        package.format = "phase7/unknown".to_string();
        package
    });
    push("unrecognized-pin", with_body("unrecognized-pin", |body| {
        body.phase6.birth_pin = "f".repeat(40);
    }));
    push("malformed-body-digest", {
        let mut package = fixtures::valid_package();
        package.body_digest = "0".repeat(64);
        package
    });
    push("malformed-evidence-digest", {
        let mut package = fixtures::valid_package();
        if let Some(item) = package.evidence.get_mut(EVIDENCE_PIN_MAP) {
            item.digest = "0".repeat(64);
        }
        package
    });
    push("absent-pin-map", {
        let mut package = fixtures::valid_package();
        absent_evidence(&mut package, EVIDENCE_PIN_MAP);
        package
    });
    push("absent-license-declaration", with_body("absent-license-declaration", |body| {
        body.license_declaration = None;
    }));
    push("license-declaration-mismatch", with_body("license-declaration-mismatch", |body| {
        body.license_declaration.as_mut().unwrap().artifact_license = "MIT".to_string();
    }));
    push("boundary-claimed", fixtures::valid_package());
    push("crossing-witnessed", fixtures::witnessed_package());
    push("license-impassable", with_body("license-impassable", |body| {
        for record in &mut body.license_records {
            record.impassable = true;
            record.impassable_declared = true;
        }
    }));
    push("blind-recheck", with_body("blind-recheck", |body| {
        body.protocol.blind_recheck = true;
    }));
    push("silent-trust-transfer", with_body("silent-trust-transfer", |body| {
        body.protocol.accepts_producer_receipt_without_recheck = true;
    }));
    push("receipt-as-proof", with_body("receipt-as-proof", |body| {
        body.receipt_types[0].treated_as_kernel_proof = true;
    }));
    push("undeclared-receipt-trust", with_body("undeclared-receipt-trust", |body| {
        body.receipt_types[0].assumption = None;
        body.receipt_types[0].evidence_status = None;
    }));
    push("unexplained-cross-pin", with_body("unexplained-cross-pin", |body| {
        body.cross_pin_results[0].explanation = None;
    }));
    push("genuine-cross-pin-failure", with_body("genuine-cross-pin-failure", |body| {
        body.cross_pin_results[0].explanation = Some(CrossPinExplanation::GenuineFailure);
    }));
    push("pin-drift", with_body("pin-drift", |body| {
        body.protocol.stale_pin_used = true;
    }));
    push("premature-federation", with_body("premature-federation", |body| {
        body.phase6.status = Phase6Status::NotClosed;
    }));
    push("witnessed-overclaim", with_body("witnessed-overclaim", |body| {
        body.claim.witnessed_claimed = true;
    }));
    push("hidden-transparency", with_body("hidden-transparency", |body| {
        body.transparency.log = None;
        body.transparency.absent_declared = false;
    }));
    push("revocation-island", with_body("revocation-island", |body| {
        body.revocation.cross_pin_propagation = false;
        body.revocation.residual_declared = false;
    }));
    push("replay-unbounded", with_body("replay-unbounded", |body| {
        body.revocation.freshness_bound = None;
    }));
    push("license-impassable-undeclared", with_body("license-impassable-undeclared", |body| {
        body.license_records[0].impassable = true;
        body.license_records[0].impassable_declared = false;
    }));
    push("unknown-license-artifact", with_body("unknown-license-artifact", |body| {
        body.license_records.push(LicenseRecord {
            artifact_id: "UNKNOWN".to_string(),
            license: "MIT".to_string(),
            redistribution_right: RedistributionRight::Public,
            impassable: false,
            impassable_declared: false,
        });
    }));
    push("witness-not-distinct", with_body("witness-not-distinct", |body| {
        body.witness_format.distinct_from_receipt = false;
    }));
    push("pin-map-incomplete", with_body("pin-map-incomplete", |body| {
        body.boundary_rows[0].recheck_id = None;
    }));

    cases
}

fn lcg(state: &mut u64) -> u64 {
    *state = state
        .wrapping_mul(6_364_136_223_846_793_005)
        .wrapping_add(1_442_695_040_888_963_407);
    *state >> 33
}

fn status_from(draw: u64) -> EvidenceStatus {
    match draw % 3 {
        0 => EvidenceStatus::Absent,
        1 => EvidenceStatus::Claimed,
        _ => EvidenceStatus::Witnessed,
    }
}

fn mutated_package(seed: u64) -> FederationPackage {
    let mut state = seed;
    let mut draw = || lcg(&mut state);
    let mut body = fixtures::valid_body();

    body.phase6.status = match draw() % 3 {
        0 => Phase6Status::NotClosed,
        1 => Phase6Status::Closed,
        _ => Phase6Status::Witnessed,
    };
    body.claim.witnessed_claimed = draw() % 2 == 0;

    if draw() % 5 == 0 {
        body.protocol.blind_recheck = true;
    }
    if draw() % 5 == 0 {
        body.protocol.stale_pin_used = true;
    }
    if draw() % 5 == 0 {
        body.protocol.accepts_producer_receipt_without_recheck = true;
    }
    if draw() % 5 == 0 {
        body.protocol.executable = false;
    }
    if draw() % 5 == 0 {
        body.boundary_rows[0].recheck_id = None;
    }
    if draw() % 5 == 0 {
        body.witness_format.distinct_from_receipt = false;
    }
    if draw() % 5 == 0 {
        body.witness_format.consumer_attested = false;
    }
    if draw() % 5 == 0 {
        body.witness_format.names_anchor = false;
    }
    if draw() % 5 == 0 {
        body.witness_format.names_recheck = false;
    }
    if draw() % 5 == 0 {
        body.witness_format.residual_trust = None;
    }
    if draw() % 5 == 0 {
        body.receipt_types[0].treated_as_kernel_proof = true;
    }
    if draw() % 5 == 0 {
        body.receipt_types[1].replay_resistant = false;
    }
    if draw() % 5 == 0 {
        body.license_records[0].impassable = true;
        body.license_records[0].impassable_declared = draw() % 2 == 0;
    }
    if draw() % 5 == 0 {
        body.license_records.push(LicenseRecord {
            artifact_id: "UNKNOWN".to_string(),
            license: "MIT".to_string(),
            redistribution_right: RedistributionRight::Public,
            impassable: false,
            impassable_declared: false,
        });
    }
    if draw() % 7 == 0 {
        body.license_declaration = None;
    } else if draw() % 11 == 0 {
        if let Some(declaration) = body.license_declaration.as_mut() {
            declaration.artifact_license = "MIT".to_string();
        }
    }
    if draw() % 5 == 0 {
        body.revocation.authority_pin = "not-a-git-sha".to_string();
    }
    if draw() % 5 == 0 {
        body.revocation.cross_pin_propagation = false;
        body.revocation.residual_declared = draw() % 2 == 0;
    }
    if draw() % 5 == 0 {
        body.revocation.freshness_bound = None;
    }
    if draw() % 5 == 0 {
        body.transparency.log = None;
        body.transparency.absent_declared = draw() % 2 == 0;
    }
    if draw() % 5 == 0 {
        body.cross_pin_results[0].pin_drift = true;
    }
    if draw() % 5 == 0 {
        body.cross_pin_results[0].explanation = Some(CrossPinExplanation::GenuineFailure);
    }
    if draw() % 5 == 0 {
        body.attestation.reproducible = false;
    }

    let statuses = EvidenceStatuses {
        pin_map: status_from(draw()),
        protocol: status_from(draw()),
        witness_format: status_from(draw()),
        receipt_trust: status_from(draw()),
        license: status_from(draw()),
        revocation: status_from(draw()),
        transparency: status_from(draw()),
        cross_pin: status_from(draw()),
        attestation: status_from(draw()),
    };
    seal(body, statuses, true)
}

pub fn generate_cases() -> Vec<DifferentialCase> {
    let config = VerifyConfig::default();
    let mut cases = curated_cases();
    for index in 0..64 {
        let seed = 0x5eed_1234_5678_9abc_u64.wrapping_add(index);
        let package = mutated_package(seed);
        cases.push(case_from_package(
            &format!("property-{index:03}"),
            &package,
            &config,
        ));
    }
    cases
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::collections::BTreeSet;

    #[test]
    fn every_case_is_a_valid_thirty_five_digit_projection() {
        for case in generate_cases() {
            assert_eq!(case.vector.len(), DIGITS, "{}", case.name);
            assert!(
                case.vector.bytes().all(|byte| (b'0'..=b'2').contains(&byte)),
                "{} has an out-of-range digit",
                case.name
            );
        }
    }

    #[test]
    fn every_verdict_code_is_exercised() {
        let codes: BTreeSet<u32> = generate_cases().iter().map(|case| case.code).collect();
        for code in 0..=6 {
            assert!(codes.contains(&code), "code {} has no generated case", code);
        }
    }

    #[test]
    fn replay_set_has_curated_and_seeded_cases() {
        let cases = generate_cases();
        assert!(cases.len() >= 64);
        assert!(cases.iter().any(|case| case.name == "crossing-witnessed"));
        assert!(cases.iter().any(|case| case.name == "license-impassable"));
        assert!(cases.iter().any(|case| case.name.starts_with("property-")));
    }
}
