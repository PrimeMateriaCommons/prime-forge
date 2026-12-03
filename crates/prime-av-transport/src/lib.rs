//! Production-grade runtime implementation of the ADR-0039 Transport Frame.
//!
//! Connects the four layers of the PIRTM transport architecture:
//! - `.pirtm` source (`OriginPin`): the origin's input
//! - `.av` content (`payload`): the tensor results being transported
//! - `.holo` proof (`BillOfLading`): the attestation certifying the payload
//! - `.av` domain (`Destination`): where the payload is resolved

use prime_av_parser::{AvFile, AvError};
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use thiserror::Error;

/// Errors raised when constructing or verifying an ADR-0039 `TransportFrame`.
#[derive(Debug, Error, PartialEq, Eq)]
pub enum TransportError {
    #[error("invalid origin hash (expected 64 lowercase hex chars): {0}")]
    InvalidOriginHash(String),

    #[error("invalid holo proof hash (expected 64 lowercase hex chars): {0}")]
    InvalidHoloHash(String),

    #[error("transport payload must not be empty")]
    EmptyPayload,

    #[error("transport destination must not be empty")]
    EmptyDestination,

    #[error("origin hash mismatch: expected {expected}, actual {actual}")]
    OriginMismatch { expected: String, actual: String },

    #[error("payload content_hash mismatch: expected {expected}, actual {actual}")]
    PayloadHashMismatch { expected: String, actual: String },

    #[error("proof holo_hash mismatch: expected {expected}, actual {actual}")]
    ProofHashMismatch { expected: String, actual: String },

    #[error("failed to parse .av transport record: {0}")]
    ParseError(#[from] AvError),
}

/// 64-character lowercase SHA-256 hex digest pinning the `.pirtm` source layer.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct OriginPin(String);

impl OriginPin {
    /// Construct and validate a 64-character lowercase hex SHA-256 origin pin.
    pub fn new(hash: impl Into<String>) -> Result<Self, TransportError> {
        let hash = hash.into();
        if !is_valid_sha256_hex(&hash) {
            return Err(TransportError::InvalidOriginHash(hash));
        }
        Ok(Self(hash))
    }

    pub fn as_str(&self) -> &str {
        &self.0
    }
}

/// Destination address for the transported `.av` payload (`.av` domain or content address).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct Destination(String);

impl Destination {
    /// Construct and validate a non-empty destination address.
    pub fn new(addr: impl Into<String>) -> Result<Self, TransportError> {
        let addr = addr.into();
        if addr.trim().is_empty() {
            return Err(TransportError::EmptyDestination);
        }
        Ok(Self(addr))
    }

    pub fn as_str(&self) -> &str {
        &self.0
    }
}

/// Bill of lading (`.holo` proof reference) certifying the transported payload.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct BillOfLading {
    pub holo_hash: String,
}

impl BillOfLading {
    /// Construct and validate a 64-character lowercase hex SHA-256 `.holo` proof reference.
    pub fn new(holo_hash: impl Into<String>) -> Result<Self, TransportError> {
        let holo_hash = holo_hash.into();
        if !is_valid_sha256_hex(&holo_hash) {
            return Err(TransportError::InvalidHoloHash(holo_hash));
        }
        Ok(Self { holo_hash })
    }
}

/// Verdict produced by verifying a `TransportFrame` against a `.av` transport record.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct TransportVerdict {
    pub content_hash: String,
    pub origin_hash: String,
    pub holo_hash: String,
}

/// ADR-0039 Transport Frame: `origin -> payload -> bill of lading -> destination`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct TransportFrame {
    pub origin: OriginPin,
    pub destination: Destination,
    pub payload: Vec<u8>,
    pub bill_of_lading: BillOfLading,
}

impl TransportFrame {
    /// Construct a validated `TransportFrame`.
    pub fn new(
        origin: OriginPin,
        destination: Destination,
        payload: Vec<u8>,
        bill_of_lading: BillOfLading,
    ) -> Result<Self, TransportError> {
        if payload.is_empty() {
            return Err(TransportError::EmptyPayload);
        }
        Ok(Self {
            origin,
            destination,
            payload,
            bill_of_lading,
        })
    }

    /// Compute the lowercase hex SHA-256 digest of the payload bytes.
    pub fn payload_sha256(&self) -> String {
        let mut hasher = Sha256::new();
        hasher.update(&self.payload);
        format!("{:x}", hasher.finalize())
    }

    /// Verify this frame against a `.av` transport record source string.
    ///
    /// Checks:
    /// 1. `av.header.source_pirtm_hash == self.origin`
    /// 2. `av.header.content_hash == self.payload_sha256()`
    /// 3. `av.header.holo_hash == self.bill_of_lading.holo_hash`
    pub fn verify_against_av(&self, av_source: &str) -> Result<(AvFile, TransportVerdict), TransportError> {
        let av = prime_av_parser::parse(av_source)?;

        if av.header.source_pirtm_hash != self.origin.as_str() {
            return Err(TransportError::OriginMismatch {
                expected: self.origin.as_str().to_string(),
                actual: av.header.source_pirtm_hash,
            });
        }

        let actual_payload_hash = self.payload_sha256();
        if av.header.content_hash != actual_payload_hash {
            return Err(TransportError::PayloadHashMismatch {
                expected: actual_payload_hash,
                actual: av.header.content_hash,
            });
        }

        if av.header.holo_hash != self.bill_of_lading.holo_hash {
            return Err(TransportError::ProofHashMismatch {
                expected: self.bill_of_lading.holo_hash.clone(),
                actual: av.header.holo_hash,
            });
        }

        let verdict = TransportVerdict {
            content_hash: actual_payload_hash,
            origin_hash: self.origin.as_str().to_string(),
            holo_hash: self.bill_of_lading.holo_hash.clone(),
        };

        Ok((av, verdict))
    }
}

fn is_valid_sha256_hex(s: &str) -> bool {
    s.len() == 64 && s.bytes().all(|b| matches!(b, b'0'..=b'9' | b'a'..=b'f'))
}

#[cfg(test)]
mod tests {
    use super::*;

    const ORIGIN_HASH: &str = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa";
    const HOLO_HASH: &str = "bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb";

    fn sample_av_with_content_hash(content_hash: &str) -> String {
        format!(
            "av: PIRTM-AV 1 {content_hash} {HOLO_HASH} {ORIGIN_HASH}\n\
             tensors:\n\
               x: 1\n\
             meta:\n\
             end:\n"
        )
    }

    #[test]
    fn constructs_and_verifies_valid_transport_frame() {
        let payload = b"tensor T0 = [1.0, 2.0]\n".to_vec();
        let frame = TransportFrame::new(
            OriginPin::new(ORIGIN_HASH).unwrap(),
            Destination::new("example.av").unwrap(),
            payload,
            BillOfLading::new(HOLO_HASH).unwrap(),
        )
        .unwrap();

        let av_src = sample_av_with_content_hash(&frame.payload_sha256());
        let (_av, verdict) = frame.verify_against_av(&av_src).unwrap();
        assert_eq!(verdict.origin_hash, ORIGIN_HASH);
        assert_eq!(verdict.holo_hash, HOLO_HASH);
        assert_eq!(verdict.content_hash, frame.payload_sha256());
    }

    #[test]
    fn rejects_invalid_hashes_and_empty_fields() {
        assert!(matches!(
            OriginPin::new("too-short"),
            Err(TransportError::InvalidOriginHash(_))
        ));
        assert!(matches!(
            BillOfLading::new("ZZZZ"),
            Err(TransportError::InvalidHoloHash(_))
        ));
        assert!(matches!(
            Destination::new("   "),
            Err(TransportError::EmptyDestination)
        ));
        assert!(matches!(
            TransportFrame::new(
                OriginPin::new(ORIGIN_HASH).unwrap(),
                Destination::new("example.av").unwrap(),
                vec![],
                BillOfLading::new(HOLO_HASH).unwrap(),
            ),
            Err(TransportError::EmptyPayload)
        ));
    }

    #[test]
    fn rejects_origin_payload_and_proof_mismatches() {
        let payload = b"tensor T0 = [1.0, 2.0]\n".to_vec();
        let frame = TransportFrame::new(
            OriginPin::new(ORIGIN_HASH).unwrap(),
            Destination::new("example.av").unwrap(),
            payload,
            BillOfLading::new(HOLO_HASH).unwrap(),
        )
        .unwrap();

        // Payload hash mismatch
        let bad_payload_av = sample_av_with_content_hash(&"0".repeat(64));
        assert!(matches!(
            frame.verify_against_av(&bad_payload_av),
            Err(TransportError::PayloadHashMismatch { .. })
        ));

        // Origin mismatch
        let bad_origin_av = format!(
            "av: PIRTM-AV 1 {} {HOLO_HASH} {}\ntensors:\n  x: 1\nmeta:\nend:\n",
            frame.payload_sha256(),
            "c".repeat(64)
        );
        assert!(matches!(
            frame.verify_against_av(&bad_origin_av),
            Err(TransportError::OriginMismatch { .. })
        ));

        // Proof hash mismatch
        let bad_proof_av = format!(
            "av: PIRTM-AV 1 {} {} {ORIGIN_HASH}\ntensors:\n  x: 1\nmeta:\nend:\n",
            frame.payload_sha256(),
            "d".repeat(64)
        );
        assert!(matches!(
            frame.verify_against_av(&bad_proof_av),
            Err(TransportError::ProofHashMismatch { .. })
        ));
    }
}
