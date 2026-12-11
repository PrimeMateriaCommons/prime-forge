//! # SL5 — PWEH Integrity Hash Chaining (ADR-0175)
//!
//! Provides:
//! 1. Zero-dependency standard SHA-256 (FIPS 180-4) implementation.
//! 2. Prime-Weighted Execution/Event Hash (PWEH) state transition chaining.
//! 3. Fail-closed tamper rejection across state transitions.
//! 4. Strict sequence index monotonicity enforcement and non-monotonic sequence index abort.

#![forbid(unsafe_code)]

/// SHA-256 initial hash values (FIPS 180-4 §5.3.3).
const SHA256_H0: [u32; 8] = [
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
    0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
];

/// SHA-256 round constants (FIPS 180-4 §4.2.2).
const SHA256_K: [u32; 64] = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5,
    0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3,
    0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc,
    0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7,
    0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13,
    0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3,
    0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5,
    0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208,
    0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
];

#[inline(always)]
fn ch(x: u32, y: u32, z: u32) -> u32 {
    (x & y) ^ (!x & z)
}

#[inline(always)]
fn maj(x: u32, y: u32, z: u32) -> u32 {
    (x & y) ^ (x & z) ^ (y & z)
}

#[inline(always)]
fn sigma0(x: u32) -> u32 {
    x.rotate_right(2) ^ x.rotate_right(13) ^ x.rotate_right(22)
}

#[inline(always)]
fn sigma1(x: u32) -> u32 {
    x.rotate_right(6) ^ x.rotate_right(11) ^ x.rotate_right(25)
}

#[inline(always)]
fn gamma0(x: u32) -> u32 {
    x.rotate_right(7) ^ x.rotate_right(18) ^ (x >> 3)
}

#[inline(always)]
fn gamma1(x: u32) -> u32 {
    x.rotate_right(17) ^ x.rotate_right(19) ^ (x >> 10)
}

/// Compute standard SHA-256 digest over arbitrary bytes.
pub fn sha256(data: &[u8]) -> [u8; 32] {
    let mut state = SHA256_H0;

    // Length in bits as u64
    let bit_len = (data.len() as u64).wrapping_mul(8);

    // Padding buffer
    let mut buffer = Vec::with_capacity(data.len() + 72);
    buffer.extend_from_slice(data);
    buffer.push(0x80);

    while (buffer.len() % 64) != 56 {
        buffer.push(0x00);
    }
    buffer.extend_from_slice(&bit_len.to_be_bytes());

    // Process each 64-byte chunk
    for chunk in buffer.chunks_exact(64) {
        let mut w = [0u32; 64];
        for i in 0..16 {
            let offset = i * 4;
            w[i] = u32::from_be_bytes([
                chunk[offset],
                chunk[offset + 1],
                chunk[offset + 2],
                chunk[offset + 3],
            ]);
        }
        for i in 16..64 {
            w[i] = gamma1(w[i - 2])
                .wrapping_add(w[i - 7])
                .wrapping_add(gamma0(w[i - 15]))
                .wrapping_add(w[i - 16]);
        }

        let mut a = state[0];
        let mut b = state[1];
        let mut c = state[2];
        let mut d = state[3];
        let mut e = state[4];
        let mut f = state[5];
        let mut g = state[6];
        let mut h = state[7];

        for i in 0..64 {
            let t1 = h
                .wrapping_add(sigma1(e))
                .wrapping_add(ch(e, f, g))
                .wrapping_add(SHA256_K[i])
                .wrapping_add(w[i]);
            let t2 = sigma0(a).wrapping_add(maj(a, b, c));

            h = g;
            g = f;
            f = e;
            e = d.wrapping_add(t1);
            d = c;
            c = b;
            b = a;
            a = t1.wrapping_add(t2);
        }

        state[0] = state[0].wrapping_add(a);
        state[1] = state[1].wrapping_add(b);
        state[2] = state[2].wrapping_add(c);
        state[3] = state[3].wrapping_add(d);
        state[4] = state[4].wrapping_add(e);
        state[5] = state[5].wrapping_add(f);
        state[6] = state[6].wrapping_add(g);
        state[7] = state[7].wrapping_add(h);
    }

    let mut output = [0u8; 32];
    for (i, word) in state.iter().enumerate() {
        output[i * 4..(i + 1) * 4].copy_from_slice(&word.to_be_bytes());
    }
    output
}

/// Convert a 32-byte digest to lower-case hexadecimal string.
pub fn hash_to_hex(hash: &[u8; 32]) -> String {
    const HEX_CHARS: &[u8; 16] = b"0123456789abcdef";
    let mut s = String::with_capacity(64);
    for &b in hash {
        s.push(HEX_CHARS[(b >> 4) as usize] as char);
        s.push(HEX_CHARS[(b & 0x0f) as usize] as char);
    }
    s
}

/// Parse lower-case hexadecimal string to 32-byte hash.
pub fn hex_to_hash(hex: &str) -> Option<[u8; 32]> {
    if hex.len() != 64 {
        return None;
    }
    let mut out = [0u8; 32];
    for i in 0..32 {
        let hi = match hex.as_bytes()[i * 2] {
            b'0'..=b'9' => hex.as_bytes()[i * 2] - b'0',
            b'a'..=b'f' => hex.as_bytes()[i * 2] - b'a' + 10,
            b'A'..=b'F' => hex.as_bytes()[i * 2] - b'A' + 10,
            _ => return None,
        };
        let lo = match hex.as_bytes()[i * 2 + 1] {
            b'0'..=b'9' => hex.as_bytes()[i * 2 + 1] - b'0',
            b'a'..=b'f' => hex.as_bytes()[i * 2 + 1] - b'a' + 10,
            b'A'..=b'F' => hex.as_bytes()[i * 2 + 1] - b'A' + 10,
            _ => return None,
        };
        out[i] = (hi << 4) | lo;
    }
    Some(out)
}

/// Deterministic primality check for 64-bit unsigned integers.
pub fn is_prime(n: u64) -> bool {
    if n < 2 {
        return false;
    }
    if n == 2 || n == 3 {
        return true;
    }
    if n % 2 == 0 || n % 3 == 0 {
        return false;
    }
    let mut i = 5u64;
    while i.saturating_mul(i) <= n {
        if n % i == 0 || n % (i + 2) == 0 {
            return false;
        }
        i = match i.checked_add(6) {
            Some(next) => next,
            None => break,
        };
    }
    true
}

/// Errors returned by the PWEH integrity chaining module.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum PwehError {
    /// Non-monotonic sequence index abort: sequence index must strictly increment.
    NonMonotonicSequenceIndex {
        expected: u64,
        actual: u64,
    },
    /// The specified prime weight failed primality validation.
    InvalidPrimeWeight(u64),
    /// Hash discontinuity: previous hash does not match chain head.
    HashDiscontinuity {
        expected: [u8; 32],
        actual: [u8; 32],
    },
    /// Tamper detected: computed record hash differs from declared hash.
    TamperDetected {
        expected: [u8; 32],
        actual: [u8; 32],
    },
}

impl std::fmt::Display for PwehError {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            PwehError::NonMonotonicSequenceIndex { expected, actual } => {
                write!(
                    f,
                    "PWEH abort: non-monotonic sequence index (expected {expected}, got {actual})"
                )
            }
            PwehError::InvalidPrimeWeight(p) => {
                write!(f, "PWEH abort: invalid prime weight {p}")
            }
            PwehError::HashDiscontinuity { expected, actual } => {
                write!(
                    f,
                    "PWEH abort: hash discontinuity (expected {}, actual {})",
                    hash_to_hex(expected),
                    hash_to_hex(actual)
                )
            }
            PwehError::TamperDetected { expected, actual } => {
                write!(
                    f,
                    "PWEH abort: tamper detected (expected {}, actual {})",
                    hash_to_hex(expected),
                    hash_to_hex(actual)
                )
            }
        }
    }
}

impl std::error::Error for PwehError {}

/// An immutable record in the Prime-Weighted Execution Hash chain.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct PwehRecord {
    pub sequence_index: u64,
    pub prime_weight: u64,
    pub operation_tag: String,
    pub payload: Vec<u8>,
    pub prev_hash: [u8; 32],
    pub hash: [u8; 32],
}

impl PwehRecord {
    /// Compute the canonical SHA-256 digest of record components.
    pub fn compute_hash(
        prev_hash: &[u8; 32],
        sequence_index: u64,
        prime_weight: u64,
        operation_tag: &str,
        payload: &[u8],
    ) -> [u8; 32] {
        let mut preimage = Vec::with_capacity(32 + 8 + 8 + 8 + operation_tag.len() + 8 + payload.len());
        preimage.extend_from_slice(prev_hash);
        preimage.extend_from_slice(&sequence_index.to_be_bytes());
        preimage.extend_from_slice(&prime_weight.to_be_bytes());
        preimage.extend_from_slice(&(operation_tag.len() as u64).to_be_bytes());
        preimage.extend_from_slice(operation_tag.as_bytes());
        preimage.extend_from_slice(&(payload.len() as u64).to_be_bytes());
        preimage.extend_from_slice(payload);
        sha256(&preimage)
    }

    /// Construct a verified record, computing its canonical hash.
    pub fn new(
        sequence_index: u64,
        prime_weight: u64,
        operation_tag: String,
        payload: Vec<u8>,
        prev_hash: [u8; 32],
    ) -> Result<Self, PwehError> {
        if !is_prime(prime_weight) {
            return Err(PwehError::InvalidPrimeWeight(prime_weight));
        }
        let hash = Self::compute_hash(
            &prev_hash,
            sequence_index,
            prime_weight,
            &operation_tag,
            &payload,
        );
        Ok(Self {
            sequence_index,
            prime_weight,
            operation_tag,
            payload,
            prev_hash,
            hash,
        })
    }

    /// Validate self-integrity against declared hash and prime weight.
    pub fn verify_integrity(&self) -> Result<(), PwehError> {
        if !is_prime(self.prime_weight) {
            return Err(PwehError::InvalidPrimeWeight(self.prime_weight));
        }
        let expected = Self::compute_hash(
            &self.prev_hash,
            self.sequence_index,
            self.prime_weight,
            &self.operation_tag,
            &self.payload,
        );
        if expected != self.hash {
            return Err(PwehError::TamperDetected {
                expected,
                actual: self.hash,
            });
        }
        Ok(())
    }
}

/// The PWEH state transition chain validator and tracker.
#[derive(Debug, Clone)]
pub struct PwehChain {
    genesis_hash: [u8; 32],
    head_hash: [u8; 32],
    expected_sequence_index: u64,
    records: Vec<PwehRecord>,
}

impl PwehChain {
    /// Initialize a new PWEH chain with an explicit genesis hash.
    pub fn new(genesis_hash: [u8; 32]) -> Self {
        Self {
            genesis_hash,
            head_hash: genesis_hash,
            expected_sequence_index: 0,
            records: Vec::new(),
        }
    }

    /// Initialize a new PWEH chain seeded by arbitrary seed bytes.
    pub fn from_genesis_seed(seed: &[u8]) -> Self {
        let genesis_hash = sha256(seed);
        Self::new(genesis_hash)
    }

    /// Current head hash of the chain.
    pub fn head_hash(&self) -> [u8; 32] {
        self.head_hash
    }

    /// Genesis hash of the chain.
    pub fn genesis_hash(&self) -> [u8; 32] {
        self.genesis_hash
    }

    /// Next expected sequence index.
    pub fn expected_sequence_index(&self) -> u64 {
        self.expected_sequence_index
    }

    /// All verified records in the chain.
    pub fn records(&self) -> &[PwehRecord] {
        &self.records
    }

    /// Number of transitions recorded.
    pub fn len(&self) -> usize {
        self.records.len()
    }

    /// True if chain has no records beyond genesis.
    pub fn is_empty(&self) -> bool {
        self.records.is_empty()
    }

    /// Construct and append a new transition record.
    pub fn append(
        &mut self,
        prime_weight: u64,
        operation_tag: String,
        payload: Vec<u8>,
    ) -> Result<&PwehRecord, PwehError> {
        let seq = self.expected_sequence_index;
        let record = PwehRecord::new(
            seq,
            prime_weight,
            operation_tag,
            payload,
            self.head_hash,
        )?;
        self.append_record(record)?;
        Ok(self.records.last().unwrap())
    }

    /// Validate and append an existing candidate record into the chain.
    ///
    /// Fails closed (aborts) immediately if:
    /// 1. Sequence index is non-monotonic (`record.sequence_index != expected`).
    /// 2. Previous hash does not link to `self.head_hash`.
    /// 3. Declared record hash does not match computed hash (tamper detected).
    /// 4. Prime weight is invalid.
    pub fn append_record(&mut self, record: PwehRecord) -> Result<[u8; 32], PwehError> {
        // 1. Strict sequence index monotonicity check
        if record.sequence_index != self.expected_sequence_index {
            return Err(PwehError::NonMonotonicSequenceIndex {
                expected: self.expected_sequence_index,
                actual: record.sequence_index,
            });
        }

        // 2. Hash continuity check
        if record.prev_hash != self.head_hash {
            return Err(PwehError::HashDiscontinuity {
                expected: self.head_hash,
                actual: record.prev_hash,
            });
        }

        // 3. Self-integrity and prime check
        record.verify_integrity()?;

        let new_head = record.hash;
        self.records.push(record);
        self.head_hash = new_head;
        self.expected_sequence_index += 1;
        Ok(new_head)
    }

    /// Verify an entire sequence of records starting from `genesis_hash`.
    pub fn verify_chain(records: &[PwehRecord], genesis_hash: [u8; 32]) -> Result<[u8; 32], PwehError> {
        let mut current_head = genesis_hash;
        for (expected_seq, record) in records.iter().enumerate() {
            let expected_seq = expected_seq as u64;
            if record.sequence_index != expected_seq {
                return Err(PwehError::NonMonotonicSequenceIndex {
                    expected: expected_seq,
                    actual: record.sequence_index,
                });
            }
            if record.prev_hash != current_head {
                return Err(PwehError::HashDiscontinuity {
                    expected: current_head,
                    actual: record.prev_hash,
                });
            }
            record.verify_integrity()?;
            current_head = record.hash;
        }
        Ok(current_head)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_sha256_nist_vectors() {
        // Vector 1: Empty string
        let h_empty = sha256(b"");
        assert_eq!(
            hash_to_hex(&h_empty),
            "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855"
        );

        // Vector 2: "abc"
        let h_abc = sha256(b"abc");
        assert_eq!(
            hash_to_hex(&h_abc),
            "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"
        );

        // Vector 3: 56-byte message crossing chunk boundary
        let h_long = sha256(b"abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq");
        assert_eq!(
            hash_to_hex(&h_long),
            "248d6a61d20638b8e5c026930c3e6039a33ce45964ff2167f6ecedd419db06c1"
        );
    }

    #[test]
    fn test_is_prime() {
        assert!(!is_prime(0));
        assert!(!is_prime(1));
        assert!(is_prime(2));
        assert!(is_prime(3));
        assert!(!is_prime(4));
        assert!(is_prime(5));
        assert!(is_prime(997));
        assert!(!is_prime(1000));
        assert!(is_prime(10007));
    }
}
