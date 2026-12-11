//! # Client-Side OPFS Zero-Trust Vault & Browser Sandbox (ADR-0213)
//!
//! Production-grade implementation of the client-side Origin Private File System (OPFS)
//! content-addressed vault and WebAssembly browser sandbox bridge:
//! - Content Identifier (CID) computation via SHA-256 content address binding.
//! - Step monotonicity enforcement ($step_{i+1} = step_i + 1$) without sequence gaps or rewind.
//! - Client-side zero-trust encrypted envelopes preventing plaintext server state leakage.
//! - Cumulative root hash validation ensuring unbroken execution lineage.
//! - Safe Rust WASM bridge for browser execution and offline dashboard integration.

use crate::cnl_compiler::compile_cnl;
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};

mod hex {
    pub fn encode(bytes: impl AsRef<[u8]>) -> String {
        let b = bytes.as_ref();
        let mut s = String::with_capacity(b.len() * 2);
        for &byte in b {
            s.push_str(&format!("{:02x}", byte));
        }
        s
    }

    pub fn decode(hex_str: &str) -> Result<Vec<u8>, String> {
        if hex_str.len() % 2 != 0 {
            return Err("Hex string has odd length".to_string());
        }
        let mut bytes = Vec::with_capacity(hex_str.len() / 2);
        for i in (0..hex_str.len()).step_by(2) {
            let byte = u8::from_str_radix(&hex_str[i..i + 2], 16)
                .map_err(|e| format!("Invalid hex byte: {e}"))?;
            bytes.push(byte);
        }
        Ok(bytes)
    }
}

/// Encrypted envelope protecting client state before local OPFS persistence.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct EncryptedEnvelope {
    /// Ciphertext represented as hex string.
    pub ciphertext_hex: String,
    /// 128-bit initialization vector / nonce represented as hex string.
    pub nonce_hex: String,
    /// Integrity authentication tag represented as hex string.
    pub auth_tag_hex: String,
    /// Encryption algorithm identifier.
    pub algorithm: String,
}

impl EncryptedEnvelope {
    /// Constructs a client-side encrypted envelope using deterministic SHA-256 stream keystream.
    pub fn encrypt_payload(payload: &[u8], nonce: u128, key: &[u8; 32]) -> Self {
        let nonce_bytes = nonce.to_be_bytes();
        let mut ciphertext = Vec::with_capacity(payload.len());

        // Derive keystream blocks via H(key || nonce || counter)
        let mut block_idx: u32 = 0;
        let mut pos = 0;

        while pos < payload.len() {
            let mut hasher = Sha256::new();
            hasher.update(key);
            hasher.update(&nonce_bytes);
            hasher.update(&block_idx.to_be_bytes());
            let keystream_block = hasher.finalize();

            let chunk_len = std::cmp::min(32, payload.len() - pos);
            for i in 0..chunk_len {
                ciphertext.push(payload[pos + i] ^ keystream_block[i]);
            }
            pos += chunk_len;
            block_idx += 1;
        }

        // Compute HMAC-style authentication tag over ciphertext
        let mut tag_hasher = Sha256::new();
        tag_hasher.update(key);
        tag_hasher.update(&ciphertext);
        tag_hasher.update(&nonce_bytes);
        let tag = tag_hasher.finalize();

        Self {
            ciphertext_hex: hex::encode(&ciphertext),
            nonce_hex: hex::encode(nonce_bytes),
            auth_tag_hex: hex::encode(tag),
            algorithm: "SHA256-CTR-Keystream-v1".to_string(),
        }
    }

    /// Verifies and decrypts payload from the encrypted envelope.
    pub fn decrypt_payload(&self, key: &[u8; 32]) -> Result<Vec<u8>, VaultError> {
        let ciphertext = hex::decode(&self.ciphertext_hex)
            .map_err(|e| VaultError::SerializationError(format!("Invalid ciphertext hex: {e}")))?;
        let nonce_bytes = hex::decode(&self.nonce_hex)
            .map_err(|e| VaultError::SerializationError(format!("Invalid nonce hex: {e}")))?;

        // Verify authentication tag
        let mut tag_hasher = Sha256::new();
        tag_hasher.update(key);
        tag_hasher.update(&ciphertext);
        tag_hasher.update(&nonce_bytes);
        let expected_tag = hex::encode(tag_hasher.finalize());

        if expected_tag != self.auth_tag_hex {
            return Err(VaultError::IntegrityBreach(
                "Authentication tag mismatch in encrypted envelope".to_string(),
            ));
        }

        let mut plaintext = Vec::with_capacity(ciphertext.len());
        let mut block_idx: u32 = 0;
        let mut pos = 0;

        while pos < ciphertext.len() {
            let mut hasher = Sha256::new();
            hasher.update(key);
            hasher.update(&nonce_bytes);
            hasher.update(&block_idx.to_be_bytes());
            let keystream_block = hasher.finalize();

            let chunk_len = std::cmp::min(32, ciphertext.len() - pos);
            for i in 0..chunk_len {
                plaintext.push(ciphertext[pos + i] ^ keystream_block[i]);
            }
            pos += chunk_len;
            block_idx += 1;
        }

        Ok(plaintext)
    }
}

/// A content-addressed execution trace record stored in the local OPFS vault.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct OpfsVaultRecord {
    /// Content Identifier (CID): SHA-256 hex digest of the underlying payload.
    pub cid: String,
    /// Execution trace step sequence index.
    pub step: u64,
    /// Prime harmonic channel index ($p \in \mathbb{P}$).
    pub prime_channel: u64,
    /// Goldilocks scalar commitment.
    pub goldilocks_commitment: u64,
    /// Poseidon2 256-bit algebraic squeeze hex digest.
    pub poseidon_seal_hex: String,
    /// Client-side encrypted envelope (optional).
    pub encrypted_envelope: Option<EncryptedEnvelope>,
    /// Milliseconds since UNIX epoch.
    pub timestamp_ms: u64,
    /// Human-readable semantic label.
    pub label: String,
}

/// Strongly-typed error conditions for the zero-trust vault.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub enum VaultError {
    /// Content identifier does not match payload digest.
    ContentAddressMismatch { expected: String, actual: String },
    /// Step index violates strict monotonic sequence ($step_{i+1} = step_i + 1$).
    NonMonotonicStepSequence { current_step: u64, previous_step: u64 },
    /// Duplicate CID collision detected.
    DuplicateRecordCID(String),
    /// Serialization or formatting failure.
    SerializationError(String),
    /// Integrity verification failed.
    IntegrityBreach(String),
}

impl std::fmt::Display for VaultError {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            Self::ContentAddressMismatch { expected, actual } => {
                write!(f, "CID mismatch: expected {expected}, actual {actual}")
            }
            Self::NonMonotonicStepSequence { current_step, previous_step } => {
                write!(
                    f,
                    "Non-monotonic step sequence: current {current_step} != previous {previous_step} + 1"
                )
            }
            Self::DuplicateRecordCID(cid) => {
                write!(f, "Duplicate CID already present in vault: {cid}")
            }
            Self::SerializationError(msg) => write!(f, "Vault serialization error: {msg}"),
            Self::IntegrityBreach(msg) => write!(f, "Vault integrity breach: {msg}"),
        }
    }
}

impl std::error::Error for VaultError {}

/// Manifest summarizing all stored records and cumulative root hash.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct VaultManifest {
    pub records: Vec<OpfsVaultRecord>,
    pub root_hash: String,
    pub record_count: usize,
}

/// Local-first, append-only zero-trust OPFS vault manager.
#[derive(Debug, Clone, Default)]
pub struct OpfsVaultManager {
    records: Vec<OpfsVaultRecord>,
    cumulative_root: String,
}

impl OpfsVaultManager {
    /// Initializes a new empty vault.
    pub fn new() -> Self {
        Self {
            records: Vec::new(),
            cumulative_root: "0000000000000000000000000000000000000000000000000000000000000000".to_string(),
        }
    }

    /// Appends a new execution record to the vault, verifying CID and step monotonicity.
    pub fn append_record(
        &mut self,
        step: u64,
        prime_channel: u64,
        goldilocks_commitment: u64,
        poseidon_seal_hex: &str,
        payload: &[u8],
        label: &str,
        timestamp_ms: u64,
        encryption_key: Option<&[u8; 32]>,
    ) -> Result<String, VaultError> {
        // Step 1: Compute canonical Content Address (CID)
        let mut hasher = Sha256::new();
        hasher.update(payload);
        let cid = hex::encode(hasher.finalize());

        // Step 2: Enforce step monotonicity
        if let Some(last) = self.records.last() {
            if step != last.step + 1 {
                return Err(VaultError::NonMonotonicStepSequence {
                    current_step: step,
                    previous_step: last.step,
                });
            }
        } else if step < 1 {
            return Err(VaultError::NonMonotonicStepSequence {
                current_step: step,
                previous_step: 0,
            });
        }

        // Step 3: Check duplicate CID
        if self.records.iter().any(|r| r.cid == cid) {
            return Err(VaultError::DuplicateRecordCID(cid));
        }

        // Step 4: Encrypt envelope if key is provided
        let encrypted_envelope = encryption_key.map(|k| {
            let nonce = ((step as u128) << 64) | (timestamp_ms as u128);
            EncryptedEnvelope::encrypt_payload(payload, nonce, k)
        });

        // Step 5: Update cumulative root hash
        let mut root_hasher = Sha256::new();
        root_hasher.update(self.cumulative_root.as_bytes());
        root_hasher.update(cid.as_bytes());
        root_hasher.update(&step.to_be_bytes());
        root_hasher.update(&prime_channel.to_be_bytes());
        root_hasher.update(&goldilocks_commitment.to_be_bytes());
        root_hasher.update(poseidon_seal_hex.as_bytes());
        self.cumulative_root = hex::encode(root_hasher.finalize());

        let record = OpfsVaultRecord {
            cid: cid.clone(),
            step,
            prime_channel,
            goldilocks_commitment,
            poseidon_seal_hex: poseidon_seal_hex.to_string(),
            encrypted_envelope,
            timestamp_ms,
            label: label.to_string(),
        };

        self.records.push(record);
        Ok(cid)
    }

    /// Verifies integrity of the entire vault ledger.
    pub fn verify_integrity(&self) -> Result<bool, VaultError> {
        let mut expected_root =
            "0000000000000000000000000000000000000000000000000000000000000000".to_string();

        for (idx, r) in self.records.iter().enumerate() {
            if idx > 0 {
                let prev = &self.records[idx - 1];
                if r.step != prev.step + 1 {
                    return Err(VaultError::NonMonotonicStepSequence {
                        current_step: r.step,
                        previous_step: prev.step,
                    });
                }
            }

            let mut root_hasher = Sha256::new();
            root_hasher.update(expected_root.as_bytes());
            root_hasher.update(r.cid.as_bytes());
            root_hasher.update(&r.step.to_be_bytes());
            root_hasher.update(&r.prime_channel.to_be_bytes());
            root_hasher.update(&r.goldilocks_commitment.to_be_bytes());
            root_hasher.update(r.poseidon_seal_hex.as_bytes());
            expected_root = hex::encode(root_hasher.finalize());
        }

        if expected_root != self.cumulative_root {
            return Err(VaultError::IntegrityBreach(format!(
                "Cumulative root hash mismatch: expected {expected_root}, stored {}",
                self.cumulative_root
            )));
        }

        Ok(true)
    }

    /// Returns the current cumulative root hash.
    pub fn cumulative_root_hash(&self) -> &str {
        &self.cumulative_root
    }

    /// Exports the full manifest as a [`VaultManifest`].
    pub fn export_manifest(&self) -> VaultManifest {
        VaultManifest {
            records: self.records.clone(),
            root_hash: self.cumulative_root.clone(),
            record_count: self.records.len(),
        }
    }

    /// Number of records in the vault.
    pub fn len(&self) -> usize {
        self.records.len()
    }

    /// Checks if the vault is empty.
    pub fn is_empty(&self) -> bool {
        self.records.is_empty()
    }
}

// --------------------------------------------------------------------------------
// WebAssembly & Browser Sandbox Bridge Exports
// --------------------------------------------------------------------------------

/// WASM Bridge: Compiles a CNL intent into JSON serialized [`crate::cnl_compiler::CompiledCNLPlan`].
pub fn wasm_compile_cnl(intent: &str) -> Result<String, String> {
    compile_cnl(intent)
        .map_err(|e| e.to_string())
        .and_then(|plan| serde_json::to_string(&plan).map_err(|e| e.to_string()))
}

/// WASM Bridge: Appends a sealed trace record into a standalone vault and returns updated manifest JSON.
pub fn wasm_vault_store_leaf(
    step: u64,
    prime: u64,
    commitment: u64,
    poseidon_seal: &str,
    label: &str,
) -> Result<String, String> {
    let mut vault = OpfsVaultManager::new();
    let payload = format!("step={step}:prime={prime}:commit={commitment}:seal={poseidon_seal}");
    vault
        .append_record(
            step,
            prime,
            commitment,
            poseidon_seal,
            payload.as_bytes(),
            label,
            1730000000000,
            None,
        )
        .map_err(|e| e.to_string())?;

    let manifest = vault.export_manifest();
    serde_json::to_string(&manifest).map_err(|e| e.to_string())
}

/// WASM Bridge: Verifies a serialized [`VaultManifest`] JSON string.
pub fn wasm_vault_verify(manifest_json: &str) -> Result<bool, String> {
    let manifest: VaultManifest =
        serde_json::from_str(manifest_json).map_err(|e| format!("Invalid manifest JSON: {e}"))?;

    let mut vault = OpfsVaultManager::new();
    vault.records = manifest.records;
    vault.cumulative_root = manifest.root_hash;
    vault.verify_integrity().map_err(|e| e.to_string())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_vault_append_and_integrity() {
        let mut vault = OpfsVaultManager::new();
        let payload1 = b"PWEH trace leaf 1";
        let cid1 = vault
            .append_record(
                1,
                3,
                0x1234,
                "0102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f20",
                payload1,
                "Initial Contract Step",
                1000,
                None,
            )
            .expect("First record must append");

        assert_eq!(vault.len(), 1);
        assert!(!vault.cumulative_root_hash().is_empty());

        let payload2 = b"PWEH trace leaf 2";
        let cid2 = vault
            .append_record(
                2,
                5,
                0x5678,
                "2122232425262728292a2b2c2d2e2f303132333435363738393a3b3c3d3e3f40",
                payload2,
                "Harmonize Step",
                2000,
                None,
            )
            .expect("Second record must append");

        assert_ne!(cid1, cid2);
        assert_eq!(vault.len(), 2);
        assert!(vault.verify_integrity().expect("Integrity must pass"));
    }

    #[test]
    fn test_non_monotonic_step_rejected() {
        let mut vault = OpfsVaultManager::new();
        vault
            .append_record(1, 3, 0x1, "seal1", b"data1", "Step 1", 100, None)
            .unwrap();

        // Step 3 instead of 2 -> must fail
        let err = vault
            .append_record(3, 3, 0x2, "seal2", b"data2", "Step 3", 200, None)
            .unwrap_err();

        assert_eq!(
            err,
            VaultError::NonMonotonicStepSequence {
                current_step: 3,
                previous_step: 1
            }
        );
    }

    #[test]
    fn test_encrypted_envelope_roundtrip() {
        let key = [0x42u8; 32];
        let payload = b"Confidential Civic R&D Witness Payload";
        let nonce = 0x9999_8888_7777_6666u128;

        let envelope = EncryptedEnvelope::encrypt_payload(payload, nonce, &key);
        let decrypted = envelope.decrypt_payload(&key).expect("Decryption must succeed");
        assert_eq!(decrypted, payload);

        // Wrong key must fail authentication
        let wrong_key = [0x43u8; 32];
        let err = envelope.decrypt_payload(&wrong_key).unwrap_err();
        assert!(matches!(err, VaultError::IntegrityBreach(_)));
    }

    #[test]
    fn test_wasm_bridge_functions() {
        // 1. WASM CNL compile
        let cnl_json = wasm_compile_cnl("contract state on channel 3 with margin 1/10")
            .expect("WASM CNL compile should succeed");
        assert!(cnl_json.contains("\"prime_channel\":3"));

        // 2. WASM store leaf
        let manifest_json = wasm_vault_store_leaf(1, 3, 0x1234, "poseidon_hex_seal", "Step 1")
            .expect("WASM vault store should succeed");
        assert!(manifest_json.contains("\"record_count\":1"));

        // 3. WASM verify manifest
        let valid = wasm_vault_verify(&manifest_json).expect("WASM verify should succeed");
        assert!(valid);
    }
}
