//! `docker.av` Toolchain Distribution (Milestone 1.5, ADR-0158).
//!
//! Wraps a Docker/OCI image reference in a `prism/av/1` `.av` envelope,
//! addressed by κ-label (`sha256:<64hex>`) of the canonicalized OCI manifest
//! and proven by a `.holo` SLSA proof.

use serde::{Deserialize, Serialize};
use std::fmt;

/// Error returned when parsing or validating a `docker.av` envelope.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum DockerAvError {
    InvalidJson(String),
    InvalidSchemaVersion(String),
    InvalidDigest(String),
    MutableTagForbidden(String),
    MissingHoloProof,
    EmptyImageRef,
}

impl fmt::Display for DockerAvError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::InvalidJson(e) => write!(f, "invalid docker.av JSON: {e}"),
            Self::InvalidSchemaVersion(v) => {
                write!(f, "expected schema prism/av/1, got: {v}")
            }
            Self::InvalidDigest(d) => {
                write!(f, "invalid κ-label digest (expected sha256:<64hex>): {d}")
            }
            Self::MutableTagForbidden(r) => {
                write!(f, "mutable tag forbidden in image_ref (use digest pin): {r}")
            }
            Self::MissingHoloProof => write!(f, "missing .holo SLSA proof digest"),
            Self::EmptyImageRef => write!(f, "image_ref must not be empty"),
        }
    }
}

impl std::error::Error for DockerAvError {}

/// Canonical `docker.av` envelope for `publish = false` toolchain distribution.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct DockerAvEnvelope {
    pub schema: String,
    pub image_ref: String,
    pub digest: String,
    pub holo_proof: String,
    #[serde(default)]
    pub crates: Vec<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub xi_license: Option<String>,
}

impl DockerAvEnvelope {
    /// Parse and validate a `docker.av` JSON envelope.
    pub fn parse(input: &str) -> Result<Self, DockerAvError> {
        let env: Self =
            serde_json::from_str(input).map_err(|e| DockerAvError::InvalidJson(e.to_string()))?;
        env.validate()?;
        Ok(env)
    }

    /// Validate all Milestone 1.5 / ADR-0158 invariants.
    pub fn validate(&self) -> Result<(), DockerAvError> {
        if self.schema != "prism/av/1" {
            return Err(DockerAvError::InvalidSchemaVersion(self.schema.clone()));
        }
        if self.image_ref.trim().is_empty() {
            return Err(DockerAvError::EmptyImageRef);
        }
        let has_tag = self
            .image_ref
            .split_once('/')
            .map_or_else(|| self.image_ref.contains(':'), |(_, repo)| repo.contains(':'));
        if has_tag || self.image_ref.contains('@') {
            return Err(DockerAvError::MutableTagForbidden(self.image_ref.clone()));
        }
        if !is_valid_kappa_sha256(&self.digest) {
            return Err(DockerAvError::InvalidDigest(self.digest.clone()));
        }
        if !is_valid_kappa_sha256(&self.holo_proof) {
            return Err(DockerAvError::MissingHoloProof);
        }
        if let Some(ref lic) = self.xi_license {
            if !is_valid_kappa_sha256(lic) {
                return Err(DockerAvError::InvalidDigest(lic.clone()));
            }
        }
        Ok(())
    }

    /// Returns the immutable digest-pinned OCI pull reference (`<image_ref>@sha256:<64hex>`).
    pub fn pull_reference(&self) -> String {
        format!("{}@{}", self.image_ref, self.digest)
    }
}

/// Returns `true` iff `s` is `sha256:` followed by 64 lowercase hex characters.
pub fn is_valid_kappa_sha256(s: &str) -> bool {
    let Some(hex) = s.strip_prefix("sha256:") else {
        return false;
    };
    hex.len() == 64 && hex.bytes().all(|b| matches!(b, b'0'..=b'9' | b'a'..=b'f'))
}

#[cfg(test)]
mod tests {
    use super::*;

    const SAMPLE_DIGEST: &str =
        "sha256:0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";
    const SAMPLE_HOLO: &str =
        "sha256:fedcba9876543210fedcba9876543210fedcba9876543210fedcba9876543210";

    #[test]
    fn parses_valid_docker_av_and_builds_digest_pin() {
        let json = format!(
            r#"{{
                "schema": "prism/av/1",
                "image_ref": "ghcr.io/primemateriacommons/pirtm-toolchain",
                "digest": "{SAMPLE_DIGEST}",
                "holo_proof": "{SAMPLE_HOLO}",
                "crates": ["prime-av-parser", "gate-decide"]
            }}"#
        );
        let env = DockerAvEnvelope::parse(&json).expect("valid docker.av");
        assert_eq!(
            env.pull_reference(),
            format!("ghcr.io/primemateriacommons/pirtm-toolchain@{SAMPLE_DIGEST}")
        );
    }

    #[test]
    fn rejects_mutable_tag_in_image_ref() {
        let json = format!(
            r#"{{
                "schema": "prism/av/1",
                "image_ref": "ghcr.io/primemateriacommons/pirtm-toolchain:latest",
                "digest": "{SAMPLE_DIGEST}",
                "holo_proof": "{SAMPLE_HOLO}"
            }}"#
        );
        let err = DockerAvEnvelope::parse(&json).unwrap_err();
        assert!(matches!(err, DockerAvError::MutableTagForbidden(_)));
    }

    #[test]
    fn rejects_invalid_digest() {
        let json = format!(
            r#"{{
                "schema": "prism/av/1",
                "image_ref": "ghcr.io/primemateriacommons/pirtm-toolchain",
                "digest": "sha256:tooshort",
                "holo_proof": "{SAMPLE_HOLO}"
            }}"#
        );
        let err = DockerAvEnvelope::parse(&json).unwrap_err();
        assert!(matches!(err, DockerAvError::InvalidDigest(_)));
    }

    #[test]
    fn rejects_missing_holo_proof() {
        let json = format!(
            r#"{{
                "schema": "prism/av/1",
                "image_ref": "ghcr.io/primemateriacommons/pirtm-toolchain",
                "digest": "{SAMPLE_DIGEST}",
                "holo_proof": ""
            }}"#
        );
        let err = DockerAvEnvelope::parse(&json).unwrap_err();
        assert_eq!(err, DockerAvError::MissingHoloProof);
    }
}
