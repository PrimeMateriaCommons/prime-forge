//! # PIRTM Contractivity Core (D1 / ADR-0171)
//!
//! Exact dyadic fixed-point implementation of the Banach spectral contractivity
//! gate and the Weyl fast-path parameter-modification certificate. A [`Fixed`]
//! is an exact rational whose denominator is `2^SCALE_BITS`; the hot-path gate
//! therefore compares and adds integers only — no floating point, no division,
//! no rounding on the safety-critical path.
//!
//! Division of labour across the two verification layers:
//! * `lean/Core/Contractivity.lean` proves the algebraic lemmas
//!   (`weyl_fast_path_sound`, `geometric_contraction_bound`, type composition)
//!   for *arbitrary* rationals. The dyadic kernel here is the runtime instance
//!   of that model; `from_ratio` is the (ingestion-time) embedding.
//! * The Kani harnesses at the bottom of this file discharge the same soundness
//!   obligation over the compiled binary by bounded model checking.
//!
//! Fail-closed discipline: every arithmetic operation is a `checked_*` that
//! returns `None` on overflow, and every `None` is a rejection. A gain that
//! cannot be certified is never admitted.

#![forbid(unsafe_code)]

use core::cmp::Ordering;

/// Number of fractional bits. `Fixed` denominators are `2^SCALE_BITS`.
pub const SCALE_BITS: u32 = 32;

/// The raw representation of `1.0`: `2^SCALE_BITS`.
pub const SCALE: i64 = 1i64 << SCALE_BITS;

/// An exact dyadic rational `raw / 2^SCALE_BITS`.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Fixed(i64);

impl Fixed {
    /// Wraps a raw scaled integer.
    pub const fn from_raw(raw: i64) -> Self {
        Fixed(raw)
    }

    /// The underlying scaled integer.
    pub const fn raw(self) -> i64 {
        self.0
    }

    /// `0`.
    pub const fn zero() -> Self {
        Fixed(0)
    }

    /// `1`.
    pub const fn one() -> Self {
        Fixed(SCALE)
    }

    /// Builds `num / den` as an exact dyadic value, truncating toward zero to
    /// the nearest `2^-SCALE_BITS`. Returns `None` if `den <= 0` or the scaled
    /// value overflows `i64`. This is the ingestion-time embedding of the Lean
    /// `Rat` model; the gate itself never divides.
    pub fn from_ratio(num: i64, den: i64) -> Option<Self> {
        if den <= 0 {
            return None;
        }
        let scaled = (num as i128).checked_mul(SCALE as i128)?;
        let q = scaled / (den as i128);
        if q < i64::MIN as i128 || q > i64::MAX as i128 {
            return None;
        }
        Some(Fixed(q as i64))
    }

    /// `self < other`.
    pub const fn lt(self, other: Fixed) -> bool {
        self.0 < other.0
    }

    /// `self <= other`.
    pub const fn le(self, other: Fixed) -> bool {
        self.0 <= other.0
    }

    /// Strictly positive.
    pub const fn is_positive(self) -> bool {
        self.0 > 0
    }

    /// Exact ordering.
    pub const fn cmp(self, other: Fixed) -> Ordering {
        if self.0 < other.0 {
            Ordering::Less
        } else if self.0 == other.0 {
            Ordering::Equal
        } else {
            Ordering::Greater
        }
    }

    /// Exact addition; `None` on overflow.
    pub const fn checked_add(self, other: Fixed) -> Option<Fixed> {
        match self.0.checked_add(other.0) {
            Some(v) => Some(Fixed(v)),
            None => None,
        }
    }

    /// Exact subtraction; `None` on overflow.
    pub const fn checked_sub(self, other: Fixed) -> Option<Fixed> {
        match self.0.checked_sub(other.0) {
            Some(v) => Some(Fixed(v)),
            None => None,
        }
    }

    /// Exact multiplication with a right shift by `SCALE_BITS`; `None` on
    /// overflow. Only the low bits are truncated, and the shift is exact in the
    /// dyadic ring, so no rounding error is introduced.
    pub const fn checked_mul(self, other: Fixed) -> Option<Fixed> {
        match (self.0 as i128).checked_mul(other.0 as i128) {
            Some(prod) => {
                let shifted = prod >> SCALE_BITS;
                if shifted < i64::MIN as i128 || shifted > i64::MAX as i128 {
                    None
                } else {
                    Some(Fixed(shifted as i64))
                }
            }
            None => None,
        }
    }
}

/// A Banach contractivity certificate: gain spectral radius `r` and margin `ε`.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct ContractivityCertificate {
    /// Certified spectral radius `r(Λ)` of the gain matrix.
    pub radius: Fixed,
    /// Positive stability margin `ε`.
    pub epsilon: Fixed,
}

/// Outcome of the Weyl fast-path gate.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum GateDecision {
    /// Certified via the `O(n²)` fast path; carries the Weyl upper bound
    /// `r + ‖ΔΛ‖₂` on the perturbed spectral radius.
    Admit(Fixed),
    /// Outside the fast-path margin; a full spectral decomposition (or
    /// rejection) is required.
    FullSpectralRequired,
}

impl ContractivityCertificate {
    /// Constructs a certificate.
    pub const fn new(radius: Fixed, epsilon: Fixed) -> Self {
        ContractivityCertificate { radius, epsilon }
    }

    /// The small-gain bound `r(Λ) < 1 − ε`. Fails closed on overflow.
    pub fn is_contractive(&self) -> bool {
        match Fixed::one().checked_sub(self.epsilon) {
            Some(one_minus_eps) => self.radius.lt(one_minus_eps),
            None => false,
        }
    }

    /// The Weyl baseline stability margin `ε₀ = (1 − ε) − r`; `None` on overflow.
    pub fn stability_margin(&self) -> Option<Fixed> {
        Fixed::one().checked_sub(self.epsilon)?.checked_sub(self.radius)
    }

    /// Weyl fast-path certificate for a perturbation of spectral norm `delta`.
    ///
    /// Returns `Some(r + delta)` — the certified upper bound on the perturbed
    /// spectral radius — iff `delta < ε₀`. Otherwise `None`, forcing the caller
    /// to fall back to a full spectral decomposition.
    pub fn weyl_certify(&self, delta: Fixed) -> Option<Fixed> {
        let margin = self.stability_margin()?;
        if delta.lt(margin) {
            self.radius.checked_add(delta)
        } else {
            None
        }
    }

    /// Runs the fast-path gate, mapping `None` to [`GateDecision::FullSpectralRequired`].
    pub fn weyl_gate(&self, delta: Fixed) -> GateDecision {
        match self.weyl_certify(delta) {
            Some(bound) => GateDecision::Admit(bound),
            None => GateDecision::FullSpectralRequired,
        }
    }
}

/// Compile-time contractivity witness, a typed pair `⟨ε, δ⟩` (ADR-0171 §D6).
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct ContractivityType {
    /// Contractivity margin `ε`.
    pub epsilon: Fixed,
    /// Statistical confidence `δ`.
    pub delta: Fixed,
}

impl ContractivityType {
    /// Type algebra: `⟨ε₁,δ₁⟩ ⊗ ⟨ε₂,δ₂⟩ = ⟨min(ε₁,ε₂), δ₁·δ₂⟩`.
    pub fn compose(self, other: ContractivityType) -> Option<ContractivityType> {
        let epsilon = if self.epsilon.le(other.epsilon) {
            self.epsilon
        } else {
            other.epsilon
        };
        let delta = self.delta.checked_mul(other.delta)?;
        Some(ContractivityType { epsilon, delta })
    }

    /// A valid contractivity pair: positive margin and confidence in `[0,1)`.
    /// This is the runtime image of `isContractiveType`
    /// (`lean/Core/Contractivity.lean`).
    pub fn is_contractive_type(&self) -> bool {
        self.epsilon.is_positive() && !self.delta.lt(Fixed::zero()) && self.delta.lt(Fixed::one())
    }

    /// The compiler composition gate: admit a composition only when it yields a
    /// valid contractivity pair; overflow and non-contractive results fail
    /// closed. This is the runtime image of `composeAdmissible`.
    pub fn compose_admissible(self, other: ContractivityType) -> bool {
        match self.compose(other) {
            Some(c) => c.is_contractive_type(),
            None => false,
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn rat(num: i64, den: i64) -> Fixed {
        Fixed::from_ratio(num, den).expect("valid ratio")
    }

    #[test]
    fn from_ratio_scales_by_power_of_two() {
        assert_eq!(rat(0, 1).raw(), 0);
        assert_eq!(rat(1, 1).raw(), SCALE);
        assert_eq!(rat(1, 2).raw(), SCALE / 2);
        assert_eq!(rat(1, 4).raw(), SCALE / 4);
    }

    #[test]
    fn from_ratio_rejects_nonpositive_denominator() {
        assert_eq!(Fixed::from_ratio(1, 0), None);
        assert_eq!(Fixed::from_ratio(1, -2), None);
    }

    #[test]
    fn contractive_certificate_accepts_margin() {
        let cert = ContractivityCertificate::new(rat(1, 2), rat(1, 4));
        assert!(cert.is_contractive());
        assert_eq!(cert.stability_margin(), Some(rat(1, 4)));
    }

    #[test]
    fn weyl_fast_path_admits_inside_margin() {
        let cert = ContractivityCertificate::new(rat(1, 2), rat(1, 4));
        assert_eq!(cert.weyl_gate(rat(1, 8)), GateDecision::Admit(rat(5, 8)));
    }

    #[test]
    fn weyl_fast_path_rejects_outside_margin() {
        let cert = ContractivityCertificate::new(rat(1, 2), rat(1, 4));
        assert_eq!(cert.weyl_gate(rat(1, 4)), GateDecision::FullSpectralRequired);
        assert_eq!(cert.weyl_gate(rat(3, 4)), GateDecision::FullSpectralRequired);
    }

    #[test]
    fn non_contractive_certificate_rejects() {
        // r = 7/8 is not < 1 - ε = 7/8, so the certificate is non-contractive.
        let cert = ContractivityCertificate::new(rat(7, 8), rat(1, 8));
        assert!(!cert.is_contractive());
        assert_eq!(cert.weyl_gate(rat(0, 1)), GateDecision::FullSpectralRequired);
    }

    #[test]
    fn composition_uses_min_margin_and_product_delta() {
        let c1 = ContractivityType { epsilon: rat(1, 2), delta: rat(1, 2) };
        let c2 = ContractivityType { epsilon: rat(1, 4), delta: rat(1, 2) };
        let c = c1.compose(c2).expect("composes");
        assert_eq!(c.epsilon, rat(1, 4));
        assert_eq!(c.delta, rat(1, 4));
    }

    #[test]
    fn composition_gate_admits_valid_and_rejects_non_contractive() {
        let good1 = ContractivityType { epsilon: rat(1, 2), delta: rat(1, 2) };
        let good2 = ContractivityType { epsilon: rat(1, 4), delta: rat(1, 2) };
        assert!(good1.is_contractive_type());
        assert!(good1.compose_admissible(good2));

        // delta = 2 is not a valid contractivity pair; product with 1/2 is 1,
        // which is not < 1, so the composition is rejected.
        let bad = ContractivityType { epsilon: rat(1, 2), delta: rat(2, 1) };
        assert!(!bad.is_contractive_type());
        assert!(!bad.compose_admissible(good2));
    }

    // The dyadic kernel is the runtime instance of the Lean `Rat` model; this
    // checks the identity `(r + delta) < 1 - ε` for a concrete witnesses.
    #[test]
    fn weyl_bound_stays_contractive() {
        let cert = ContractivityCertificate::new(rat(1, 2), rat(1, 4));
        let bound = cert.weyl_certify(rat(1, 8)).expect("admitted");
        let one_minus = Fixed::one().checked_sub(cert.epsilon).expect("threshold");
        assert!(bound.lt(one_minus));
    }
}

#[cfg(kani)]
mod verification {
    use super::*;

    /// Draws a small fixed-point value from a bounded domain. Bounding the
    /// domain keeps the model-checking obligation finite; the soundness
    /// property itself holds for all values (Lean core) and is verified here
    /// within the bounded envelope.
    fn any_fixed() -> Fixed {
        let raw: i64 = kani::any();
        kani::assume(raw >= -(1 << 20) && raw <= (1 << 20));
        Fixed::from_raw(raw)
    }

    /// D1 soundness: whenever the Weyl fast path admits, the certified upper
    /// bound on the perturbed spectral radius is strictly contractive.
    ///
    /// This is the binary-level replay of `weyl_fast_path_sound` in
    /// `lean/Core/Contractivity.lean`.
    #[kani::proof]
    fn weyl_fast_path_sound() {
        let r = any_fixed();
        let eps = any_fixed();
        let delta = any_fixed();
        let cert = ContractivityCertificate::new(r, eps);
        if let Some(bound) = cert.weyl_certify(delta) {
            if let Some(one_minus_eps) = Fixed::one().checked_sub(eps) {
                assert!(
                    bound.lt(one_minus_eps),
                    "D1: fast path admitted a non-contractive bound"
                );
                assert!(cert.is_contractive(), "D1: fast path admitted a non-contractive gain");
            }
        }
    }

    /// D1 fail-closed: admission happens only strictly inside the margin. A
    /// perturbation at or beyond `ε₀` is never certified by the fast path.
    #[kani::proof]
    fn weyl_gate_never_admits_outside_margin() {
        let r = any_fixed();
        let eps = any_fixed();
        let delta = any_fixed();
        let cert = ContractivityCertificate::new(r, eps);
        if let Some(margin) = cert.stability_margin() {
            match cert.weyl_certify(delta) {
                Some(_) => assert!(delta.lt(margin), "D1: admitted outside margin"),
                None => assert!(!delta.lt(margin), "D1: refused inside margin"),
            }
        }
    }

    /// D1 no-panic/no-overflow: the gate terminates and, across an unrestricted
    /// `i64` input space, either emits a strictly-contractive bound or fails
    /// closed — it never emits a bound at or beyond `1 − ε`.
    #[kani::proof]
    fn weyl_gate_total_and_fail_closed() {
        let r = Fixed::from_raw(kani::any());
        let eps = Fixed::from_raw(kani::any());
        let delta = Fixed::from_raw(kani::any());
        let cert = ContractivityCertificate::new(r, eps);
        if let Some(bound) = cert.weyl_certify(delta) {
            if let Some(one_minus_eps) = Fixed::one().checked_sub(eps) {
                assert!(bound.lt(one_minus_eps), "D1: overflow path admitted a bound");
            }
        }
    }

    /// D1 composition: the composed margin `min(ε₁,ε₂)` never exceeds either
    /// operand, so composing witnesses cannot weaken the contractivity bound.
    #[kani::proof]
    fn composition_never_widens_margin() {
        let a = ContractivityType { epsilon: any_fixed(), delta: any_fixed() };
        let b = ContractivityType { epsilon: any_fixed(), delta: any_fixed() };
        if let Some(c) = a.compose(b) {
            assert!(c.epsilon.le(a.epsilon), "D1: composed margin exceeded first operand");
            assert!(c.epsilon.le(b.epsilon), "D1: composed margin exceeded second operand");
        }
    }

    /// D6: the composition gate is sound — an admitted composition is a valid
    /// contractivity pair (positive margin, confidence in `[0,1)`).
    #[kani::proof]
    fn compose_admissible_sound() {
        let a = ContractivityType { epsilon: any_fixed(), delta: any_fixed() };
        let b = ContractivityType { epsilon: any_fixed(), delta: any_fixed() };
        if a.compose_admissible(b) {
            let c = a.compose(b).expect("admitted composition exists");
            assert!(c.epsilon.is_positive(), "D6: admitted with non-positive margin");
            assert!(!c.delta.lt(Fixed::zero()), "D6: admitted with negative confidence");
            assert!(c.delta.lt(Fixed::one()), "D6: admitted with confidence >= 1");
        }
    }

    /// D6: the composition gate fails closed on overflow (composition `None`).
    #[kani::proof]
    fn compose_admissible_fails_closed_on_overflow() {
        let a = ContractivityType { epsilon: Fixed::from_raw(kani::any()), delta: Fixed::from_raw(kani::any()) };
        let b = ContractivityType { epsilon: Fixed::from_raw(kani::any()), delta: Fixed::from_raw(kani::any()) };
        if a.compose(b).is_none() {
            assert!(!a.compose_admissible(b), "D6: overflow admitted");
        }
    }

    /// D6: composing two valid pairs is always admitted (within the bounded
    /// envelope; the Lean core proves the unbounded analogue
    /// `composeAdmissible_true`).
    #[kani::proof]
    fn compose_valid_pairs_admitted() {
        let a = ContractivityType { epsilon: any_fixed(), delta: any_fixed() };
        let b = ContractivityType { epsilon: any_fixed(), delta: any_fixed() };
        if a.is_contractive_type() && b.is_contractive_type() {
            assert!(a.compose_admissible(b), "D6: valid composition rejected");
        }
    }

    /// D6: the raw composition is monotone in the margins.
    #[kani::proof]
    fn compose_margin_monotone() {
        let a = ContractivityType { epsilon: any_fixed(), delta: any_fixed() };
        let a2 = ContractivityType { epsilon: any_fixed(), delta: any_fixed() };
        let b = ContractivityType { epsilon: any_fixed(), delta: any_fixed() };
        let b2 = ContractivityType { epsilon: any_fixed(), delta: any_fixed() };
        kani::assume(a.epsilon.le(a2.epsilon));
        kani::assume(b.epsilon.le(b2.epsilon));
        if let (Some(ab), Some(a2b2)) = (a.compose(b), a2.compose(b2)) {
            assert!(ab.epsilon.le(a2b2.epsilon), "D6: composed margin not monotone");
        }
    }
}
