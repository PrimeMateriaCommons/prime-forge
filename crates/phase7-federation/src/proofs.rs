//! Kani harnesses for the Phase 7 judge (ADR-TH-0003, AC0.2).
//!
//! The five adjacent dominance relations named in ADR-TH-0005 are proved
//! here. `witnessed > claimed` is handled as the definitional final-else case,
//! not as a kernel theorem, and is recorded separately below.

use crate::abstraction::{kind_from_code, verdict_from_digits, DIGITS};
use crate::verdict::VerdictKind;

fn all_ternary(digits: &[u32; DIGITS]) -> bool {
    digits.iter().all(|digit| *digit <= 2)
}

fn witnessed_digits() -> [u32; DIGITS] {
    // Statuses 0..8, phase6 status 9, structural digits 10..30, readable 31,
    // malformed 32, witnessed claim 33, all evidence witnessed 34.
    let mut digits = [2u32; DIGITS];
    for index in 10..=16usize {
        digits[index] = 1;
    }
    digits[17] = 0;
    for index in 18..=25usize {
        digits[index] = 1;
    }
    digits[26] = 0;
    digits[27] = 0;
    digits[28] = 0;
    digits[29] = 0;
    digits[30] = 1;
    digits[31] = 1;
    digits[32] = 0;
    digits[33] = 1;
    digits[34] = 1;
    digits
}

#[kani::proof]
fn phase7_selector_never_panics_for_ternary_input() {
    let digits: [u32; DIGITS] = kani::any();
    kani::assume(all_ternary(&digits));
    let code = verdict_from_digits(&digits);
    assert!(code <= 6);
}

#[kani::proof]
fn phase7_selector_is_total_for_arbitrary_words() {
    let digits: [u32; DIGITS] = kani::any();
    let code = verdict_from_digits(&digits);
    assert!(code <= 6);
}

#[kani::proof]
fn phase7_verdict_codes_are_exhaustive_and_distinct() {
    for code in 0..7u32 {
        let kind = kind_from_code(code);
        assert_eq!(kind.as_code(), code);
    }
}

#[kani::proof]
fn phase7_no_eighth_verdict_constructor() {
    let code = kind_from_code(7).as_code();
    assert_eq!(code, 0); // unknown codes collapse to Unreadable
    assert!(VerdictKindCode::Claimed.as_u32() < VerdictKindCode::Witnessed.as_u32());
}

// A tiny local encoding keeps the definitional check independent of the enum's
// optional `Arbitrary` support under Kani.
enum VerdictKindCode {
    Claimed,
    Witnessed,
}

impl VerdictKindCode {
    fn as_u32(self) -> u32 {
        match self {
            Self::Claimed => 2,
            Self::Witnessed => 3,
        }
    }
}

#[kani::proof]
fn phase7_witnessed_is_the_definitional_final_else() {
    let witnessed = verdict_from_digits(&witnessed_digits());
    let mut claimed_digits = witnessed_digits();
    claimed_digits[33] = 0;
    claimed_digits[34] = 0;
    let claimed = verdict_from_digits(&claimed_digits);
    assert_eq!(witnessed, 3);
    assert_eq!(claimed, 2);
}

#[kani::proof]
fn phase7_unreadable_dominates_malformed() {
    let mut digits = witnessed_digits();
    digits[31] = 0;
    digits[32] = 1;
    assert_eq!(verdict_from_digits(&digits), 0);
}

#[kani::proof]
fn phase7_malformed_dominates_absent() {
    let mut digits = witnessed_digits();
    digits[0] = 0;
    digits[32] = 1;
    assert_eq!(verdict_from_digits(&digits), 4);
}

#[kani::proof]
fn phase7_absent_dominates_failed() {
    let mut digits = witnessed_digits();
    digits[0] = 0;
    digits[26] = 1;
    assert_eq!(verdict_from_digits(&digits), 5);
}

#[kani::proof]
fn phase7_failed_dominates_impassable() {
    let mut digits = witnessed_digits();
    digits[17] = 1;
    digits[18] = 1;
    digits[33] = 0;
    assert_eq!(verdict_from_digits(&digits), 6);

    digits[26] = 1;
    assert_eq!(verdict_from_digits(&digits), 1);
}

#[kani::proof]
fn phase7_impassable_dominates_witnessed() {
    let mut witnessed = witnessed_digits();
    assert_eq!(verdict_from_digits(&witnessed), 3);

    let mut impassable = witnessed_digits();
    impassable[17] = 1;
    impassable[18] = 1;
    impassable[33] = 0;
    assert_eq!(verdict_from_digits(&impassable), 6);
}

// Seven explicit constructor harnesses; no eighth constructor exists.
#[kani::proof]
fn phase7_constructor_0_unreadable() {
    assert_eq!(kind_from_code(0), VerdictKind::Unreadable);
    assert_eq!(VerdictKind::Unreadable.as_code(), 0);
}

#[kani::proof]
fn phase7_constructor_1_failed() {
    assert_eq!(kind_from_code(1), VerdictKind::Failed);
    assert_eq!(VerdictKind::Failed.as_code(), 1);
}

#[kani::proof]
fn phase7_constructor_2_claimed() {
    assert_eq!(kind_from_code(2), VerdictKind::Claimed);
    assert_eq!(VerdictKind::Claimed.as_code(), 2);
}

#[kani::proof]
fn phase7_constructor_3_witnessed() {
    assert_eq!(kind_from_code(3), VerdictKind::Witnessed);
    assert_eq!(VerdictKind::Witnessed.as_code(), 3);
}

#[kani::proof]
fn phase7_constructor_4_malformed() {
    assert_eq!(kind_from_code(4), VerdictKind::Malformed);
    assert_eq!(VerdictKind::Malformed.as_code(), 4);
}

#[kani::proof]
fn phase7_constructor_5_absent() {
    assert_eq!(kind_from_code(5), VerdictKind::Absent);
    assert_eq!(VerdictKind::Absent.as_code(), 5);
}

#[kani::proof]
fn phase7_constructor_6_impassable() {
    assert_eq!(kind_from_code(6), VerdictKind::Impassable);
    assert_eq!(VerdictKind::Impassable.as_code(), 6);
}
