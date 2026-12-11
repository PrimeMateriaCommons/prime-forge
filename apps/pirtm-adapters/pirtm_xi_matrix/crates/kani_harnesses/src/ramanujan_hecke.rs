//! # Ramanujan Tau Hecke Provenance Verification Engine (ADR-0179)
//!
//! Provides self-certifying verification for prime-indexed Intermediate Representation (IR) words:
//! - Weight-12 Hecke operator recurrence validation ($a_{p^{r+2}} = a_p a_{p^{r+1}} - p^{11} a_{p^r}$)
//! - Deligne purity bound validation ($a_p^2 \le 4 p^{11}$)
//! - Dynamic dimension normalization $D = \prod_p p^{r_{\max}}$
//! - Effective Lipschitz contractivity testing ($\lambda_{\text{eff}} \le 0.6$)
//! - Deterministic binary serialization ("RAMN") and pure-Rust SHA-256 proof attestation digests

#![forbid(unsafe_code)]

/// The maximal allowable effective Lipschitz constant for the 108-cycle word.
/// Source: Lean formalization `Multiplicity.RamanujanHecke.aceBoundPPM` (0.6 = 600,000 PPM).
pub const ACE_BOUND_THRESHOLD: f64 = 0.6;

/// Fixed-point integer threshold in parts-per-million (600,000 PPM = 0.6).
pub const ACE_BOUND_PPM: u64 = 600_000;

/// Theorem identifier tag for cryptographic proof attestation.
pub const THEOREM_TAG: &[u8] = b"validator_sound_hecke_deligne_v1";

// ---------------------------------------------------------------------------
// 1. Domain Types
// ---------------------------------------------------------------------------

/// A single prime power block in an IR word.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct PrimeBlock {
    /// Prime base $p$.
    pub prime: u32,
    /// Maximal exponent $r_{\max}$. The coefficients are $a_{p^0}, \dots, a_{p^{r_{\max}}}$.
    pub r_max: u32,
    /// Coefficients in order: $a_{p^0}, a_{p^1}, \dots, a_{p^{r_{\max}}}$.
    pub coeffs: Vec<i64>,
}

/// A full IR word composed of ordered prime blocks.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct IRWord {
    pub blocks: Vec<PrimeBlock>,
}

impl IRWord {
    /// Deterministic binary serialization with "RAMN" magic prefix.
    #[inline]
    pub fn to_bytes(&self) -> Vec<u8> {
        serialize_word(self)
    }
}

/// Result of IR word certificate verification.
#[derive(Debug, Clone, PartialEq)]
pub struct VerificationResult {
    /// True iff all Hecke recurrence, Deligne bound, and contractivity checks pass.
    pub is_valid: bool,
    /// Alias for `is_valid` for compatibility with SDK callers.
    pub accepted: bool,
    /// Dimension $D = \prod_p p^{r_{\max}}$.
    pub dimension: u64,
    /// Effective Lipschitz constant $\lambda_{\text{eff}}$ computed from actual dimension and blocks.
    pub lambda_eff: f64,
    /// Whether Hecke recurrence holds on all blocks.
    pub hecke_ok: bool,
    /// Whether Deligne purity bound holds on all blocks.
    pub deligne_ok: bool,
    /// SHA-256 proof attestation digest: SHA-256(serialized_bytes || THEOREM_TAG).
    pub proof_digest: [u8; 32],
    /// Byte slice / array alias for proof digest.
    pub digest: [u8; 32],
}

// ---------------------------------------------------------------------------
// 2. Pure-Rust SHA-256 Implementation (Zero Dependencies)
// ---------------------------------------------------------------------------

const SHA256_H0: [u32; 8] = [
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
    0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
];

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

/// Compute standard NIST FIPS 180-4 SHA-256 digest over arbitrary bytes.
pub fn sha256(data: &[u8]) -> [u8; 32] {
    let mut state = SHA256_H0;
    let bit_len = (data.len() as u64).wrapping_mul(8);

    let mut buffer = Vec::with_capacity(data.len() + 72);
    buffer.extend_from_slice(data);
    buffer.push(0x80);

    while (buffer.len() % 64) != 56 {
        buffer.push(0x00);
    }
    buffer.extend_from_slice(&bit_len.to_be_bytes());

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

    let mut digest = [0u8; 32];
    for (i, &word) in state.iter().enumerate() {
        let bytes = word.to_be_bytes();
        digest[i * 4..(i + 1) * 4].copy_from_slice(&bytes);
    }
    digest
}

// ---------------------------------------------------------------------------
// 3. Serialization & Deserialization ("RAMN" Binary Format)
// ---------------------------------------------------------------------------

/// Serialize an `IRWord` to deterministic binary bytes with "RAMN" header.
pub fn serialize_word(word: &IRWord) -> Vec<u8> {
    let mut buf = Vec::new();
    buf.extend_from_slice(b"RAMN");
    buf.extend_from_slice(&(word.blocks.len() as u32).to_le_bytes());
    for blk in &word.blocks {
        buf.extend_from_slice(&blk.prime.to_le_bytes());
        buf.extend_from_slice(&blk.r_max.to_le_bytes());
        let num_coeffs = blk.coeffs.len() as u32;
        buf.extend_from_slice(&num_coeffs.to_le_bytes());
        for &c in &blk.coeffs {
            buf.extend_from_slice(&c.to_le_bytes());
        }
    }
    buf
}

/// Deserialize binary bytes into an `IRWord`.
/// Returns `Err` if the header, length, or coefficient bounds are malformed.
pub fn deserialize_word(data: &[u8]) -> Result<IRWord, &'static str> {
    if data.len() < 8 {
        return Err("too short for magic + block count");
    }
    if data[0] != b'R' || data[1] != b'A' || data[2] != b'M' || data[3] != b'N' {
        return Err("invalid magic prefix; expected RAMN");
    }
    let num_blocks = u32::from_le_bytes([data[4], data[5], data[6], data[7]]) as usize;
    let mut pos = 8;
    let mut blocks = Vec::with_capacity(num_blocks);

    for _ in 0..num_blocks {
        if pos + 12 > data.len() {
            return Err("unexpected EOF while reading block header");
        }
        let prime = u32::from_le_bytes([data[pos], data[pos + 1], data[pos + 2], data[pos + 3]]);
        let r_max = u32::from_le_bytes([data[pos + 4], data[pos + 5], data[pos + 6], data[pos + 7]]);
        let num_coeffs =
            u32::from_le_bytes([data[pos + 8], data[pos + 9], data[pos + 10], data[pos + 11]]) as usize;
        pos += 12;

        let coeffs_end = match pos.checked_add(num_coeffs.checked_mul(8).ok_or("coeffs size overflow")?) {
            Some(end) => end,
            None => return Err("overflow calculating block end"),
        };
        if coeffs_end > data.len() {
            return Err("unexpected EOF while reading coefficients");
        }
        if num_coeffs != (r_max as usize + 1) {
            return Err("coefficient count does not match r_max + 1");
        }

        let mut coeffs = Vec::with_capacity(num_coeffs);
        for _ in 0..num_coeffs {
            let c = i64::from_le_bytes([
                data[pos], data[pos + 1], data[pos + 2], data[pos + 3],
                data[pos + 4], data[pos + 5], data[pos + 6], data[pos + 7],
            ]);
            coeffs.push(c);
            pos += 8;
        }
        blocks.push(PrimeBlock {
            prime,
            r_max,
            coeffs,
        });
    }

    if pos != data.len() {
        return Err("trailing unparsed bytes in certificate");
    }

    Ok(IRWord { blocks })
}

// ---------------------------------------------------------------------------
// 4. Mathematical Verification Engines
// ---------------------------------------------------------------------------

/// Check that the block coefficients obey the weight-12 Hecke recurrence:
///   $a_{p^{r+2}} = a_p \cdot a_{p^{r+1}} - p^{11} \cdot a_{p^r}$
/// for all $0 \le r \le r_{\max} - 2$.
pub fn check_hecke_recurrence(block: &PrimeBlock) -> bool {
    if block.coeffs.len() != (block.r_max as usize + 1) {
        return false;
    }
    if block.coeffs.is_empty() || block.coeffs[0] != 1 {
        return false;
    }
    if block.r_max < 2 {
        return true;
    }

    let p = block.prime as i128;
    let p11 = match p.checked_pow(11) {
        Some(v) => v,
        None => return false,
    };
    let a1 = block.coeffs[1] as i128;

    for r in 0..=(block.r_max as usize).saturating_sub(2) {
        let left = block.coeffs[r + 2] as i128;
        let prev = block.coeffs[r] as i128;
        let curr = block.coeffs[r + 1] as i128;

        let right = match a1.checked_mul(curr) {
            Some(prod) => match p11.checked_mul(prev) {
                Some(sub) => prod.saturating_sub(sub),
                None => return false,
            },
            None => return false,
        };

        if left != right {
            return false;
        }
    }
    true
}

/// Check the Deligne bound for weight-12 cusp forms ($|a_p| \le 2 p^{11/2}$, squared: $a_p^2 \le 4 p^{11}$).
pub fn check_deligne_bound(block: &PrimeBlock) -> bool {
    if block.coeffs.len() < 2 {
        return false;
    }
    let a_p = block.coeffs[1] as i128;
    let p = block.prime as i128;
    let p11 = match p.checked_pow(11) {
        Some(v) => v,
        None => return false,
    };
    let bound = 4i128.saturating_mul(p11);
    a_p.pow(2) <= bound
}

/// Compute dynamic word dimension $D = \prod_p p^{r_{\max}}$.
pub fn compute_dimension(word: &IRWord) -> u64 {
    let mut d: u64 = 1;
    for blk in &word.blocks {
        d = d.saturating_mul((blk.prime as u64).saturating_pow(blk.r_max));
    }
    d
}

/// Compute effective Lipschitz constant $\lambda_{\text{eff}} = \frac{\kappa}{\sqrt{D}} \sum_p p^{1/2 - \sigma}$
/// with parameters $\kappa = 2.0, \sigma = 0.25$.
pub fn compute_lambda_eff(word: &IRWord) -> f64 {
    let kappa = 2.0f64;
    let sigma = 0.25f64;
    let d = compute_dimension(word) as f64;
    if d <= 0.0 {
        return f64::INFINITY;
    }
    let sum: f64 = word
        .blocks
        .iter()
        .map(|b| (b.prime as f64).powf(0.5 - sigma))
        .sum();
    kappa * sum / d.sqrt()
}

/// Compute effective Lipschitz constant in parts-per-million (PPM).
pub fn compute_lambda_eff_ppm(word: &IRWord) -> u64 {
    let lambda = compute_lambda_eff(word);
    if lambda.is_nan() || lambda.is_infinite() || lambda < 0.0 {
        u64::MAX
    } else {
        (lambda * 1_000_000.0).round() as u64
    }
}

/// Compute self-certifying proof digest: SHA-256(serialized_bytes || THEOREM_TAG).
pub fn compute_proof_digest(serialized: &[u8]) -> [u8; 32] {
    let mut payload = Vec::with_capacity(serialized.len() + THEOREM_TAG.len());
    payload.extend_from_slice(serialized);
    payload.extend_from_slice(THEOREM_TAG);
    sha256(&payload)
}

// ---------------------------------------------------------------------------
// 5. Verification Entrypoint
// ---------------------------------------------------------------------------

/// Verify an IR word certificate against Hecke recurrence, Deligne bounds, and contractivity.
pub fn verify_certificate(data: &[u8]) -> VerificationResult {
    let digest = compute_proof_digest(data);

    let word = match deserialize_word(data) {
        Ok(w) => w,
        Err(_) => {
            return VerificationResult {
                is_valid: false,
                accepted: false,
                dimension: 0,
                lambda_eff: f64::INFINITY,
                hecke_ok: false,
                deligne_ok: false,
                proof_digest: digest,
                digest,
            };
        }
    };

    let hecke_ok = word.blocks.iter().all(|b| check_hecke_recurrence(b));
    let deligne_ok = word.blocks.iter().all(|b| check_deligne_bound(b));
    let dimension = compute_dimension(&word);
    let lambda_eff = compute_lambda_eff(&word);
    let is_valid = hecke_ok && deligne_ok && (lambda_eff <= ACE_BOUND_THRESHOLD);

    VerificationResult {
        is_valid,
        accepted: is_valid,
        dimension,
        lambda_eff,
        hecke_ok,
        deligne_ok,
        proof_digest: digest,
        digest,
    }
}

// ---------------------------------------------------------------------------
// 6. Canonical 108-Cycle Word & Fixture Helpers
// ---------------------------------------------------------------------------

/// Generate the canonical 108-cycle word:
/// - Prime 2 ($r_{\max}=2$): $a_1=1, a_2=-24, a_4=-1472$ ($2^2=4$)
/// - Prime 3 ($r_{\max}=3$): $a_1=1, a_3=252, a_9=-113643, a_{27}=-73279080$ ($3^3=27$)
/// - Dimension: $4 \times 27 = 108$.
pub fn generate_canonical_word() -> IRWord {
    let block2 = PrimeBlock {
        prime: 2,
        r_max: 2,
        coeffs: vec![1, -24, -1472],
    };

    let block3 = PrimeBlock {
        prime: 3,
        r_max: 3,
        coeffs: vec![1, 252, -113643, -73279080],
    };

    IRWord {
        blocks: vec![block2, block3],
    }
}

/// Generate canonical certificate binary fixture file and return proof digest + $\lambda_{\text{eff}}$.
pub fn generate_certificate_file(path: &str) -> std::io::Result<([u8; 32], f64)> {
    let word = generate_canonical_word();
    let bytes = serialize_word(&word);
    let result = verify_certificate(&bytes);
    if !result.is_valid {
        return Err(std::io::Error::new(
            std::io::ErrorKind::Other,
            "generated canonical word failed verification",
        ));
    }
    std::fs::write(path, &bytes)?;
    Ok((result.proof_digest, result.lambda_eff))
}

// ---------------------------------------------------------------------------
// 7. Unit Tests
// ---------------------------------------------------------------------------

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_canonical_word_is_valid() {
        let word = generate_canonical_word();
        let bytes = serialize_word(&word);
        let result = verify_certificate(&bytes);

        assert!(result.is_valid, "canonical word must verify successfully");
        assert!(result.accepted, "accepted alias must be true");
        assert!(result.hecke_ok, "Hecke recurrence must hold on canonical blocks");
        assert!(result.deligne_ok, "Deligne purity bound must hold");
        assert_eq!(result.dimension, 108, "dimension must equal exactly 108");
        assert!(
            result.lambda_eff > 0.0 && result.lambda_eff <= ACE_BOUND_THRESHOLD,
            "computed lambda_eff ({}) must be <= threshold ({})",
            result.lambda_eff,
            ACE_BOUND_THRESHOLD
        );
        assert!((result.lambda_eff - 0.48214).abs() < 0.005);
        assert_ne!(result.proof_digest, [0u8; 32]);
        assert_eq!(result.proof_digest, result.digest);
    }

    #[test]
    fn test_digest_is_reproducible() {
        let bytes = serialize_word(&generate_canonical_word());
        let a = verify_certificate(&bytes);
        let b = verify_certificate(&bytes);
        assert_eq!(a.proof_digest, b.proof_digest, "digest must be deterministic");
        assert_eq!(a.lambda_eff, b.lambda_eff, "lambda_eff must be deterministic");
    }

    #[test]
    fn test_corruption_is_rejected() {
        let bytes = serialize_word(&generate_canonical_word());
        let good = verify_certificate(&bytes);
        assert!(good.is_valid);

        let mut corrupted = bytes.clone();
        corrupted[12] ^= 0x01; // flip a bit in payload

        let bad = verify_certificate(&corrupted);
        assert_ne!(good.proof_digest, bad.proof_digest, "digest must change upon corruption");
        assert!(!bad.is_valid, "corrupted word must be rejected");
        assert!(!bad.accepted);
    }

    #[test]
    fn test_hecke_violation_is_rejected() {
        let mut bad = generate_canonical_word();
        bad.blocks[0].coeffs[2] += 1; // violate Hecke recurrence
        let bytes = serialize_word(&bad);
        let res = verify_certificate(&bytes);
        assert!(!res.is_valid, "Hecke violation must be rejected");
        assert!(!res.hecke_ok);
    }

    #[test]
    fn test_deligne_violation_is_rejected() {
        let mut bad = generate_canonical_word();
        bad.blocks[0].coeffs[1] = 10000; // violates |a_p| <= 2 * 2^{11/2} ~ 90.5
        let bytes = serialize_word(&bad);
        let res = verify_certificate(&bytes);
        assert!(!res.is_valid, "Deligne violation must be rejected");
        assert!(!res.deligne_ok);
    }

    #[test]
    fn test_malformed_input_rejected() {
        let res = verify_certificate(b"not a valid certificate prefix");
        assert!(!res.is_valid);
        assert!(!res.accepted);
    }

    #[test]
    fn test_digest_changes_when_bytes_change() {
        let bytes = serialize_word(&generate_canonical_word());
        let d1 = compute_proof_digest(&bytes);
        let mut bytes2 = bytes.clone();
        bytes2.push(0x42);
        let d2 = compute_proof_digest(&bytes2);
        assert_ne!(d1, d2, "digest must be sensitive to length extensions");
    }

    #[test]
    fn test_generate_certificate_file_creates_valid_fixture() {
        let path = std::env::temp_dir().join("test_ramanujan_hecke_cert.bin");
        let (digest, lambda) = generate_certificate_file(path.to_str().unwrap())
            .expect("canonical certificate generation must succeed");
        let bytes = std::fs::read(&path).expect("fixture file must exist");
        let res = verify_certificate(&bytes);
        assert!(res.is_valid);
        assert_eq!(res.proof_digest, digest);
        assert!((res.lambda_eff - lambda).abs() < 1e-10);
    }

    #[test]
    fn test_lambda_eff_ppm_bound() {
        let word = generate_canonical_word();
        let ppm = compute_lambda_eff_ppm(&word);
        assert!(ppm <= ACE_BOUND_PPM, "PPM value {} must be <= {}", ppm, ACE_BOUND_PPM);
    }
}
