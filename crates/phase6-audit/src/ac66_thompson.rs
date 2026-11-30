//! AC6.7 — the Thompson declaration.
//!
//! A fixed point is a stability result, not a trust result. Either DDC was
//! performed with an independent pipeline and recorded, or the residual is
//! declared in the exact canonical words. A missing item is the most
//! dangerous pass-looking failure and is refused here.

use crate::package::{Finding, PackageBody, RESIDUAL_TEXT, ThompsonMode};

pub fn check_thompson(body: &PackageBody) -> Vec<Finding> {
    let mut findings = Vec::new();
    let Some(declaration) = body.thompson.value.as_ref() else {
        findings.push(Finding::new(
            "AC6.7",
            crate::checks::THOMPSON_ABSENT,
            "no Thompson declaration was supplied; stability is presented as trust",
        ));
        return findings;
    };

    match declaration.mode {
        ThompsonMode::DdcEstablished => {
            let pipeline_matches = body
                .scope
                .second_pipeline
                .as_ref()
                .is_some_and(|pipeline| Some(pipeline) == declaration.pipeline_id.as_ref());
            if !pipeline_matches {
                findings.push(Finding::new(
                    "AC6.7",
                    crate::checks::DDC_PIPELINE_UNDECLARED,
                    "DDC is claimed without a named second pipeline matching the scope",
                ));
            }
            if declaration.independence_evidence.is_empty() {
                findings.push(Finding::new(
                    "AC6.7",
                    crate::checks::DDC_INDEPENDENCE_UNEVIDENCED,
                    "DDC is claimed with no pipeline-independence evidence",
                ));
            }
            for evidence in &declaration.independence_evidence {
                if !crate::package::is_sha256(&evidence.digest) {
                    findings.push(Finding::new(
                        "AC6.7",
                        crate::checks::DDC_EVIDENCE_DIGEST_INVALID,
                        format!(
                            "independence evidence '{}' has no valid digest",
                            evidence.description
                        ),
                    ));
                }
            }
            if !declaration
                .second_party_signature
                .as_ref()
                .is_some_and(|signature| crate::package::is_sha256(signature))
            {
                findings.push(Finding::new(
                    "AC6.7",
                    crate::checks::WITNESS_NO_SECOND_PARTY,
                    "DDC is claimed with no second-party signature",
                ));
            }
            if body.thompson.status != crate::package::EvidenceStatus::Witnessed
                || !body.thompson.provenance.independent
            {
                findings.push(Finding::new(
                    "AC6.7",
                    crate::checks::DDC_NOT_WITNESSED,
                    "DDC is claimed but the evidence item is not independently witnessed",
                ));
            }
            if declaration
                .residual_text
                .as_ref()
                .is_some_and(|text| !text.is_empty())
            {
                findings.push(Finding::new(
                    "AC6.7",
                    crate::checks::DDC_RESIDUAL_CONFLATION,
                    "a residual is declared while non-injection is claimed established by DDC",
                ));
            }
        }
        ThompsonMode::DeclaredResidual => {
            let declared = declaration
                .residual_text
                .as_ref()
                .is_some_and(|text| text.to_ascii_lowercase().contains(RESIDUAL_TEXT));
            if !declared {
                findings.push(Finding::new(
                    "AC6.7",
                    crate::checks::RESIDUAL_NOT_DECLARED,
                    "the canonical non-injection residual assumption is absent",
                ));
            }
            if body.claim.non_injection_claimed {
                findings.push(Finding::new(
                    "AC6.7",
                    crate::checks::NON_INJECTION_OVERCLAIMED,
                    "non-injection is claimed while only a residual is declared",
                ));
            }
            if declaration
                .second_party_signature
                .as_ref()
                .is_some_and(|signature| crate::package::is_sha256(signature))
            {
                findings.push(Finding::new(
                    "AC6.7",
                    crate::checks::RESIDUAL_WITH_DDC_SIGNATURE,
                    "a declared residual carries a DDC signature; classify the evidence mode",
                ));
            }
        }
    }

    findings
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::package::Phase6Package;

    #[test]
    fn declared_residual_passes_when_honest() {
        let package = Phase6Package::seal(crate::tests_support::valid_body());
        assert!(check_thompson(&package.body).is_empty());
    }

    #[test]
    fn missing_thompson_item_is_refused() {
        let mut body = crate::tests_support::valid_body();
        body.thompson = crate::package::EvidenceItem::absent("host-class-test");
        let findings = check_thompson(&body);
        assert!(findings
            .iter()
            .any(|f| f.code == crate::checks::THOMPSON_ABSENT));
    }

    #[test]
    fn non_injection_overclaim_is_refused() {
        let mut body = crate::tests_support::valid_body();
        body.claim.non_injection_claimed = true;
        let findings = check_thompson(&body);
        assert!(findings
            .iter()
            .any(|f| f.code == crate::checks::NON_INJECTION_OVERCLAIMED));
    }

    #[test]
    fn ddc_without_independence_is_refused() {
        let mut body = crate::tests_support::valid_body();
        body.scope.second_pipeline = Some("pipeline-q".to_string());
        let value = body.thompson.value.as_mut().unwrap();
        value.mode = ThompsonMode::DdcEstablished;
        value.pipeline_id = Some("pipeline-q".to_string());
        value.independence_evidence.clear();
        value.residual_text = None;
        value.second_party_signature = None;
        body.thompson.status = crate::package::EvidenceStatus::Claimed;
        let findings = check_thompson(&body);
        assert!(findings
            .iter()
            .any(|f| f.code == crate::checks::DDC_INDEPENDENCE_UNEVIDENCED));
        assert!(findings
            .iter()
            .any(|f| f.code == crate::checks::DDC_NOT_WITNESSED));
    }
}
