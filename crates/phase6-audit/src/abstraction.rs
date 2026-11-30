//! The bridge to the Prism model.
//!
//! This module projects a concrete Phase 6 package onto the finite alphabet
//! the Prism verdict machine enumerates: twenty-two digits in {0,1,2}. The
//! projection is deliberately independent of `verdict::evaluate`: it reads
//! the same package fields but recomputes the abstraction directly, so a
//! disagreement between the two is a real defect and not a shared bug.
//!
//! Digit layout:
//!   0..4  evidence statuses (0 absent, 1 claimed, 2 witnessed)
//!   5     stable, 6 clean, 7 cross-consistent
//!   8     undeclared cone, 9 behavior drift
//!   10    byte claim, 11 byte difference
//!   12    DDC mode, 13 DDC independently witnessed
//!   14    non-injection claimed, 15 budget exhausted
//!   16    termination recorded, 17 phase 5 closed
//!   18    host declared, 19 witnessed claim
//!   20    readable, 21 malformed
//!
//! The abstraction is the *model*, not a second authority: Rust remains the
//! implementation for concrete packages, and Prism proves properties of this
//! finite projection. The differential test asserts they agree.

use crate::package::*;
use crate::verdict::{VerdictKind, VerifyConfig};

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Abstracted {
    pub vector: String,
    pub code: u32,
    pub kind: VerdictKind,
}

fn status_digit(status: EvidenceStatus) -> u32 {
    match status {
        EvidenceStatus::Absent => 0,
        EvidenceStatus::Claimed => 1,
        EvidenceStatus::Witnessed => 2,
    }
}

fn bool_digit(value: bool) -> u32 {
    u32::from(value)
}

fn snapshot_differs(left: &ArtifactSnapshot, right: &ArtifactSnapshot) -> bool {
    left.attestation_hash != right.attestation_hash
        || left.cone_map != right.cone_map
        || left.corpus_results != right.corpus_results
}

fn triple_differs(left: &TripleSnapshot, right: &TripleSnapshot) -> bool {
    snapshot_differs(&left.pirtm, &right.pirtm)
        || snapshot_differs(&left.lexlean, &right.lexlean)
        || snapshot_differs(&left.pmc_psi, &right.pmc_psi)
}

fn item_sealed<T: serde::Serialize>(item: &EvidenceItem<T>) -> bool {
    item.status == EvidenceStatus::Absent
        || match (&item.value, &item.digest) {
            (Some(value), Some(digest)) => {
                *digest == digest_bytes(&serde_json::to_vec(value).expect("evidence serializes"))
            }
            _ => false,
        }
}

fn hashes_well_formed(body: &PackageBody) -> bool {
    let anchors = &body.anchors;
    let anchor_hashes = [
        &anchors.phase0_anchor,
        &anchors.phase1_parent_register,
        &anchors.phase2_package,
        &anchors.phase4_package,
        &anchors.phase5_package,
    ];
    if anchor_hashes.iter().any(|digest| !is_sha256(digest)) {
        return false;
    }
    if anchors
        .pin_set
        .iter()
        .any(|pin| !is_git_sha(&pin.commit_sha))
    {
        return false;
    }
    if body.cross_tool.status != EvidenceStatus::Absent {
        let Some(cross) = body.cross_tool.value.as_ref() else {
            return false;
        };
        let cross_hashes = [
            &cross.lexlean_from_pirtm_hash,
            &cross.lexlean_from_lexlean_hash,
            &cross.pmc_from_pirtm_hash,
            &cross.pmc_from_pmc_hash,
        ];
        if cross_hashes.iter().any(|digest| !is_sha256(digest)) {
            return false;
        }
    }
    if let Some(declaration) = body.thompson.value.as_ref() {
        if declaration
            .independence_evidence
            .iter()
            .any(|evidence| !is_sha256(&evidence.digest))
        {
            return false;
        }
    }
    if let Some(register) = body.outside_scope.value.as_ref() {
        if !is_sha256(&register.digest) {
            return false;
        }
    }
    if let Some(rounds) = body.iterations.value.as_ref() {
        let tools = rounds.iter().flat_map(|round| {
            [
                &round.pirtm.attestation_hash,
                &round.lexlean.attestation_hash,
                &round.pmc_psi.attestation_hash,
            ]
        });
        if tools.into_iter().any(|digest| !is_sha256(digest)) {
            return false;
        }
    }
    true
}

fn cone_supported(manifest: &ManifestVerdict) -> bool {
    let mut allowed: Vec<&str> = manifest.manifest.section4.iter().map(String::as_str).collect();
    allowed.extend(
        manifest
            .manifest
            .section4b
            .iter()
            .filter(|entry| {
                matches!(
                    entry.justification,
                    Section4bJustification::Necessary | Section4bJustification::Inherited
                )
            })
            .map(|entry| entry.name.as_str()),
    );
    manifest
        .observed_cone
        .iter()
        .all(|entry| allowed.contains(&entry.as_str()))
        && manifest.over_declared.is_empty()
}

/// Project a package onto the Prism verdict alphabet.
pub fn abstract_package(package: &Phase6Package, config: &VerifyConfig) -> Abstracted {
    let body = &package.body;
    let readable = config.supported_formats.contains(&package.format)
        && (config.supported_pin_shas.is_empty()
            || body
                .anchors
                .pin_set
                .iter()
                .all(|pin| config.supported_pin_shas.contains(&pin.commit_sha)));
    let malformed = !crate::ac68_attestation::body_matches_digest(body, &package.content_digest)
        || !hashes_well_formed(body)
        || !item_sealed(&body.iterations)
        || !item_sealed(&body.cross_tool)
        || !item_sealed(&body.manifest)
        || !item_sealed(&body.thompson)
        || !item_sealed(&body.outside_scope);

    let statuses = [
        status_digit(body.iterations.status),
        status_digit(body.cross_tool.status),
        status_digit(body.manifest.status),
        status_digit(body.thompson.status),
        status_digit(body.outside_scope.status),
    ];
    let stable = crate::ac64_convergence::classified_from_record(body)
        == Some(ConvergenceClass::FixedPoint);
    let clean = body.manifest.value.as_ref().is_some_and(|manifest| {
        manifest.gate3_verdict == Gate3Verdict::Certified && cone_supported(manifest)
    });
    let cross_consistent = body.cross_tool.value.as_ref().is_some_and(|cross| {
        cross.lexlean_from_pirtm_hash == cross.lexlean_from_lexlean_hash
            && cross.pmc_from_pirtm_hash == cross.pmc_from_pmc_hash
    });
    let undeclared_cone = body.iterations.value.as_ref().is_some_and(|rounds| {
        rounds.iter().any(|round| {
            [&round.pirtm, &round.lexlean, &round.pmc_psi]
                .iter()
                .any(|snapshot| snapshot.cone_map.iter().any(|entry| entry.starts_with("Forbidden")))
        })
    }) || body
        .difference_classifications
        .iter()
        .any(|difference| difference.class == DifferenceClass::ConeExpandedUndeclared);
    let behavior_drift = body
        .difference_classifications
        .iter()
        .any(|difference| difference.class == DifferenceClass::BehavioralDrift);
    let byte_claim = body.claim.byte_fixed_point_claimed;
    let byte_diff = body.iterations.value.as_ref().is_some_and(|rounds| {
        rounds
            .iter()
            .any(|round| triple_differs(&body.baseline, &round_triple(round)))
    });
    let declaration = body.thompson.value.as_ref();
    let ddc_mode = declaration.is_some_and(|decl| decl.mode == ThompsonMode::DdcEstablished);
    let ddc_witnessed = declaration.is_some_and(|decl| {
        decl.mode == ThompsonMode::DdcEstablished
            && body.thompson.status == EvidenceStatus::Witnessed
            && body.thompson.provenance.independent
            && body
                .thompson
                .provenance
                .signature
                .as_ref()
                .is_some_and(|signature| is_sha256(signature))
            && !decl.independence_evidence.is_empty()
            && decl
                .second_party_signature
                .as_ref()
                .is_some_and(|signature| is_sha256(signature))
            && decl
                .residual_text
                .as_ref()
                .map(|text| text.is_empty())
                .unwrap_or(true)
            && decl
                .pipeline_id
                .as_ref()
                .is_some_and(|id| Some(id) == body.scope.second_pipeline.as_ref())
    });

    let digits = [
        statuses[0],
        statuses[1],
        statuses[2],
        statuses[3],
        statuses[4],
        bool_digit(stable),
        bool_digit(clean),
        bool_digit(cross_consistent),
        bool_digit(undeclared_cone),
        bool_digit(behavior_drift),
        bool_digit(byte_claim),
        bool_digit(byte_diff),
        bool_digit(ddc_mode),
        bool_digit(ddc_witnessed),
        bool_digit(body.claim.non_injection_claimed),
        bool_digit(body.termination.budget_exhausted),
        bool_digit(body.termination.termination_recorded),
        bool_digit(body.scope.phase5_externally_closed),
        bool_digit(
            !body.claim.host_class.trim().is_empty()
                && body.claim.host_class == body.scope.declared_host_class,
        ),
        bool_digit(body.claim.witnessed_claimed),
        bool_digit(readable),
        bool_digit(malformed),
    ];
    let vector: String = digits.iter().map(|digit| char::from(b'0' + *digit as u8)).collect();

    let code = verdict_from_digits(&digits);
    let kind = kind_from_code(code);
    Abstracted { vector, code, kind }
}

/// Map a finite selector code onto the Phase 6 verdict constructors.
///
/// This is shared by the abstraction and the Kani constructor harnesses so
/// the total mapping, not a hand-copied duplicate, is what gets checked.
pub fn kind_from_code(code: u32) -> VerdictKind {
    match code {
        0 => VerdictKind::Unreadable,
        1 => VerdictKind::Failed,
        2 => VerdictKind::DeclaredNonConvergence,
        3 => VerdictKind::Claimed,
        4 => VerdictKind::Witnessed,
        5 => VerdictKind::Malformed,
        _ => VerdictKind::Absent,
    }
}

fn round_triple(round: &IterationRecord) -> TripleSnapshot {
    TripleSnapshot {
        pirtm: round.pirtm.clone(),
        lexlean: round.lexlean.clone(),
        pmc_psi: round.pmc_psi.clone(),
    }
}

/// The finite verdict function mirrored by `Phase6.verdict` in the Prism model.
pub fn verdict_from_digits(digits: &[u32]) -> u32 {
    let at = |index: usize| digits.get(index).copied().unwrap_or(9);
    let absent = (0..5).any(|index| at(index) == 0);
    let all_witnessed = (0..5).all(|index| at(index) == 2);
    let bad_phase5 = at(17) != 1;
    let bad_host = at(18) != 1;
    let bad_cross = at(7) != 1;
    let bad_cone = at(8) == 1;
    let bad_behavior = at(9) == 1;
    let bad_byte_claim = at(10) == 1 && at(11) == 1;
    let bad_ddc = at(12) == 1 && at(13) != 1;
    let bad_non_injection_claim = at(12) == 0 && at(14) == 1;
    let bad_budget = at(5) == 1 && at(15) == 1;
    let bad_termination = at(5) == 0 && at(16) != 1;
    let bad_witness_claim = at(19) == 1 && !all_witnessed;
    let bad_clean = at(6) == 0 && at(5) == 1;
    let falsified = absent
        || bad_phase5
        || bad_host
        || bad_cross
        || bad_cone
        || bad_behavior
        || bad_byte_claim
        || bad_ddc
        || bad_non_injection_claim
        || bad_budget
        || bad_termination
        || bad_witness_claim
        || bad_clean;

    if at(20) != 1 {
        0
    } else if at(21) == 1 {
        5
    } else if absent {
        6
    } else if falsified {
        1
    } else if at(5) != 1 {
        2
    } else if all_witnessed && at(12) == 1 && at(13) == 1 && at(3) == 2 {
        4
    } else {
        3
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn abstraction_matches_the_judge_on_the_valid_fixture() {
        let package = Phase6Package::seal(crate::tests_support::valid_body());
        let result = abstract_package(&package, &VerifyConfig::default());
        assert_eq!(result.vector.len(), 22);
        assert_eq!(result.kind, VerdictKind::Claimed);
        assert_eq!(
            result.code,
            crate::evaluate(&package, &VerifyConfig::default()).code
        );
    }
}
