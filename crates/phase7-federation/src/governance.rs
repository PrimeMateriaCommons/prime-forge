use chrono::DateTime;
use ed25519_dalek::{Signature, VerifyingKey};
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use std::fmt;

pub const G1_APPROVAL_SCHEMA: &str = "prime/governance-approval/1";
const SIGNING_DOMAIN: &str = "prime-phase7-g1-approval/v1";

#[derive(Debug, Deserialize, Serialize)]
#[serde(deny_unknown_fields)]
pub struct G1ApprovalRecord {
    pub schema: String,
    pub package_sha256: String,
    pub owner_name: String,
    pub authority: String,
    pub review_procedure: String,
    pub reviewed_at_utc: String,
    pub decision: String,
    pub public_key_sha256: String,
    pub signature_ed25519: String,
}

#[derive(Debug, PartialEq, Eq)]
pub struct VerifiedG1Approval {
    pub package_sha256: String,
    pub public_key_sha256: String,
}

#[derive(Debug, PartialEq, Eq)]
pub struct G1ApprovalError(String);

impl fmt::Display for G1ApprovalError {
    fn fmt(&self, formatter: &mut fmt::Formatter<'_>) -> fmt::Result {
        formatter.write_str(&self.0)
    }
}

#[derive(Serialize)]
struct SigningPayload<'a> {
    domain: &'static str,
    package_sha256: &'a str,
    owner_name: &'a str,
    authority: &'a str,
    review_procedure: &'a str,
    reviewed_at_utc: &'a str,
    decision: &'a str,
    public_key_sha256: &'a str,
}

/// Returns the compact, field-ordered JSON bytes covered by the G1 signature.
pub fn g1_signing_payload(record: &G1ApprovalRecord) -> Result<Vec<u8>, G1ApprovalError> {
    serde_json::to_vec(&SigningPayload {
        domain: SIGNING_DOMAIN,
        package_sha256: &record.package_sha256,
        owner_name: &record.owner_name,
        authority: &record.authority,
        review_procedure: &record.review_procedure,
        reviewed_at_utc: &record.reviewed_at_utc,
        decision: &record.decision,
        public_key_sha256: &record.public_key_sha256,
    })
    .map_err(|error| G1ApprovalError(format!("cannot encode approval payload: {error}")))
}

pub fn verify_g1_approval(
    package_bytes: &[u8],
    record: &G1ApprovalRecord,
    trusted_public_key_hex: &str,
) -> Result<VerifiedG1Approval, G1ApprovalError> {
    if record.schema != G1_APPROVAL_SCHEMA {
        return Err(G1ApprovalError(format!(
            "unsupported G1 approval schema: {}",
            record.schema
        )));
    }
    if record.decision != "approve" {
        return Err(G1ApprovalError(
            "G1 approval decision is not approve".to_string(),
        ));
    }
    for (field, value) in [
        ("owner_name", record.owner_name.as_str()),
        ("authority", record.authority.as_str()),
        ("review_procedure", record.review_procedure.as_str()),
        ("reviewed_at_utc", record.reviewed_at_utc.as_str()),
    ] {
        if value.trim().is_empty() || value.chars().any(char::is_control) {
            return Err(G1ApprovalError(format!(
                "G1 approval field {field} is empty or contains control characters"
            )));
        }
    }
    let reviewed_at = DateTime::parse_from_rfc3339(&record.reviewed_at_utc)
        .map_err(|_| G1ApprovalError("reviewed_at_utc is not RFC 3339".to_string()))?;
    if reviewed_at.offset().local_minus_utc() != 0 {
        return Err(G1ApprovalError(
            "reviewed_at_utc must use a UTC offset".to_string(),
        ));
    }

    let package_sha256 = sha256_hex(package_bytes);
    if record.package_sha256 != package_sha256 {
        return Err(G1ApprovalError(format!(
            "approval package_sha256 does not match package bytes (expected {package_sha256})"
        )));
    }

    let public_key_bytes = decode_hex::<32>(trusted_public_key_hex.trim(), "trusted public key")?;
    let public_key_sha256 = sha256_hex(&public_key_bytes);
    if record.public_key_sha256 != public_key_sha256 {
        return Err(G1ApprovalError(
            "approval public_key_sha256 does not match the trusted public key".to_string(),
        ));
    }
    let signature_bytes = decode_hex::<64>(&record.signature_ed25519, "Ed25519 signature")?;
    let signature = Signature::from_bytes(&signature_bytes);
    let public_key = VerifyingKey::from_bytes(&public_key_bytes)
        .map_err(|error| G1ApprovalError(format!("invalid Ed25519 public key: {error}")))?;
    let payload = g1_signing_payload(record)?;
    public_key
        .verify_strict(&payload, &signature)
        .map_err(|_| G1ApprovalError("Ed25519 signature verification failed".to_string()))?;

    Ok(VerifiedG1Approval {
        package_sha256,
        public_key_sha256,
    })
}

fn sha256_hex(bytes: &[u8]) -> String {
    format!("{:x}", Sha256::digest(bytes))
}

fn decode_hex<const N: usize>(hex: &str, label: &str) -> Result<[u8; N], G1ApprovalError> {
    if hex.len() != N * 2
        || !hex
            .bytes()
            .all(|byte| byte.is_ascii_digit() || (b'a'..=b'f').contains(&byte))
    {
        return Err(G1ApprovalError(format!(
            "{label} must be {N} bytes encoded as lowercase hexadecimal"
        )));
    }

    let mut bytes = [0; N];
    for (index, pair) in hex.as_bytes().as_chunks::<2>().0.iter().enumerate() {
        let pair = std::str::from_utf8(pair)
            .map_err(|_| G1ApprovalError(format!("{label} contains invalid hexadecimal")))?;
        bytes[index] = u8::from_str_radix(pair, 16)
            .map_err(|_| G1ApprovalError(format!("{label} contains invalid hexadecimal")))?;
    }
    Ok(bytes)
}

#[cfg(test)]
mod tests {
    use super::*;
    use ed25519_dalek::{Signer, SigningKey};

    fn hex(bytes: &[u8]) -> String {
        bytes.iter().map(|byte| format!("{byte:02x}")).collect()
    }

    fn signed_record(package: &[u8], signing_key: &SigningKey) -> G1ApprovalRecord {
        let public_key_sha256 = sha256_hex(&signing_key.verifying_key().to_bytes());
        let mut record = G1ApprovalRecord {
            schema: G1_APPROVAL_SCHEMA.to_string(),
            package_sha256: sha256_hex(package),
            owner_name: "Test Owner".to_string(),
            authority: "Test Trustee".to_string(),
            review_procedure: "G1 review v1".to_string(),
            reviewed_at_utc: "2026-11-29T20:00:00Z".to_string(),
            decision: "approve".to_string(),
            public_key_sha256,
            signature_ed25519: String::new(),
        };
        let payload = g1_signing_payload(&record).expect("test payload serializes");
        record.signature_ed25519 = hex(&signing_key.sign(&payload).to_bytes());
        record
    }

    #[test]
    fn verifies_signature_over_package_digest_and_review_record() {
        let package = b"actual phase 7 package bytes";
        let signing_key = SigningKey::from_bytes(&[42; 32]);
        let record = signed_record(package, &signing_key);
        let verified = verify_g1_approval(
            package,
            &record,
            &hex(&signing_key.verifying_key().to_bytes()),
        )
        .expect("test approval verifies");
        assert_eq!(verified.package_sha256, sha256_hex(package));
    }

    #[test]
    fn rejects_a_different_package_digest() {
        let signing_key = SigningKey::from_bytes(&[42; 32]);
        let record = signed_record(b"approved package", &signing_key);
        let result = verify_g1_approval(
            b"different package",
            &record,
            &hex(&signing_key.verifying_key().to_bytes()),
        );
        assert!(
            result
                .unwrap_err()
                .to_string()
                .contains("does not match package bytes")
        );
    }

    #[test]
    fn rejects_signature_metadata_tampering() {
        let signing_key = SigningKey::from_bytes(&[42; 32]);
        let mut record = signed_record(b"approved package", &signing_key);
        record.review_procedure = "different procedure".to_string();
        let result = verify_g1_approval(
            b"approved package",
            &record,
            &hex(&signing_key.verifying_key().to_bytes()),
        );
        assert!(
            result
                .unwrap_err()
                .to_string()
                .contains("signature verification failed")
        );
    }

    #[test]
    fn rejects_an_untrusted_public_key() {
        let signing_key = SigningKey::from_bytes(&[42; 32]);
        let record = signed_record(b"approved package", &signing_key);
        let other_key = SigningKey::from_bytes(&[7; 32]);
        let result = verify_g1_approval(
            b"approved package",
            &record,
            &hex(&other_key.verifying_key().to_bytes()),
        );
        assert!(
            result
                .unwrap_err()
                .to_string()
                .contains("does not match the trusted public key")
        );
    }

    #[test]
    fn rejects_synthetic_signature_markers() {
        let signing_key = SigningKey::from_bytes(&[42; 32]);
        let mut record = signed_record(b"approved package", &signing_key);
        record.signature_ed25519 = "signature-digest-v1".to_string();
        let result = verify_g1_approval(
            b"approved package",
            &record,
            &hex(&signing_key.verifying_key().to_bytes()),
        );
        assert!(
            result
                .unwrap_err()
                .to_string()
                .contains("64 bytes encoded as lowercase hexadecimal")
        );
    }
}
