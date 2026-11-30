//! Kani harnesses for the Phase 6 audit judge (ADR-TH-0003, AC0.2).
//!
//! These harnesses check the finite projection and the total verdict-code
//! mapping. They do not assert that the projection was the right property to
//! prove; that remains a review responsibility under ADR-TH-0010.

use crate::abstraction::{kind_from_code, verdict_from_digits};
use crate::verdict::VerdictKind;

fn all_ternary(digits: &[u32; 22]) -> bool {
    digits.iter().all(|digit| *digit <= 2)
}

fn witnessed_digits() -> [u32; 22] {
    // status[0..5], stable, clean, cross, cone, drift, byte_claim, byte_diff,
    // ddc, ddc_witnessed, non_injection_claim, budget, termination, phase5,
    // host, witnessed_claim, readable, malformed.
    [
        2, 2, 2, 2, 2, 1, 1, 1, 0, 0, 0, 0, 1, 1, 0, 0, 1, 1, 1, 1, 1, 0,
    ]
}

#[kani::proof]
fn phase6_selector_never_panics_for_ternary_input() {
    let digits: [u32; 22] = kani::any();
    kani::assume(all_ternary(&digits));
    let code = verdict_from_digits(&digits);
    assert!(code <= 6);
}

#[kani::proof]
fn phase6_selector_is_total_for_arbitrary_words() {
    // The selector has a defined fallback for out-of-alphabet words. This
    // checks that it cannot panic even when a caller supplies junk.
    let digits: [u32; 22] = kani::any();
    let code = verdict_from_digits(&digits);
    assert!(code <= 6);
}

#[kani::proof]
fn phase6_verdict_codes_are_exhaustive_and_distinct() {
    for code in 0..7u32 {
        let kind = kind_from_code(code);
        assert_eq!(kind.as_code(), code);
    }
}

#[kani::proof]
fn phase6_no_eighth_verdict_constructor() {
    let code = kind_from_code(7).as_code();
    assert_eq!(code, 6); // unknown codes collapse to Absent, never a new kind
    let unreadable = VerdictKind::Unreadable.as_code();
    let claimed = VerdictKind::Claimed.as_code();
    assert!(unreadable < claimed);
}

#[kani::proof]
fn phase6_witnessed_dominates_claimed() {
    let witnessed = verdict_from_digits(&witnessed_digits());
    let mut claimed_digits = witnessed_digits();
    claimed_digits[12] = 0;
    claimed_digits[13] = 0;
    claimed_digits[14] = 0;
    let claimed = verdict_from_digits(&claimed_digits);
    assert_eq!(witnessed, 4);
    assert_eq!(claimed, 3);
}

#[kani::proof]
fn phase6_unreadable_dominates_malformed() {
    let mut digits = witnessed_digits();
    digits[20] = 0;
    digits[21] = 1;
    assert_eq!(verdict_from_digits(&digits), 0);
}

#[kani::proof]
fn phase6_malformed_dominates_absent() {
    let mut digits = witnessed_digits();
    digits[0] = 0;
    digits[21] = 1;
    assert_eq!(verdict_from_digits(&digits), 5);
}

#[kani::proof]
fn phase6_absent_dominates_failed() {
    let mut digits = witnessed_digits();
    digits[0] = 0;
    digits[8] = 1;
    assert_eq!(verdict_from_digits(&digits), 6);
}

#[kani::proof]
fn phase6_failed_dominates_declared_non_convergence() {
    let mut digits = witnessed_digits();
    digits[5] = 0;
    digits[8] = 1;
    assert_eq!(verdict_from_digits(&digits), 1);
}

// Seven explicit constructor harnesses. The loop above checks totality; these
// name each verdict kind so a removed constructor is a visible Kani failure.
#[kani::proof]
fn phase6_constructor_0_unreadable() {
    assert_eq!(kind_from_code(0), VerdictKind::Unreadable);
    assert_eq!(VerdictKind::Unreadable.as_code(), 0);
}

#[kani::proof]
fn phase6_constructor_1_failed() {
    assert_eq!(kind_from_code(1), VerdictKind::Failed);
    assert_eq!(VerdictKind::Failed.as_code(), 1);
}

#[kani::proof]
fn phase6_constructor_2_declared_non_convergence() {
    assert_eq!(kind_from_code(2), VerdictKind::DeclaredNonConvergence);
    assert_eq!(VerdictKind::DeclaredNonConvergence.as_code(), 2);
}

#[kani::proof]
fn phase6_constructor_3_claimed() {
    assert_eq!(kind_from_code(3), VerdictKind::Claimed);
    assert_eq!(VerdictKind::Claimed.as_code(), 3);
}

#[kani::proof]
fn phase6_constructor_4_witnessed() {
    assert_eq!(kind_from_code(4), VerdictKind::Witnessed);
    assert_eq!(VerdictKind::Witnessed.as_code(), 4);
}

#[kani::proof]
fn phase6_constructor_5_malformed() {
    assert_eq!(kind_from_code(5), VerdictKind::Malformed);
    assert_eq!(VerdictKind::Malformed.as_code(), 5);
}

#[kani::proof]
fn phase6_constructor_6_absent() {
    assert_eq!(kind_from_code(6), VerdictKind::Absent);
    assert_eq!(VerdictKind::Absent.as_code(), 6);
}
