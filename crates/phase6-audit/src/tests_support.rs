//! Fixtures for falsification tests only. These are synthetic packages, not
//! claims about the real chain. They exist so every gate can be shown to fail
//! on a planted defect.

use crate::package::*;
use crate::producer::{
    EvidenceStatuses, ExternalObservationProducer, PackageProducer, RegenerationObservation,
};

pub const HOST: &str = "host-class-test";

pub fn h(tag: &str) -> String {
    digest_bytes(tag.as_bytes())
}

pub fn git_sha(seed: u64) -> String {
    format!("{:040x}", seed)
}

fn snapshot(tag: &str, cone: &[String]) -> ArtifactSnapshot {
    ArtifactSnapshot {
        attestation_hash: h(tag),
        cone_map: cone.to_vec(),
        corpus_results: vec![CorpusResult {
            input_id: "accepted_module".to_string(),
            output_hash: h(&format!("output-{}", tag)),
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

pub fn valid_observation() -> RegenerationObservation {
    let cone = vec![
        "Quot.sound".to_string(),
        "propext".to_string(),
        "Classical.choice".to_string(),
    ];
    let baseline = triple("v2", &cone);
    let first = baseline.clone();
    let second = baseline.clone();

    let manifest = ManifestVerdict {
        gate3_verdict: Gate3Verdict::Certified,
        manifest_version: "4.1".to_string(),
        manifest: ManifestCone {
            section4: vec!["Quot.sound".to_string(), "propext".to_string()],
            section4b: vec![Section4bEntry {
                name: "Classical.choice".to_string(),
                justification: Section4bJustification::Necessary,
            }],
        },
        observed_cone: cone.clone(),
        over_declared: Vec::new(),
    };

    let thompson = ThompsonDeclaration {
        mode: ThompsonMode::DeclaredResidual,
        pipeline_id: None,
        independence_evidence: Vec::new(),
        residual_text: Some(RESIDUAL_TEXT.to_string()),
        second_party_signature: None,
    };

    let anchors = PhaseAnchors {
        phase0_anchor: h("phase0"),
        phase1_parent_register: h("phase1"),
        phase2_package: h("phase2"),
        phase4_package: h("phase4"),
        phase5_package: h("phase5"),
        pin_set: vec![
            ToolchainPin {
                name: "pirtm".to_string(),
                commit_sha: git_sha(1),
            },
            ToolchainPin {
                name: "lexlean".to_string(),
                commit_sha: git_sha(2),
            },
        ],
    };

    let pin_set_digest = crate::package::pin_set_digest(&anchors.pin_set);
    let claim = DeliverableClaim {
        stability_claimed: true,
        cleanliness_claimed: true,
        non_injection_claimed: false,
        witnessed_claimed: false,
        byte_fixed_point_claimed: true,
        host_class: HOST.to_string(),
        pin_set_digest,
    };

    RegenerationObservation {
        anchors,
        scope: ScopeDeclaration {
            claimed_notion: FixedPointNotion::Byte,
            convergence_budget: 3,
            declared_host_class: HOST.to_string(),
            manifest_version: "4.1".to_string(),
            second_pipeline: None,
            phase5_externally_closed: true,
        },
        baseline,
        iterations: vec![
            IterationRecord {
                round: 1,
                pirtm: first.pirtm,
                lexlean: first.lexlean,
                pmc_psi: first.pmc_psi,
                normalization_witness: None,
            },
            IterationRecord {
                round: 2,
                pirtm: second.pirtm,
                lexlean: second.lexlean,
                pmc_psi: second.pmc_psi,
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
        manifest,
        thompson,
        outside_scope: OutsideScopeRegister {
            digest: h("outside-scope"),
            entry_count: 3,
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

pub fn valid_body() -> PackageBody {
    let producer = ExternalObservationProducer {
        producer_id: "fixture".to_string(),
        host_class: HOST.to_string(),
        independent: false,
        signature: None,
    };
    producer
        .produce(valid_observation())
        .expect("fixture observation seals")
        .body
}
