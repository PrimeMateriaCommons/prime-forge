//! Producer-side adapter. It seals observations; it never judges them.
//!
//! There is deliberately no `verify()` method here, not even a convenience
//! one. A producer that can judge its own output would collapse the federation
//! boundary into a self-report.

use crate::package::*;
use serde::Serialize;

#[derive(Debug, Clone, PartialEq, Eq, serde::Serialize, serde::Deserialize)]
pub struct EvidenceStatuses {
    pub pin_map: EvidenceStatus,
    pub protocol: EvidenceStatus,
    pub witness_format: EvidenceStatus,
    pub receipt_trust: EvidenceStatus,
    pub license: EvidenceStatus,
    pub revocation: EvidenceStatus,
    pub transparency: EvidenceStatus,
    pub cross_pin: EvidenceStatus,
    pub attestation: EvidenceStatus,
}

impl Default for EvidenceStatuses {
    fn default() -> Self {
        let claimed = EvidenceStatus::Claimed;
        Self {
            pin_map: claimed,
            protocol: claimed,
            witness_format: claimed,
            receipt_trust: claimed,
            license: claimed,
            revocation: claimed,
            transparency: claimed,
            cross_pin: claimed,
            attestation: claimed,
        }
    }
}

#[derive(Debug, Clone, PartialEq, Eq, serde::Serialize, serde::Deserialize)]
pub struct FederationObservation {
    pub body: PackageBody,
    pub statuses: EvidenceStatuses,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub enum ProducerError {
    MissingIndependentSignature,
}

impl std::fmt::Display for ProducerError {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            Self::MissingIndependentSignature => {
                write!(f, "independent producer requires a signature")
            }
        }
    }
}

impl std::error::Error for ProducerError {}

pub trait PackageProducer {
    fn producer_id(&self) -> &str;
    fn host_class(&self) -> &str;
    fn independent(&self) -> bool;
    fn signature(&self) -> Option<&str>;
    fn produce(&self, observation: FederationObservation) -> Result<FederationPackage, ProducerError>;
}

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

    fn signature(&self) -> Option<&str> {
        self.signature.as_deref()
    }

    fn produce(&self, observation: FederationObservation) -> Result<FederationPackage, ProducerError> {
        if self.independent && self.signature.is_none() {
            return Err(ProducerError::MissingIndependentSignature);
        }
        let body = observation.body;
        let evidence = build_evidence(&body, &observation.statuses, self);
        Ok(FederationPackage {
            format: PACKAGE_FORMAT.to_string(),
            body_digest: compute_digest(&body),
            body,
            evidence,
        })
    }
}

fn build_evidence(
    body: &PackageBody,
    statuses: &EvidenceStatuses,
    producer: &ExternalObservationProducer,
) -> std::collections::BTreeMap<String, EvidenceItem> {
    let mut evidence = std::collections::BTreeMap::new();
    wrap(&mut evidence, EVIDENCE_PIN_MAP, statuses.pin_map, &body.boundary_rows, producer);
    wrap(&mut evidence, EVIDENCE_PROTOCOL, statuses.protocol, &body.protocol, producer);
    wrap(
        &mut evidence,
        EVIDENCE_WITNESS_FORMAT,
        statuses.witness_format,
        &body.witness_format,
        producer,
    );
    wrap(
        &mut evidence,
        EVIDENCE_RECEIPT_TRUST,
        statuses.receipt_trust,
        &body.receipt_types,
        producer,
    );
    wrap(
        &mut evidence,
        EVIDENCE_LICENSE,
        statuses.license,
        &(&body.license_declaration, &body.license_records),
        producer,
    );
    wrap(
        &mut evidence,
        EVIDENCE_REVOCATION,
        statuses.revocation,
        &body.revocation,
        producer,
    );
    wrap(
        &mut evidence,
        EVIDENCE_TRANSPARENCY,
        statuses.transparency,
        &body.transparency,
        producer,
    );
    wrap(
        &mut evidence,
        EVIDENCE_CROSS_PIN,
        statuses.cross_pin,
        &body.cross_pin_results,
        producer,
    );
    wrap(
        &mut evidence,
        EVIDENCE_ATTESTATION,
        statuses.attestation,
        &body.attestation,
        producer,
    );
    evidence
}

fn wrap<T: Serialize>(
    evidence: &mut std::collections::BTreeMap<String, EvidenceItem>,
    label: &str,
    status: EvidenceStatus,
    value: &T,
    producer: &ExternalObservationProducer,
) {
    let value = serde_json::to_value(value).expect("evidence value serializes");
    let digest = compute_digest(&value);
    let item = match status {
        EvidenceStatus::Absent => EvidenceItem::absent(),
        EvidenceStatus::Claimed => EvidenceItem::claimed(
            producer.producer_id(),
            producer.host_class(),
            value,
            digest,
        ),
        EvidenceStatus::Witnessed => EvidenceItem::witnessed(
            producer.producer_id(),
            producer.host_class(),
            producer.independent(),
            producer.signature().map(str::to_string),
            value,
            digest,
        ),
    };
    evidence.insert(label.to_string(), item);
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::fixtures::valid_body;

    #[test]
    fn producer_only_seals_and_never_judges() {
        let producer = ExternalObservationProducer {
            producer_id: "chain".to_string(),
            host_class: "host-class-test".to_string(),
            independent: false,
            signature: None,
        };
        let package = producer
            .produce(FederationObservation {
                body: valid_body(),
                statuses: EvidenceStatuses::default(),
            })
            .expect("claimed package seals");
        assert_eq!(package.evidence.len(), EVIDENCE_LABELS.len());
        assert!(package
            .evidence
            .values()
            .all(|item| item.status == EvidenceStatus::Claimed));
    }

    #[test]
    fn independent_producer_requires_a_signature() {
        let producer = ExternalObservationProducer {
            producer_id: "pipeline-q".to_string(),
            host_class: "host-class-test".to_string(),
            independent: true,
            signature: None,
        };
        assert!(matches!(
            producer.produce(FederationObservation {
                body: valid_body(),
                statuses: EvidenceStatuses::default(),
            }),
            Err(ProducerError::MissingIndependentSignature)
        ));
    }
}
