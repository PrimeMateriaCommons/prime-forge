//! AC6.2 — PIRTM v2 versus v3 on bytes, cone and behavior.
//!
//! Every difference must be classified. `cone_expanded_undeclared` and
//! `behavioral_drift` are failures, not classifications that rescue a pass.
//! The strongest fixed-point notion the evidence supports is recomputed here;
//! an overclaimed notion is a falsification finding.

use crate::package::{
    canonical_cone, canonical_corpus, ArtifactSnapshot, DifferenceClass, Finding,
    FixedPointNotion, PackageBody,
};

/// The fields in which two snapshots can differ.
pub fn snapshot_differences(parent: &ArtifactSnapshot, child: &ArtifactSnapshot) -> Vec<&'static str> {
    let mut differences = Vec::new();
    if parent.attestation_hash != child.attestation_hash {
        differences.push("attestation");
    }
    if canonical_cone(&parent.cone_map) != canonical_cone(&child.cone_map) {
        differences.push("cone");
    }
    if canonical_corpus(&parent.corpus_results) != canonical_corpus(&child.corpus_results) {
        differences.push("behavior");
    }
    differences
}

fn all_differences(body: &PackageBody) -> Vec<(&'static str, &'static str)> {
    let Some(rounds) = body.iterations.value.as_ref() else {
        return Vec::new();
    };
    let Some(first) = rounds.first() else {
        return Vec::new();
    };
    let pairs = [
        ("pirtm", &body.baseline.pirtm, &first.pirtm),
        ("lexlean", &body.baseline.lexlean, &first.lexlean),
        ("pmc_psi", &body.baseline.pmc_psi, &first.pmc_psi),
    ];
    let mut result = Vec::new();
    for (tool, parent, child) in pairs {
        for field in snapshot_differences(parent, child) {
            result.push((tool, field));
        }
    }
    result
}

/// Strongest notion the v2→v3 comparison actually supports. This is computed
/// from the package, never copied from the producer's declaration.
pub fn supported_notion(body: &PackageBody) -> Option<FixedPointNotion> {
    let differences = all_differences(body);
    if differences.is_empty() {
        return Some(FixedPointNotion::Byte);
    }

    let has_behavior_drift = differences.iter().any(|(_, field)| *field == "behavior");
    if has_behavior_drift {
        return None;
    }

    let has_cone_drift = differences.iter().any(|(_, field)| *field == "cone");
    let has_byte_drift = differences.iter().any(|(_, field)| *field == "attestation");

    if has_byte_drift && !has_cone_drift {
        let all_normalized = differences.iter().all(|(tool, field)| {
            body.difference_classifications.iter().any(|classification| {
                classification.tool == *tool
                    && classification.field == *field
                    && classification.class == DifferenceClass::HostNormalized
                    && classification
                        .witness
                        .as_ref()
                        .is_some_and(|witness| !witness.is_empty())
            })
        });
        let has_witness = body
            .iterations
            .value
            .as_ref()
            .and_then(|rounds| rounds.first())
            .and_then(|round| round.normalization_witness.as_ref())
            .is_some_and(|witness| !witness.is_empty());
        if all_normalized && has_witness {
            return Some(FixedPointNotion::Semantic);
        }
    }

    if !has_cone_drift {
        return Some(FixedPointNotion::Cone);
    }
    Some(FixedPointNotion::Behavioral)
}

pub fn check_comparison(body: &PackageBody) -> Vec<Finding> {
    let mut findings = Vec::new();
    if body.iterations.value.is_none() {
        return findings;
    }
    let differences = all_differences(body);

    for (tool, field) in &differences {
        let matching: Vec<_> = body
            .difference_classifications
            .iter()
            .filter(|classification| classification.tool == *tool && classification.field == *field)
            .collect();
        if matching.is_empty() {
            findings.push(Finding::new(
                "AC6.2",
                crate::checks::UNCLASSIFIED_DIFFERENCE,
                format!("{} differs in {} with no classification", tool, field),
            ));
        }
        for classification in matching {
            match classification.class {
                DifferenceClass::ConeExpandedUndeclared => findings.push(Finding::new(
                    "AC6.2",
                    crate::checks::CONE_EXPANSION_UNDECLARED,
                    format!("{} has an undeclared cone expansion in {}", tool, field),
                )),
                DifferenceClass::BehavioralDrift => findings.push(Finding::new(
                    "AC6.2",
                    crate::checks::BEHAVIORAL_DRIFT,
                    format!("{} has behavioral drift in {}", tool, field),
                )),
                DifferenceClass::ByteIdentical => findings.push(Finding::new(
                    "AC6.2",
                    crate::checks::FALSE_BYTE_IDENTICAL,
                    format!("{} is labeled byte-identical but differs in {}", tool, field),
                )),
                DifferenceClass::HostNormalized
                    if !classification
                        .witness
                        .as_ref()
                        .is_some_and(|witness| !witness.is_empty()) =>
                {
                    findings.push(Finding::new(
                        "AC6.2",
                        crate::checks::NORMALIZATION_WITNESS_MISSING,
                        format!("{} host-normalized difference in {} has no witness", tool, field),
                    ));
                }
                DifferenceClass::ConeExpandedDeclared
                    if !classification
                        .witness
                        .as_ref()
                        .is_some_and(|witness| !witness.is_empty()) =>
                {
                    findings.push(Finding::new(
                        "AC6.2",
                        crate::checks::DECLARED_EXPANSION_UNWITNESSED,
                        format!("{} declared cone expansion in {} has no §4b witness", tool, field),
                    ));
                }
                _ => {}
            }
        }
    }

    for classification in &body.difference_classifications {
        if !differences
            .iter()
            .any(|(tool, field)| *tool == classification.tool && *field == classification.field)
        {
            findings.push(Finding::new(
                "AC6.2",
                crate::checks::STALE_DIFFERENCE_CLASSIFICATION,
                format!(
                    "classification for {} / {} does not correspond to a difference",
                    classification.tool, classification.field
                ),
            ));
        }
    }

    if body.claim.byte_fixed_point_claimed
        && differences.iter().any(|(_, field)| *field == "attestation")
    {
        findings.push(Finding::new(
            "AC6.2",
            crate::checks::BYTE_CLAIM_CONTRADICTED,
            "a byte fixed point is claimed while attestation hashes differ",
        ));
    }

    if body.scope.claimed_notion == FixedPointNotion::Semantic {
        let has_witness = body
            .iterations
            .value
            .as_ref()
            .and_then(|rounds| rounds.first())
            .and_then(|round| round.normalization_witness.as_ref())
            .is_some_and(|witness| !witness.is_empty());
        if !has_witness {
            findings.push(Finding::new(
                "AC6.2",
                crate::checks::SEMANTIC_WITNESS_ABSENT,
                "a semantic fixed point is claimed without a normalization witness",
            ));
        }
    }

    match supported_notion(body) {
        None => findings.push(Finding::new(
            "AC6.2",
            crate::checks::NO_FIXED_POINT_SUPPORTED,
            "behavioral drift prevents any fixed-point notion from being supported",
        )),
        Some(supported) => {
            if body.scope.claimed_notion.strength() > supported.strength() {
                findings.push(Finding::new(
                    "AC6.2",
                    crate::checks::CLAIMED_NOTION_UNSUPPORTED,
                    format!(
                        "claimed notion {:?} is stronger than the supported notion {:?}",
                        body.scope.claimed_notion, supported
                    ),
                ));
            }
        }
    }

    findings
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::package::Phase6Package;

    #[test]
    fn byte_fixed_point_is_supported_when_nothing_changes() {
        let package = Phase6Package::seal(crate::tests_support::valid_body());
        assert_eq!(supported_notion(&package.body), Some(FixedPointNotion::Byte));
        assert!(check_comparison(&package.body).is_empty());
    }

    #[test]
    fn unclassified_difference_is_refused() {
        let mut body = crate::tests_support::valid_body();
        body.difference_classifications.clear();
        body.iterations.value.as_mut().unwrap()[0]
            .pirtm
            .attestation_hash = crate::package::digest_bytes(b"changed");
        let findings = check_comparison(&body);
        assert!(findings.iter().any(|f| f.code == crate::checks::UNCLASSIFIED_DIFFERENCE));
    }

    #[test]
    fn undeclared_cone_expansion_is_refused() {
        let mut body = crate::tests_support::valid_body();
        body.iterations.value.as_mut().unwrap()[0]
            .pirtm
            .cone_map
            .push("Forbidden.prime".to_string());
        body.difference_classifications.push(crate::package::DifferenceClassification {
            tool: "pirtm".to_string(),
            field: "cone".to_string(),
            class: DifferenceClass::ConeExpandedUndeclared,
            witness: None,
        });
        assert!(check_comparison(&body)
            .iter()
            .any(|f| f.code == crate::checks::CONE_EXPANSION_UNDECLARED));
    }
}
