//! The verdict. This is the whole judge: it reads a sealed package, recomputes
//! every claim, and returns exactly one of seven explicit outcomes. It never
//! regenerates anything and never consults an external producer, filesystem,
//! environment, clock or network.

use crate::checks;
use crate::package::{EvidenceStatus, Finding, PackageBody, Phase6Package, PACKAGE_FORMAT};
use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;

/// The verdict is an enum, not a success struct with a `claimed` flag. A
/// consumer must pattern-match to learn anything; `Claimed` and `Witnessed`
/// are distinct constructors and neither can be mistaken for the other.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum VerdictKind {
    /// Unrecognized schema or pin. The verifier cannot read the package.
    Unreadable,
    /// The package or an evidence item is corrupt. Not a stability claim.
    Malformed,
    /// Required evidence is missing. Not the same as a corrupt item.
    Absent,
    /// A claim is contradicted by the package. Phase 7 must not start.
    Failed,
    /// Non-convergence was observed and recorded. Phase 7 must not start.
    DeclaredNonConvergence,
    /// Manifest-conforming fixed point; non-injection assumed, not established.
    Claimed,
    /// Fixed point with independently witnessed DDC and cross-tool consistency.
    Witnessed,
}

impl VerdictKind {
    pub fn is_closed(self) -> bool {
        matches!(self, Self::Claimed | Self::Witnessed)
    }

    /// Stable code shared with the Prism abstraction.
    pub fn as_code(self) -> u32 {
        match self {
            Self::Unreadable => 0,
            Self::Failed => 1,
            Self::DeclaredNonConvergence => 2,
            Self::Claimed => 3,
            Self::Witnessed => 4,
            Self::Malformed => 5,
            Self::Absent => 6,
        }
    }

    /// Closed verdicts exit 0; every refusal exits 1; unreadable exits 2.
    pub fn exit_code(self) -> i32 {
        match self {
            Self::Claimed | Self::Witnessed => 0,
            Self::Malformed | Self::Absent | Self::Failed | Self::DeclaredNonConvergence => 1,
            Self::Unreadable => 2,
        }
    }
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct ClaimAssessment {
    pub stability_established: bool,
    pub cleanliness_established: bool,
    pub non_injection_established: bool,
    pub stability_basis: String,
    pub cleanliness_basis: String,
    pub non_injection_basis: String,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct Verdict {
    pub kind: VerdictKind,
    pub code: u32,
    pub findings: Vec<Finding>,
    pub evidence_status: BTreeMap<String, String>,
    pub claims: ClaimAssessment,
    pub computed_convergence: String,
    pub supported_notion: String,
    pub iteration_count: u32,
    pub package_digest: String,
    pub delivery_sentence: String,
}

/// What this verifier is able to read. An unrecognized pin is a legitimate
/// `Unreadable` outcome, not a stability failure and not a silent acceptance.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct VerifyConfig {
    pub supported_formats: Vec<String>,
    /// Empty means any well-formed git SHA is readable. A non-empty set
    /// restricts the judge to pins it can interpret.
    pub supported_pin_shas: Vec<String>,
}

impl Default for VerifyConfig {
    fn default() -> Self {
        Self {
            supported_formats: vec![PACKAGE_FORMAT.to_string()],
            supported_pin_shas: Vec::new(),
        }
    }
}

fn preliminary(kind: VerdictKind, reasons: Vec<Finding>, package_digest: &str) -> Verdict {
    let sentence = match kind {
        VerdictKind::Unreadable => "Phase 6 cannot read this package; no verdict was reached.",
        VerdictKind::Malformed => {
            "Phase 6 refuses this package as malformed; Phase 7 does not start."
        }
        VerdictKind::Absent => {
            "Phase 6 refuses this package because required evidence is absent; Phase 7 does not start."
        }
        VerdictKind::Failed => "Phase 6 fails with findings; Phase 7 does not start.",
        VerdictKind::DeclaredNonConvergence => {
            "Phase 6 is non-convergent; Phase 7 does not start."
        }
        VerdictKind::Claimed | VerdictKind::Witnessed => "",
    };
    Verdict {
        kind,
        code: kind.as_code(),
        findings: reasons,
        evidence_status: BTreeMap::new(),
        claims: ClaimAssessment {
            stability_established: false,
            cleanliness_established: false,
            non_injection_established: false,
            stability_basis: "not assessed".to_string(),
            cleanliness_basis: "not assessed".to_string(),
            non_injection_basis: "not assessed".to_string(),
        },
        computed_convergence: "not assessed".to_string(),
        supported_notion: "not assessed".to_string(),
        iteration_count: 0,
        package_digest: package_digest.to_string(),
        delivery_sentence: sentence.to_string(),
    }
}

fn evidence_statuses(body: &PackageBody) -> BTreeMap<String, String> {
    let mut statuses = BTreeMap::new();
    statuses.insert(
        "iterations".to_string(),
        body.iterations.status.as_str().to_string(),
    );
    statuses.insert(
        "cross_tool".to_string(),
        body.cross_tool.status.as_str().to_string(),
    );
    statuses.insert(
        "manifest".to_string(),
        body.manifest.status.as_str().to_string(),
    );
    statuses.insert(
        "thompson".to_string(),
        body.thompson.status.as_str().to_string(),
    );
    statuses.insert(
        "outside_scope".to_string(),
        body.outside_scope.status.as_str().to_string(),
    );
    statuses
}

fn has_ac(findings: &[Finding], ac: &str) -> bool {
    findings.iter().any(|finding| finding.ac == ac)
}

fn has_any(findings: &[Finding], ids: &[&str]) -> bool {
    findings
        .iter()
        .any(|finding| ids.contains(&finding.code.as_str()))
}

/// Read the package without judging it. Unknown schema versions and unknown
/// pins are `Unreadable`; a body that disagrees with its digest is `Malformed`.
/// This is deliberately a pure function of `(package, config)`.
fn read_checks(package: &Phase6Package, config: &VerifyConfig) -> Option<Verdict> {
    if !config.supported_formats.contains(&package.format) {
        return Some(preliminary(
            VerdictKind::Unreadable,
            vec![Finding::new(
                "FORMAT",
                checks::UNREADABLE_FORMAT,
                format!("unrecognized package format '{}'", package.format),
            )],
            &package.content_digest,
        ));
    }
    if !crate::ac68_attestation::body_matches_digest(&package.body, &package.content_digest) {
        return Some(preliminary(
            VerdictKind::Malformed,
            vec![Finding::new(
                "FORMAT",
                checks::MALFORMED_BODY_DIGEST,
                "the package body does not match its content digest",
            )],
            &package.content_digest,
        ));
    }
    if !config.supported_pin_shas.is_empty() {
        let unknown: Vec<&str> = package
            .body
            .anchors
            .pin_set
            .iter()
            .filter(|pin| !config.supported_pin_shas.contains(&pin.commit_sha))
            .map(|pin| pin.name.as_str())
            .collect();
        if !unknown.is_empty() {
            return Some(preliminary(
                VerdictKind::Unreadable,
                vec![Finding::new(
                    "FORMAT",
                    checks::UNREADABLE_PIN,
                    format!("unrecognized toolchain pins: {}", unknown.join(", ")),
                )],
                &package.content_digest,
            ));
        }
    }
    None
}

pub fn evaluate(package: &Phase6Package, config: &VerifyConfig) -> Verdict {
    if let Some(result) = read_checks(package, config) {
        return result;
    }

    let mut findings = Vec::new();
    findings.extend(crate::ac60_scope::check_scope(&package.body));
    findings.extend(crate::ac61_iteration::check_iterations(&package.body));
    findings.extend(crate::ac62_comparison::check_comparison(&package.body));
    findings.extend(crate::ac63_cross_tool::check_cross_tool(&package.body));
    findings.extend(crate::ac64_convergence::check_convergence(&package.body));
    findings.extend(crate::ac65_manifest::check_manifest(&package.body));
    findings.extend(crate::ac66_thompson::check_thompson(&package.body));
    findings.extend(crate::ac67_host::check_host_class(&package.body));
    findings.extend(crate::ac68_attestation::check_attestation(&package.body));
    findings.extend(crate::ac69_termination::check_termination(&package.body));

    let computed = crate::ac64_convergence::classified_from_record(&package.body);
    let supported = crate::ac62_comparison::supported_notion(&package.body);
    let computed_name = computed
        .map(|class| format!("{:?}", class).to_ascii_lowercase())
        .unwrap_or_else(|| "unclassifiable".to_string());
    let supported_name = supported
        .map(|notion| format!("{:?}", notion).to_ascii_lowercase())
        .unwrap_or_else(|| "none".to_string());

    let stability = computed == Some(crate::package::ConvergenceClass::FixedPoint)
        && package.body.claim.stability_claimed
        && !has_ac(&findings, "AC6.1")
        && !has_ac(&findings, "AC6.2")
        && !has_ac(&findings, "AC6.4")
        && !has_ac(&findings, "AC6.5");
    let cleanliness = !has_ac(&findings, "AC6.6")
        && package.body.manifest.status != EvidenceStatus::Absent;
    let all_evidence_witnessed = [
        package.body.iterations.status,
        package.body.cross_tool.status,
        package.body.manifest.status,
        package.body.thompson.status,
        package.body.outside_scope.status,
    ]
    .iter()
    .all(|status| *status == EvidenceStatus::Witnessed);
    let non_injection = package.body.thompson.status == EvidenceStatus::Witnessed
        && package
            .body
            .thompson
            .value
            .as_ref()
            .is_some_and(|declaration| {
                declaration.mode == crate::package::ThompsonMode::DdcEstablished
            })
        && !has_ac(&findings, "AC6.7");

    let claims = ClaimAssessment {
        stability_established: stability,
        cleanliness_established: cleanliness,
        non_injection_established: non_injection,
        stability_basis: if stability {
            "mutual triple stable at the final round; all v2→v3 differences classified".to_string()
        } else {
            "stability not established from the iteration record".to_string()
        },
        cleanliness_basis: if cleanliness {
            "Gate 3 certified the observed cone within §4 ∪ §4b".to_string()
        } else {
            "manifest conformance findings stand; fixed point would be stably dirty".to_string()
        },
        non_injection_basis: if non_injection {
            "DDC performed with an independent pipeline and second-party signature".to_string()
        } else {
            "residual declared; non-injection not established".to_string()
        },
    };

    // A witnessed verdict is stronger than an established non-injection
    // result: every evidence item must also be independently witnessed.
    let witnessed = non_injection && all_evidence_witnessed;

    // The order is part of the contract: unreadable is decided before any
    // evidence is read, then malformed, then absent, then falsification.
    let kind = if has_any(&findings, checks::MALFORMED_IDS) {
        VerdictKind::Malformed
    } else if has_any(&findings, checks::ABSENT_IDS) {
        VerdictKind::Absent
    } else if !findings.is_empty() {
        VerdictKind::Failed
    } else if computed != Some(crate::package::ConvergenceClass::FixedPoint)
        || package.body.termination.declared_classification
            != crate::package::ConvergenceClass::FixedPoint
    {
        VerdictKind::DeclaredNonConvergence
    } else if witnessed {
        VerdictKind::Witnessed
    } else {
        VerdictKind::Claimed
    };

    let iterations = package.body.termination.iteration_count;
    let host = &package.body.claim.host_class;
    let pins = crate::package::pin_set_digest(&package.body.anchors.pin_set);
    let delivery_sentence = match kind {
        VerdictKind::Unreadable | VerdictKind::Malformed | VerdictKind::Absent => {
            preliminary(kind, Vec::new(), "").delivery_sentence
        }
        VerdictKind::Failed => format!(
            "Phase 6 fails with {} finding(s); Phase 7 does not start.",
            findings.len()
        ),
        VerdictKind::DeclaredNonConvergence => format!(
            "Phase 6 is non-convergent after {} iterations ({}); Phase 7 does not start.",
            iterations, computed_name
        ),
        VerdictKind::Claimed | VerdictKind::Witnessed => {
            let non_injection = if witnessed {
                format!(
                    "established by DDC with pipeline {}",
                    package
                        .body
                        .thompson
                        .value
                        .as_ref()
                        .and_then(|declaration| declaration.pipeline_id.clone())
                        .unwrap_or_else(|| "unidentified".to_string())
                )
            } else if non_injection {
                "established by DDC, but not every evidence item is witnessed; no witnessed verdict is issued".to_string()
            } else {
                "declared as a residual assumption".to_string()
            };
            format!(
                "The chain is at a manifest-conforming fixed point under host class {} and pin set {}, within {} iterations, with cross-tool consistency established. Non-injection is {}.",
                host, pins, iterations, non_injection
            )
        }
    };

    Verdict {
        kind,
        code: kind.as_code(),
        findings,
        evidence_status: evidence_statuses(&package.body),
        claims,
        computed_convergence: computed_name,
        supported_notion: supported_name,
        iteration_count: iterations,
        package_digest: package.content_digest.clone(),
        delivery_sentence,
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::producer::{ExternalObservationProducer, PackageProducer};
    use crate::tests_support::valid_observation;

    #[test]
    fn verdict_is_a_pure_function_of_package_and_config() {
        let producer = ExternalObservationProducer {
            producer_id: "purity-fixture".to_string(),
            host_class: crate::tests_support::HOST.to_string(),
            independent: false,
            signature: None,
        };
        let package = producer
            .produce(valid_observation())
            .expect("fixture package seals");
        let first = evaluate(&package, &VerifyConfig::default());
        let second = evaluate(&package, &VerifyConfig {
            supported_formats: vec![PACKAGE_FORMAT.to_string()],
            supported_pin_shas: Vec::new(),
        });
        assert_eq!(first, second);
        assert_eq!(
            serde_json::to_string(&first).expect("verdict serializes"),
            serde_json::to_string(&second).expect("verdict serializes")
        );
        let json = serde_json::to_string(&first).expect("verdict serializes");
        assert!(
            json.contains("\"evidence_status\":{"),
            "evidence status keys are serialized from a sorted map"
        );
        assert!(
            !json.contains("timestamp") && !json.contains("observed_at"),
            "the verdict carries no clock-derived field"
        );
    }
}
