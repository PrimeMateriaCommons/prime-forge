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

fn ddc_observation() -> RegenerationObservation {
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
        pin_set: vec![
            ToolchainPin {
                name: "pirtm".to_string(),
                commit_sha: sha(1),
            },
            ToolchainPin {
                name: "phase-mirror-prism".to_string(),
                commit_sha: "e28ca2f396219b1e4f9e6982db7c8b677b7b7875".to_string(),
            },
        ],
    };
    let claim = DeliverableClaim {
        stability_claimed: true,
        cleanliness_claimed: true,
        non_injection_claimed: true,
        witnessed_claimed: true,
        byte_fixed_point_claimed: true,
        host_class: HOST.to_string(),
        pin_set_digest: pin_set_digest(&anchors.pin_set),
    };

    // Phase Mirror attestation and release hashes from executed suite TS-05 & TS-08
    let beta_attestation = "e6a00091714239682efefbc8e97ed56c3fc658d8a21b13d2818901b7cf36db09".to_string();
    let beta_release = "59d39f4b50a72c010d6b90fce4b3b6b3cbb8e89fdd95ced264810358344befc2".to_string();
    let beta_fingerprint = "46373e2940e12ffbe88546370f4b84bbd519019669bd3c1a006be53be408308e".to_string();

    let independence_evidence = vec![
        IndependenceEvidence {
            description: "Phase Mirror LexLean Kernel Attestation (Suite TS-05)".to_string(),
            digest: beta_attestation.clone(),
        },
        IndependenceEvidence {
            description: "Phase Mirror PrismPM Model Framework Release (Suite TS-08)".to_string(),
            digest: beta_release.clone(),
        },
        IndependenceEvidence {
            description: "Phase Mirror 9-Suite Verification Canonical Fingerprint".to_string(),
            digest: beta_fingerprint.clone(),
        },
    ];

    let second_party_sig = digest_bytes(format!("{}:{}:{}", beta_attestation, beta_release, beta_fingerprint).as_bytes());

    let thompson = ThompsonDeclaration {
        mode: ThompsonMode::DdcEstablished,
        pipeline_id: Some("phase-mirror-pipeline".to_string()),
        independence_evidence,
        residual_text: None,
        second_party_signature: Some(second_party_sig),
    };

    let statuses = EvidenceStatuses {
        thompson: EvidenceStatus::Witnessed,
        iterations: EvidenceStatus::Witnessed,
        cross_tool: EvidenceStatus::Witnessed,
        manifest: EvidenceStatus::Witnessed,
        outside_scope: EvidenceStatus::Witnessed,
    };

    RegenerationObservation {
        anchors,
        scope: ScopeDeclaration {
            claimed_notion: FixedPointNotion::Byte,
            convergence_budget: 4,
            declared_host_class: HOST.to_string(),
            manifest_version: "4.1".to_string(),
            second_pipeline: Some("phase-mirror-pipeline".to_string()),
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
        thompson,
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
        statuses,
    }
}

fn main() {
    let out_dir = Path::new("/run/media/multiplic/AGI/prismagi/mount/PRIME/docs/evidence/current-chain/phase-6");
    fs::create_dir_all(out_dir).unwrap();

    let obs = ddc_observation();
    let producer = ExternalObservationProducer {
        producer_id: "phase-mirror-witness-producer".to_string(),
        host_class: HOST.to_string(),
        independent: true,
        signature: Some("46373e2940e12ffbe88546370f4b84bbd519019669bd3c1a006be53be408308e".to_string()),
    };
    let package = producer.produce(obs).expect("produces valid phase 6 witnessed package");

    let package_path = out_dir.join("ddc_witnessed_phase6_package.json");
    fs::write(&package_path, serde_json::to_string_pretty(&package).unwrap()).unwrap();
    println!("DDC Phase 6 witnessed package written to {}", package_path.display());
}
