//! T1 acceptance: the attribute records a claim; unattributed fns are untouched.

use pirtm_attr::contractive;

/// L3.1: attributed function still compiles and returns its value.
#[contractive(matrix = "xSpec")]
fn contractive_fn(a: f64, b: f64) -> f64 {
    a * 0.5 + b * 0.5
}

/// L3.3: unattributed function compiles normally — pass-through, not opt-out.
fn plain_fn(a: f64) -> f64 {
    a * 2.0
}

#[test]
fn attributed_fn_works() {
    assert!((contractive_fn(1.0, 3.0) - 2.0).abs() < 1e-12);
}

#[test]
fn unattributed_fn_works() {
    assert!((plain_fn(3.0) - 6.0).abs() < 1e-12);
}

#[test]
fn claim_const_is_emitted() {
    // The backend reads this const; it must carry the operator name.
    assert_eq!(__PIRTM_CONTRACTIVE_contractive_fn.0, "xSpec");
    assert_eq!(__PIRTM_CONTRACTIVE_contractive_fn.1, "contractive_fn");
}
