//! AC6.3 — the two paths to each child tool must agree.
//!
//! LexLean v3 from PIRTM v3 must equal LexLean v3 from LexLean v2; PMC|Ξ v3
//! from PIRTM v3 must equal PMC|Ξ v3 from PMC|Ξ v2. An inconsistency is a
//! consistency failure, not a pass rescued by a PIRTM-only fixed point.

use crate::package::{Finding, PackageBody};

pub fn check_cross_tool(body: &PackageBody) -> Vec<Finding> {
    let mut findings = Vec::new();
    let Some(cross) = body.cross_tool.value.as_ref() else {
        findings.push(Finding::new(
            "AC6.3",
            crate::checks::CROSS_TOOL_ABSENT,
            "no cross-tool consistency record was supplied",
        ));
        return findings;
    };

    let hashes = [
        ("lexlean_from_pirtm", &cross.lexlean_from_pirtm_hash),
        ("lexlean_from_lexlean", &cross.lexlean_from_lexlean_hash),
        ("pmc_from_pirtm", &cross.pmc_from_pirtm_hash),
        ("pmc_from_pmc", &cross.pmc_from_pmc_hash),
    ];
    for (name, hash) in hashes {
        if !crate::package::is_sha256(hash) {
            findings.push(Finding::new(
                "AC6.3",
                crate::checks::CROSS_TOOL_HASH_INVALID,
                format!("{} is not a SHA-256 digest", name),
            ));
        }
    }

    let mismatches = [
        (
            "lexlean",
            cross.lexlean_from_pirtm_hash != cross.lexlean_from_lexlean_hash,
        ),
        (
            "pmc_psi",
            cross.pmc_from_pirtm_hash != cross.pmc_from_pmc_hash,
        ),
    ];
    for (tool, differs) in mismatches {
        if !differs {
            continue;
        }
        let justified = cross.classified_differences.iter().any(|difference| {
            difference.tool == tool && !difference.justification.trim().is_empty()
        });
        if !justified {
            findings.push(Finding::new(
                "AC6.3",
                if tool == "lexlean" {
                    crate::checks::LEXLEAN_PATH_INCONSISTENT
                } else {
                    crate::checks::PMC_PATH_INCONSISTENT
                },
                format!("the two generation paths for {} disagree without justification", tool),
            ));
        }
    }

    findings
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::package::Phase6Package;

    #[test]
    fn matching_paths_pass() {
        let package = Phase6Package::seal(crate::tests_support::valid_body());
        assert!(check_cross_tool(&package.body).is_empty());
    }

    #[test]
    fn inconsistent_lexlean_without_justification_is_refused() {
        let mut body = crate::tests_support::valid_body();
        body.cross_tool.value.as_mut().unwrap().lexlean_from_pirtm_hash =
            crate::package::digest_bytes(b"other");
        let findings = check_cross_tool(&body);
        assert!(findings
            .iter()
            .any(|f| f.code == crate::checks::LEXLEAN_PATH_INCONSISTENT));
    }

    #[test]
    fn justified_difference_is_accepted() {
        let mut body = crate::tests_support::valid_body();
        body.cross_tool.value.as_mut().unwrap().pmc_from_pirtm_hash =
            crate::package::digest_bytes(b"other");
        body.cross_tool
            .value
            .as_mut()
            .unwrap()
            .classified_differences
            .push(crate::package::ClassifiedDifference {
                tool: "pmc_psi".to_string(),
                justification: "host-normalized build path ordering, witness W-7".to_string(),
            });
        assert!(check_cross_tool(&body).is_empty());
    }
}
