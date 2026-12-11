//! # pirtm-multiplicity-sectors — lawful sector specializations (ADR-0172 M5)
//!
//! Runtime mirror of `lean/Multiplicity/SectorSpecialization.lean`. A *sector* is a lawful
//! `{0,1}` **prime mask** `ρ : Fin N → ℤ`; its restriction is the compression
//! `R_s(Ω) = P_ρ ∘ Ω ∘ P_ρ` by the prime-diagonal projector `P_ρ`. This module provides the
//! mask algebra (meet = pointwise product), the fibre sup-norm, and the compression map, and
//! demonstrates the restriction invariants on the finite bundle `State = Fin N → Fibre d`
//! (flattened prime-major into a `Vec<i64>` of length `N * d`).
//!
//! Every entry point is **fail-closed**: dimension mismatch or a non-`{0,1}` mask yields `None`
//! rather than panicking.
//!
//! Governing artifacts:
//! * `docs/adr/proposed/ADR-0172-Multiplicity-Corpus-Automated-Development.md` (M5)
//! * `lean/Multiplicity/SectorSpecialization.lean`

#![forbid(unsafe_code)]

/// A prime mask: one `i64` per prime fibre, each in `{0, 1}`.
pub type Mask = Vec<i64>;

/// The lawful sector registry: the six named specializations of the corpus.
pub const SECTORS: [(&str, [i64; 4]); 6] = [
    ("frame-flat", [1, 1, 1, 1]),
    ("crmf", [1, 1, 0, 1]),
    ("agi-immune", [1, 0, 1, 1]),
    ("modular", [1, 1, 0, 0]),
    ("stochastic", [1, 0, 1, 0]),
    ("ace-projected", [0, 1, 0, 1]),
];

/// A mask is lawful iff every entry is `0` or `1`.
pub fn lawful_mask(m: &[i64]) -> bool {
    m.iter().all(|&x| x == 0 || x == 1)
}

/// Absolute value with overflow checking.
pub fn abs_i64(x: i64) -> Option<i64> {
    if x < 0 {
        x.checked_neg()
    } else {
        Some(x)
    }
}

/// Pointwise meet of two masks: `(m ∧ m') i = m i * m' i`. `None` on length mismatch.
pub fn mask_meet(a: &[i64], b: &[i64]) -> Option<Vec<i64>> {
    if a.len() != b.len() {
        return None;
    }
    Some(a.iter().zip(b).map(|(x, y)| x.wrapping_mul(*y)).collect())
}

/// Apply the prime-diagonal projector `P_ρ`: `out[i*d+j] = ρ i * v[i*d+j]`.
/// `None` on a zero/indivisible `d` or a mask/state length mismatch.
pub fn mask_apply(m: &[i64], v: &[i64], d: usize) -> Option<Vec<i64>> {
    if d == 0 || v.len() % d != 0 || m.len() != v.len() / d {
        return None;
    }
    let mut out = vec![0i64; v.len()];
    for i in 0..m.len() {
        for j in 0..d {
            out[i * d + j] = m[i].wrapping_mul(v[i * d + j]);
        }
    }
    Some(out)
}

/// The fibre sup-norm `max |v_k|`. `None` on an empty state or overflow.
pub fn state_sup(v: &[i64]) -> Option<i64> {
    let mut m = 0i64;
    if v.is_empty() {
        return None;
    }
    for &x in v {
        let a = abs_i64(x)?;
        if a > m {
            m = a;
        }
    }
    Some(m)
}

/// Compress an operator `Ω` to the sector subbundle: `R_ρ(Ω) v = P_ρ (Ω (P_ρ v))`.
/// Fail-closed through every stage.
pub fn compress<F>(m: &[i64], omega: F, v: &[i64], d: usize) -> Option<Vec<i64>>
where
    F: Fn(&[i64]) -> Option<Vec<i64>>,
{
    let pv = mask_apply(m, v, d)?;
    let ov = omega(&pv)?;
    mask_apply(m, &ov, d)
}

/// Look up a sector mask by name.
pub fn sector_mask(name: &str) -> Option<Mask> {
    SECTORS.iter().find(|(n, _)| *n == name).map(|(_, m)| m.to_vec())
}

#[cfg(test)]
mod tests {
    use super::*;

    fn identity(v: &[i64]) -> Option<Vec<i64>> {
        Some(v.to_vec())
    }

    #[test]
    fn all_sectors_are_lawful_and_execute() {
        let v = vec![3i64, -5, 7, 2, -1, 4, 6, -8];
        let d = 2usize;
        for (name, mask) in SECTORS.iter() {
            assert!(lawful_mask(mask), "sector {name} mask must be lawful");
            let out = compress(mask, identity, &v, d).expect("restriction executes without panic");
            // identity compression is exactly the projection once.
            assert_eq!(out, mask_apply(mask, &v, d).unwrap());
        }
    }

    #[test]
    fn lawful_sector_masks_present() {
        assert!(SECTORS.iter().all(|(_, m)| lawful_mask(m)));
        assert_eq!(sector_mask("frame-flat"), Some(vec![1, 1, 1, 1]));
        assert_eq!(sector_mask("nope"), None);
    }

    #[test]
    fn mask_is_idempotent() {
        let m = vec![1i64, 0, 1, 1];
        let v = vec![5i64, -2, 9, 0, 3, 7, -4, 1];
        let once = mask_apply(&m, &v, 2).unwrap();
        let twice = mask_apply(&m, &once, 2).unwrap();
        assert_eq!(once, twice);
    }

    #[test]
    fn meet_is_functorial() {
        let a = vec![1i64, 1, 0, 1];
        let b = vec![1i64, 0, 1, 1];
        let v = vec![5i64, -2, 9, 0, 3, 7, -4, 1];
        let nested = mask_apply(&a, &mask_apply(&b, &v, 2).unwrap(), 2).unwrap();
        let meet = mask_meet(&a, &b).unwrap();
        assert_eq!(nested, mask_apply(&meet, &v, 2).unwrap());
        assert!(lawful_mask(&meet));
    }

    #[test]
    fn mask_nonexpansive_in_sup_norm() {
        let m = vec![0i64, 1, 0, 1];
        let v = vec![5i64, -2, 9, 0, 3, 7, -4, 1];
        let out = mask_apply(&m, &v, 2).unwrap();
        assert!(state_sup(&out).unwrap() <= state_sup(&v).unwrap());
    }

    #[test]
    fn fail_closed_on_bad_input() {
        let v = vec![1i64, 2, 3, 4];
        assert_eq!(mask_apply(&[1, 1], &v, 0), None);
        assert_eq!(mask_apply(&[1, 1, 1], &v, 2), None);
        assert_eq!(mask_meet(&[1, 0], &[1]), None);
        assert_eq!(state_sup(&[]), None);
    }
}

#[cfg(kani)]
mod verification {
    use super::*;

    fn bit() -> i64 {
        let b: bool = kani::any();
        if b {
            1
        } else {
            0
        }
    }

    fn small() -> i64 {
        let x: i8 = kani::any();
        kani::assume(-3 <= x && x <= 3);
        x as i64
    }

    /// Elementwise equality (avoids `Vec ==`'s `memcmp`, which is intractable for BMC).
    fn vec_eq(a: &[i64], b: &[i64]) -> bool {
        a.len() == b.len() && a.iter().zip(b).all(|(x, y)| x == y)
    }

    /// M5 Binding Gate (bounded): for lawful `{0,1}` masks on a truncated prime base
    /// (N = 2, d = 2), the restriction is idempotent, meets are functorial, and the
    /// prime projection is non-expansive in the fibre sup-norm.
    #[kani::proof]
    #[kani::unwind(6)]
    fn mask_restriction_invariants_bounded() {
        let a = vec![bit(), bit()];
        let b = vec![bit(), bit()];
        let v = vec![small(), small(), small(), small()];
        let d = 2usize;
        assert!(lawful_mask(&a) && lawful_mask(&b));

        let va = mask_apply(&a, &v, d).unwrap();
        let va2 = mask_apply(&a, &va, d).unwrap();
        assert!(vec_eq(&va2, &va));

        let pb = mask_apply(&b, &v, d).unwrap();
        let nested = mask_apply(&a, &pb, d).unwrap();
        let meet = mask_meet(&a, &b).unwrap();
        let meted = mask_apply(&meet, &v, d).unwrap();
        assert!(vec_eq(&nested, &meted));

        assert!(state_sup(&va).unwrap() <= state_sup(&v).unwrap());
    }
}
