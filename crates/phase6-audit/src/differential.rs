//! Property-based cases for the Rust ↔ Prism differential test.
//!
//! A case is generated from the package schema, never copied from a real
//! run. Every case carries the finite Prism vector and the verdict code the
//! Rust judge produced; the bridge replays the vector against the built Prism
//! holo and requires the same code. This exercises falsification branches,
//! not just the happy path.

use crate::package::*;
use crate::producer::{
    EvidenceStatuses, ExternalObservationProducer, PackageProducer, RegenerationObservation,
};
use crate::tests_support::valid_observation;
use crate::verdict::{VerdictKind, VerifyConfig};
use crate::{abstract_package, evaluate};
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct DifferentialCase {
    pub name: String,
    pub vector: String,
    pub code: u32,
    pub expected_text: String,
    pub package_digest: String,
}

pub fn expected_text(code: u32) -> &'static str {
    match code {
        0 => "phase6 unreadable",
        1 => "phase6 failed",
        2 => "phase6 non-convergent",
        3 => "closed claimed",
        4 => "closed witnessed",
        5 => "phase6 malformed",
        6 => "phase6 absent",
        _ => "unknown verdict",
    }
}

fn code_text(kind: VerdictKind) -> u32 {
    kind.as_code()
}

fn case_from_package(
    name: &str,
    package: &Phase6Package,
    config: &VerifyConfig,
) -> DifferentialCase {
    let verdict = evaluate(package, config);
    let abstracted = abstract_package(package, config);
    assert_eq!(
        abstracted.code,
        code_text(verdict.kind),
        "case {} diverged: Rust={:?} abstraction={}",
        name,
        verdict.kind,
        abstracted.code
    );
    DifferentialCase {
        name: name.to_string(),
        vector: abstracted.vector,
        code: abstracted.code,
        expected_text: expected_text(abstracted.code).to_string(),
        package_digest: package.content_digest.clone(),
    }
}

fn seal(
    name: &str,
    observation: RegenerationObservation,
    config: &VerifyConfig,
    independent: bool,
    signature: bool,
) -> DifferentialCase {
    let signature = if signature {
        Some(digest_bytes(format!("{}-signature", name).as_bytes()))
    } else {
        None
    };
    let producer = ExternalObservationProducer {
        producer_id: if independent { "pipeline-q" } else { "chain" }.to_string(),
        host_class: "host-class-test".to_string(),
        independent,
        signature: signature.clone(),
    };
    let package = producer
        .produce(observation)
        .unwrap_or_else(|error| panic!("case {} could not be sealed: {}", name, error));
    case_from_package(name, &package, config)
}

fn ddc_observation() -> RegenerationObservation {
    let mut observed = valid_observation();
    let signature = digest_bytes(b"ddc-signature");
    observed.scope.second_pipeline = Some("pipeline-q".to_string());
    observed.thompson.mode = ThompsonMode::DdcEstablished;
    observed.thompson.pipeline_id = Some("pipeline-q".to_string());
    observed.thompson.residual_text = None;
    observed.thompson.second_party_signature = Some(signature);
    observed.thompson.independence_evidence = vec![IndependenceEvidence {
        description: "independent pipeline".to_string(),
        digest: digest_bytes(b"independence"),
    }];
    observed.claim.non_injection_claimed = true;
    observed.claim.witnessed_claimed = true;
    observed.statuses = EvidenceStatuses {
        iterations: EvidenceStatus::Witnessed,
        cross_tool: EvidenceStatus::Witnessed,
        manifest: EvidenceStatus::Witnessed,
        thompson: EvidenceStatus::Witnessed,
        outside_scope: EvidenceStatus::Witnessed,
    };
    observed
}

/// A DDC package whose iterations item is self-produced while every other
/// item is witnessed. `witnessed_claimed` is varied to separate the
/// all-witnessed rule from the unsupported witnessed-claim finding.
fn partial_witness_package(witnessed_claimed: bool) -> Phase6Package {
    let package = ExternalObservationProducer {
        producer_id: "pipeline-q".to_string(),
        host_class: "host-class-test".to_string(),
        independent: true,
        signature: Some(digest_bytes(b"partial-evidence-signature")),
    }
    .produce(ddc_observation())
    .expect("witnessed fixture seals");
    let mut body = package.body.clone();
    let iterations = body
        .iterations
        .value
        .clone()
        .expect("witnessed fixture has iterations");
    let digest = digest_bytes(&serde_json::to_vec(&iterations).expect("iterations serialize"));
    body.iterations = EvidenceItem::claimed("chain", "host-class-test", iterations, digest);
    body.claim.witnessed_claimed = witnessed_claimed;
    Phase6Package::seal(body)
}

fn all_witnessed_residual() -> RegenerationObservation {
    let mut observed = valid_observation();
    observed.statuses = EvidenceStatuses {
        iterations: EvidenceStatus::Witnessed,
        cross_tool: EvidenceStatus::Witnessed,
        manifest: EvidenceStatus::Witnessed,
        thompson: EvidenceStatus::Witnessed,
        outside_scope: EvidenceStatus::Witnessed,
    };
    observed
}

/// Deterministic, seeded perturbations of the schema. The seed is fixed so
/// the case set is reproducible across pins and machines.
fn lcg(state: &mut u64) -> u64 {
    *state = state.wrapping_mul(6364136223846793005).wrapping_add(1442695040888963407);
    *state >> 32
}

fn property_case(state: &mut u64, index: usize) -> RegenerationObservation {
    let mut observed = valid_observation();
    let mut draw = || (lcg(state) % 3) as u32;
    observed.statuses = EvidenceStatuses {
        iterations: match draw() {
            0 => EvidenceStatus::Absent,
            1 => EvidenceStatus::Claimed,
            _ => EvidenceStatus::Witnessed,
        },
        cross_tool: match draw() {
            0 => EvidenceStatus::Absent,
            1 => EvidenceStatus::Claimed,
            _ => EvidenceStatus::Witnessed,
        },
        manifest: match draw() {
            0 => EvidenceStatus::Absent,
            1 => EvidenceStatus::Claimed,
            _ => EvidenceStatus::Witnessed,
        },
        thompson: match draw() {
            0 => EvidenceStatus::Absent,
            1 => EvidenceStatus::Claimed,
            _ => EvidenceStatus::Witnessed,
        },
        outside_scope: match draw() {
            0 => EvidenceStatus::Absent,
            1 => EvidenceStatus::Claimed,
            _ => EvidenceStatus::Witnessed,
        },
    };
    observed.claim.stability_claimed = draw() != 0;
    observed.claim.cleanliness_claimed = draw() != 0;
    observed.claim.non_injection_claimed = draw() == 2;
    observed.claim.witnessed_claimed = draw() == 2;
    observed.claim.byte_fixed_point_claimed = draw() != 0;
    observed.scope.phase5_externally_closed = draw() != 0;
    observed.termination.budget_exhausted = draw() == 2;
    observed.termination.termination_recorded = draw() != 0;
    if draw() == 2 {
        observed.termination.declared_classification = ConvergenceClass::Divergent;
    }
    if draw() == 2 {
        observed.thompson.mode = ThompsonMode::DdcEstablished;
        observed.scope.second_pipeline = Some("pipeline-q".to_string());
        observed.thompson.pipeline_id = Some("pipeline-q".to_string());
    }
    let _ = index;
    observed
}

/// The full generated suite: curated negative controls plus seeded property
/// cases. Every case asserts agreement between the verifier and its Prism
/// projection before it is emitted to the bridge.
pub fn generate_cases() -> Vec<DifferentialCase> {
    let mut cases = Vec::new();
    let default = VerifyConfig::default();

    let unreadable_config = VerifyConfig {
        supported_formats: vec!["phase6/package/2".to_string()],
        supported_pin_shas: Vec::new(),
    };
    let valid = ExternalObservationProducer {
        producer_id: "fixture".to_string(),
        host_class: "host-class-test".to_string(),
        independent: false,
        signature: None,
    }
    .produce(valid_observation())
    .expect("fixture seals");
    cases.push(case_from_package(
        "unrecognized-format",
        &valid,
        &unreadable_config,
    ));
    let unknown_pin_config = VerifyConfig {
        supported_formats: vec![PACKAGE_FORMAT.to_string()],
        supported_pin_shas: vec!["0".repeat(40)],
    };
    cases.push(case_from_package(
        "unrecognized-pin",
        &valid,
        &unknown_pin_config,
    ));
    let mut corrupt = valid.clone();
    corrupt.body.scope.convergence_budget += 1;
    cases.push(case_from_package("malformed-digest", &corrupt, &default));

    cases.push(seal("closed-claimed", valid_observation(), &default, false, false));
    cases.push(seal("closed-witnessed", ddc_observation(), &default, true, true));
    cases.push(seal(
        "all-witnessed-residual",
        all_witnessed_residual(),
        &default,
        true,
        true,
    ));

    cases.push(case_from_package(
        "ddc-partial-evidence",
        &partial_witness_package(false),
        &default,
    ));
    cases.push(case_from_package(
        "ddc-partial-evidence-claimed",
        &partial_witness_package(true),
        &default,
    ));

    let mut absent = valid_observation();
    absent.statuses.thompson = EvidenceStatus::Absent;
    cases.push(seal("thompson-absent", absent, &default, false, false));

    let mut outside_absent = valid_observation();
    outside_absent.statuses.outside_scope = EvidenceStatus::Absent;
    cases.push(seal(
        "outside-scope-absent",
        outside_absent,
        &default,
        false,
        false,
    ));

    let mut cone = valid_observation();
    cone.iterations[0].pirtm.cone_map.push("Forbidden.axiom".to_string());
    cone.difference_classifications.push(DifferenceClassification {
        tool: "pirtm".to_string(),
        field: "cone".to_string(),
        class: DifferenceClass::ConeExpandedUndeclared,
        witness: None,
    });
    cone.manifest.observed_cone.push("Forbidden.axiom".to_string());
    cases.push(seal("cone-expansion-unspecified", cone, &default, false, false));

    let mut oscillation = valid_observation();
    let first = oscillation.iterations[0].clone();
    let mut second = first.clone();
    second.round = 2;
    second.pirtm.attestation_hash = digest_bytes(b"alternate");
    let mut third = first.clone();
    third.round = 3;
    oscillation.iterations.push(second);
    oscillation.iterations.push(third);
    oscillation.termination.iteration_count = 3;
    cases.push(seal(
        "oscillation-labeled-fixed",
        oscillation,
        &default,
        false,
        false,
    ));

    let mut cross = valid_observation();
    cross.cross_tool.lexlean_from_pirtm_hash = digest_bytes(b"different");
    cases.push(seal(
        "cross-tool-inconsistent",
        cross,
        &default,
        false,
        false,
    ));

    let mut byte = valid_observation();
    byte.iterations[0].pirtm.attestation_hash = digest_bytes(b"changed");
    byte.difference_classifications.push(DifferenceClassification {
        tool: "pirtm".to_string(),
        field: "attestation".to_string(),
        class: DifferenceClass::HostNormalized,
        witness: Some("timestamp".to_string()),
    });
    byte.iterations[0].normalization_witness = Some("timestamp".to_string());
    cases.push(seal("byte-overclaim", byte, &default, false, false));

    let mut premature = valid_observation();
    premature.scope.phase5_externally_closed = false;
    cases.push(seal("premature-phase6", premature, &default, false, false));

    let mut host = valid_observation();
    host.scope.declared_host_class = "host-class-other".to_string();
    cases.push(seal("host-mismatch", host, &default, false, false));

    let mut unsigned = ddc_observation();
    unsigned.thompson.second_party_signature = None;
    cases.push(seal("ddc-unsigned", unsigned, &default, true, true));

    let mut exhausted = valid_observation();
    exhausted.termination.budget_exhausted = true;
    cases.push(seal("budget-exhausted", exhausted, &default, false, false));

    let mut nonconvergent = valid_observation();
    let first_round = nonconvergent.iterations[0].clone();
    let mut different_round = first_round.clone();
    different_round.round = 2;
    different_round.pirtm.attestation_hash = digest_bytes(b"different");
    nonconvergent.iterations[1] = different_round;
    nonconvergent.termination.declared_classification = ConvergenceClass::Chaotic;
    nonconvergent.claim.byte_fixed_point_claimed = false;
    cases.push(seal(
        "non-convergent-recorded",
        nonconvergent,
        &default,
        false,
        false,
    ));

    let mut divergent = valid_observation();
    let first = divergent.iterations[0].clone();
    let mut second = first.clone();
    second.round = 2;
    second.pirtm.attestation_hash = digest_bytes(b"d1");
    let mut third = second.clone();
    third.round = 3;
    third.pirtm.attestation_hash = digest_bytes(b"d2");
    divergent.iterations = vec![first, second, third];
    divergent.termination.iteration_count = 3;
    divergent.termination.declared_classification = ConvergenceClass::Divergent;
    cases.push(seal("divergent-recorded", divergent, &default, false, false));

    let mut state = 0x5eed_1234_5678_9abc_u64;
    for index in 0..64 {
        let observed = property_case(&mut state, index);
        let witnessed = [
            observed.statuses.iterations,
            observed.statuses.cross_tool,
            observed.statuses.manifest,
            observed.statuses.thompson,
            observed.statuses.outside_scope,
        ]
        .contains(&EvidenceStatus::Witnessed);
        cases.push(seal(
            &format!("property-{:03}", index),
            observed,
            &default,
            witnessed,
            witnessed,
        ));
    }
    cases
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn every_generated_case_agrees_with_its_projection() {
        let cases = generate_cases();
        assert!(cases.len() >= 64);
        let mut codes = std::collections::BTreeSet::new();
        for case in cases {
            assert_eq!(case.vector.len(), 22, "case {}", case.name);
            assert!(case.vector.bytes().all(|byte| (b'0'..=b'2').contains(&byte)));
            codes.insert(case.code);
        }
        // The suite must exercise more than the happy path.
        assert!(codes.contains(&0), "no unreadable case generated");
        assert!(codes.contains(&1), "no falsification case generated");
        assert!(codes.contains(&2), "no non-convergence case generated");
        assert!(codes.contains(&3), "no claimed case generated");
        assert!(codes.contains(&4), "no witnessed case generated");
        assert!(codes.contains(&5), "no malformed case generated");
        assert!(codes.contains(&6), "no absent case generated");
    }

    #[test]
    fn partial_ddc_evidence_does_not_close_witnessed() {
        let config = VerifyConfig::default();
        let package = partial_witness_package(false);
        let verdict = evaluate(&package, &config);
        assert_eq!(verdict.kind, VerdictKind::Claimed);
        assert!(verdict.findings.is_empty());
        assert_eq!(abstract_package(&package, &config).code, 3);

        let overclaimed = partial_witness_package(true);
        let verdict = evaluate(&overclaimed, &config);
        assert_eq!(verdict.kind, VerdictKind::Failed);
        assert!(verdict.findings.iter().any(|finding| {
            finding.code == crate::checks::WITNESSED_CLAIM_UNSUPPORTED
        }));
        assert_eq!(abstract_package(&overclaimed, &config).code, 1);
    }
}
