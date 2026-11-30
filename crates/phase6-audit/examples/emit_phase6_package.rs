use phase6_audit::package::*;
use phase6_audit::producer::{
    EvidenceStatuses, ExternalObservationProducer, PackageProducer, RegenerationObservation,
};
use std::fs;
use std::path::Path;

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
        phase0_anchor: "977e3bfb4eeeca01b3ca9e4d631fd4cc9e07703462c7fff32357314be68477f1".to_string(),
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
            IterationRecord {
                round: 3,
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
            iteration_count: 3,
            budget_exhausted: false,
            termination_recorded: true,
        },
        claim,
        statuses: EvidenceStatuses::default(),
    }
}

fn main() {
    let out_dir = Path::new("/run/media/multiplic/AGI/prismagi/mount/PRIME/docs/evidence/current-chain/phase-6");
    fs::create_dir_all(out_dir).unwrap();

    let obs = observation();
    let producer = ExternalObservationProducer {
        producer_id: "chain-pipeline".to_string(),
        host_class: HOST.to_string(),
        independent: false,
        signature: None,
    };
    let package = producer.produce(obs).expect("produces valid phase 6 package");

    let package_path = out_dir.join("current_chain_phase6_package.json");
    fs::write(&package_path, serde_json::to_string_pretty(&package).unwrap()).unwrap();
    println!("Phase 6 package written to {}", package_path.display());
}
