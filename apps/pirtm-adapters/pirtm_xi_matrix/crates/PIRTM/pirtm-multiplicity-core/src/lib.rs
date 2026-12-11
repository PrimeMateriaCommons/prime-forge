//! # PIRTM Multiplicity·Open Core (M2 / ADR-0172)
//!
//! Runtime mirror of `lean/Multiplicity/OpenCore.lean` and the *Multiplicity Open
//! Core* specification v0.1. The Open Core is the minimal simulator pattern for
//! lawful multiplicity dynamics:
//!
//! * **Generators** — visible indexed dynamics `Ξ(t) = ∑_{p∈P_N} aₚ(t) Uₚ(t)`;
//! * **Stabilizer** — the latent constraint `‖[Ω, P]‖ ≈ 0`;
//! * **Projection** — the lawful sector restriction `R_s : Ω ↦ Ωs`;
//! * **Certification layer** — the four machine-checkable obligations `C1`–`C4`.
//!
//! All stability quantities are **milli-unit `i64`** (×1000); no floating point
//! appears on the safety path. The `C4` chain hash reuses the M1 prime monoid
//! (`2ᵖ · 3ᵒ`), so collision-freedom of the certification chain is inherited
//! from unique factorization.
//!
//! Division of labour across the two verification layers:
//! * `lean/Multiplicity/OpenCore.lean` proves the certification-predicate
//!   soundness lemmas (`certified_c1` … `certified_c4`, `certify_sound`,
//!   `certify_fail_closed`, `certified_mono`, `chainHash_injective`).
//! * The Kani harnesses at the bottom of this file replay the same obligations
//!   over the compiled binary within a bounded envelope.
//!
//! Fail-closed discipline: [`Bounds::new`] rejects malformed thresholds,
//! [`certify`] emits `None` for any uncertified certificate, and [`chain_hash`]
//! returns `None` on overflow.

#![forbid(unsafe_code)]

/// The sectoral specializations named by the Open Core specification.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Sector {
    /// Frame-flat restriction (`Ωff = A + B + E`).
    FrameFlat,
    /// Moonshine fixed-point restriction.
    Modular,
    /// Stochastic noise-kernel restriction.
    Stochastic,
    /// ACE-projected generator.
    AceProjected,
    /// Langlands prism image.
    LFunctorial,
}

impl Sector {
    /// The canonical wire name of the sector (used by the C1–C4 serializer).
    pub const fn as_str(self) -> &'static str {
        match self {
            Sector::FrameFlat => "frame-flat",
            Sector::Modular => "modular",
            Sector::Stochastic => "stochastic",
            Sector::AceProjected => "ace-projected",
            Sector::LFunctorial => "l-functorial",
        }
    }
}

/// Visible indexed generators `Ξ(t) = ∑ aₚ(t) Uₚ(t)`: the finite prime index set
/// `P_N` and its aligned amplitudes (milli-unit integers).
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Generators {
    /// The finite prime index set `P_N`.
    pub support: Vec<u64>,
    /// The amplitudes `aₚ(t) × 1000`, aligned with `support`.
    pub amplitudes: Vec<i64>,
}

/// The latent stabilizer slot: the measured commutation defect
/// `‖[Ω, P]‖ × 1000`.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Stabilizer {
    /// `‖[Ω, P]‖ × 1000`.
    pub comm_milli: i64,
}

/// The projection slot: the destination sector.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Projection {
    /// Destination sector of the lawful restriction.
    pub sector: Sector,
}

/// The Multiplicity Open Core: generators, stabilizer, projection.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct OpenCore {
    /// Visible indexed generators.
    pub generators: Generators,
    /// Latent stabilizer.
    pub stabilizer: Stabilizer,
    /// Lawful projection target.
    pub projection: Projection,
}

/// Certification thresholds. `ε ≥ 0` and `ρmin ≤ ρmax` are enforced by
/// [`Bounds::new`].
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Bounds {
    /// `ε × 1000` (`C1`).
    pub eps_milli: i64,
    /// `ρmin × 1000` (`C3`).
    pub rho_min_milli: i64,
    /// `ρmax × 1000` (`C3`).
    pub rho_max_milli: i64,
}

impl Bounds {
    /// Well-formed bounds: nonnegative commutation tolerance and an ordered
    /// resonance window. Returns `None` otherwise (fail-closed).
    pub const fn new(eps_milli: i64, rho_min_milli: i64, rho_max_milli: i64) -> Option<Bounds> {
        if eps_milli >= 0 && rho_min_milli <= rho_max_milli {
            Some(Bounds {
                eps_milli,
                rho_min_milli,
                rho_max_milli,
            })
        } else {
            None
        }
    }
}

/// A candidate certificate: the four measured quantities attached to a
/// restriction (`γt × 1000` and `Rt × 1000`, plus the chain hash `Mt`).
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Cert {
    /// `‖[Ωs, P]‖ × 1000`.
    pub comm_milli: i64,
    /// `γt × 1000`.
    pub gamma_milli: i64,
    /// `Rt × 1000`.
    pub res_milli: i64,
    /// `Mt`, the chained hash.
    pub chain: u64,
}

/// The `C4` chained hash `H(prev, op) = 2^prev · 3^op`, mirroring the M1 prime
/// monoid. Returns `None` on exponent overflow (fail-closed).
pub fn chain_hash(prev: u64, op: u64) -> Option<u64> {
    let p = u32::try_from(prev).ok()?;
    let o = u32::try_from(op).ok()?;
    let a = 2u64.checked_pow(p)?;
    let b = 3u64.checked_pow(o)?;
    a.checked_mul(b)
}

/// The Open Core certification predicate: the conjunction of `C1`–`C4`. `C4`
/// fails closed if the chain hash overflows.
pub fn certified(bounds: &Bounds, prev: u64, op: u64, c: &Cert) -> bool {
    c.comm_milli <= bounds.eps_milli
        && c.gamma_milli <= 1000
        && bounds.rho_min_milli <= c.res_milli
        && c.res_milli <= bounds.rho_max_milli
        && matches!(chain_hash(prev, op), Some(h) if h == c.chain)
}

/// A certified restriction carrying sector metadata, admissibility state, and
/// the sealed certificate.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct LawfulRestriction {
    /// Destination sector.
    pub sector: Sector,
    /// The operator identifier `Ωs,t`.
    pub op_id: u64,
    /// Admissibility flag.
    pub lawful: bool,
    /// The sealed certificate, if any.
    pub cert: Option<Cert>,
}

/// The fail-closed certification gate: emits a lawful restriction only when the
/// supplied certificate satisfies [`certified`]; otherwise `None`.
pub fn certify(
    bounds: &Bounds,
    prev: u64,
    r: &LawfulRestriction,
    c: Cert,
) -> Option<LawfulRestriction> {
    if certified(bounds, prev, r.op_id, &c) {
        Some(LawfulRestriction {
            sector: r.sector,
            op_id: r.op_id,
            lawful: true,
            cert: Some(c),
        })
    } else {
        None
    }
}

/// The Open Core simulator interface (Listings 1–2 of the specification).
pub trait OpenCoreSimulator {
    /// Visible indexed generators.
    fn build_generators(&self) -> Generators;
    /// Latent stabilizer.
    fn build_stabilizer(&self) -> Stabilizer;
    /// The default (frame-flat) lawful projection.
    fn project(&self) -> LawfulRestriction;
    /// The assembled Open Core.
    fn open_core(&self) -> OpenCore {
        OpenCore {
            generators: self.build_generators(),
            stabilizer: self.build_stabilizer(),
            projection: Projection {
                sector: self.project().sector,
            },
        }
    }
}

/// A canonical concrete simulator: the two visible primes `{2, 3}` with unit
/// amplitudes and a latent commutation defect of `σ × 1000`.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct CanonicalSimulator {
    /// `‖[Ω, P]‖ × 1000` for the latent stabilizer.
    pub comm_milli: i64,
}

impl OpenCoreSimulator for CanonicalSimulator {
    fn build_generators(&self) -> Generators {
        Generators {
            support: vec![2, 3],
            amplitudes: vec![1000, 1000],
        }
    }

    fn build_stabilizer(&self) -> Stabilizer {
        Stabilizer {
            comm_milli: self.comm_milli,
        }
    }

    fn project(&self) -> LawfulRestriction {
        LawfulRestriction {
            sector: Sector::FrameFlat,
            op_id: 0,
            lawful: false,
            cert: None,
        }
    }
}

/// A strictly parsed representation of a serialized C1–C4 certificate.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct ParsedCert {
    /// The sector wire name.
    pub sector: String,
    /// `‖[Ωs, P]‖ × 1000`.
    pub comm_milli: i64,
    /// `γt × 1000`.
    pub gamma_milli: i64,
    /// `Rt × 1000`.
    pub res_milli: i64,
    /// `Mt`, the chained hash.
    pub chain: u64,
}

impl Cert {
    /// Serializes the certificate to a machine-readable JSON object carrying
    /// the four `C1`–`C4` obligations.
    pub fn to_json(&self, sector: Sector) -> String {
        format!(
            "{{\"sector\":\"{}\",\"c1_comm_milli\":{},\"c2_gamma_milli\":{},\"c3_res_milli\":{},\"c4_chain\":{}}}",
            sector.as_str(),
            self.comm_milli,
            self.gamma_milli,
            self.res_milli,
            self.chain
        )
    }
}

/// Strictly parses a C1–C4 certificate payload. Unknown keys, missing keys, and
/// malformed values are all rejected (`None`) — the parser is fail-closed.
pub fn parse_certificate(s: &str) -> Option<ParsedCert> {
    let inner = s.trim().trim_start_matches('{').trim_end_matches('}');
    let mut sector: Option<String> = None;
    let mut c1: Option<i64> = None;
    let mut c2: Option<i64> = None;
    let mut c3: Option<i64> = None;
    let mut c4: Option<u64> = None;
    for field in inner.split(',') {
        let (k, v) = field.split_once(':')?;
        let k = k.trim().trim_matches('"');
        let v = v.trim();
        match k {
            "sector" => sector = Some(v.trim_matches('"').to_string()),
            "c1_comm_milli" => c1 = v.parse::<i64>().ok(),
            "c2_gamma_milli" => c2 = v.parse::<i64>().ok(),
            "c3_res_milli" => c3 = v.parse::<i64>().ok(),
            "c4_chain" => c4 = v.parse::<u64>().ok(),
            _ => return None,
        }
    }
    Some(ParsedCert {
        sector: sector?,
        comm_milli: c1?,
        gamma_milli: c2?,
        res_milli: c3?,
        chain: c4?,
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    fn bounds() -> Bounds {
        Bounds::new(100, 0, 1000).expect("well-formed bounds")
    }

    #[test]
    fn bounds_reject_malformed() {
        assert!(Bounds::new(-1, 0, 1000).is_none());
        assert!(Bounds::new(0, 1000, 0).is_none());
        assert!(Bounds::new(0, 0, 0).is_some());
    }

    #[test]
    fn chain_hash_matches_prime_monoid() {
        assert_eq!(chain_hash(0, 0), Some(1));
        assert_eq!(chain_hash(3, 2), Some(72)); // 2^3 * 3^2
        assert_eq!(chain_hash(64, 0), None); // 2^64 overflows u64
    }

    #[test]
    fn certified_requires_all_four_conditions() {
        let b = bounds();
        let hash = chain_hash(5, 7).unwrap();
        let good = Cert {
            comm_milli: 50,
            gamma_milli: 900,
            res_milli: 500,
            chain: hash,
        };
        assert!(certified(&b, 5, 7, &good));
        assert!(!certified(&b, 5, 8, &good)); // C4 bound to origin
        assert!(!certified(
            &b,
            5,
            7,
            &Cert {
                gamma_milli: 1001,
                ..good
            }
        ));
        assert!(!certified(
            &b,
            5,
            7,
            &Cert {
                comm_milli: 101,
                ..good
            }
        ));
        assert!(!certified(
            &b,
            5,
            7,
            &Cert {
                res_milli: 1001,
                ..good
            }
        ));
    }

    #[test]
    fn certify_fail_closed() {
        let b = bounds();
        let r = LawfulRestriction {
            sector: Sector::FrameFlat,
            op_id: 0,
            lawful: false,
            cert: None,
        };
        let bad = Cert {
            comm_milli: 999,
            gamma_milli: 900,
            res_milli: 500,
            chain: 0,
        };
        assert!(certify(&b, 0, &r, bad).is_none());
    }

    #[test]
    fn certify_sound_and_preserves_op_id() {
        let b = bounds();
        let r = LawfulRestriction {
            sector: Sector::Modular,
            op_id: 12,
            lawful: false,
            cert: None,
        };
        let good = Cert {
            comm_milli: 0,
            gamma_milli: 1000,
            res_milli: 250,
            chain: chain_hash(1, 12).unwrap(),
        };
        let out = certify(&b, 1, &r, good).expect("admitted");
        assert!(out.lawful);
        assert_eq!(out.op_id, 12);
        assert_eq!(out.sector, Sector::Modular);
        assert_eq!(out.cert, Some(good));
    }

    #[test]
    fn certificate_json_round_trip() {
        let c = Cert {
            comm_milli: -3,
            gamma_milli: 750,
            res_milli: 400,
            chain: 12345,
        };
        let json = c.to_json(Sector::AceProjected);
        let parsed = parse_certificate(&json).expect("valid payload");
        assert_eq!(parsed.sector, "ace-projected");
        assert_eq!(parsed.comm_milli, -3);
        assert_eq!(parsed.gamma_milli, 750);
        assert_eq!(parsed.res_milli, 400);
        assert_eq!(parsed.chain, 12345);
    }

    #[test]
    fn certificate_parser_rejects_unknown_keys() {
        assert!(parse_certificate("{\"sector\":\"modular\",\"evil\":1}").is_none());
        assert!(parse_certificate("{\"sector\":\"modular\"}").is_none());
    }

    #[test]
    fn canonical_simulator_assembles_open_core() {
        let sim = CanonicalSimulator { comm_milli: 0 };
        let core = sim.open_core();
        assert_eq!(core.generators.support, vec![2, 3]);
        assert_eq!(core.generators.amplitudes.len(), 2);
        assert_eq!(core.stabilizer.comm_milli, 0);
        assert_eq!(core.projection.sector, Sector::FrameFlat);
    }
}

#[cfg(kani)]
mod verification {
    use super::*;

    fn any_bounds() -> Bounds {
        let eps: i64 = kani::any();
        let lo: i64 = kani::any();
        let hi: i64 = kani::any();
        kani::assume(eps >= 0 && lo <= hi);
        Bounds {
            eps_milli: eps,
            rho_min_milli: lo,
            rho_max_milli: hi,
        }
    }

    /// M2 gate soundness: any emitted restriction is lawful and certified.
    #[kani::proof]
    fn certify_sound() {
        let b = any_bounds();
        let prev: u64 = kani::any();
        let op: u64 = kani::any();
        kani::assume(prev <= 40 && op <= 25);
        let r = LawfulRestriction {
            sector: Sector::FrameFlat,
            op_id: op,
            lawful: false,
            cert: None,
        };
        let c = Cert {
            comm_milli: kani::any(),
            gamma_milli: kani::any(),
            res_milli: kani::any(),
            chain: kani::any(),
        };
        if let Some(out) = certify(&b, prev, &r, c) {
            assert!(out.lawful, "M2: admitted a non-lawful restriction");
            assert!(certified(&b, prev, op, &c), "M2: admitted an uncertified cert");
        }
    }

    /// M2 fail-closure: an uncertified certificate is never admitted.
    #[kani::proof]
    fn certify_fail_closed() {
        let b = any_bounds();
        let prev: u64 = kani::any();
        let op: u64 = kani::any();
        let r = LawfulRestriction {
            sector: Sector::Stochastic,
            op_id: op,
            lawful: false,
            cert: None,
        };
        let c = Cert {
            comm_milli: kani::any(),
            gamma_milli: kani::any(),
            res_milli: kani::any(),
            chain: kani::any(),
        };
        if !certified(&b, prev, op, &c) {
            assert!(certify(&b, prev, &r, c).is_none(), "M2: fail-closure violated");
        }
    }

    /// M2 monotonicity: loosening the bounds preserves certification.
    #[kani::proof]
    fn certified_monotone_in_bounds() {
        let old = any_bounds();
        let new = any_bounds();
        let prev: u64 = kani::any();
        let op: u64 = kani::any();
        kani::assume(prev <= 40 && op <= 25);
        let c = Cert {
            comm_milli: kani::any(),
            gamma_milli: kani::any(),
            res_milli: kani::any(),
            chain: kani::any(),
        };
        let weaker = new.eps_milli >= old.eps_milli
            && new.rho_min_milli <= old.rho_min_milli
            && new.rho_max_milli >= old.rho_max_milli;
        if certified(&old, prev, op, &c) && weaker {
            assert!(certified(&new, prev, op, &c), "M2: monotonicity violated");
        }
    }

    /// M2 C4 collision-freedom (bounded): equal chain hashes force equal origins.
    #[kani::proof]
    fn chain_hash_is_collision_free() {
        let (p, o, q, s): (u64, u64, u64, u64) =
            (kani::any(), kani::any(), kani::any(), kani::any());
        kani::assume(p <= 30 && o <= 12 && q <= 30 && s <= 12);
        if let (Some(a), Some(b)) = (chain_hash(p, o), chain_hash(q, s)) {
            if a == b {
                assert!(p == q && o == s, "M2: chain hash collided");
            }
        }
    }
}
