//! Canonical Poseidon2-Goldilocks ($t = 8$) Permutation & Algebraic Sealing (ADR-0211).
//!
//! Provides ring-0 algebraic zero-knowledge state sealing over the Goldilocks prime field
//! ($\mathbb{F}_p$ where $p = 2^{64} - 2^{32} + 1 = 18446744069414584321$).
//!
//! Enforces:
//! - Canonical width $t = 8$ HADES permutation layout: $R_F = 8$ (4+4), $R_P = 22$, $\alpha = 7$.
//! - Horizen MDS circulant external matrix $M_{\text{ext}} = \begin{pmatrix} 2 M_4 & M_4 \\ M_4 & 2 M_4 \end{pmatrix}$.
//! - Optimized internal sparse layer $y_i = \left(\sum x_j\right) + d_i \cdot x_i$.
//! - Grain LFSR-generated round constants (86 total).
//! - Non-circular 7+1 preimage absorption (7 envelope fields + 1 domain tag lane).
//! - 256-bit algebraic squeeze commitment `[u64; 4]` with zero-squeeze refusal.

use crate::pweh_sealer::{GoldilocksField, GOLDILOCKS_PRIME};

/// Domain tag lane encoding ASCII `"PM-CRMF-"` as a Goldilocks scalar element ($< p$).
pub const DOMAIN_TAG_PM_CRMF: u64 = 0x504D_2D43_524D_462D;

/// Pre-computed Grain LFSR round constants for width $t = 8, R_F = 8, R_P = 22, \alpha = 7$.
/// Total constants: $(8 \times 8) + 22 = 86$ field elements.
pub const POSEIDON2_ROUND_CONSTANTS: [u64; 86] = [
    0x7171BF4BBBBCD239, 0xA6F7F4015283747F, 0xD44DAEEE49C8F58D, 0x609790C70078F20B,
    0x1CD2B85F86F40C58, 0xDB9A8D395B2BF2B1, 0xB1C8259318ECE50F, 0xBA78812C809DB4F3,
    0x0CF17FD45B589BAE, 0xA4EB6B4F4ED32C6B, 0x54D66C81CC453C70, 0x2081234E2745E033,
    0xE95B894AE122264A, 0xE2E7FF653E238DC4, 0xC2CB79E3F0742C26, 0x8075802D57FC2F45,
    0x798DFD98B692D2B6, 0x209CB347279FC326, 0x45027AE5E76EA2B3, 0xA01B5E9E0ACC1A7C,
    0x2C62EF32BE1A793D, 0x0CB4E480A6094F05, 0xC17B5A54E8D9BB4E, 0xF7A3D1B4315C11C9,
    0x57CCDB3003687DA2, 0x1576E6F915EFF2DC, 0x69F242405BA5FDFB, 0xB484EA147B8576B8,
    0xCD85440134C6855D, 0xAA841472078DC9CE, 0x209B342C283DD407, 0x7FA220ACDB244A25,
    0x0A7EB77F5E85B313, 0x930FBE0DAD6C39F7, 0xA0DA1E9D412343A7, 0xDE400FD73F1ADBC4,
    0x238024528144E4BF, 0xB80E948D9CB182EA, 0xB2A5BBCD3EA8E118, 0xB82D6FB594C0BD10,
    0x848E36995085C846, 0xBAF1C30EE88ED4F4, 0x550894B1E908D5D2, 0x8B57511ED7A5F23C,
    0xA905BCC7F1252CAF, 0x163C94D96F62710D, 0x0129F8AE3C29A7C6, 0xE6E7E4C5144F3160,
    0x578CF5D8B8D02184, 0x45250C0881E977BF, 0x6B22FD8AE121EC0B, 0x1B101F04ECDFDE3A,
    0x572DC968A8D1A030, 0x7690721B10BA7406, 0x78CD65C6D3B2F485, 0x8CAF1CA6E5F8B86A,
    0x3AF80F88F2E93916, 0xB802238B68149841, 0x6B69A43066DE39F4, 0xB56B12ADD529E15A,
    0x60BC595079D6BFD2, 0xC63E791CE63039BA, 0x80FF668B4D3FE48B, 0x24188B2EB018076D,
    0xC6FAEEF40635CE80, 0x3DCA1727BF43DB93, 0xE9271AD12A54D81F, 0xE5D1CE554F15EBB9,
    0x5B5038D8D7A309EF, 0x21995FFDD355AC62, 0x2FB2C919981A95B6, 0x132FD583F6CA8BFD,
    0xB46FA83078031D06, 0x01E331DA2451E7AA, 0x014E23B035BE8EC2, 0xE2DBBC20B32DFE36,
    0x51892BA9778D7521, 0xFBEC94EE71C389F2, 0xEBEA9BC63E0D529C, 0x7480511A4DF7E1DF,
    0x4D7F53D82B8B959D, 0xF8E87B212D963FB6, 0x75AA624C4DD15AD4, 0x8F1E9EF0693026A4,
    0xB84A73CAFC4A0C61, 0x0763231EE2DAF5CC,
];

/// The $8 \times 8$ external block-circulant MDS matrix derived from Horizen $M_4$:
/// $$M_{\text{ext}} = \begin{pmatrix} 2 M_4 & M_4 \\ M_4 & 2 M_4 \end{pmatrix}$$
pub const M_EXT: [[u64; 8]; 8] = [
    [10, 14, 2, 6, 5, 7, 1, 3],
    [8, 12, 2, 2, 4, 6, 1, 1],
    [2, 6, 10, 14, 1, 3, 5, 7],
    [2, 2, 8, 12, 1, 1, 4, 6],
    [5, 7, 1, 3, 10, 14, 2, 6],
    [4, 6, 1, 1, 8, 12, 2, 2],
    [1, 3, 5, 7, 2, 6, 10, 14],
    [1, 1, 4, 6, 2, 2, 8, 12],
];

/// Internal sparse linear layer diagonal adjustment constants: $d_i = \mu_i - 1$.
pub const INTERNAL_DIAG: [u64; 8] = [0, 1, 2, 3, 4, 5, 6, 7];

/// Evaluates the degree-7 S-box: $x \mapsto x^7 \pmod p$.
#[inline]
pub fn sbox7(x: GoldilocksField) -> GoldilocksField {
    let x2 = x.mul(&x);
    let x4 = x2.mul(&x2);
    let x6 = x4.mul(&x2);
    x6.mul(&x)
}

/// Applies the external block-circulant MDS matrix $M_{\text{ext}}$ to the 8-element state.
fn mat_mul_m_ext(state: &mut [GoldilocksField; 8]) {
    let mut new_state = [GoldilocksField::new(0); 8];
    for i in 0..8 {
        let mut sum: u128 = 0;
        for j in 0..8 {
            sum += (M_EXT[i][j] as u128) * (state[j].as_u64() as u128);
        }
        new_state[i] = GoldilocksField::new((sum % (GOLDILOCKS_PRIME as u128)) as u64);
    }
    *state = new_state;
}

/// Applies the internal sparse linear layer:
/// $y_i = \left(\sum x_j\right) + d_i \cdot x_i \pmod p$.
fn mat_mul_internal(state: &mut [GoldilocksField; 8]) {
    let mut total_sum: u128 = 0;
    for el in state.iter() {
        total_sum += el.as_u64() as u128;
    }
    for i in 0..8 {
        let di = INTERNAL_DIAG[i] as u128;
        let xi = state[i].as_u64() as u128;
        let res = total_sum + di * xi;
        state[i] = GoldilocksField::new((res % (GOLDILOCKS_PRIME as u128)) as u64);
    }
}

/// Executes the full Poseidon2-Goldilocks ($t = 8$) permutation across 30 rounds:
/// - 4 initial external full rounds
/// - 22 internal partial rounds (S-box applied solely to `state[0]`)
/// - 4 terminal external full rounds
pub fn poseidon2_permute(state: &mut [GoldilocksField; 8]) {
    let mut rc_idx = 0;

    // 1. Initial 4 full external rounds
    for _ in 0..4 {
        for i in 0..8 {
            state[i] = sbox7(state[i]);
            state[i] = state[i].add(&GoldilocksField::new(POSEIDON2_ROUND_CONSTANTS[rc_idx]));
            rc_idx += 1;
        }
        mat_mul_m_ext(state);
    }

    // 2. 22 partial internal rounds
    for _ in 0..22 {
        state[0] = sbox7(state[0]);
        state[0] = state[0].add(&GoldilocksField::new(POSEIDON2_ROUND_CONSTANTS[rc_idx]));
        rc_idx += 1;
        mat_mul_internal(state);
    }

    // 3. Final 4 full external rounds
    for _ in 0..4 {
        for i in 0..8 {
            state[i] = sbox7(state[i]);
            state[i] = state[i].add(&GoldilocksField::new(POSEIDON2_ROUND_CONSTANTS[rc_idx]));
            rc_idx += 1;
        }
        mat_mul_m_ext(state);
    }
}

/// Compresses a frozen 7-element payload preimage plus 1 domain tag lane into a 256-bit commitment `[u64; 4]`.
///
/// Refuses any limb $\ge p$ and refuses an all-zero squeeze.
pub fn poseidon2_compress_7_to_4(
    preimage7: &[u64; 7],
    domain_tag: u64,
) -> Result<[u64; 4], String> {
    for (i, &limb) in preimage7.iter().enumerate() {
        if limb >= GOLDILOCKS_PRIME {
            return Err(format!(
                "Limb at index {i} ({limb:#x}) is non-canonical (must be < Goldilocks prime)"
            ));
        }
    }
    if domain_tag >= GOLDILOCKS_PRIME {
        return Err(format!(
            "Domain tag ({domain_tag:#x}) is non-canonical (must be < Goldilocks prime)"
        ));
    }

    let mut state = [
        GoldilocksField::new(preimage7[0]),
        GoldilocksField::new(preimage7[1]),
        GoldilocksField::new(preimage7[2]),
        GoldilocksField::new(preimage7[3]),
        GoldilocksField::new(preimage7[4]),
        GoldilocksField::new(preimage7[5]),
        GoldilocksField::new(preimage7[6]),
        GoldilocksField::new(domain_tag),
    ];

    poseidon2_permute(&mut state);

    let squeeze = [
        state[0].as_u64(),
        state[1].as_u64(),
        state[2].as_u64(),
        state[3].as_u64(),
    ];

    if squeeze == [0, 0, 0, 0] {
        return Err("Refusing all-zero Poseidon2 algebraic squeeze commitment".to_string());
    }

    Ok(squeeze)
}

/// Formats a 4-limb commitment into a 64-character lowercase hexadecimal string.
pub fn format_commitment_hex(commitment: &[u64; 4]) -> String {
    format!(
        "{:016x}{:016x}{:016x}{:016x}",
        commitment[0], commitment[1], commitment[2], commitment[3]
    )
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_sbox7_algebraic() {
        let x = GoldilocksField::new(2);
        // 2^7 = 128
        assert_eq!(sbox7(x).as_u64(), 128);

        let zero = GoldilocksField::new(0);
        assert_eq!(sbox7(zero).as_u64(), 0);

        let one = GoldilocksField::new(1);
        assert_eq!(sbox7(one).as_u64(), 1);
    }

    #[test]
    fn test_poseidon2_determinism() {
        let mut s1 = [GoldilocksField::new(1); 8];
        let mut s2 = [GoldilocksField::new(1); 8];

        poseidon2_permute(&mut s1);
        poseidon2_permute(&mut s2);

        assert_eq!(s1, s2, "Permutation must be completely deterministic");
        assert_ne!(s1[0].as_u64(), 1, "State must be thoroughly mixed");
    }

    #[test]
    fn test_poseidon2_diffusion() {
        let mut s1 = [GoldilocksField::new(1); 8];
        let mut s2 = [GoldilocksField::new(1); 8];
        s2[0] = GoldilocksField::new(2); // 1-element perturbation

        poseidon2_permute(&mut s1);
        poseidon2_permute(&mut s2);

        for i in 0..8 {
            assert_ne!(
                s1[i].as_u64(),
                s2[i].as_u64(),
                "Diffusion failed: element {i} identical"
            );
        }
    }

    #[test]
    fn test_compress_7_to_4_valid() {
        let preimage = [1, 2, 3, 4, 5, 6, 7];
        let digest = poseidon2_compress_7_to_4(&preimage, DOMAIN_TAG_PM_CRMF).unwrap();
        assert_ne!(digest, [0, 0, 0, 0]);

        let hex = format_commitment_hex(&digest);
        assert_eq!(hex.len(), 64);
    }

    #[test]
    fn test_compress_rejects_out_of_field_element() {
        let bad_preimage = [GOLDILOCKS_PRIME, 2, 3, 4, 5, 6, 7];
        let res = poseidon2_compress_7_to_4(&bad_preimage, DOMAIN_TAG_PM_CRMF);
        assert!(res.is_err());
        assert!(res.unwrap_err().contains("non-canonical"));
    }
}
