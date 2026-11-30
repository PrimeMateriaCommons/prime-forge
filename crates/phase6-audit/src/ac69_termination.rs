//! AC6.10 — termination is a verdict, not an indefinite delay.
//!
//! If the budget is exhausted without a stable triple, Phase 6 fails and
//! Phase 7 must not start. A pause must be recorded as a classification.

use crate::package::{ConvergenceClass, Finding, PackageBody};

pub fn check_termination(body: &PackageBody) -> Vec<Finding> {
    let mut findings = Vec::new();
    let termination = &body.termination;

    let actual_rounds = body
        .iterations
        .value
        .as_ref()
        .map_or(0, |rounds| rounds.len() as u32);
    if termination.iteration_count != actual_rounds {
        findings.push(Finding::new(
            "AC6.10",
            crate::checks::ITERATION_COUNT_MISMATCH,
            format!(
                "termination records {} iterations but the record has {}",
                termination.iteration_count, actual_rounds
            ),
        ));
    }
    if body.scope.convergence_budget > 0 && actual_rounds > body.scope.convergence_budget {
        findings.push(Finding::new(
            "AC6.10",
            crate::checks::BUDGET_EXHAUSTED_WITHOUT_TERMINATION,
            "iterations continued beyond the declared budget without a termination verdict",
        ));
    }
    if termination.budget_exhausted
        && termination.declared_classification == ConvergenceClass::FixedPoint
    {
        findings.push(Finding::new(
            "AC6.10",
            crate::checks::EXHAUSTED_BUDGET_FIXED_POINT_CLAIM,
            "a fixed point is claimed on a run that exhausted its budget",
        ));
    }
    if termination.declared_classification != ConvergenceClass::FixedPoint
        && !termination.termination_recorded
    {
        findings.push(Finding::new(
            "AC6.10",
            crate::checks::TERMINATION_NOT_RECORDED,
            "the run did not close but no termination verdict was recorded",
        ));
    }
    if termination.declared_classification == ConvergenceClass::NonConvergent
        && !termination.budget_exhausted
    {
        findings.push(Finding::new(
            "AC6.10",
            crate::checks::NONCONVERGENCE_WITHOUT_BUDGET,
            "non-convergence is declared before the iteration budget was exhausted",
        ));
    }

    findings
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::package::Phase6Package;

    #[test]
    fn closed_fixed_point_passes() {
        let package = Phase6Package::seal(crate::tests_support::valid_body());
        assert!(check_termination(&package.body).is_empty());
    }

    #[test]
    fn unrecorded_nonconvergence_is_refused() {
        let mut body = crate::tests_support::valid_body();
        body.termination.declared_classification = ConvergenceClass::Divergent;
        body.termination.termination_recorded = false;
        let findings = check_termination(&body);
        assert!(findings
            .iter()
            .any(|f| f.code == crate::checks::TERMINATION_NOT_RECORDED));
    }

    #[test]
    fn exhausted_budget_fixed_point_is_refused() {
        let mut body = crate::tests_support::valid_body();
        body.termination.budget_exhausted = true;
        let findings = check_termination(&body);
        assert!(findings
            .iter()
            .any(|f| f.code == crate::checks::EXHAUSTED_BUDGET_FIXED_POINT_CLAIM));
    }
}
