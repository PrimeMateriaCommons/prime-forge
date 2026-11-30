//! End-to-end falsification of the Phase 6 judge.
//!
//! Each test plants one defect in an otherwise closed package and asserts the
//! judge refuses it. These are synthetic packages; they are negative controls
//! for the verifier, not claims about the chain.

use phase6_audit::package::*;
use phase6_audit::producer::{
    EvidenceStatuses, ExternalObservationProducer, PackageProducer, RegenerationObservation,
};
use phase6_audit::{evaluate, VerdictKind, VerifyConfig};

const HOST: &str = "host-class-test";

fn h(tag: &str) -> String {
    digest_bytes(tag.as_bytes())
}

fn sha(seed: u64) -> String {
    format!("{:040x}", seed)
}

fn snapshot(tag: &str, cone: &[String]) -> ArtifactSnapshot {
    ArtifactSnapshot {
        attestation_hash: h(tag),
        cone_map: cone.to_vec(),
        corpus_results: vec![CorpusResult {
            input_id: "accepted_module".to_string(),
            output_hash: h(&format!("result-{}", tag)),
        }],
        parent_cone_digest: cone_digest(cone),
    }
}

fn triple(tag: &str, cone: &[String]) -> TripleSnapshot {
    TripleSnapshot {
        pirtm: snapshot(&format!("pirtm-{}", tag), cone),
        lexlean: snapshot(&format!("lexlean-{}", tag), cone),
        pmc_psi: snapshot(&format!("pmc-{}", tag), cone),
    }
}

fn observation() -> RegenerationObservation {
    let cone = vec![
        "Quot.sound".to_string(),
        "propext".to_string(),
        "Classical.choice".to_string(),
    ];
    let baseline = triple("v2", &cone);
    let anchors = PhaseAnchors {
        phase0_anchor: h("phase0"),
        phase1_parent_register: h("phase1"),
        phase2_package: h("phase2"),
        phase4_package: h("phase4"),
        phase5_package: h("phase5"),
        pin_set: vec![ToolchainPin {
            name: "pirtm".to_string(),
            commit_sha: sha(1),
        }],
    };
    let claim = DeliverableClaim {
        stability_claimed: true,
        cleanliness_claimed: true,
        non_injection_claimed: false,
        witnessed_claimed: false,
        byte_fixed_point_claimed: true,
        host_class: HOST.to_string(),
        pin_set_digest: pin_set_digest(&anchors.pin_set),
    };
    RegenerationObservation {
        anchors,
        scope: ScopeDeclaration {
            claimed_notion: FixedPointNotion::Byte,
            convergence_budget: 4,
            declared_host_class: HOST.to_string(),
            manifest_version: "4.1".to_string(),
            second_pipeline: None,
            phase5_externally_closed: true,
        },
        baseline: baseline.clone(),
        iterations: vec![
            IterationRecord {
                round: 1,
                pirtm: baseline.pirtm.clone(),
                lexlean: baseline.lexlean.clone(),
                pmc_psi: baseline.pmc_psi.clone(),
                normalization_witness: None,
            },
            IterationRecord {
                round: 2,
                pirtm: baseline.pirtm.clone(),
                lexlean: baseline.lexlean.clone(),
                pmc_psi: baseline.pmc_psi.clone(),
                normalization_witness: None,
            },
        ],
        difference_classifications: Vec::new(),
        cross_tool: CrossToolConsistency {
            lexlean_from_pirtm_hash: h("lexlean-v3"),
            lexlean_from_lexlean_hash: h("lexlean-v3"),
            pmc_from_pirtm_hash: h("pmc-v3"),
            pmc_from_pmc_hash: h("pmc-v3"),
            classified_differences: Vec::new(),
        },
        manifest: ManifestVerdict {
            gate3_verdict: Gate3Verdict::Certified,
            manifest_version: "4.1".to_string(),
            manifest: ManifestCone {
                section4: vec!["Quot.sound".to_string(), "propext".to_string()],
                section4b: vec![Section4bEntry {
                    name: "Classical.choice".to_string(),
                    justification: Section4bJustification::Necessary,
                }],
            },
            observed_cone: cone,
            over_declared: Vec::new(),
        },
        thompson: ThompsonDeclaration {
            mode: ThompsonMode::DeclaredResidual,
            pipeline_id: None,
            independence_evidence: Vec::new(),
            residual_text: Some(RESIDUAL_TEXT.to_string()),
            second_party_signature: None,
        },
        outside_scope: OutsideScopeRegister {
            digest: h("outside"),
            entry_count: 2,
        },
        termination: TerminationRecord {
            declared_classification: ConvergenceClass::FixedPoint,
            iteration_count: 2,
            budget_exhausted: false,
            termination_recorded: true,
        },
        claim,
        statuses: EvidenceStatuses::default(),
    }
}

fn seal(mut observed: RegenerationObservation, independent: bool, signature: Option<String>) -> Phase6Package {
    let producer = ExternalObservationProducer {
        producer_id: if independent { "pipeline-q" } else { "chain" }.to_string(),
        host_class: HOST.to_string(),
        independent,
        signature,
    };
    observed.claim.host_class = HOST.to_string();
    producer.produce(observed).expect("fixture seals")
}

fn verdict(observed: RegenerationObservation) -> phase6_audit::Verdict {
    let package = seal(observed, false, None);
    evaluate(&package, &VerifyConfig::default())
}

#[test]
fn a_manifest_conforming_fixed_point_closes_claimed() {
    let result = verdict(observation());
    assert_eq!(result.kind, VerdictKind::Claimed);
    assert!(result.findings.is_empty());
    assert!(!result.claims.non_injection_established);
    assert!(result.delivery_sentence.contains("declared as a residual assumption"));
    assert_eq!(result.evidence_status.get("thompson").unwrap(), "claimed");
}

#[test]
fn fully_witnessed_ddc_closes_witnessed() {
    let mut observed = observation();
    let signature = h("second-party-signature");
    observed.scope.second_pipeline = Some("pipeline-q".to_string());
    observed.thompson.mode = ThompsonMode::DdcEstablished;
    observed.thompson.pipeline_id = Some("pipeline-q".to_string());
    observed.thompson.residual_text = None;
    observed.thompson.second_party_signature = Some(signature.clone());
    observed.thompson.independence_evidence = vec![IndependenceEvidence {
        description: "independent lexlean built from a separate source tree".to_string(),
        digest: h("independence"),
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

    let package = seal(observed, true, Some(signature));
    let result = evaluate(&package, &VerifyConfig::default());
    assert_eq!(result.kind, VerdictKind::Witnessed);
    assert!(result.claims.non_injection_established);
    assert!(result.delivery_sentence.contains("established by DDC with pipeline pipeline-q"));
}

#[test]
fn hidden_thompson_residual_is_absent_not_failed() {
    let mut observed = observation();
    observed.statuses.thompson = EvidenceStatus::Absent;
    let result = verdict(observed);
    assert_eq!(result.kind, VerdictKind::Absent);
    assert!(result
        .findings
        .iter()
        .any(|finding| finding.code == phase6_audit::checks::THOMPSON_ABSENT));
}

#[test]
fn corrupt_body_digest_is_malformed_not_failed() {
    let mut package = seal(observation(), false, None);
    package.body.scope.convergence_budget += 1;
    let result = evaluate(&package, &VerifyConfig::default());
    assert_eq!(result.kind, VerdictKind::Malformed);
    assert_eq!(
        result.findings[0].code,
        phase6_audit::checks::MALFORMED_BODY_DIGEST
    );
}

#[test]
fn corrupt_evidence_digest_is_malformed_not_absent() {
    let mut package = seal(observation(), false, None);
    package.body.manifest.digest = Some(digest_bytes(b"tampered"));
    let package = Phase6Package::seal(package.body);
    let result = evaluate(&package, &VerifyConfig::default());
    assert_eq!(result.kind, VerdictKind::Malformed);
    assert!(result
        .findings
        .iter()
        .any(|finding| finding.code == phase6_audit::checks::EVIDENCE_DIGEST_MISMATCH));
}

#[test]
fn oscillation_labeled_fixed_point_fails() {
    let mut observed = observation();
    let first = observed.iterations[0].clone();
    let mut second = first.clone();
    second.round = 2;
    second.pirtm.attestation_hash = h("alternate");
    let mut third = first.clone();
    third.round = 3;
    observed.iterations.push(second);
    observed.iterations.push(third);
    observed.termination.iteration_count = 3;
    let result = verdict(observed);
    assert_eq!(result.kind, VerdictKind::Failed);
    assert!(result
        .findings
        .iter()
        .any(|finding| finding.code == phase6_audit::checks::OSCILLATION_LABELED_FIXED));
}

#[test]
fn undeclared_cone_expansion_fails() {
    let mut observed = observation();
    observed.iterations[0].pirtm.cone_map.push("Forbidden.axiom".to_string());
    observed.difference_classifications.push(DifferenceClassification {
        tool: "pirtm".to_string(),
        field: "cone".to_string(),
        class: DifferenceClass::ConeExpandedUndeclared,
        witness: None,
    });
    observed.manifest.observed_cone.push("Forbidden.axiom".to_string());
    let result = verdict(observed);
    assert_eq!(result.kind, VerdictKind::Failed);
    assert!(result
        .findings
        .iter()
        .any(|finding| finding.code == phase6_audit::checks::CONE_EXPANSION_UNDECLARED));
}

#[test]
fn cross_tool_inconsistency_fails() {
    let mut observed = observation();
    observed.cross_tool.lexlean_from_pirtm_hash = h("different-lexlean");
    let result = verdict(observed);
    assert_eq!(result.kind, VerdictKind::Failed);
    assert!(result
        .findings
        .iter()
        .any(|finding| finding.code == phase6_audit::checks::LEXLEAN_PATH_INCONSISTENT));
}

#[test]
fn byte_claim_with_different_hashes_fails() {
    let mut observed = observation();
    observed.iterations[0].pirtm.attestation_hash = h("different-pirtm");
    observed.difference_classifications.push(DifferenceClassification {
        tool: "pirtm".to_string(),
        field: "attestation".to_string(),
        class: DifferenceClass::HostNormalized,
        witness: Some("timestamp normalization".to_string()),
    });
    observed.iterations[0].normalization_witness = Some("timestamp normalization".to_string());
    let result = verdict(observed);
    assert_eq!(result.kind, VerdictKind::Failed);
    assert!(result
        .findings
        .iter()
        .any(|finding| finding.code == phase6_audit::checks::BYTE_CLAIM_CONTRADICTED));
}

#[test]
fn host_mixed_evidence_fails() {
    let mut package = seal(observation(), false, None);
    package.body.thompson.provenance.host_class = "host-class-other".to_string();
    // A synthetic negative control is resealed so the digest guard does not
    // mask the host-class check being tested.
    let package = Phase6Package::seal(package.body);
    let result = evaluate(&package, &VerifyConfig::default());
    assert_eq!(result.kind, VerdictKind::Failed);
    assert!(result
        .findings
        .iter()
        .any(|finding| finding.code == phase6_audit::checks::EVIDENCE_HOST_MISMATCH));
}

#[test]
fn premature_phase6_fails() {
    let mut observed = observation();
    observed.scope.phase5_externally_closed = false;
    let result = verdict(observed);
    assert_eq!(result.kind, VerdictKind::Failed);
    assert!(result
        .findings
        .iter()
        .any(|finding| finding.code == phase6_audit::checks::PREMATURE_PHASE6));
}

#[test]
fn unrecognized_package_format_is_cannot_read() {
    let mut package = seal(observation(), false, None);
    package.format = "phase6/package/0".to_string();
    let result = evaluate(&package, &VerifyConfig::default());
    assert_eq!(result.kind, VerdictKind::Unreadable);
    assert_eq!(result.findings[0].code, phase6_audit::checks::UNREADABLE_FORMAT);
}

#[test]
fn unrecognized_pin_is_cannot_read_not_a_failure() {
    let package = seal(observation(), false, None);
    let config = VerifyConfig {
        supported_formats: VerifyConfig::default().supported_formats,
        supported_pin_shas: vec![sha(999)],
    };
    let result = evaluate(&package, &config);
    assert_eq!(result.kind, VerdictKind::Unreadable);
    assert_eq!(result.findings[0].code, phase6_audit::checks::UNREADABLE_PIN);
}

#[test]
fn divergent_record_terminates_without_finding() {
    let mut observed = observation();
    let first = observed.iterations[0].clone();
    let mut second = first.clone();
    second.round = 2;
    second.pirtm.attestation_hash = h("diverge-1");
    let mut third = second.clone();
    third.round = 3;
    third.pirtm.attestation_hash = h("diverge-2");
    third.lexlean.attestation_hash = h("diverge-lexlean");
    observed.iterations = vec![first, second, third];
    observed.termination.iteration_count = 3;
    observed.termination.declared_classification = ConvergenceClass::Divergent;
    observed.termination.termination_recorded = true;
    let result = verdict(observed);
    assert_eq!(result.kind, VerdictKind::DeclaredNonConvergence);
    assert_eq!(result.computed_convergence, "divergent");
    assert!(result.delivery_sentence.contains("Phase 7 does not start"));
}

#[test]
fn version_string_pin_is_refused() {
    let mut observed = observation();
    observed.anchors.pin_set[0].commit_sha = "v2.0".to_string();
    observed.claim.pin_set_digest = pin_set_digest(&observed.anchors.pin_set);
    let result = verdict(observed);
    assert_eq!(result.kind, VerdictKind::Failed);
    assert!(result
        .findings
        .iter()
        .any(|finding| finding.code == phase6_audit::checks::PIN_NOT_GIT_SHA));
}
