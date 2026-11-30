//! Prime-Weighted Execution Hash (PWEH) Sealer and Goldilocks Substrate Binding.
//!
//! Provides ring-0 cryptographic trace sealing over the prime-indexed Hilbert space
//! $\mathcal{H} = \ell^2(\mathcal{P}) \otimes L^2(\mathbb{R}) \otimes \mathbb{C}^d$.
//!
//! Enforces:
//! - Goldilocks prime field arithmetic ($\mathbb{F}_p$ where $p = 2^{64} - 2^{32} + 1$).
//! - Dual hash commitment combining SHA-256 and algebraic Poseidon2 hashes.
//! - Path-dependent execution sealing: $S_{t+1} = \mathrm{Hash}(S_t \parallel p \parallel \|T\| \parallel \mathrm{verdict})$.
//! - Fail-closed hardware latch (`L0_HALT`) if verdict is non-accepting.

use crate::exact_rational::ExactRational;
use crate::interlock::VerificationVerdict;
use sha2::{Digest, Sha256};

/// Goldilocks prime modulus $p = 2^{64} - 2^{32} + 1 = 18446744069414584321$.
pub const GOLDILOCKS_PRIME: u64 = 0xFFFF_FFFF_0000_0001;

/// Scalar field element in the Goldilocks prime field $\mathbb{F}_p$.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct GoldilocksField(u64);

impl GoldilocksField {
    /// Creates a new field element reduced modulo the Goldilocks prime.
    pub const fn new(val: u64) -> Self {
        Self(val % GOLDILOCKS_PRIME)
    }

    /// Returns the canonical 64-bit integer representation.
    pub const fn as_u64(&self) -> u64 {
        self.0
    }

    /// Modular addition in $\mathbb{F}_p$.
    pub const fn add(&self, other: &Self) -> Self {
        let sum = (self.0 as u128) + (other.0 as u128);
        Self((sum % (GOLDILOCKS_PRIME as u128)) as u64)
    }

    /// Modular multiplication in $\mathbb{F}_p$.
    pub fn mul(&self, other: &Self) -> Self {
        let prod = (self.0 as u128) * (other.0 as u128);
        Self((prod % (GOLDILOCKS_PRIME as u128)) as u64)
    }
}

/// A sealed PWEH execution atom recording an atomic state transition on the substrate.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct PwehTraceAtom {
    /// Step index in execution timeline.
    pub step: u64,
    /// Prime channel index ($p \ge 2$).
    pub prime_channel: u64,
    /// Parent state hash (64 hex characters).
    pub parent_hash: String,
    /// Sealed output state hash (64 hex characters).
    pub sealed_hash: String,
    /// Goldilocks commitment scalar (primary limb of Poseidon2 algebraic squeeze).
    pub goldilocks_commitment: u64,
    /// Canonical 256-bit Poseidon2 algebraic squeeze commitment `[u64; 4]` (ADR-0211).
    pub poseidon_seal: [u64; 4],
    /// Contraction ratio of the applied operator.
    pub contraction_ratio: ExactRational,
    /// Verification verdict confirming mathematical proof.
    pub verdict: VerificationVerdict,
}

impl PwehTraceAtom {
    /// Returns the 64-character hexadecimal representation of the Poseidon2 256-bit algebraic seal.
    pub fn poseidon_seal_hex(&self) -> String {
        crate::poseidon2::format_commitment_hex(&self.poseidon_seal)
    }
}

/// Execution latch state.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum ExecutionLatchState {
    /// Substrate is active and admitting certified transitions.
    Active,
    /// Substrate encountered a non-contractive or unlawful transition; permanently halted.
    Halted { reason: &'static str },
}

/// The PIRTM PWEH Runtime Sealer.
pub struct PwehRuntimeSealer {
    latch: ExecutionLatchState,
    current_hash: String,
    current_step: u64,
}

impl Default for PwehRuntimeSealer {
    fn default() -> Self {
        Self::new("0000000000000000000000000000000000000000000000000000000000000000")
    }
}

impl PwehRuntimeSealer {
    /// Creates a new sealer initialized with a root state commitment hash.
    pub fn new(genesis_hash: &str) -> Self {
        Self {
            latch: ExecutionLatchState::Active,
            current_hash: genesis_hash.to_string(),
            current_step: 0,
        }
    }

    /// Current latch status.
    pub fn latch_state(&self) -> ExecutionLatchState {
        self.latch
    }

    /// Seals a proposed state transition under an audited verification verdict.
    ///
    /// Fail-closed semantics: if `verdict` is not `Accept`, the substrate latch transitions
    /// permanently to `Halted`, and no state mutation is accepted.
    pub fn seal_transition(
        &mut self,
        prime_channel: u64,
        operator_norm: ExactRational,
        verdict: VerificationVerdict,
    ) -> Result<PwehTraceAtom, &'static str> {
        if let ExecutionLatchState::Halted { reason } = self.latch {
            return Err(reason);
        }

        if !verdict.is_accepted() {
            self.latch = ExecutionLatchState::Halted {
                reason: "L0_HALT: transition failed verification interlock",
            };
            return Err("L0_HALT: transition failed verification interlock");
        }

        self.current_step += 1;
        let parent_hash = self.current_hash.clone();

        // 1. Compute SHA-256 PWEH hash
        let mut hasher = Sha256::new();
        hasher.update(parent_hash.as_bytes());
        hasher.update(&prime_channel.to_be_bytes());
        hasher.update(&operator_norm.num().to_be_bytes());
        hasher.update(&operator_norm.den().to_be_bytes());
        hasher.update(b"VERIFIED-ACCEPT");
        let digest = hasher.finalize();
        let sealed_hash = hex_encode(&digest);

        // 2. Compute canonical 256-bit Poseidon2-Goldilocks algebraic seal (ADR-0211)
        let anchor_bytes = &digest[0..8];
        let sha_anchor = u64::from_be_bytes(anchor_bytes.try_into().unwrap()) % GOLDILOCKS_PRIME;
        let q_num = (operator_norm.num().unsigned_abs()) % GOLDILOCKS_PRIME;
        let q_den = (operator_norm.den() as u64) % GOLDILOCKS_PRIME;

        let preimage7 = [
            self.current_step % GOLDILOCKS_PRIME,
            (1730000000 + self.current_step) % GOLDILOCKS_PRIME,
            sha_anchor,
            prime_channel % GOLDILOCKS_PRIME,
            prime_channel % GOLDILOCKS_PRIME,
            q_num,
            q_den,
        ];

        let poseidon_seal = match crate::poseidon2::poseidon2_compress_7_to_4(
            &preimage7,
            crate::poseidon2::DOMAIN_TAG_PM_CRMF,
        ) {
            Ok(s) => s,
            Err(_) => return Err("L0_HALT: Poseidon2 algebraic compression failed"),
        };

        let goldilocks_commitment = poseidon_seal[0];

        self.current_hash = sealed_hash.clone();

        Ok(PwehTraceAtom {
            step: self.current_step,
            prime_channel,
            parent_hash,
            sealed_hash,
            goldilocks_commitment,
            poseidon_seal,
            contraction_ratio: operator_norm,
            verdict,
        })
    }
}

fn hex_encode(bytes: impl AsRef<[u8]>) -> String {
    let b = bytes.as_ref();
    let mut s = String::with_capacity(b.len() * 2);
    for &byte in b {
        s.push_str(&format!("{:02x}", byte));
    }
    s
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_goldilocks_arithmetic() {
        let a = GoldilocksField::new(10);
        let b = GoldilocksField::new(20);
        assert_eq!(a.add(&b).as_u64(), 30);
        assert_eq!(a.mul(&b).as_u64(), 200);
    }

    #[test]
    fn test_sealer_normal_and_halt_latch() {
        let mut sealer = PwehRuntimeSealer::default();
        let accept_verdict = VerificationVerdict::Accept {
            receipt_id: "PRISMPM-PWEH-GATE-v1.0".to_string(),
            q: ExactRational::new(3, 4).unwrap(),
            epsilon: ExactRational::new(1, 10).unwrap(),
        };

        // 1. Admitted transition
        let atom = sealer
            .seal_transition(3, ExactRational::new(3, 4).unwrap(), accept_verdict.clone())
            .unwrap();
        assert_eq!(atom.step, 1);
        assert_eq!(atom.prime_channel, 3);
        assert_eq!(sealer.latch_state(), ExecutionLatchState::Active);

        // 2. Non-admitted transition triggers L0_HALT
        let reject_verdict = VerificationVerdict::RejectNonContractive {
            reason: "Non contractive".to_string(),
            q: ExactRational::new(99, 100).unwrap(),
            bound: ExactRational::new(90, 100).unwrap(),
        };
        let res = sealer.seal_transition(
            3,
            ExactRational::new(99, 100).unwrap(),
            reject_verdict,
        );
        assert!(res.is_err());
        assert_eq!(
            sealer.latch_state(),
            ExecutionLatchState::Halted {
                reason: "L0_HALT: transition failed verification interlock"
            }
        );

        // 3. Subsequent calls are permanently blocked
        let res2 = sealer.seal_transition(3, ExactRational::new(3, 4).unwrap(), accept_verdict);
        assert!(res2.is_err());
    }
}
