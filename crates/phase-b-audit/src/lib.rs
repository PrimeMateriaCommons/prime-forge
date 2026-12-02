//! Phase B audit: axiom-delta and coverage-report.
//!
//! Compares the generated checker's axiom set against declared primes.

use serde::{Deserialize, Serialize};
use std::fs;
use std::path::Path;

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct AxiomDelta {
    pub declared_primes: Vec<String>,
    pub generated_axioms: Vec<String>,
    pub exact_match: bool,
    pub delta: Vec<String>,
    pub delta_finding: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct CoverageReport {
    pub operations_outside_fragment: Vec<String>,
    pub encoding_gap: bool,
    pub finding: Option<String>,
}

pub fn build_axiom_delta(
    declared_primes: &[String],
    generated_axioms: &[String],
) -> AxiomDelta {
    let mut dp: Vec<String> = declared_primes.to_vec();
    let mut ga: Vec<String> = generated_axioms.to_vec();
    dp.sort();
    ga.sort();
    dp.dedup();
    ga.dedup();

    let exact_match = dp == ga;
    let delta: Vec<String> = if exact_match {
        Vec::new()
    } else {
        let mut d: Vec<String> = dp
            .iter()
            .filter(|x| !ga.contains(x))
            .chain(ga.iter().filter(|x| !dp.contains(x)))
            .cloned()
            .collect();
        d.sort();
        d.dedup();
        d
    };

    let delta_finding = if exact_match {
        None
    } else {
        Some(format!(
            "Axiom delta detected: declared={:?} generated={:?} delta={:?}",
            dp, ga, delta
        ))
    };

    AxiomDelta {
        declared_primes: dp,
        generated_axioms: ga,
        exact_match,
        delta,
        delta_finding,
    }
}

pub fn build_coverage_report(
    operations_outside: &[String],
) -> CoverageReport {
    let encoding_gap = !operations_outside.is_empty();
    let finding = if encoding_gap {
        Some(format!(
            "Encoding gap: {} operations outside fragment: {:?}",
            operations_outside.len(),
            operations_outside
        ))
    } else {
        None
    };
    CoverageReport {
        operations_outside_fragment: operations_outside.to_vec(),
        encoding_gap,
        finding,
    }
}

pub fn write_json<T: Serialize>(path: &Path, value: &T) -> Result<(), String> {
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent)
            .map_err(|e| format!("creating {}: {}", parent.display(), e))?;
    }
    let json = serde_json::to_string_pretty(value)
        .map_err(|e| format!("serializing {}: {}", path.display(), e))?;
    fs::write(path, json).map_err(|e| format!("writing {}: {}", path.display(), e))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_exact_match() {
        let delta = build_axiom_delta(
            &["Classical.choice".into(), "propext".into()],
            &["Classical.choice".into(), "propext".into()],
        );
        assert!(delta.exact_match);
        assert!(delta.delta.is_empty());
    }

    #[test]
    fn test_delta_detected() {
        let delta = build_axiom_delta(
            &["Classical.choice".into()],
            &["Classical.choice".into(), "Quot.sound".into()],
        );
        assert!(!delta.exact_match);
        assert_eq!(delta.delta, vec!["Quot.sound"]);
    }

    #[test]
    fn test_coverage_empty() {
        let report = build_coverage_report(&[]);
        assert!(!report.encoding_gap);
    }

    #[test]
    fn test_coverage_gap() {
        let report = build_coverage_report(&["spectral_norm".into()]);
        assert!(report.encoding_gap);
        assert!(report.finding.is_some());
    }
}