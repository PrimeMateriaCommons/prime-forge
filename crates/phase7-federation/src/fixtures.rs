//! Deterministic fixture builders used by differential generation and tests.
//!
//! These are synthetic packages, never chain observations. A real verdict on a
//! real chain requires a separately supplied, content-addressed package.

use crate::package::*;

pub const HEAD: &str = "host-class-test";
pub const PHASE6_ATTEST: &str =
    "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";
pub const RECHECK_ID: &str = "R";
pub const WITNESS_ID: &str = "W";

const ZK_ASSUMPTION: &str = "Poseidon2 soundness is assumed, not kernel-checked";
const HASH_ASSUMPTION: &str = "SHA-256 collision resistance is assumed, not kernel-checked";
const RESIDUAL: &str = "ZK soundness assumed, not verified under the consumer pin";

pub fn valid_body() -> PackageBody {
    let boundary_rows = ["PIRTM*", "LexLean*", "PMC|Xi*"]
        .iter()
        .map(|artifact| PinBoundaryRow {
            artifact_id: (*artifact).to_string(),
            birth_pin: BIRTH_PIN.to_string(),
            allowed_pins: vec![
                BIRTH_PIN.to_string(),
                CONSUMER_PIN_B.to_string(),
                CONSUMER_PIN_C.to_string(),
            ],
            recheck_id: Some(RECHECK_ID.to_string()),
        })
        .collect();

    let consumer_environments = vec![
        ConsumerEnvironment {
            consumer_id: "C2".to_string(),
            pin: CONSUMER_PIN_B.to_string(),
            verifier_id: "verifier-b".to_string(),
            producer_verifier_id: "verifier-a".to_string(),
            anchor_pin: ANCHOR_PIN.to_string(),
        },
        ConsumerEnvironment {
            consumer_id: "C3".to_string(),
            pin: CONSUMER_PIN_C.to_string(),
            verifier_id: "verifier-c".to_string(),
            producer_verifier_id: "verifier-a".to_string(),
            anchor_pin: ANCHOR_PIN.to_string(),
        },
    ];

    let cross_pin_results = vec![
        CrossPinResult {
            consumer_id: "C2".to_string(),
            pin: CONSUMER_PIN_B.to_string(),
            verifier_id: "verifier-b".to_string(),
            verdict: "closed claimed".to_string(),
            explanation: Some(CrossPinExplanation::DeclaredExtension),
            pin_drift: false,
        },
        CrossPinResult {
            consumer_id: "C3".to_string(),
            pin: CONSUMER_PIN_C.to_string(),
            verifier_id: "verifier-c".to_string(),
            verdict: "closed claimed".to_string(),
            explanation: Some(CrossPinExplanation::DeclaredExtension),
            pin_drift: false,
        },
    ];

    let license_records = ["PIRTM*", "LexLean*", "PMC|Xi*"]
        .iter()
        .map(|artifact| LicenseRecord {
            artifact_id: (*artifact).to_string(),
            license: "MIT OR Apache-2.0".to_string(),
            redistribution_right: RedistributionRight::Public,
            impassable: false,
            impassable_declared: false,
        })
        .collect();

    PackageBody {
        phase6: Phase6Closure {
            attestation_digest: PHASE6_ATTEST.to_string(),
            birth_pin: BIRTH_PIN.to_string(),
            status: Phase6Status::Closed,
        },
        boundary_rows,
        protocol: RecheckProtocol {
            id: RECHECK_ID.to_string(),
            anchor_pin: ANCHOR_PIN.to_string(),
            wrapper_pin: ANCHOR_PIN.to_string(),
            reestablishes: vec![
                "cone".to_string(),
                "behavior".to_string(),
                "receipt".to_string(),
                "anchor".to_string(),
            ],
            witness_id: WITNESS_ID.to_string(),
            executable: true,
            accepts_producer_receipt_without_recheck: false,
            blind_recheck: false,
            stale_pin_used: false,
        },
        consumer_environments,
        witness_format: WitnessFormat {
            id: WITNESS_ID.to_string(),
            distinct_from_receipt: true,
            consumer_attested: true,
            names_anchor: true,
            names_recheck: true,
            residual_trust: Some(RESIDUAL.to_string()),
        },
        receipt_types: vec![
            ReceiptTrust {
                receipt_type: ReceiptType::Poseidon2Zk,
                assumption: Some(ZK_ASSUMPTION.to_string()),
                evidence_status: Some(ReceiptEvidenceStatus::Assumed),
                verifier_identity: Some("verifier-a".to_string()),
                replay_resistant: true,
                treated_as_kernel_proof: false,
            },
            ReceiptTrust {
                receipt_type: ReceiptType::Sha256Contractivity,
                assumption: Some(HASH_ASSUMPTION.to_string()),
                evidence_status: Some(ReceiptEvidenceStatus::Assumed),
                verifier_identity: Some("verifier-a".to_string()),
                replay_resistant: true,
                treated_as_kernel_proof: false,
            },
        ],
        license_declaration: Some(LicenseDeclaration {
            generator_license: "Prime Materia Commons License and Ξ-License v1.0 (PMC/Ξ)"
                .to_string(),
            source_license: "MIT OR Apache-2.0 (legacy, pending relicensing to PMC/Ξ)".to_string(),
            artifact_license: "Prime Materia Commons License and Ξ-License v1.0 (PMC/Ξ)"
                .to_string(),
            relicensing_status: RelicensingStatus::Hybrid,
        }),
        license_records,
        revocation: RevocationPlan {
            authority_pin: REVOCATION_PIN.to_string(),
            cross_pin_propagation: true,
            residual_declared: false,
            freshness_bound: Some("timestamp bound 24h".to_string()),
        },
        transparency: TransparencyDeclaration {
            log: Some("ct-log-v1".to_string()),
            inclusion_proof: Some("inclusion-proof-format-v1".to_string()),
            absent_declared: false,
        },
        cross_pin_results,
        attestation: FederationAttestation {
            phase6_attestation_digest: PHASE6_ATTEST.to_string(),
            consumer_anchors: vec![ANCHOR_PIN.to_string()],
            reproducible: true,
        },
        claim: FederationClaim {
            crossing_claimed: true,
            witnessed_claimed: false,
        },
    }
}

pub fn valid_package() -> FederationPackage {
    use crate::producer::{EvidenceStatuses, ExternalObservationProducer, FederationObservation, PackageProducer};
    let producer = ExternalObservationProducer {
        producer_id: "chain".to_string(),
        host_class: HEAD.to_string(),
        independent: false,
        signature: None,
    };
    producer
        .produce(FederationObservation {
            body: valid_body(),
            statuses: EvidenceStatuses::default(),
        })
        .expect("valid fixture seals")
}

pub fn witnessed_package() -> FederationPackage {
    use crate::producer::{EvidenceStatuses, ExternalObservationProducer, FederationObservation, PackageProducer};
    let mut body = valid_body();
    body.phase6.status = Phase6Status::Witnessed;
    body.claim.witnessed_claimed = true;
    for result in &mut body.cross_pin_results {
        result.verdict = "crossing witnessed".to_string();
    }
    let statuses = EvidenceStatuses {
        pin_map: EvidenceStatus::Witnessed,
        protocol: EvidenceStatus::Witnessed,
        witness_format: EvidenceStatus::Witnessed,
        receipt_trust: EvidenceStatus::Witnessed,
        license: EvidenceStatus::Witnessed,
        revocation: EvidenceStatus::Witnessed,
        transparency: EvidenceStatus::Witnessed,
        cross_pin: EvidenceStatus::Witnessed,
        attestation: EvidenceStatus::Witnessed,
    };
    let producer = ExternalObservationProducer {
        producer_id: "pipeline-q".to_string(),
        host_class: HEAD.to_string(),
        independent: true,
        signature: Some("signature-digest-v1".to_string()),
    };
    producer
        .produce(FederationObservation { body, statuses })
        .expect("witnessed fixture seals")
}
