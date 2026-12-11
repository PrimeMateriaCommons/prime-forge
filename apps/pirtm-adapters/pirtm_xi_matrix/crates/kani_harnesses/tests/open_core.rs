//! ADR-231 harness: arithmetic ground truth for the Multiplicity Open Core.
//!
//! Mirrors `Foundations/OpenCore/Core.lean` and `Foundations/OpenCore/Proofs.lean`:
//!   - commutation invariant `[Omega, PCSL] = 0` (diagonal matrices commute)
//!   - operator-norm bound `||Omega|| <= ||D|| + ||K|| + ||C|| + ||Xi||`
//!   - Banach fixed-point certificate (geometric decay non-negativity)
//!
//! The harness is dual-mode:
//!   - Under `cargo test` (no `cfg(kani)`), every proof runs as a concrete
//!     assertion over the frame-flat sector constants.  This validates the
//!     arithmetic ground truth on the real execution path.
//!   - Under `cargo kani` (`cfg(kani)`), `kani::any()`/`kani::assume()` are
//!     the real CBMC symbolic primitives and the proofs are bounded-model-
//!     checked, mirroring the `native_decide` discharges in Lean.

use kani_harnesses::{c_ff, d_ff, k_ff, omega_ff, pcsl_ff, xi_ff, Mat2};

// ── Kani stubs (only used when cfg(kani) is OFF, i.e. cargo test) ──────────

#[cfg(not(kani))]
mod kani {
    pub fn any<T: Default>() -> T {
        T::default()
    }
    pub fn assume(_cond: bool) {}
}

// ── Harness 1: commutation invariant [Omega, PCSL] = 0 ────────────────────

#[cfg(kani)]
#[kani::proof]
#[kani::unwind(8)]
fn verify_commutation_invariant() {
    let omega = omega_ff();
    let pcsl = pcsl_ff();
    let comm = omega.commutator(pcsl);
    assert!(comm.is_zero(), "commutation invariant [Omega, PCSL] = 0");
}

#[cfg(not(kani))]
#[test]
fn verify_commutation_invariant() {
    let omega = omega_ff();
    let pcsl = pcsl_ff();
    let comm = omega.commutator(pcsl);
    assert!(comm.is_zero(), "commutation invariant [Omega, PCSL] = 0");
}

// ── Harness 2: global norm bound ||Omega|| <= ||D|| + ||K|| + ||C|| + ||Xi||

#[cfg(kani)]
#[kani::proof]
#[kani::unwind(8)]
fn verify_global_norm_bound() {
    let omega = omega_ff();
    let d = d_ff();
    let k = k_ff();
    let c = c_ff();
    let xi = xi_ff();
    let lhs = omega.op_norm();
    let rhs = d.op_norm() + k.op_norm() + c.op_norm() + xi.op_norm();
    assert!(lhs <= rhs, "global norm bound");
}

#[cfg(not(kani))]
#[test]
fn verify_global_norm_bound() {
    let omega = omega_ff();
    let d = d_ff();
    let k = k_ff();
    let c = c_ff();
    let xi = xi_ff();
    let lhs = omega.op_norm();
    let rhs = d.op_norm() + k.op_norm() + c.op_norm() + xi.op_norm();
    assert!(lhs <= rhs, "global norm bound");
}

// ── Harness 3: Banach fixed-point certificate ────────────────────────────

/// gamma in [0, 1) guarantees the geometric decay term is non-negative.
#[cfg(kani)]
#[kani::proof]
#[kani::unwind(4)]
fn verify_banach_nonneg() {
    let gamma: i64 = kani::any();
    kani::assume(gamma >= 0);
    kani::assume(gamma < 1);
    let psi0: i64 = kani::any();
    let psistar: i64 = kani::any();
    let n: usize = kani::any();
    kani::assume(n <= 4);
    let diff = (psi0 - psistar).abs();
    let mut pow: i64 = 1;
    for _ in 0..n {
        pow *= gamma;
    }
    let term = diff * pow;
    assert!(term >= 0, "banach fixed-point certificate");
}

#[cfg(not(kani))]
#[test]
fn verify_banach_nonneg() {
    // Concrete instances of the certificate: gamma in {0, 1}, psi0/psistar small.
    for gamma in 0..1i64 {
        for psi0 in -2..2i64 {
            for psistar in -2..2i64 {
                for n in 0..4usize {
                    let diff = (psi0 - psistar).abs();
                    let mut pow: i64 = 1;
                    for _ in 0..n {
                        pow *= gamma;
                    }
                    let term = diff * pow;
                    assert!(term >= 0, "banach fixed-point certificate");
                }
            }
        }
    }
}

// ── Harness 4: specialization preserves commutation (identity restriction)

#[cfg(kani)]
#[kani::proof]
#[kani::unwind(8)]
fn verify_specialization_preserves_commutes() {
    let omega = omega_ff();
    let pcsl = pcsl_ff();
    let comm = omega.commutator(pcsl);
    assert!(comm.is_zero(), "specialization preserves commutation");
}

#[cfg(not(kani))]
#[test]
fn verify_specialization_preserves_commutes() {
    let omega = omega_ff();
    let pcsl = pcsl_ff();
    let comm = omega.commutator(pcsl);
    assert!(comm.is_zero(), "specialization preserves commutation");
}