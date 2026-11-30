//! Producer side of the Phase 6 boundary.
//!
//! This module assembles packages. It does **not** compute a verdict, and a
//! verdict is never fed back into it. Any producer speaking this format — the
//! original chain, a DDC pipeline, a second-party witness — is interchangeable
//! behind `PackageProducer`.

use crate::package::{
    digest_bytes, EvidenceItem, EvidenceStatus, IterationRecord, OutsideScopeRegister, PackageBody,
    Phase6Package, Provenance,
};
use serde::{Deserialize, Serialize};
use std::fmt;

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct EvidenceStatuses {
    pub iterations: EvidenceStatus,
    pub cross_tool: EvidenceStatus,
    pub manifest: EvidenceStatus,
    pub thompson: EvidenceStatus,
    pub outside_scope: EvidenceStatus,
}

impl Default for EvidenceStatuses {
    fn default() -> Self {
        let claimed = EvidenceStatus::Claimed;
        Self {
            iterations: claimed,
            cross_tool: claimed,
            manifest: claimed,
            thompson: claimed,
            outside_scope: claimed,
        }
    }
}

/// Observations made by a regeneration run. The producer only records them;
/// it does not decide whether they establish a fixed point.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct RegenerationObservation {
    pub anchors: crate::package::PhaseAnchors,
    pub scope: crate::package::ScopeDeclaration,
    pub baseline: crate::package::TripleSnapshot,
    pub iterations: Vec<IterationRecord>,
    pub difference_classifications: Vec<crate::package::DifferenceClassification>,
    pub cross_tool: crate::package::CrossToolConsistency,
    pub manifest: crate::package::ManifestVerdict,
    pub thompson: crate::package::ThompsonDeclaration,
    pub outside_scope: OutsideScopeRegister,
    pub termination: crate::package::TerminationRecord,
    pub claim: crate::package::DeliverableClaim,
    pub statuses: EvidenceStatuses,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub enum ProducerError {
    WitnessWithoutSignature(String),
    HostMismatch(String),
}

impl fmt::Display for ProducerError {
    fn fmt(&self, formatter: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::WitnessWithoutSignature(item) => {
                write!(formatter, "evidence item '{}' is witnessed but unsigned", item)
            }
            Self::HostMismatch(host) => {
                write!(formatter, "observation does not match host class '{}'", host)
            }
        }
    }
}

impl std::error::Error for ProducerError {}

/// A producer of packages. Implementations may drive whatever toolchain they
/// like; the judge never calls into them.
pub trait PackageProducer {
    fn producer_id(&self) -> &str;
    fn host_class(&self) -> &str;
    fn independent(&self) -> bool;
    fn signature(&self) -> Option<String>;

    fn produce(
        &self,
        observation: RegenerationObservation,
    ) -> Result<Phase6Package, ProducerError>;
}

/// Adapter for an external run whose observations arrive as JSON. It is a
/// package-producer only: it never calls the verifier and never signs its own
/// verdict.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct ExternalObservationProducer {
    pub producer_id: String,
    pub host_class: String,
    pub independent: bool,
    pub signature: Option<String>,
}

impl PackageProducer for ExternalObservationProducer {
    fn producer_id(&self) -> &str {
        &self.producer_id
    }

    fn host_class(&self) -> &str {
        &self.host_class
    }

    fn independent(&self) -> bool {
        self.independent
    }

    fn signature(&self) -> Option<String> {
        self.signature.clone()
    }

    fn produce(
        &self,
        observation: RegenerationObservation,
    ) -> Result<Phase6Package, ProducerError> {
        if self.independent && self.signature.is_none() {
            return Err(ProducerError::WitnessWithoutSignature(self.producer_id.clone()));
        }
        if observation.claim.host_class != self.host_class {
            return Err(ProducerError::HostMismatch(self.host_class.clone()));
        }

        let iterations = self.wrap(
            "iterations",
            observation.statuses.iterations,
            observation.iterations,
        )?;
        let cross_tool = self.wrap(
            "cross_tool",
            observation.statuses.cross_tool,
            observation.cross_tool,
        )?;
        let manifest = self.wrap(
            "manifest",
            observation.statuses.manifest,
            observation.manifest,
        )?;
        let thompson = self.wrap(
            "thompson",
            observation.statuses.thompson,
            observation.thompson,
        )?;
        let outside_scope = self.wrap(
            "outside_scope",
            observation.statuses.outside_scope,
            observation.outside_scope,
        )?;

        let body = PackageBody {
            anchors: observation.anchors,
            scope: observation.scope,
            baseline: observation.baseline,
            iterations,
            difference_classifications: observation.difference_classifications,
            cross_tool,
            manifest,
            thompson,
            outside_scope,
            termination: observation.termination,
            claim: observation.claim,
        };
        Ok(Phase6Package::seal(body))
    }
}

impl ExternalObservationProducer {
    fn wrap<T: Serialize>(
        &self,
        name: &str,
        status: EvidenceStatus,
        value: T,
    ) -> Result<EvidenceItem<T>, ProducerError> {
        if status == EvidenceStatus::Witnessed && self.signature.is_none() {
            return Err(ProducerError::WitnessWithoutSignature(name.to_string()));
        }
        if status == EvidenceStatus::Absent {
            return Ok(EvidenceItem::absent(&self.host_class));
        }
        let digest = digest_bytes(&serde_json::to_vec(&value).expect("evidence is serializable"));
        let provenance = match status {
            EvidenceStatus::Claimed => Provenance::self_produced(&self.producer_id, &self.host_class),
            EvidenceStatus::Witnessed => Provenance {
                producer_id: self.producer_id.clone(),
                independent: self.independent,
                signature: self.signature.clone(),
                host_class: self.host_class.clone(),
            },
            EvidenceStatus::Absent => unreachable!("absent items are sealed before this match"),
        };
        Ok(EvidenceItem {
            status,
            provenance,
            value: Some(value),
            digest: Some(digest),
        })
    }
}

/// The digest a producer should use when it signs an observation. Signing is
/// producer-side only; the judge verifies the signature bytes, never creates
/// them.
pub fn observation_digest(observation: &RegenerationObservation) -> String {
    digest_bytes(&serde_json::to_vec(observation).expect("observation is serializable"))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn producer_seals_a_package_without_verdict_logic() {
        let observation = crate::tests_support::valid_observation();
        let producer = ExternalObservationProducer {
            producer_id: "fixture".to_string(),
            host_class: "host-class-test".to_string(),
            independent: false,
            signature: None,
        };
        let package = producer.produce(observation).expect("package sealed");
        assert_eq!(package.format, crate::package::PACKAGE_FORMAT);
        assert_eq!(
            package.body.iterations.status,
            EvidenceStatus::Claimed
        );
    }

    #[test]
    fn witnessed_evidence_requires_a_signature() {
        let mut observation = crate::tests_support::valid_observation();
        observation.statuses.thompson = EvidenceStatus::Witnessed;
        let producer = ExternalObservationProducer {
            producer_id: "fixture".to_string(),
            host_class: "host-class-test".to_string(),
            independent: false,
            signature: None,
        };
        assert!(producer.produce(observation).is_err());
    }
}
