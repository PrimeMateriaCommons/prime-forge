//! AC6.0 — fixed-point definition and scope.
//!
//! A second party must be able to tell exactly what claim is made and what
//! would falsify it. This check is structural: it refuses a package whose
//! declaration is missing, internally inconsistent, or built on an unaudited
//! generator (premature Phase 6).

use crate::package::{pin_set_digest, Finding, PackageBody};

pub fn check_scope(body: &PackageBody) -> Vec<Finding> {
    let mut findings = Vec::new();
    let scope = &body.scope;
    let claim = &body.claim;

    if scope.declared_host_class.trim().is_empty() {
        findings.push(Finding::new(
            "AC6.0",
            crate::checks::SCOPE_HOST_UNDECLARED,
            "no host class is declared under which the fixed point is observed",
        ));
    }
    if claim.host_class != scope.declared_host_class {
        findings.push(Finding::new(
            "AC6.0",
            crate::checks::SCOPE_HOST_MISMATCH,
            "the deliverable host class differs from the declared scope host class",
        ));
    }

    if scope.manifest_version.trim().is_empty() {
        findings.push(Finding::new(
            "AC6.0",
            crate::checks::MANIFEST_VERSION_UNDECLARED,
            "no frozen manifest version is declared",
        ));
    }
    if let Some(manifest) = body.manifest.value.as_ref() {
        if manifest.manifest_version != scope.manifest_version {
            findings.push(Finding::new(
                "AC6.0",
                crate::checks::MANIFEST_VERSION_MISMATCH,
                "the audited manifest version differs from the declared manifest version",
            ));
        }
    }

    if scope.convergence_budget == 0 {
        findings.push(Finding::new(
            "AC6.0",
            crate::checks::BUDGET_UNDECLARED,
            "no convergence budget was declared before iteration began",
        ));
    }
    if body.anchors.pin_set.is_empty() {
        findings.push(Finding::new(
            "AC6.0",
            crate::checks::PINS_UNDECLARED,
            "the pin set is empty; a fixed point without pins has no validity domain",
        ));
    }
    for pin in &body.anchors.pin_set {
        if !crate::package::is_git_sha(&pin.commit_sha) {
            findings.push(Finding::new(
                "AC6.0",
                crate::checks::PIN_NOT_GIT_SHA,
                format!(
                    "pin '{}' is '{}', not a 40-character git SHA",
                    pin.name, pin.commit_sha
                ),
            ));
        }
    }
    let mut names = std::collections::BTreeSet::new();
    for pin in &body.anchors.pin_set {
        if !names.insert(pin.name.as_str()) {
            findings.push(Finding::new(
                "AC6.0",
                crate::checks::PIN_DUPLICATE,
                format!("pin '{}' is declared more than once", pin.name),
            ));
        }
    }
    if claim.pin_set_digest != pin_set_digest(&body.anchors.pin_set) {
        findings.push(Finding::new(
            "AC6.0",
            crate::checks::PIN_SET_DIGEST_MISMATCH,
            "the claimed pin set is not the pin set sealed into the package",
        ));
    }

    if !scope.phase5_externally_closed {
        findings.push(Finding::new(
            "AC6.0",
            crate::checks::PREMATURE_PHASE6,
            "Phase 5 is not externally closed; the fixed point is built on an unaudited generator",
        ));
    }

    findings
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::package::Phase6Package;

    #[test]
    fn a_valid_scope_has_no_findings() {
        let package = Phase6Package::seal(crate::tests_support::valid_body());
        assert!(check_scope(&package.body).is_empty());
    }

    #[test]
    fn version_string_pin_is_refused() {
        let mut body = crate::tests_support::valid_body();
        body.anchors.pin_set[0].commit_sha = "v2.0".to_string();
        body.claim.pin_set_digest = pin_set_digest(&body.anchors.pin_set);
        let findings = check_scope(&body);
        assert!(findings.iter().any(|f| f.code == crate::checks::PIN_NOT_GIT_SHA));
    }

    #[test]
    fn premature_phase6_is_refused() {
        let mut body = crate::tests_support::valid_body();
        body.scope.phase5_externally_closed = false;
        let findings = check_scope(&body);
        assert!(findings.iter().any(|f| f.code == crate::checks::PREMATURE_PHASE6));
    }
}
