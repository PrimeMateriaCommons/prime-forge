/// Goldilocks field: p = 2^64 - 2^32 + 1
/// 
/// This is a 64-bit prime field optimized for STARK proofs.
/// Operations are performed modulo GOLDILOCKS_PRIME.

pub mod polynomial;
#[cfg(target_arch = "x86_64")]
pub mod sse;
#[cfg(target_arch = "x86_64")]
pub mod avx2;

use serde::{Deserialize, Serialize};

/// Goldilocks prime: 2^64 - 2^32 + 1 = 18446744069414584321
pub const GOLDILOCKS_PRIME: u64 = 0xFFFFFFFF00000001;

/// The first 64 prime numbers used for prime-gated indexing (P_64).
pub const P_64: [u64; 64] = [
    2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 
    73, 79, 83, 89, 97, 101, 103, 107, 109, 113, 127, 131, 137, 139, 149, 151, 
    157, 163, 167, 173, 179, 181, 191, 193, 197, 199, 211, 223, 227, 229, 233, 
    239, 241, 251, 257, 263, 269, 271, 277, 281, 283, 293, 307, 311,
];

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub struct GoldilocksField(u64);

impl GoldilocksField {
    pub const ZERO: Self = Self(0);
    pub const ONE: Self = Self(1);

    #[inline]
    pub fn new(value: u64) -> Self {
        Self(value % GOLDILOCKS_PRIME)
    }

    #[inline]
    pub fn from_canonical(value: u64) -> Self {
        debug_assert!(value < GOLDILOCKS_PRIME);
        Self(value)
    }

    #[inline]
    pub fn to_canonical(&self) -> u64 {
        self.0
    }
    
    // ... rest of implementation (add, sub, mul, etc. are below)
}

/// A 64-bit prime mask where bit k is set if the k-th prime in P_64 is attached.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub struct PrimeMask(pub u64);

impl PrimeMask {
    pub const EMPTY: Self = Self(0);

    #[inline]
    pub fn and(&self, other: &Self) -> Self {
        Self(self.0 & other.0)
    }

    #[inline]
    pub fn or(&self, other: &Self) -> Self {
        Self(self.0 | other.0)
    }

    #[inline]
    pub fn xor(&self, other: &Self) -> Self {
        Self(self.0 ^ other.0)
    }

    #[inline]
    pub fn is_prime_set(&self, k: usize) -> bool {
        if k >= 64 { return false; }
        (self.0 & (1 << k)) != 0
    }

    #[inline]
    pub fn to_field(&self) -> GoldilocksField {
        GoldilocksField::from_canonical(self.0)
    }
}

/// A 64-bit resonance word: bits 0-6 = class (0-95), bits 7-63 = 57-bit payload.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub struct ResonanceWord(pub u64);

impl ResonanceWord {
    pub const NEUTRAL: Self = Self(0);

    pub fn pack(class: u8, payload: u64) -> Self {
        assert!(class < 96, "Resonance class must be < 96");
        assert!(payload < (1 << 57), "Payload must fit in 57 bits");
        Self((payload << 7) | (class as u64))
    }

    pub fn unpack(&self) -> (u8, u64) {
        let class = (self.0 & 0x7F) as u8;
        let payload = self.0 >> 7;
        (class, payload)
    }

    #[inline]
    pub fn to_field(&self) -> GoldilocksField {
        GoldilocksField::from_canonical(self.0)
    }
}

/// Witness for primality of mask components.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PrimeWitness {
    pub mask: PrimeMask,
    pub witnesses: std::collections::HashMap<u8, PrimeVerificationLog>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PrimeVerificationLog {
    pub miller_rabin_log: Vec<u64>,
    pub trial_div_log: Vec<u8>,
    pub seed: u64,
}

/// A prime factor admitted as an atomic (indecomposable) unit of the modulus.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub struct AtomicPrime(pub u64);

/// A PIRTM modulus.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub struct PirtmModulus(pub u64);

impl PirtmModulus {
    pub fn value(&self) -> u64 {
        self.0
    }
}

/// A composite asserted to be squarefree: no prime square divides it.
///
/// Recovered from `assets/phase-mirror-mcp/vendor/pirtm-candle/src/math/types.rs`
/// at blob `e43f10d56e0044fd37b9add1e5f3bb664637dd0d`, which is in this tree and
/// tracked since the initialisation commit. `crates/pirtm-candle` re-exports this
/// type from `goldilocks`; it was absent from both this crate and agiOS, so the
/// re-export could not resolve.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub struct SquarefreeComposite(pub u64);

impl SquarefreeComposite {
    /// Rejects any `n` divisible by `p^2` for some prime `p`.
    ///
    /// The bound is written as `p <= temp / p` rather than `p * p <= temp`.
    /// At `p == 2^32` the product `p * p` overflows `u64`, so the upstream form
    /// panics in debug builds for inputs at or above `2^64` and wraps silently
    /// in release. Dividing instead of multiplying cannot overflow.
    ///
    /// Cost is O(sqrt(n)) trial divisions, so this is only appropriate for small
    /// `n`. Inputs near `u64::MAX` are not rejected outright; they are slow.
    pub fn new(n: u64) -> Result<Self, String> {
        let mut temp = n;
        let mut p = 2u64;
        while p <= temp / p {
            if temp % p == 0 {
                temp /= p;
                if temp % p == 0 {
                    return Err(format!("{} is not squarefree (divisible by {}^2)", n, p));
                }
            }
            p += 1;
        }
        Ok(Self(n))
    }
}

impl GoldilocksField {

    /// Add two field elements
    #[inline]
    pub fn add(&self, rhs: &Self) -> Self {
        let sum = self.0 as u128 + rhs.0 as u128;
        Self(reduce128(sum))
    }

    /// Subtract two field elements
    #[inline]
    pub fn sub(&self, rhs: &Self) -> Self {
        if self.0 >= rhs.0 {
            Self(self.0 - rhs.0)
        } else {
            Self(GOLDILOCKS_PRIME - (rhs.0 - self.0))
        }
    }

    /// Multiply two field elements
    #[inline]
    pub fn mul(&self, rhs: &Self) -> Self {
        let prod = self.0 as u128 * rhs.0 as u128;
        Self(reduce128(prod))
    }

    /// Negate a field element
    #[inline]
    pub fn neg(&self) -> Self {
        if self.0 == 0 {
            Self::ZERO
        } else {
            Self(GOLDILOCKS_PRIME - self.0)
        }
    }

    /// Compute multiplicative inverse using Fermat's little theorem
    /// a^(p-1) = 1 (mod p) => a^(p-2) = a^(-1) (mod p)
    pub fn inverse(&self) -> Option<Self> {
        if self.0 == 0 {
            return None;
        }
        Some(self.pow(GOLDILOCKS_PRIME - 2))
    }

    /// Exponentiation by squaring
    pub fn pow(&self, mut exp: u64) -> Self {
        let mut result = Self::ONE;
        let mut base = *self;
        
        while exp > 0 {
            if exp & 1 == 1 {
                result = result.mul(&base);
            }
            base = base.mul(&base);
            exp >>= 1;
        }
        
        result
    }
}

/// Reduce a 128-bit value modulo Goldilocks prime
/// Uses the fact that p = 2^64 - 2^32 + 1
#[inline]
fn reduce128(x: u128) -> u64 {
    // 2^64 = 2^32 - 1 (mod P), because P = 2^64 - 2^32 + 1. Split into 64-bit
    // halves and replace each 2^64 with 2^32 - 1 until the value fits in 64
    // bits, then one conditional subtraction. Folding rather than subtracting
    // p in a loop is what makes this terminate: the first fold can leave ~2^96,
    // so repeated subtraction would run up to 2^32 times.
    let mut reduced = x;
    while reduced >> 64 != 0 {
        reduced = (reduced >> 64) * 0xFFFF_FFFF + (reduced & 0xFFFF_FFFF_FFFF_FFFF);
    }
    // 2^64 - 1 - P = 0xFFFFFFFE < P, so a single subtraction is sufficient.
    if reduced >= GOLDILOCKS_PRIME as u128 {
        reduced -= GOLDILOCKS_PRIME as u128;
    }
    reduced as u64
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_add() {
        let a = GoldilocksField::new(5);
        let b = GoldilocksField::new(10);
        assert_eq!(a.add(&b), GoldilocksField::new(15));
    }

    #[test]
    fn test_mul() {
        let a = GoldilocksField::new(7);
        let b = GoldilocksField::new(11);
        assert_eq!(a.mul(&b), GoldilocksField::new(77));
    }

    #[test]
    fn test_inverse() {
        let a = GoldilocksField::new(7);
        let inv = a.inverse().unwrap();
        assert_eq!(a.mul(&inv), GoldilocksField::ONE);
    }

    #[test]
    fn test_atomic_prime_is_a_u64_newtype() {
        assert_eq!(AtomicPrime(97).0, 97);
        let p = AtomicPrime(1_000_000_007);
        assert_eq!(p.0, 1_000_000_007);
    }

    #[test]
    fn test_pirtm_modulus_value() {
        assert_eq!(PirtmModulus(2).value(), 2);
        assert_eq!(PirtmModulus(0xFFFF_FFFF).value(), 0xFFFF_FFFF);
    }

    #[test]
    fn test_squarefree_composite_accepts_six() {
        assert_eq!(SquarefreeComposite::new(6).unwrap(), SquarefreeComposite(6));
        // 30 = 2 * 3 * 5, all distinct.
        assert_eq!(SquarefreeComposite::new(30).unwrap().0, 30);
        // 1 has no prime factor, so it is trivially squarefree.
        assert_eq!(SquarefreeComposite::new(1).unwrap().0, 1);
    }

    #[test]
    fn test_squarefree_composite_rejects_squared_factors() {
        assert!(SquarefreeComposite::new(4).is_err()); // 2^2
        assert!(SquarefreeComposite::new(12).is_err()); // 2^2 * 3
        assert!(SquarefreeComposite::new(18).is_err()); // 2 * 3^2
        assert!(SquarefreeComposite::new(100).is_err()); // 10^2
    }

    #[test]
    fn test_squarefree_composite_does_not_overflow() {
        // `p <= temp / p` cannot overflow u64, so `new` returns or errors on
        // every input instead of panicking once p reaches 2^32. 2^32 is
        // divisible by 2^2, so it is rejected rather than overflowing.
        assert_eq!(
            SquarefreeComposite::new(4_294_967_296).unwrap_err(),
            "4294967296 is not squarefree (divisible by 2^2)"
        );
        // 2^32 - 5 is squarefree, so it is accepted. Its trial division stops
        // near p = 65536, which is what keeps this case cheap: the overflow
        // window only opens for inputs that hold p at 2^32, and those are far
        // too slow to trial-divide inside a test.
        assert!(SquarefreeComposite::new(4_294_967_291).is_ok());
    }
}
