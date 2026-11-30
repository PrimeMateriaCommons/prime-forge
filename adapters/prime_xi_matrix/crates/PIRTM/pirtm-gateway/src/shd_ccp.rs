//! # SHD-CCP Cube Tensor Ingestion and Zero-Copy Slab Reader (ADR-0215)
//!
//! Provides memory-safe, zero-copy borrowing and bitwise IEEE 754 half-precision (`f16`)
//! decoding for the 101-slab hyperdimensional cube tensor (`cube_uor.bin`).
//!
//! ## Invariants
//! - Contiguous memory layout: $101 \times 180 \times 180$ half-precision floats.
//! - Byte size: 6,544,800 bytes (little-endian).
//! - Zero allocation on slice access: Slabs are borrowed directly as byte windows.
//! - Purely safe Rust: Operates under `#![forbid(unsafe_code)]`.
//! - Formal proof: Verified panic-free and fail-closed under Kani model checking.

use sha2::{Digest, Sha256};
use std::fmt;

/// Total number of expert slabs in the GoldWorm v6 cube.
pub const TOTAL_SLABS: usize = 101;

/// Height (rows) of each slab tensor.
pub const SLAB_HEIGHT: usize = 180;

/// Width (columns) of each slab tensor.
pub const SLAB_WIDTH: usize = 180;

/// Number of half-precision floating-point elements per slab ($180 \times 180 = 32{,}400$).
pub const ELEMENTS_PER_SLAB: usize = SLAB_HEIGHT * SLAB_WIDTH;

/// Byte size of a single slab ($32{,}400 \times 2 = 64{,}800$ bytes).
pub const BYTES_PER_SLAB: usize = ELEMENTS_PER_SLAB * 2;

/// Total number of float16 elements in the entire cube ($101 \times 32{,}400 = 3{,}272{,}400$).
pub const TOTAL_ELEMENTS: usize = TOTAL_SLABS * ELEMENTS_PER_SLAB;

/// Total expected byte size of `cube_uor.bin` ($3{,}272{,}400 \times 2 = 6{,}544{,}800$ bytes).
pub const TOTAL_BYTES: usize = TOTAL_ELEMENTS * 2;

/// Number of initial slab features projected during CubeRouter forward pass.
pub const ROUTING_FEATURE_DIM: usize = 192;

/// Canonical SHA-256 digest of `cube_uor.bin`.
pub const CANONICAL_SHA256: &str =
    "d3143c6c5c1b6547b953e91f7012f37618b70f6281049e1ed34ab5857c6034f0";

/// Diagnostic and bounds errors emitted by the SHD-CCP cube reader.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum ShdCcpError {
    /// Byte length of the backing slice does not equal `TOTAL_BYTES`.
    InvalidByteLength { actual: usize, expected: usize },
    /// Requested slab index exceeds valid range `0..TOTAL_SLABS`.
    SlabIndexOutOfBounds { index: usize, max: usize },
    /// Element index exceeds valid range `0..ELEMENTS_PER_SLAB`.
    ElementIndexOutOfBounds { index: usize, max: usize },
    /// Row or column indices exceed slab matrix dimensions `180x180`.
    RowColOutOfBounds { row: usize, col: usize },
    /// Non-finite value encountered during validation.
    NonFiniteValueDetected { slab: usize, row: usize, col: usize },
    /// Computed SHA-256 digest did not match expected hash.
    DigestMismatch { actual: String, expected: String },
    /// File I/O failure.
    IoError(String),
}

impl fmt::Display for ShdCcpError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::InvalidByteLength { actual, expected } => {
                write!(
                    f,
                    "Invalid cube byte length: expected {expected} bytes, got {actual} bytes"
                )
            }
            Self::SlabIndexOutOfBounds { index, max } => {
                write!(
                    f,
                    "Slab index out of bounds: requested {index}, maximum is {max}"
                )
            }
            Self::ElementIndexOutOfBounds { index, max } => {
                write!(
                    f,
                    "Element index out of bounds: requested {index}, maximum is {max}"
                )
            }
            Self::RowColOutOfBounds { row, col } => {
                write!(
                    f,
                    "Matrix coordinates ({row}, {col}) exceed slab dimensions ({SLAB_HEIGHT}x{SLAB_WIDTH})"
                )
            }
            Self::NonFiniteValueDetected { slab, row, col } => {
                write!(
                    f,
                    "Non-finite value (NaN/Inf) detected in slab {slab} at ({row}, {col})"
                )
            }
            Self::DigestMismatch { actual, expected } => {
                write!(
                    f,
                    "Cube SHA-256 mismatch: expected {expected}, computed {actual}"
                )
            }
            Self::IoError(msg) => write!(f, "I/O error reading cube: {msg}"),
        }
    }
}

impl std::error::Error for ShdCcpError {}

/// Decodes an IEEE 754 binary16 (`f16`) bit pattern into an `f32` in pure safe Rust.
///
/// Guaranteed panic-free across all $2^{16}$ inputs.
#[inline]
pub fn f16_to_f32(raw: u16) -> f32 {
    let sign = ((raw >> 15) & 0x0001) as u32;
    let exp = ((raw >> 10) & 0x001F) as u32;
    let mant = (raw & 0x03FF) as u32;

    if exp == 0 {
        if mant == 0 {
            // Signed zero (+0.0 or -0.0)
            f32::from_bits(sign << 31)
        } else {
            // Subnormal f16 converted to normalized f32
            let mut m = mant;
            let mut e = 0;
            while (m & 0x0400) == 0 {
                m <<= 1;
                e += 1;
            }
            let m_norm = m & 0x03FF;
            let exp32 = (127 - 15 + 1 - e) as u32;
            f32::from_bits((sign << 31) | (exp32 << 23) | (m_norm << 13))
        }
    } else if exp == 31 {
        // Infinity or NaN
        if mant == 0 {
            f32::from_bits((sign << 31) | (0xFF << 23))
        } else {
            f32::from_bits((sign << 31) | (0xFF << 23) | (mant << 13) | 0x01)
        }
    } else {
        // Normalized number
        let exp32 = exp + (127 - 15);
        f32::from_bits((sign << 31) | (exp32 << 23) | (mant << 13))
    }
}

/// A zero-copy borrowed view of the entire 101-slab SHD-CCP cube tensor.
#[derive(Debug, Clone, Copy)]
pub struct ShdCcpCubeView<'a> {
    bytes: &'a [u8],
}

impl<'a> ShdCcpCubeView<'a> {
    /// Constructs a new zero-copy cube view over the provided byte slice.
    ///
    /// Fails closed if `bytes.len() != TOTAL_BYTES`.
    pub fn from_bytes(bytes: &'a [u8]) -> Result<Self, ShdCcpError> {
        if bytes.len() != TOTAL_BYTES {
            return Err(ShdCcpError::InvalidByteLength {
                actual: bytes.len(),
                expected: TOTAL_BYTES,
            });
        }
        Ok(Self { bytes })
    }

    /// Computes the SHA-256 digest of the backing buffer and verifies against canonical pin.
    pub fn verify_digest(&self, expected: Option<&str>) -> Result<String, ShdCcpError> {
        let expected_hash = expected.unwrap_or(CANONICAL_SHA256);
        let mut hasher = Sha256::new();
        hasher.update(self.bytes);
        let computed = format!("{:x}", hasher.finalize());

        if computed == expected_hash {
            Ok(computed)
        } else {
            Err(ShdCcpError::DigestMismatch {
                actual: computed,
                expected: expected_hash.to_string(),
            })
        }
    }

    /// Borrows a single slab view with index $k \in [0, 100]$.
    ///
    /// Performs zero heap allocations.
    pub fn slab(&self, index: usize) -> Result<ShdCcpSlab<'a>, ShdCcpError> {
        if index >= TOTAL_SLABS {
            return Err(ShdCcpError::SlabIndexOutOfBounds {
                index,
                max: TOTAL_SLABS - 1,
            });
        }

        let start = index * BYTES_PER_SLAB;
        let end = start + BYTES_PER_SLAB;
        let slab_bytes = &self.bytes[start..end];

        Ok(ShdCcpSlab {
            slab_index: index,
            slab_bytes,
        })
    }

    /// Iterates over all 101 slabs in sequential order.
    pub fn iter_slabs(&self) -> impl Iterator<Item = ShdCcpSlab<'a>> + 'a {
        let bytes = self.bytes;
        (0..TOTAL_SLABS).map(move |i| {
            let start = i * BYTES_PER_SLAB;
            let end = start + BYTES_PER_SLAB;
            ShdCcpSlab {
                slab_index: i,
                slab_bytes: &bytes[start..end],
            }
        })
    }

    /// Projects slab routing slices ($101 \times 192$) against normalized weights `scores`.
    ///
    /// Implements: $\text{out}[r] = \sum_{s=0}^{100} \text{scores}[s] \cdot \text{slab}_s[r]$.
    pub fn project_routing_slice(
        &self,
        scores: &[f32; TOTAL_SLABS],
        out: &mut [f32; ROUTING_FEATURE_DIM],
    ) {
        out.fill(0.0);
        let mut routing_row = [0.0f32; ROUTING_FEATURE_DIM];

        for (s, slab) in self.iter_slabs().enumerate() {
            let score = scores[s];
            if score == 0.0 {
                continue;
            }
            slab.copy_routing_features(&mut routing_row);
            for r in 0..ROUTING_FEATURE_DIM {
                out[r] += score * routing_row[r];
            }
        }
    }
}

/// A zero-copy borrowed view of a single $180 \times 180$ half-precision slab.
#[derive(Debug, Clone, Copy)]
pub struct ShdCcpSlab<'a> {
    slab_index: usize,
    slab_bytes: &'a [u8],
}

impl<'a> ShdCcpSlab<'a> {
    /// Internal constructor from validated slice.
    pub fn new(slab_index: usize, slab_bytes: &'a [u8]) -> Result<Self, ShdCcpError> {
        if slab_bytes.len() != BYTES_PER_SLAB {
            return Err(ShdCcpError::InvalidByteLength {
                actual: slab_bytes.len(),
                expected: BYTES_PER_SLAB,
            });
        }
        Ok(Self {
            slab_index,
            slab_bytes,
        })
    }

    /// Index of this slab within the parent cube ($0 \le \text{idx} < 101$).
    pub fn index(&self) -> usize {
        self.slab_index
    }

    /// Accesses the floating-point value at linear position $i \in [0, 32{,}399]$.
    #[inline]
    pub fn get_linear_f32(&self, idx: usize) -> Result<f32, ShdCcpError> {
        if idx >= ELEMENTS_PER_SLAB {
            return Err(ShdCcpError::ElementIndexOutOfBounds {
                index: idx,
                max: ELEMENTS_PER_SLAB - 1,
            });
        }
        let byte_pos = idx * 2;
        let raw = u16::from_le_bytes([self.slab_bytes[byte_pos], self.slab_bytes[byte_pos + 1]]);
        Ok(f16_to_f32(raw))
    }

    /// Accesses the floating-point value at 2D coordinate $(row, col) \in [0, 179] \times [0, 179]$.
    #[inline]
    pub fn get_f32(&self, row: usize, col: usize) -> Result<f32, ShdCcpError> {
        if row >= SLAB_HEIGHT || col >= SLAB_WIDTH {
            return Err(ShdCcpError::RowColOutOfBounds { row, col });
        }
        let idx = row * SLAB_WIDTH + col;
        self.get_linear_f32(idx)
    }

    /// Copies the first 192 features of the slab into an array for CubeRouter mixing.
    pub fn copy_routing_features(&self, out: &mut [f32; ROUTING_FEATURE_DIM]) {
        for i in 0..ROUTING_FEATURE_DIM {
            let byte_pos = i * 2;
            let raw =
                u16::from_le_bytes([self.slab_bytes[byte_pos], self.slab_bytes[byte_pos + 1]]);
            out[i] = f16_to_f32(raw);
        }
    }

    /// Scans the entire slab to verify that all 32,400 numbers are finite (no NaN or Inf).
    pub fn verify_finite(&self) -> Result<(), ShdCcpError> {
        for row in 0..SLAB_HEIGHT {
            for col in 0..SLAB_WIDTH {
                let val = self.get_f32(row, col)?;
                if !val.is_finite() {
                    return Err(ShdCcpError::NonFiniteValueDetected {
                        slab: self.slab_index,
                        row,
                        col,
                    });
                }
            }
        }
        Ok(())
    }
}

// ---------------------------------------------------------------------------
// Unit Tests
// ---------------------------------------------------------------------------

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_f16_decoder_known_values() {
        // +0.0
        assert_eq!(f16_to_f32(0x0000), 0.0);
        // -0.0
        assert_eq!(f16_to_f32(0x8000), -0.0);
        // 1.0 (sign=0, exp=15, mant=0 -> 0x3C00)
        assert_eq!(f16_to_f32(0x3C00), 1.0);
        // -1.0 (sign=1, exp=15, mant=0 -> 0xBC00)
        assert_eq!(f16_to_f32(0xBC00), -1.0);
        // 2.0 (sign=0, exp=16, mant=0 -> 0x4000)
        assert_eq!(f16_to_f32(0x4000), 2.0);
        // 0.5 (sign=0, exp=14, mant=0 -> 0x3800)
        assert_eq!(f16_to_f32(0x3800), 0.5);
        // +Inf (sign=0, exp=31, mant=0 -> 0x7C00)
        assert!(f16_to_f32(0x7C00).is_infinite() && f16_to_f32(0x7C00) > 0.0);
        // -Inf (sign=1, exp=31, mant=0 -> 0xFC00)
        assert!(f16_to_f32(0xFC00).is_infinite() && f16_to_f32(0xFC00) < 0.0);
        // NaN (exp=31, mant!=0)
        assert!(f16_to_f32(0x7E00).is_nan());
    }

    #[test]
    fn test_cube_view_construction_fails_on_truncated_buffer() {
        let short_buffer = vec![0u8; 1000];
        let err = ShdCcpCubeView::from_bytes(&short_buffer).unwrap_err();
        assert_eq!(
            err,
            ShdCcpError::InvalidByteLength {
                actual: 1000,
                expected: TOTAL_BYTES
            }
        );
    }

    #[test]
    fn test_slab_bounds_and_zero_copy_slicing() {
        let dummy_cube = vec![0u8; TOTAL_BYTES];
        let cube = ShdCcpCubeView::from_bytes(&dummy_cube).unwrap();

        // Valid slab 0..100
        let slab_0 = cube.slab(0).unwrap();
        assert_eq!(slab_0.index(), 0);
        assert_eq!(slab_0.get_f32(0, 0).unwrap(), 0.0);

        let slab_100 = cube.slab(100).unwrap();
        assert_eq!(slab_100.index(), 100);

        // Slab 101 out of bounds
        let err = cube.slab(101).unwrap_err();
        assert_eq!(
            err,
            ShdCcpError::SlabIndexOutOfBounds {
                index: 101,
                max: 100
            }
        );

        // Coordinates out of bounds
        let err_coord = slab_0.get_f32(180, 0).unwrap_err();
        assert_eq!(err_coord, ShdCcpError::RowColOutOfBounds { row: 180, col: 0 });
    }

    #[test]
    fn test_routing_slice_projection_identity() {
        let mut dummy_cube = vec![0u8; TOTAL_BYTES];
        // In slab 0, set first feature to 1.0 (0x3C00)
        dummy_cube[0] = 0x00;
        dummy_cube[1] = 0x3C;

        let cube = ShdCcpCubeView::from_bytes(&dummy_cube).unwrap();
        let mut scores = [0.0f32; TOTAL_SLABS];
        scores[0] = 1.0;

        let mut out = [0.0f32; ROUTING_FEATURE_DIM];
        cube.project_routing_slice(&scores, &mut out);

        assert_eq!(out[0], 1.0);
        assert_eq!(out[1], 0.0);
    }

    #[test]
    fn test_real_cube_file_ingestion_if_present() {
        use std::path::Path;
        let cube_path = Path::new("../../Gold_Lab/cube_uor.bin");
        if cube_path.exists() {
            let bytes = std::fs::read(cube_path).expect("Failed to read cube_uor.bin");
            let cube = ShdCcpCubeView::from_bytes(&bytes).expect("Valid cube");
            cube.verify_digest(None).expect("Digest matches canonical");

            let slab0 = cube.slab(0).expect("Slab 0");
            slab0.verify_finite().expect("Slab 0 has all finite values");
            let val = slab0.get_f32(0, 0).unwrap();
            assert!(val.abs() <= 1.0);
        }
    }
}

// ---------------------------------------------------------------------------
// Kani Formal Verification Proofs
// ---------------------------------------------------------------------------

#[cfg(kani)]
mod kani_proofs {
    use super::*;

    /// Proves that `f16_to_f32` is panic-free and non-overflowing for all possible 16-bit words.
    #[kani::proof]
    fn kani_f16_decoder_never_panics() {
        let raw: u16 = kani::any();
        let val = f16_to_f32(raw);
        let exp = (raw >> 10) & 0x1F;
        if exp != 31 {
            assert!(!val.is_infinite());
            assert!(!val.is_nan());
        }
    }

    /// Proves that coordinate lookup on a slab fails closed whenever coordinates exceed dimensions.
    #[kani::proof]
    fn kani_slab_bounds_fail_closed() {
        let dummy_bytes = [0u8; BYTES_PER_SLAB];
        let slab = ShdCcpSlab {
            slab_index: 0,
            slab_bytes: &dummy_bytes,
        };

        let row: usize = kani::any();
        let col: usize = kani::any();

        match slab.get_f32(row, col) {
            Ok(_) => {
                assert!(row < SLAB_HEIGHT);
                assert!(col < SLAB_WIDTH);
            }
            Err(ShdCcpError::RowColOutOfBounds { row: r, col: c }) => {
                assert!(r >= SLAB_HEIGHT || c >= SLAB_WIDTH);
            }
            Err(_) => {
                panic!("unexpected error variant");
            }
        }
    }

    /// Proves that slab indexing on `TOTAL_BYTES` slice never overflows buffer boundaries.
    #[kani::proof]
    fn kani_cube_view_slab_bounds() {
        let index: usize = kani::any();
        if index < TOTAL_SLABS {
            let start = index * BYTES_PER_SLAB;
            let end = start + BYTES_PER_SLAB;
            assert!(end <= TOTAL_BYTES);
        }
    }
}
