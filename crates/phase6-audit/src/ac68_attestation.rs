//! AC6.9 — attestation package completeness and honesty.
//!
//! The verdict is computable from the package alone. An item whose digest
//! does not match its payload, a witnessed item without an independent
//! signature, or a claimed item dressed as witnessed falsifies the package.

use crate::package::{
    digest_bytes, is_sha256, item_digest, EvidenceItem, EvidenceStatus, Finding, PackageBody,
};

pub fn check_attestation(body: &PackageBody) -> Vec<Finding> {
    let mut findings = Vec::new();

    let anchors = [
        ("phase0_anchor", &body.anchors.phase0_anchor),
        ("phase1_parent_register", &body.anchors.phase1_parent_register),
        ("phase2_package", &body.anchors.phase2_package),
        ("phase4_package", &body.anchors.phase4_package),
        ("phase5_package", &body.anchors.phase5_package),
    ];
    for (name, digest) in anchors {
        if !is_sha256(digest) {
            findings.push(Finding::new(
                "AC6.9",
                crate::checks::PARENT_ANCHOR_INVALID,
                format!("{} is not a SHA-256 digest", name),
            ));
        }
    }

    check_item("iterations", &body.iterations, &mut findings);
    check_item("cross_tool", &body.cross_tool, &mut findings);
    check_item("manifest", &body.manifest, &mut findings);
    check_item("thompson", &body.thompson, &mut findings);
    check_item("outside_scope", &body.outside_scope, &mut findings);

    let Some(register) = body.outside_scope.value.as_ref() else {
        findings.push(Finding::new(
            "AC6.9",
            crate::checks::OUTSIDE_SCOPE_REGISTER_ABSENT,
            "Phase 1's outside-scope register is not attached",
        ));
        return findings;
    };
    if !is_sha256(&register.digest) || register.entry_count == 0 {
        findings.push(Finding::new(
            "AC6.9",
            crate::checks::OUTSIDE_SCOPE_REGISTER_INVALID,
            "the outside-scope register has no valid digest or no entries",
        ));
    }

    if body.claim.witnessed_claimed {
        let all_witnessed = [
            body.iterations.status,
            body.cross_tool.status,
            body.manifest.status,
            body.thompson.status,
            body.outside_scope.status,
        ]
        .iter()
        .all(|status| *status == EvidenceStatus::Witnessed);
        if !all_witnessed {
            findings.push(Finding::new(
                "AC6.9",
                crate::checks::WITNESSED_CLAIM_UNSUPPORTED,
                "a witnessed fixed point is claimed while some evidence items are not witnessed",
            ));
        }
    }

    findings
}

fn check_item<T: serde::Serialize>(
    name: &str,
    item: &EvidenceItem<T>,
    findings: &mut Vec<Finding>,
) {
    if item.status == EvidenceStatus::Absent {
        findings.push(Finding::new(
            "AC6.9",
            crate::checks::EVIDENCE_ITEM_ABSENT,
            format!("required evidence item '{}' is absent", name),
        ));
        return;
    }
    match (&item.value, &item.digest) {
        (Some(value), Some(digest)) if *digest == item_digest(item) => {
            let _ = value;
        }
        _ => findings.push(Finding::new(
            "AC6.9",
            crate::checks::EVIDENCE_DIGEST_MISMATCH,
            format!("{} payload does not match its sealed digest", name),
        )),
    }

    match item.status {
        EvidenceStatus::Witnessed => {
            if !item.provenance.independent {
                findings.push(Finding::new(
                    "AC6.9",
                    crate::checks::WITNESSED_EVIDENCE_NOT_INDEPENDENT,
                    format!("{} is marked witnessed but its producer is not independent", name),
                ));
            }
            if !item
                .provenance
                .signature
                .as_ref()
                .is_some_and(|signature| is_sha256(signature))
            {
                findings.push(Finding::new(
                    "AC6.9",
                    crate::checks::WITNESS_NO_SECOND_PARTY,
                    format!("{} is marked witnessed but has no second-party signature", name),
                ));
            }
        }
        EvidenceStatus::Claimed => {
            if item.provenance.independent
                || item.provenance.signature.is_some()
            {
                findings.push(Finding::new(
                    "AC6.9",
                    crate::checks::CLAIMED_EVIDENCE_MISLABELED,
                    format!("{} is claimed but carries witnessed-producer metadata", name),
                ));
            }
        }
        EvidenceStatus::Absent => {}
    }
}

/// Recompute the package digest from raw bytes. Used by the judge before any
/// evidence is read; a mismatch means the verifier cannot know what the
/// producer intended and is a `Malformed` verdict.
pub fn body_matches_digest(body: &PackageBody, declared: &str) -> bool {
    let bytes = serde_json::to_vec(body).expect("package body is serializable");
    digest_bytes(&bytes) == declared
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::package::Phase6Package;

    #[test]
    fn complete_package_passes() {
        let package = Phase6Package::seal(crate::tests_support::valid_body());
        assert!(check_attestation(&package.body).is_empty());
        assert!(body_matches_digest(&package.body, &package.content_digest));
    }

    #[test]
    fn tampered_payload_is_refused() {
        let mut body = crate::tests_support::valid_body();
        body.manifest.value.as_mut().unwrap().gate3_verdict =
            crate::package::Gate3Verdict::Certified;
        body.manifest.digest = Some(digest_bytes(b"tampered"));
        let findings = check_attestation(&body);
        assert!(findings
            .iter()
            .any(|f| f.code == crate::checks::EVIDENCE_DIGEST_MISMATCH));
    }

    #[test]
    fn witnessed_without_signature_is_refused() {
        let mut body = crate::tests_support::valid_body();
        body.iterations.status = EvidenceStatus::Witnessed;
        let findings = check_attestation(&body);
        assert!(findings
            .iter()
            .any(|f| f.code == crate::checks::WITNESS_NO_SECOND_PARTY));
    }
}
