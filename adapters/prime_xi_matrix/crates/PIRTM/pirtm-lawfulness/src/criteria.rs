//! # SL1 — Six Static Structural Lawfulness Criteria (ADR-0175)
//!
//! Enforces the fail-closed conjunction of all six structural criteria
//! required for lawful hardware-substrate execution.

#![forbid(unsafe_code)]

/// The Six Static Structural Lawfulness Criteria for a hardware atomic family $\mathcal{H}_{\mathrm{hw}}$.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Default)]
pub struct StaticLawfulnessCriteria {
    pub atomicity: bool,
    pub orthogonality: bool,
    pub lossless_recomposition: bool,
    pub certified_bridge: bool,
    pub residual_boundedness: bool,
    pub audit_registration: bool,
}

impl StaticLawfulnessCriteria {
    /// Strict fail-closed conjunction: true iff all six criteria are satisfied.
    pub fn is_lawful(&self) -> bool {
        self.atomicity
            && self.orthogonality
            && self.lossless_recomposition
            && self.certified_bridge
            && self.residual_boundedness
            && self.audit_registration
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn static_criteria_requires_all_six() {
        let mut c = StaticLawfulnessCriteria {
            atomicity: true,
            orthogonality: true,
            lossless_recomposition: true,
            certified_bridge: true,
            residual_boundedness: true,
            audit_registration: true,
        };
        assert!(c.is_lawful());

        c.residual_boundedness = false;
        assert!(!c.is_lawful());
    }
}
