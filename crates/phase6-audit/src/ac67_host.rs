//! AC6.8 — host class declaration.
//!
//! Reproducibility is per-host under current attestation coverage. Every
//! evidence item must name the same host class as the claim; a host-local
//! fixed point with an undeclared or mixed host class is an overclaim.

use crate::package::{EvidenceItem, Finding, PackageBody};

pub fn check_host_class(body: &PackageBody) -> Vec<Finding> {
    let mut findings = Vec::new();
    let host = &body.claim.host_class;
    if host.trim().is_empty() {
        findings.push(Finding::new(
            "AC6.8",
            crate::checks::HOST_CLASS_UNDECLARED,
            "the fixed point's validity domain is not declared",
        ));
        return findings;
    }

    let items: [(&str, &EvidenceItem<crate::package::ManifestVerdict>); 1] =
        [("manifest", &body.manifest)];
    for (name, item) in items {
        check_item(name, item, host, &mut findings);
    }
    check_item("thompson", &body.thompson, host, &mut findings);
    check_item("outside_scope", &body.outside_scope, host, &mut findings);
    check_item("iterations", &body.iterations, host, &mut findings);
    check_item("cross_tool", &body.cross_tool, host, &mut findings);

    findings
}

fn check_item<T>(
    name: &str,
    item: &EvidenceItem<T>,
    host: &str,
    findings: &mut Vec<Finding>,
) {
    if item.status == crate::package::EvidenceStatus::Absent {
        return;
    }
    if item.provenance.host_class != host {
        findings.push(Finding::new(
            "AC6.8",
            crate::checks::EVIDENCE_HOST_MISMATCH,
            format!("{} was produced under a different host class than the claim", name),
        ));
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::package::Phase6Package;

    #[test]
    fn consistent_host_class_passes() {
        let package = Phase6Package::seal(crate::tests_support::valid_body());
        assert!(check_host_class(&package.body).is_empty());
    }

    #[test]
    fn mixed_host_class_is_refused() {
        let mut body = crate::tests_support::valid_body();
        body.thompson.provenance.host_class = "host-class-other".to_string();
        let findings = check_host_class(&body);
        assert!(findings
            .iter()
            .any(|f| f.code == crate::checks::EVIDENCE_HOST_MISMATCH));
    }
}
