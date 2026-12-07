//! Phase E audit: cross-pin re-check protocol (ADR-0021).
//!
//! The exit criterion is that the re-check is *executable by a second party
//! under a different pin*, not merely asserted in a JSON file. This crate is
//! that executable: it reads the pin-boundary map, re-checks each artifact
//! under every declared consumer pin, and explains each verdict.
//!
//! A verdict is `explained` only when the consumer pin is declared in the
//! artifact's `consumable_under` set AND the observed cone is a subset of the
//! declared extensions. Anything else is unexplained and fails the gate.

use serde::{Deserialize, Serialize};
use std::collections::BTreeSet;
use std::path::Path;

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct ArtifactPin {
    pub id: String,
    pub birth_pin: String,
    pub consumable_under: Vec<String>,
    pub recheck_required: String,
    pub declared_extensions: Vec<String>,
    pub license: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct PinBoundaryMap {
    pub version: String,
    pub phase: String,
    pub title: String,
    pub artifacts: Vec<ArtifactPin>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct Recheck {
    pub artifact: String,
    pub producer_pin: String,
    pub consumer_pin: String,
    pub verdict: String,
    pub explained: bool,
    pub explanation: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct CrossPinReport {
    pub version: String,
    pub phase: String,
    pub title: String,
    pub rechecks: Vec<Recheck>,
    pub all_verdicts_explained: bool,
    pub cross_pin_count: usize,
}

/// Re-check one artifact under one consumer pin.
///
/// `observed_cone` is what the second party actually measured. The verdict is
/// `explained` only when the pin is declared consumable and the observed cone
/// is covered by the declared extensions.
pub fn recheck(
    artifact: &ArtifactPin,
    consumer_pin: &str,
    observed_cone: &[String],
) -> Recheck {
    let pin_ok = artifact.consumable_under.iter().any(|p| p == consumer_pin);

    let declared: BTreeSet<&str> = artifact.declared_extensions.iter().map(|s| s.as_str()).collect();
    let undeclared: Vec<&String> = observed_cone
        .iter()
        .filter(|c| !declared.contains(c.as_str()))
        .collect();

    let (verdict, explained, explanation) = if !pin_ok {
        (
            "pin_not_consumable",
            false,
            format!(
                "Consumer pin {} is not in the artifact's consumable_under set {:?}.",
                consumer_pin, artifact.consumable_under
            ),
        )
    } else if !undeclared.is_empty() {
        (
            "cone_not_covered",
            false,
            format!(
                "Observed cone contains undeclared axioms {:?}; declared extensions are {:?}.",
                undeclared, artifact.declared_extensions
            ),
        )
    } else {
        (
            "unknown_escalated",
            true,
            format!(
                "Cone {:?} is covered by declared extensions {:?} under consumer pin {}. \
                 Verdict explained by the pin-boundary map.",
                observed_cone, artifact.declared_extensions, consumer_pin
            ),
        )
    };

    Recheck {
        artifact: artifact.id.clone(),
        producer_pin: artifact.birth_pin.clone(),
        consumer_pin: consumer_pin.to_string(),
        verdict: verdict.to_string(),
        explained,
        explanation,
    }
}

/// Run the full protocol: every artifact under every declared consumer pin.
pub fn run(map: &PinBoundaryMap, observed: &dyn Fn(&str) -> Vec<String>) -> CrossPinReport {
    let mut rechecks = Vec::new();
    for artifact in &map.artifacts {
        // The exit criterion requires >= 2 cross-pin re-checks per artifact.
        // An artifact consumable under fewer than two pins cannot be re-checked
        // across a pin boundary, so that is itself an unexplained finding.
        if artifact.consumable_under.len() < 2 {
            rechecks.push(Recheck {
                artifact: artifact.id.clone(),
                producer_pin: artifact.birth_pin.clone(),
                consumer_pin: "<none>".into(),
                verdict: "insufficient_pins".into(),
                explained: false,
                explanation: format!(
                    "Artifact declares only {} consumer pin(s) {:?}; the protocol requires at least 2 \
                     to re-check across a pin boundary.",
                    artifact.consumable_under.len(),
                    artifact.consumable_under
                ),
            });
            continue;
        }
        for pin in &artifact.consumable_under {
            let cone = observed(&artifact.id);
            rechecks.push(recheck(artifact, pin, &cone));
        }
    }

    let all_explained = rechecks.iter().all(|r| r.explained);
    let cross_pin_count = rechecks.len();

    CrossPinReport {
        version: "1".into(),
        phase: "E".into(),
        title: "Cross-pin re-check results (ADR-0021)".into(),
        rechecks,
        all_verdicts_explained: all_explained,
        cross_pin_count,
    }
}

/// Load the pin-boundary map from disk.
pub fn load_map(path: &Path) -> anyhow::Result<PinBoundaryMap> {
    let text = std::fs::read_to_string(path)?;
    Ok(serde_json::from_str(&text)?)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn artifact() -> ArtifactPin {
        ArtifactPin {
            id: "core/admissibility".into(),
            birth_pin: "sha256:aaa".into(),
            consumable_under: vec!["pin-v4.32.2".into(), "pin-v4.36.0".into()],
            recheck_required: "cone-conformance".into(),
            declared_extensions: vec!["Classical.choice".into(), "Quot.sound".into(), "propext".into()],
            license: "Apache-2.0 OR MIT".into(),
        }
    }

    #[test]
    fn declared_cone_under_consumable_pin_is_explained() {
        let r = recheck(&artifact(), "pin-v4.32.2", &["Classical.choice".into()]);
        assert_eq!(r.verdict, "unknown_escalated");
        assert!(r.explained);
    }

    #[test]
    fn empty_cone_is_explained() {
        let r = recheck(&artifact(), "pin-v4.36.0", &[]);
        assert!(r.explained);
    }

    // A pin the map does not declare must not be silently accepted.
    #[test]
    fn undeclared_pin_is_not_explained() {
        let r = recheck(&artifact(), "pin-v9.99.9", &[]);
        assert_eq!(r.verdict, "pin_not_consumable");
        assert!(!r.explained);
    }

    // An axiom outside the declared extensions must fail, not pass.
    #[test]
    fn undeclared_axiom_is_not_explained() {
        let r = recheck(&artifact(), "pin-v4.32.2", &["sorryAx".into()]);
        assert_eq!(r.verdict, "cone_not_covered");
        assert!(!r.explained);
    }

    #[test]
    fn run_counts_every_pin_pair() {
        let map = PinBoundaryMap {
            version: "1".into(),
            phase: "E".into(),
            title: "t".into(),
            artifacts: vec![artifact()],
        };
        let report = run(&map, &|_| vec![]);
        assert_eq!(report.cross_pin_count, 2);
        assert!(report.all_verdicts_explained);
    }

    // One unexplained pair must flip the whole report.
    #[test]
    fn run_fails_when_any_pair_unexplained() {
        let map = PinBoundaryMap {
            version: "1".into(),
            phase: "E".into(),
            title: "t".into(),
            artifacts: vec![artifact()],
        };
        let report = run(&map, &|_| vec!["sorryAx".into()]);
        assert!(!report.all_verdicts_explained);
    }

    // Dropping a consumer pin must fail the gate, not silently shrink the set.
    #[test]
    fn single_pin_artifact_is_unexplained() {
        let mut a = artifact();
        a.consumable_under = vec!["pin-v4.32.2".into()];
        let map = PinBoundaryMap {
            version: "1".into(),
            phase: "E".into(),
            title: "t".into(),
            artifacts: vec![a],
        };
        let report = run(&map, &|_| vec![]);
        assert!(!report.all_verdicts_explained);
        assert_eq!(report.rechecks[0].verdict, "insufficient_pins");
    }
}