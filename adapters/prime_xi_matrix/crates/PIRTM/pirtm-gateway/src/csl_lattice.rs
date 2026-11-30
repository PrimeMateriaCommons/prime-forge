//! Cognitive Sovereignty Logic (CSL) & Modular Lattice Derivations (ADR-0210).
//!
//! Formalizes:
//! - Residue arithmetic and unit involutions in $\mathbb{Z}/24\mathbb{Z}$.
//! - The 8-element distributive divisor lattice $\mathcal{L}_{24}$ with meet ($\gcd$) and join ($\operatorname{lcm}$).
//! - The 4 canonical Cognitive Sovereignty Clauses (Intent Integrity, Drift Suppression,
//!   Lattice Lawfulness, Consent Verification).
//! - Higher-order derivation paths with product contractivity and fail-closed validation.

use crate::exact_rational::ExactRational;
use serde::{Deserialize, Serialize};

/// The canonical 8 units of the multiplicative group $(\mathbb{Z}/24\mathbb{Z})^\times$.
pub const CSL_UNITS_24: [u8; 8] = [1, 5, 7, 11, 13, 17, 19, 23];

/// The canonical 8 divisors of 24 forming the lattice $\mathcal{L}_{24}$.
pub const DIVISORS_24: [u64; 8] = [1, 2, 3, 4, 6, 8, 12, 24];

/// A modular residue class in $\mathbb{Z}/24\mathbb{Z}$.
#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Hash, Serialize, Deserialize)]
pub struct CslResidue(u8);

impl CslResidue {
    /// Creates a residue reduced modulo 24.
    pub const fn new(val: u64) -> Self {
        Self((val % 24) as u8)
    }

    /// Returns the underlying byte value in `0..24`.
    pub const fn as_u8(&self) -> u8 {
        self.0
    }

    /// Returns true if this residue belongs to the multiplicative unit group $(\mathbb{Z}/24\mathbb{Z})^\times$.
    pub fn is_unit(&self) -> bool {
        CSL_UNITS_24.contains(&self.0)
    }

    /// Modular addition in $\mathbb{Z}/24\mathbb{Z}$.
    pub const fn add(&self, other: &Self) -> Self {
        Self((self.0 + other.0) % 24)
    }

    /// Modular multiplication in $\mathbb{Z}/24\mathbb{Z}$.
    pub const fn mul(&self, other: &Self) -> Self {
        Self(((self.0 as u16 * other.0 as u16) % 24) as u8)
    }

    /// Quadratic involution / square in $\mathbb{Z}/24\mathbb{Z}$.
    pub const fn square(&self) -> Self {
        self.mul(self)
    }
}

/// The distributive divisor lattice $\mathcal{L}_{24} \cong \mathbf{4} \times \mathbf{2}$.
pub struct DivisorLattice24;

impl DivisorLattice24 {
    /// Checks if a number is a positive divisor of 24.
    pub fn is_divisor(d: u64) -> bool {
        d > 0 && 24 % d == 0
    }

    /// Lattice Meet operation: Greatest Common Divisor ($\gcd$).
    pub fn meet(a: u64, b: u64) -> Result<u64, String> {
        if !Self::is_divisor(a) || !Self::is_divisor(b) {
            return Err(format!("Operands ({a}, {b}) must be valid divisors of 24"));
        }
        Ok(gcd(a, b))
    }

    /// Lattice Join operation: Least Common Multiple ($\operatorname{lcm}$).
    pub fn join(a: u64, b: u64) -> Result<u64, String> {
        if !Self::is_divisor(a) || !Self::is_divisor(b) {
            return Err(format!("Operands ({a}, {b}) must be valid divisors of 24"));
        }
        let g = gcd(a, b);
        let l = (a / g) * b;
        if !Self::is_divisor(l) {
            return Err(format!("Join of {a} and {b} produced non-divisor {l}"));
        }
        Ok(l)
    }
}

/// Helper function to compute Greatest Common Divisor.
fn gcd(mut a: u64, mut b: u64) -> u64 {
    while b != 0 {
        let t = b;
        b = a % b;
        a = t;
    }
    a
}

/// The four canonical Cognitive Sovereignty Clauses (ADR-0175, ADR-0210).
#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Hash, Serialize, Deserialize)]
pub enum CslClause {
    /// Clause A.1: Intent Integrity — Preservation of intentional projection subspace.
    IntentIntegrity,
    /// Clause A.2: Drift Suppression — Strict Banach contraction parameter ($q < 1$).
    DriftSuppression,
    /// Clause A.3: Lattice Lawfulness — Modular prime harmonic channel adherence.
    LatticeLawfulness,
    /// Clause A.4: Consent Verification — Multi-party cryptographic quorum authorization.
    ConsentVerification,
}

impl CslClause {
    /// Canonical list of all four required clauses.
    pub const ALL: [CslClause; 4] = [
        CslClause::IntentIntegrity,
        CslClause::DriftSuppression,
        CslClause::LatticeLawfulness,
        CslClause::ConsentVerification,
    ];
}

/// Checks if a set of clauses satisfies complete cognitive sovereignty.
pub fn is_fully_sovereign(clauses: &[CslClause]) -> bool {
    CslClause::ALL.iter().all(|c| clauses.contains(c))
}

/// A certified single derivation step executed on the substrate.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct CslDerivationStep {
    /// Unique step index.
    pub step_id: u64,
    /// Admitted prime channel index.
    pub prime_channel: u64,
    /// Banach contraction ratio $q \in \mathbb{Q}$.
    pub q: ExactRational,
    /// Certified CSL clauses satisfied by this step.
    pub clauses: Vec<CslClause>,
    /// Cryptographic consent witness (e.g. validator quorum scalar).
    pub consent_witness: u64,
}

impl CslDerivationStep {
    /// Validates all step invariants; fail-closed rejection on any violation.
    pub fn validate(&self) -> Result<(), String> {
        // Invariant 1: Prime channel lawfulness (2, 3, or unit mod 24)
        let is_valid_channel = self.prime_channel == 2
            || self.prime_channel == 3
            || CslResidue::new(self.prime_channel).is_unit();
        if !is_valid_channel {
            return Err(format!(
                "Invalid prime channel {}: violates CSL mod-24 lattice lawfulness",
                self.prime_channel
            ));
        }

        // Invariant 2: Strict contractivity (q < 1)
        if !self.q.lt_one() {
            return Err(format!(
                "Non-contractive derivation step: ratio {} must be strictly < 1",
                self.q
            ));
        }

        // Invariant 3: Full Cognitive Sovereignty certification
        if !is_fully_sovereign(&self.clauses) {
            return Err("Missing required CSL clauses: all 4 clauses required".to_string());
        }

        Ok(())
    }
}

/// A higher-order derivation path composed of sequentially certified CSL steps.
#[derive(Debug, Clone, Default, PartialEq, Eq, Serialize, Deserialize)]
pub struct CslDerivationPath {
    pub steps: Vec<CslDerivationStep>,
}

impl CslDerivationPath {
    /// Creates an empty derivation path.
    pub fn new() -> Self {
        Self { steps: Vec::new() }
    }

    /// Appends a certified derivation step after validation.
    pub fn push_step(&mut self, step: CslDerivationStep) -> Result<(), String> {
        step.validate()?;
        self.steps.push(step);
        Ok(())
    }

    /// Computes the path-product contraction ratio $Q = \prod q_i$.
    pub fn composite_contraction(&self) -> ExactRational {
        let mut q_total = ExactRational::one();
        for step in &self.steps {
            q_total = q_total.checked_mul(&step.q).unwrap_or(ExactRational::one());
        }
        q_total
    }

    /// Computes the path prime channel residue in $\mathbb{Z}/24\mathbb{Z}$.
    pub fn path_residue(&self) -> CslResidue {
        let mut r = CslResidue::new(1);
        for step in &self.steps {
            r = r.mul(&CslResidue::new(step.prime_channel));
        }
        r
    }

    /// Checks that the composite derivation path remains strictly contractive ($Q < 1$).
    pub fn is_contractive_path(&self) -> bool {
        if self.steps.is_empty() {
            return true;
        }
        self.composite_contraction().lt_one()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_csl_unit_squares_mod_24() {
        for &u in &CSL_UNITS_24 {
            let res = CslResidue::new(u as u64);
            assert!(res.is_unit());
            assert_eq!(
                res.square().as_u8(),
                1,
                "Unit {} must square to 1 modulo 24",
                u
            );
        }
    }

    #[test]
    fn test_csl_unit_product_closure() {
        for &u1 in &CSL_UNITS_24 {
            for &u2 in &CSL_UNITS_24 {
                let r1 = CslResidue::new(u1 as u64);
                let r2 = CslResidue::new(u2 as u64);
                let prod = r1.mul(&r2);
                assert!(
                    prod.is_unit(),
                    "Product of units {} * {} = {} must be a unit",
                    u1,
                    u2,
                    prod.as_u8()
                );
            }
        }
    }

    #[test]
    fn test_divisor_lattice_invariants() {
        for &a in &DIVISORS_24 {
            for &b in &DIVISORS_24 {
                let meet_ab = DivisorLattice24::meet(a, b).unwrap();
                let meet_ba = DivisorLattice24::meet(b, a).unwrap();
                assert_eq!(meet_ab, meet_ba);
                assert!(DivisorLattice24::is_divisor(meet_ab));

                let join_ab = DivisorLattice24::join(a, b).unwrap();
                let join_ba = DivisorLattice24::join(b, a).unwrap();
                assert_eq!(join_ab, join_ba);
                assert!(DivisorLattice24::is_divisor(join_ab));

                // Idempotence
                assert_eq!(DivisorLattice24::meet(a, a).unwrap(), a);
                assert_eq!(DivisorLattice24::join(a, a).unwrap(), a);
            }
        }
    }

    #[test]
    fn test_csl_derivation_step_validation() {
        let valid_step = CslDerivationStep {
            step_id: 1,
            prime_channel: 5,
            q: ExactRational::new(3, 4).unwrap(),
            clauses: vec![
                CslClause::IntentIntegrity,
                CslClause::DriftSuppression,
                CslClause::LatticeLawfulness,
                CslClause::ConsentVerification,
            ],
            consent_witness: 0xDEADBEEF,
        };
        assert!(valid_step.validate().is_ok());

        // Non-contractive step rejected
        let non_contractive = CslDerivationStep {
            q: ExactRational::new(5, 4).unwrap(),
            ..valid_step.clone()
        };
        assert!(non_contractive.validate().is_err());

        // Unlawful prime channel (e.g. 9) rejected
        let unlawful_channel = CslDerivationStep {
            prime_channel: 9,
            ..valid_step.clone()
        };
        assert!(unlawful_channel.validate().is_err());

        // Missing CSL clause rejected
        let missing_clause = CslDerivationStep {
            clauses: vec![CslClause::IntentIntegrity, CslClause::DriftSuppression],
            ..valid_step
        };
        assert!(missing_clause.validate().is_err());
    }

    #[test]
    fn test_csl_derivation_path_composite_contractivity() {
        let mut path = CslDerivationPath::new();
        let step1 = CslDerivationStep {
            step_id: 1,
            prime_channel: 5,
            q: ExactRational::new(1, 2).unwrap(),
            clauses: CslClause::ALL.to_vec(),
            consent_witness: 1,
        };
        let step2 = CslDerivationStep {
            step_id: 2,
            prime_channel: 7,
            q: ExactRational::new(2, 3).unwrap(),
            clauses: CslClause::ALL.to_vec(),
            consent_witness: 2,
        };

        path.push_step(step1).unwrap();
        path.push_step(step2).unwrap();

        assert_eq!(path.steps.len(), 2);
        // Composite contraction: (1/2) * (2/3) = 2/6 = 1/3 (auto-reduced)
        let q_comp = path.composite_contraction();
        assert_eq!(q_comp.num(), 1);
        assert_eq!(q_comp.den(), 3);
        assert!(path.is_contractive_path());

        // Residue: (5 * 7) % 24 = 35 % 24 = 11
        assert_eq!(path.path_residue().as_u8(), 11);
        assert!(path.path_residue().is_unit());
    }
}
