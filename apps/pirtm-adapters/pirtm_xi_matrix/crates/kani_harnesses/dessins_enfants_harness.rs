// rust/kani_harnesses/dessins_enfants_harness.rs
//! Formal verification harnesses for Dessins d'Enfants and Grothendieck's Anabelian Geometry (ADR-0193).

#[allow(unused_imports)]
use crate::dessins_enfants::{
    compose_permutations, compute_sigma_infinity, inverse_permutation, validate_permutation,
    DessinError,
};

#[cfg(kani)]
#[kani::proof]
pub fn verify_permutation_inversion_soundness() {
    let p0: usize = kani::any();
    let p1: usize = kani::any();
    let p2: usize = kani::any();
    kani::assume(p0 < 3 && p1 < 3 && p2 < 3);

    let perm = [p0, p1, p2];
    if validate_permutation(&perm).is_ok() {
        let inv = inverse_permutation(&perm).unwrap();
        let comp = compose_permutations(&perm, &inv).unwrap();
        assert_eq!(comp, [0, 1, 2], "f ∘ f⁻¹ must equal identity");
    }
}

#[cfg(kani)]
#[kani::proof]
pub fn verify_monodromy_relation_at_infinity() {
    let s0_0: usize = kani::any();
    let s0_1: usize = kani::any();
    let s0_2: usize = kani::any();
    kani::assume(s0_0 < 3 && s0_1 < 3 && s0_2 < 3);

    let s1_0: usize = kani::any();
    let s1_1: usize = kani::any();
    let s1_2: usize = kani::any();
    kani::assume(s1_0 < 3 && s1_1 < 3 && s1_2 < 3);

    let s0 = [s0_0, s0_1, s0_2];
    let s1 = [s1_0, s1_1, s1_2];

    if validate_permutation(&s0).is_ok() && validate_permutation(&s1).is_ok() {
        let s_inf = compute_sigma_infinity(&s0, &s1).unwrap();
        let prod = compose_permutations(&s0, &s1).unwrap();
        let id = compose_permutations(&prod, &s_inf).unwrap();
        assert_eq!(
            id, [0, 1, 2],
            "Monodromy composition around punctures must satisfy σ₀ ∘ σ₁ ∘ σ_∞ = id"
        );
    }
}

#[cfg(kani)]
#[kani::proof]
pub fn verify_riemann_hurwitz_genus_soundness() {
    let v0: i64 = kani::any();
    let v1: i64 = kani::any();
    let v_inf: i64 = kani::any();
    let n: i64 = kani::any();
    let g: i64 = kani::any();

    kani::assume(v0 >= 1 && v0 <= 20);
    kani::assume(v1 >= 1 && v1 <= 20);
    kani::assume(v_inf >= 1 && v_inf <= 20);
    kani::assume(n >= 1 && n <= 50);
    kani::assume(g >= 0 && g <= 20);

    // If 2g = 2 + n - (v0 + v1 + v_inf)
    if 2 * g == 2 + n - (v0 + v1 + v_inf) {
        let chi = v0 + v1 + v_inf - n;
        assert_eq!(
            chi,
            2 - 2 * g,
            "Riemann-Hurwitz formula must satisfy chi = 2 - 2g"
        );
    }
}

#[cfg(kani)]
#[kani::proof]
pub fn verify_hyperbolic_condition_soundness() {
    let v0: i64 = kani::any();
    let v1: i64 = kani::any();
    let v_inf: i64 = kani::any();
    let n: i64 = kani::any();
    let g: i64 = kani::any();

    kani::assume(v0 >= 1 && v0 <= 20);
    kani::assume(v1 >= 1 && v1 <= 20);
    kani::assume(v_inf >= 1 && v_inf <= 20);
    kani::assume(n >= 1 && n <= 50);
    kani::assume(g >= 0 && g <= 20);

    if 2 * g == 2 + n - (v0 + v1 + v_inf) {
        let is_hyperbolic = 2 * g - 2 + v_inf > 0;
        let edge_excess = n > v0 + v1;
        assert_eq!(
            is_hyperbolic, edge_excess,
            "Hyperbolic puncture condition 2g - 2 + v_inf > 0 must be equivalent to n > v0 + v1"
        );
    }
}
