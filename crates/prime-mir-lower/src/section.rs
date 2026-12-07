//! `.prism-contractivity` section emission (ADR-0003 Phase 3b, T2b).
//!
//! The section carries the Gate's verdict so that "no section" means "the
//! check did not run" (ADR-0003 failure mode 3: silent pass-through). The
//! format is `prism/contractivity/1`.
//!
//! Emission is a pure function over the verdict; the caller writes the bytes.
//! The ELF/Mach-O section naming mirrors `prime-cite-attr`.

use num_rational::BigRational;
use num_traits::ToPrimitive;
use serde::{Deserialize, Serialize};

/// The section format identifier.
pub const FORMAT: &str = "prism/contractivity/1";

/// The ELF section name.
pub const ELF_SECTION: &str = ".prism-contractivity";
/// The Mach-O section name.
pub const MACHO_SECTION: &str = "__DATA,__prism_contract";

/// The Gate's verdict on one operator.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct GateVerdict {
    pub operator: String,
    /// The L1 norm as an exact decimal string (no float rounding).
    pub norm_1: String,
    pub contractive: bool,
    pub sentinel_gate_version: String,
}

/// The full `.prism-contractivity` record.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct ContractivitySection {
    pub format: String,
    pub crate_name: String,
    pub version: String,
    pub rustc_channel: String,
    pub gate_verdict: GateVerdict,
    pub lowering_residual: String,
    pub phase: String,
}

/// The declared trust residual. Must appear in every section (ADR-0003).
pub const LOWERING_RESIDUAL: &str = "MIR-to-MLIR lowering is a PRIME-side trust point; \
correctness established by differential test suite, not by Lean proof.";

/// Build the section record.
pub fn build(
    crate_name: &str,
    version: &str,
    rustc_channel: &str,
    operator: &str,
    norm_1: &BigRational,
    sentinel_gate_version: &str,
) -> ContractivitySection {
    ContractivitySection {
        format: FORMAT.into(),
        crate_name: crate_name.into(),
        version: version.into(),
        rustc_channel: rustc_channel.into(),
        gate_verdict: GateVerdict {
            operator: operator.into(),
            norm_1: norm_1.to_string(),
            contractive: *norm_1 < BigRational::from_integer(1.into()),
            sentinel_gate_version: sentinel_gate_version.into(),
        },
        lowering_residual: LOWERING_RESIDUAL.into(),
        phase: "3b".into(),
    }
}

/// Serialize the section to the length-prefixed blob the static carries.
///
/// Layout: `u32` little-endian length, then the JSON bytes.
pub fn encode(section: &ContractivitySection) -> Result<Vec<u8>, serde_json::Error> {
    let json = serde_json::to_vec(section)?;
    let len = u32::try_from(json.len()).unwrap_or(u32::MAX);
    let mut out = Vec::with_capacity(4 + json.len());
    out.extend_from_slice(&len.to_le_bytes());
    out.extend_from_slice(&json);
    Ok(out)
}

/// Decode a blob produced by [`encode`].
pub fn decode(blob: &[u8]) -> Result<ContractivitySection, String> {
    if blob.len() < 4 {
        return Err("blob shorter than the 4-byte length prefix".into());
    }
    let len = u32::from_le_bytes([blob[0], blob[1], blob[2], blob[3]]) as usize;
    let end = 4usize.checked_add(len).ok_or("length overflow")?;
    if blob.len() < end {
        return Err(format!("blob truncated: need {end}, have {}", blob.len()));
    }
    serde_json::from_slice(&blob[4..end]).map_err(|e| e.to_string())
}

/// The contractivity claim from the verdict, as a plain number for display.
pub fn norm_display(section: &ContractivitySection) -> String {
    section.gate_verdict.norm_1.clone()
}

/// Whether the norm fits in the Gate's fixed-point range (for diagnostics).
pub fn fits_fixed_point(norm_1: &BigRational) -> bool {
    norm_1.to_f64().is_some_and(|v| v.is_finite())
}

#[cfg(test)]
mod tests {
    use super::*;
    use num_rational::BigRational;

    fn section(n: i64, d: i64) -> ContractivitySection {
        build("demo", "0.1.0", "nightly-2026-09-17", "G", &BigRational::new(n.into(), d.into()), "0.9.1")
    }

    #[test]
    fn format_is_pinned() {
        assert_eq!(FORMAT, "prism/contractivity/1");
        assert_eq!(ELF_SECTION, ".prism-contractivity");
        assert_eq!(MACHO_SECTION, "__DATA,__prism_contract");
    }

    #[test]
    fn contractive_verdict_is_strict() {
        assert!(section(1, 2).gate_verdict.contractive);
        assert!(!section(1, 1).gate_verdict.contractive);
        assert!(!section(2, 1).gate_verdict.contractive);
    }

    // The residual must be declared, never omitted.
    #[test]
    fn residual_is_declared() {
        assert!(section(1, 2).lowering_residual.contains("PRIME-side trust point"));
        assert_eq!(section(1, 2).phase, "3b");
    }

    #[test]
    fn norm_is_exact_not_float() {
        // 1/3 must not become 0.333...
        let s = section(1, 3);
        assert_eq!(s.gate_verdict.norm_1, "1/3");
    }

    #[test]
    fn encode_decode_round_trips() {
        let s = section(1, 2);
        let blob = encode(&s).unwrap();
        assert_eq!(decode(&blob).unwrap(), s);
    }

    #[test]
    fn decode_rejects_short_blob() {
        assert!(decode(&[0u8; 2]).is_err());
    }

    #[test]
    fn decode_rejects_truncated_blob() {
        let s = section(1, 2);
        let mut blob = encode(&s).unwrap();
        blob.pop();
        assert!(decode(&blob).is_err());
    }

    #[test]
    fn decode_rejects_bad_json() {
        let mut blob = vec![2u8, 0, 0, 0];
        blob.extend_from_slice(b"{}");
        assert!(decode(&blob).is_err());
    }

    #[test]
    fn length_prefix_is_little_endian() {
        let s = section(1, 2);
        let blob = encode(&s).unwrap();
        let len = u32::from_le_bytes([blob[0], blob[1], blob[2], blob[3]]) as usize;
        assert_eq!(len, blob.len() - 4);
    }
}