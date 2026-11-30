//! AC6.4 / AC6.5 — iteration until stability or budget, then classify.
//!
//! The classification is recomputed from the iteration record. A package that
//! labels an oscillation "fixed point" is falsified by its own rounds.

use crate::package::{
    cone_digest, digest_bytes, ArtifactSnapshot, ConvergenceClass, Finding, IterationRecord,
    PackageBody,
};

type Row = (String, String, String);

fn snapshot_state(snapshot: &ArtifactSnapshot) -> Row {
    (
        snapshot.attestation_hash.clone(),
        cone_digest(&snapshot.cone_map),
        digest_bytes(
            &serde_json::to_vec(&crate::package::canonical_corpus(&snapshot.corpus_results))
                .expect("corpus is serializable"),
        ),
    )
}

/// Three tools × (bytes, cone, behavior). A round is stable only when all
/// nine rows are unchanged from the previous round.
fn round_state(round: &IterationRecord) -> Vec<Row> {
    vec![
        snapshot_state(&round.pirtm),
        snapshot_state(&round.lexlean),
        snapshot_state(&round.pmc_psi),
    ]
}

fn distance(a: &[Row], b: &[Row]) -> usize {
    a.iter().zip(b.iter()).filter(|(left, right)| left != right).count()
}

/// Classify from the record alone, independent of the producer's claim.
pub fn classified_from_record(body: &PackageBody) -> Option<ConvergenceClass> {
    let rounds = body.iterations.value.as_ref()?;
    if rounds.len() < 2 {
        return None;
    }
    let states: Vec<Vec<Row>> = rounds.iter().map(round_state).collect();

    if states[states.len() - 1] == states[states.len() - 2] {
        return Some(ConvergenceClass::FixedPoint);
    }
    for index in 0..states.len().saturating_sub(2) {
        if states[index] == states[index + 2] && states[index] != states[index + 1] {
            return Some(ConvergenceClass::Oscillatory);
        }
    }

    let distances: Vec<usize> = states
        .windows(2)
        .map(|pair| distance(&pair[0], &pair[1]))
        .collect();
    let strictly_decreasing = distances.windows(2).all(|pair| pair[0] > pair[1]);
    let strictly_increasing = distances.windows(2).all(|pair| pair[0] < pair[1]);

    if distances.len() > 1 && strictly_decreasing {
        Some(ConvergenceClass::ConvergentNotYet)
    } else if distances.len() > 1 && strictly_increasing {
        Some(ConvergenceClass::Divergent)
    } else if distances.first().is_some_and(|first| *first < *distances.last().unwrap()) {
        Some(ConvergenceClass::Divergent)
    } else if distances.first().is_some_and(|first| *first > *distances.last().unwrap()) {
        Some(ConvergenceClass::ConvergentNotYet)
    } else {
        Some(ConvergenceClass::Chaotic)
    }
}

pub fn check_convergence(body: &PackageBody) -> Vec<Finding> {
    let mut findings = Vec::new();
    let Some(rounds) = body.iterations.value.as_ref() else {
        return findings;
    };
    if rounds.len() < 2 {
        findings.push(Finding::new(
            "AC6.4",
            crate::checks::INSUFFICIENT_ROUNDS,
            "at least two rounds are required to observe stability",
        ));
        return findings;
    }

    let Some(computed) = classified_from_record(body) else {
        return findings;
    };
    let declared = body.termination.declared_classification;

    if computed != declared {
        findings.push(Finding::new(
            "AC6.5",
            crate::checks::CLASSIFICATION_MISMATCH,
            format!(
                "declared classification {:?} is not supported by the record ({:?})",
                declared, computed
            ),
        ));
    }
    if declared == ConvergenceClass::FixedPoint && computed != ConvergenceClass::FixedPoint {
        findings.push(Finding::new(
            "AC6.5",
            crate::checks::OSCILLATION_LABELED_FIXED,
            "a fixed point is claimed while the iteration record is not stable",
        ));
    }
    if computed != ConvergenceClass::FixedPoint && !body.termination.termination_recorded {
        findings.push(Finding::new(
            "AC6.10",
            crate::checks::NONCONVERGENCE_NOT_RECORDED,
            "non-convergence was observed but not recorded as a verdict",
        ));
    }

    findings
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::package::Phase6Package;

    #[test]
    fn stable_triple_is_fixed_point() {
        let package = Phase6Package::seal(crate::tests_support::valid_body());
        assert_eq!(classified_from_record(&package.body), Some(ConvergenceClass::FixedPoint));
        assert!(check_convergence(&package.body).is_empty());
    }

    #[test]
    fn oscillation_labeled_fixed_point_is_refused() {
        let mut body = crate::tests_support::valid_body();
        let rounds = body.iterations.value.as_mut().unwrap();
        let round2 = rounds[0].clone();
        let mut round3 = rounds[0].clone();
        round3.round = 3;
        round3.pirtm.attestation_hash = crate::package::digest_bytes(b"other");
        let mut round4 = round2.clone();
        round4.round = 4;
        rounds.push(round3);
        rounds.push(round4);
        // Parent links of appended rounds are not re-derived here; this test
        // targets only the convergence classifier.
        let findings = check_convergence(&body);
        assert!(findings
            .iter()
            .any(|f| f.code == crate::checks::OSCILLATION_LABELED_FIXED));
        assert_eq!(classified_from_record(&body), Some(ConvergenceClass::Oscillatory));
    }

    #[test]
    fn shrinking_differences_are_convergent_not_yet() {
        let mut body = crate::tests_support::valid_body();
        let mut first = body.iterations.value.as_ref().unwrap()[0].clone();
        first.round = 1;
        let mut second = first.clone();
        second.round = 2;
        second.pirtm.attestation_hash = crate::package::digest_bytes(b"second-pirtm");
        second.lexlean.attestation_hash = crate::package::digest_bytes(b"second-lexlean");
        let mut third = second.clone();
        third.round = 3;
        third.pirtm.attestation_hash = first.pirtm.attestation_hash.clone();
        body.termination.declared_classification = ConvergenceClass::ConvergentNotYet;
        body.termination.termination_recorded = true;
        let rounds = body.iterations.value.as_mut().unwrap();
        rounds.clear();
        rounds.push(first);
        rounds.push(second);
        rounds.push(third);
        assert_eq!(
            classified_from_record(&body),
            Some(ConvergenceClass::ConvergentNotYet)
        );
    }
}
