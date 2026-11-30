//! AC6.6 — manifest conformance at the fixed point (Phase 3 Gate 3).
//!
//! A fixed point that violates the frozen manifest is *stably dirty*: it
//! converged to a state the manifest rejects. §4b entries must be classified
//! necessary, inherited or accidental; accidental is not a pass.

use crate::package::{canonical_cone, Finding, Gate3Verdict, PackageBody, Section4bJustification};

pub fn check_manifest(body: &PackageBody) -> Vec<Finding> {
    let mut findings = Vec::new();
    let Some(verdict) = body.manifest.value.as_ref() else {
        findings.push(Finding::new(
            "AC6.6",
            crate::checks::MANIFEST_EVIDENCE_ABSENT,
            "no Gate 3 audit of the fixed point was supplied",
        ));
        return findings;
    };

    match verdict.gate3_verdict {
        Gate3Verdict::Rejected => findings.push(Finding::new(
            "AC6.6",
            crate::checks::GATE3_REJECTED,
            "the fixed point was rejected by the frozen Phase 3 wrapper",
        )),
        Gate3Verdict::Gate3Partial => findings.push(Finding::new(
            "AC6.6",
            crate::checks::GATE3_PARTIAL,
            "the fixed point is only gate3_partial; cleanliness is not established",
        )),
        Gate3Verdict::Certified => {}
    }

    let allowed: std::collections::BTreeSet<&str> = verdict
        .manifest
        .section4
        .iter()
        .map(String::as_str)
        .chain(
            verdict
                .manifest
                .section4b
                .iter()
                .map(|entry| entry.name.as_str()),
        )
        .collect();

    for name in &verdict.observed_cone {
        if !allowed.contains(name.as_str()) {
            findings.push(Finding::new(
                "AC6.6",
                crate::checks::CONE_EXPANSION_UNDECLARED,
                format!("observed cone '{}' is outside §4 ∪ §4b", name),
            ));
        }
    }

    let observed: std::collections::BTreeSet<&str> = verdict
        .observed_cone
        .iter()
        .map(String::as_str)
        .collect();
    for name in &verdict.over_declared {
        if !observed.contains(name.as_str()) {
            findings.push(Finding::new(
                "AC6.6",
                crate::checks::OVER_DECLARED_SECTION4B,
                format!("§4b entry '{}' is declared but not observed", name),
            ));
        }
    }

    for entry in &verdict.manifest.section4b {
        if entry.justification == Section4bJustification::Accidental {
            findings.push(Finding::new(
                "AC6.6",
                crate::checks::ACCIDENTAL_SECTION4B,
                format!("§4b entry '{}' is classified accidental", entry.name),
            ));
        }
    }

    if let Some(rounds) = body.iterations.value.as_ref() {
        if let Some(last) = rounds.last() {
            if canonical_cone(&verdict.observed_cone) != canonical_cone(&last.pirtm.cone_map) {
                findings.push(Finding::new(
                    "AC6.6",
                    crate::checks::AUDITED_ARTIFACT_MISMATCH,
                    "the audited cone is not the cone of the final PIRTM artifact",
                ));
            }
        }
    }

    if body.claim.cleanliness_claimed && !findings.is_empty() {
        findings.push(Finding::new(
            "AC6.6",
            crate::checks::CLEANLINESS_CLAIM_CONTRADICTED,
            "cleanliness is claimed while manifest conformance findings stand",
        ));
    }

    findings
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::package::Phase6Package;

    #[test]
    fn certified_conforming_cone_passes() {
        let package = Phase6Package::seal(crate::tests_support::valid_body());
        assert!(check_manifest(&package.body).is_empty());
    }

    #[test]
    fn cone_outside_manifest_is_stably_dirty() {
        let mut body = crate::tests_support::valid_body();
        body.manifest.value.as_mut().unwrap().observed_cone.push(
            "Undeclared.axiom".to_string(),
        );
        let findings = check_manifest(&body);
        assert!(findings
            .iter()
            .any(|f| f.code == crate::checks::CONE_EXPANSION_UNDECLARED));
        assert!(findings
            .iter()
            .any(|f| f.code == crate::checks::CLEANLINESS_CLAIM_CONTRADICTED));
    }

    #[test]
    fn accidental_section4b_fails() {
        let mut body = crate::tests_support::valid_body();
        body.manifest.value.as_mut().unwrap().manifest.section4b[0].justification =
            Section4bJustification::Accidental;
        let findings = check_manifest(&body);
        assert!(findings
            .iter()
            .any(|f| f.code == crate::checks::ACCIDENTAL_SECTION4B));
    }
}
