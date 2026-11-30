//! AC6.1 / AC6.4 — iteration record and its parent links.
//!
//! The chain is mutual: every round carries PIRTM, LexLean and PMC|Ξ. Rounds
//! must be contiguous and each tool's cone in round N must be the declared
//! parent of that tool's cone in round N+1. A gap or a broken parent link is a
//! consistency failure, not a delay.

use crate::package::{cone_digest, Finding, PackageBody};

pub fn check_iterations(body: &PackageBody) -> Vec<Finding> {
    let mut findings = Vec::new();
    let Some(rounds) = body.iterations.value.as_ref() else {
        findings.push(Finding::new(
            "AC6.1",
            crate::checks::ITERATIONS_ABSENT,
            "no iteration record was supplied",
        ));
        return findings;
    };
    if rounds.is_empty() {
        findings.push(Finding::new(
            "AC6.1",
            crate::checks::ITERATIONS_EMPTY,
            "the iteration record has no rounds",
        ));
        return findings;
    }

    for (index, round) in rounds.iter().enumerate() {
        let expected = index as u32 + 1;
        if round.round != expected {
            findings.push(Finding::new(
                "AC6.4",
                crate::checks::ROUND_SEQUENCE_BROKEN,
                format!(
                    "round {} follows round {}; rounds must be contiguous from 1",
                    round.round, expected
                ),
            ));
        }
        if round.round > body.scope.convergence_budget {
            findings.push(Finding::new(
                "AC6.4",
                crate::checks::BUDGET_EXCEEDED,
                format!(
                    "round {} exceeds the declared budget of {}",
                    round.round, body.scope.convergence_budget
                ),
            ));
        }

        // Round 1's parent is the v2 baseline; every later round's parent is
        // the previous round. Rounds are checked contiguous above.
        let parent_tools: Option<[(&crate::package::ArtifactSnapshot, &crate::package::ArtifactSnapshot); 3]> =
            if index == 0 {
                Some([
                    (&body.baseline.pirtm, &round.pirtm),
                    (&body.baseline.lexlean, &round.lexlean),
                    (&body.baseline.pmc_psi, &round.pmc_psi),
                ])
            } else {
                rounds.get(index - 1).map(|previous| [
                    (&previous.pirtm, &round.pirtm),
                    (&previous.lexlean, &round.lexlean),
                    (&previous.pmc_psi, &round.pmc_psi),
                ])
            };
        if let Some(tools) = parent_tools {
            for (name, parent, child) in [
                ("pirtm", tools[0].0, tools[0].1),
                ("lexlean", tools[1].0, tools[1].1),
                ("pmc_psi", tools[2].0, tools[2].1),
            ] {
                if !crate::package::is_sha256(&child.attestation_hash) {
                    findings.push(Finding::new(
                        "AC6.1",
                        crate::checks::ATTESTATION_HASH_INVALID,
                        format!("{} round {} has no valid attestation hash", name, round.round),
                    ));
                }
                if child.parent_cone_digest != cone_digest(&parent.cone_map) {
                    findings.push(Finding::new(
                        "AC6.4",
                        crate::checks::PARENT_CONE_LINK_BROKEN,
                        format!(
                            "{} round {} does not name the cone of its parent round",
                            name, round.round
                        ),
                    ));
                }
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
    fn contiguous_rounds_pass() {
        let package = Phase6Package::seal(crate::tests_support::valid_body());
        assert!(check_iterations(&package.body).is_empty());
    }

    #[test]
    fn skipped_round_is_refused() {
        let mut body = crate::tests_support::valid_body();
        if let Some(rounds) = body.iterations.value.as_mut() {
            rounds[1].round = 7;
        }
        let findings = check_iterations(&body);
        assert!(findings.iter().any(|f| f.code == crate::checks::ROUND_SEQUENCE_BROKEN));
    }

    #[test]
    fn broken_parent_cone_link_is_refused() {
        let mut body = crate::tests_support::valid_body();
        if let Some(rounds) = body.iterations.value.as_mut() {
            rounds[1].pirtm.parent_cone_digest = crate::package::digest_bytes(b"wrong");
        }
        let findings = check_iterations(&body);
        assert!(findings
            .iter()
            .any(|f| f.code == crate::checks::PARENT_CONE_LINK_BROKEN));
    }
}
