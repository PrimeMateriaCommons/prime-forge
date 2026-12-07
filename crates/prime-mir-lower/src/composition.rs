//! L3+L2 composition (ADR-0003, T3 / L3.6).
//!
//! The two surfaces are independent: contractivity is a property of the
//! lowered operator, the cone is a property of the cited theorems. L3.6 is the
//! case where they disagree — the operator is contractive but its cone exceeds
//! the admitted cone. That function must be **refused**.
//!
//! The rule is a conjunction: a function is admitted only when the contractivity
//! verdict is `contractive` AND the cone does not overflow. Either failure
//! refuses; neither alone is sufficient.

use crate::section::ContractivitySection;
use num_rational::BigRational;
use serde::{Deserialize, Serialize};
use std::collections::BTreeSet;

/// Why a function was refused at the L3+L2 boundary.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub enum CompositionRefusal {
    /// The operator is not contractive (`‖G‖₁ >= 1`).
    NotContractive { norm_1: String },
    /// The cited cone exceeds the admitted cone.
    ConeOverflow { overflow: Vec<String> },
}

/// The composed verdict for one function.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct CompositionVerdict {
    pub function: String,
    pub admitted: bool,
    pub contractive: bool,
    pub cone_overflow: Vec<String>,
    pub refusal: Option<CompositionRefusal>,
}

/// Compose the two surfaces.
///
/// `section` carries the L3 contractivity verdict; `cited` is the union of the
/// cones of the function's cited theorems; `admitted` is the crate's declared
/// cone. Empty `admitted` means the crate declares nothing, so any citation
/// overflows.
pub fn compose(
    function: &str,
    section: &ContractivitySection,
    cited: &BTreeSet<String>,
    admitted: &BTreeSet<String>,
) -> CompositionVerdict {
    let contractive = section.gate_verdict.contractive;
    let overflow: Vec<String> = cited.difference(admitted).cloned().collect();

    let refusal = if !contractive {
        Some(CompositionRefusal::NotContractive { norm_1: section.gate_verdict.norm_1.clone() })
    } else if !overflow.is_empty() {
        Some(CompositionRefusal::ConeOverflow { overflow: overflow.clone() })
    } else {
        None
    };

    CompositionVerdict {
        function: function.into(),
        admitted: refusal.is_none(),
        contractive,
        cone_overflow: overflow,
        refusal,
    }
}

/// Whether an L1 norm is contractive. Exact rational, strict `<` (L3.2).
pub fn is_contractive(norm_1: &BigRational) -> bool {
    *norm_1 < BigRational::from_integer(1.into())
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::section::build;
    use num_rational::BigRational;
    use std::collections::BTreeSet;

    fn set(items: &[&str]) -> BTreeSet<String> {
        items.iter().map(|s| s.to_string()).collect()
    }

    fn section(n: i64, d: i64) -> ContractivitySection {
        build("demo", "0.1.0", "nightly-2026-09-17", "G", &BigRational::new(n.into(), d.into()), "0.9.1")
    }

    // The L3.6 case: contractive but the cone overflows -> refused.
    #[test]
    fn contractive_but_overflowing_cone_is_refused() {
        let v = compose("f", &section(1, 2), &set(&["Classical.choice"]), &set(&["propext"]));
        assert!(!v.admitted);
        assert!(v.contractive);
        assert_eq!(v.cone_overflow, vec!["Classical.choice"]);
        assert_eq!(
            v.refusal,
            Some(CompositionRefusal::ConeOverflow {
                overflow: vec!["Classical.choice".into()]
            })
        );
    }

    #[test]
    fn contractive_and_within_cone_is_admitted() {
        let v = compose("f", &section(1, 2), &set(&["propext"]), &set(&["propext"]));
        assert!(v.admitted);
        assert!(v.refusal.is_none());
    }

    #[test]
    fn non_contractive_is_refused_even_with_clean_cone() {
        let v = compose("f", &section(2, 1), &set(&[]), &set(&["propext"]));
        assert!(!v.admitted);
        assert!(!v.contractive);
        assert_eq!(v.refusal, Some(CompositionRefusal::NotContractive { norm_1: "2".into() }));
    }

    // Contractivity is checked first: a non-contractive function is refused for
    // that reason even if its cone also overflows.
    #[test]
    fn non_contractive_takes_precedence() {
        let v = compose("f", &section(1, 1), &set(&["sorryAx"]), &set(&[]));
        assert!(matches!(v.refusal, Some(CompositionRefusal::NotContractive { .. })));
    }

    // An empty admitted cone means nothing is admitted.
    #[test]
    fn empty_admitted_cone_overflows_on_any_citation() {
        let v = compose("f", &section(1, 2), &set(&["propext"]), &set(&[]));
        assert!(!v.admitted);
        assert_eq!(v.cone_overflow, vec!["propext"]);
    }

    #[test]
    fn no_citations_never_overflows() {
        let v = compose("f", &section(1, 2), &set(&[]), &set(&[]));
        assert!(v.admitted);
    }

    #[test]
    fn contractivity_is_strict() {
        assert!(is_contractive(&BigRational::new(1.into(), 2.into())));
        assert!(!is_contractive(&BigRational::from_integer(1.into())));
    }
}