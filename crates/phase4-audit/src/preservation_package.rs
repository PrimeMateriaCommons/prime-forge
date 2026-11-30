//! AC4.8 — Preservation package generation + handoff to Phase 5.
//!
//! Collects all Phase 4 results into a single reproducible artifact
//! and declares the handoff to Phase 5.

use serde::{Deserialize, Serialize};

use crate::component_matrix::{ComponentMatrix, LicenseDeclaration, StatusDeclaration};
use crate::trust_chain::TrustChainDeclaration;
use crate::cone_preservation::CorrespondenceMap;
use crate::diverse_compilation::DiverseCompilationResult;
use crate::expressiveness::ExpressivenessResult;
use crate::idempotence::IdempotenceResult;

/// Toolchain pins for reproducibility.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ToolchainPins {
    pub lexlean_v1: Option<String>,
    pub pirtm_v2: String,
    pub lexlean_v2: Option<String>,
    pub wrapper: String,
}

/// Host information (with host-dependence caveat from Phase 0).
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct HostInfo {
    pub hostname: Option<String>,
    pub note: String,
}

/// The complete Phase 4 preservation package.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PreservationPackage {
    pub component_matrix: ComponentMatrix,
    pub status_declaration: StatusDeclaration,
    pub license_declaration: LicenseDeclaration,
    pub trust_chain: TrustChainDeclaration,
    pub provenance_chain: ProvenanceChain,
    pub correspondence_map: CorrespondenceMap,
    pub behavior_preservation: crate::behavior_preservation::BehaviorPreservationResult,
    pub idempotence: IdempotenceResult,
    pub diverse_compilation: DiverseCompilationResult,
    pub expressiveness: ExpressivenessResult,
    pub toolchain_pins: ToolchainPins,
    pub host: HostInfo,
    pub provisional: bool,
    pub findings: Vec<String>,
    pub handoff_to_phase5: HandoffDeclaration,
}

/// Provenance chain: LexLean v1 → PIRTM v2 → LexLean v2 attestations.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ProvenanceChain {
    pub lexlean_v1_attestation: Option<String>,
    pub pirtm_v2_attestation: Option<String>,
    pub lexlean_v2_attestation: Option<String>,
}

/// Handoff declaration to Phase 5.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct HandoffDeclaration {
    pub phase5_inputs: Vec<String>,
    pub phase5_pending_items: Vec<String>,
    pub branching_chain_topology: String,
}

/// Build the complete Phase 4 preservation package.
pub fn build_preservation_package(
    component_matrix: ComponentMatrix,
    status_declaration: StatusDeclaration,
    license_declaration: LicenseDeclaration,
    trust_chain: TrustChainDeclaration,
    provenance_chain: ProvenanceChain,
    correspondence_map: CorrespondenceMap,
    behavior_preservation: crate::behavior_preservation::BehaviorPreservationResult,
    idempotence: IdempotenceResult,
    diverse_compilation: DiverseCompilationResult,
    expressiveness: ExpressivenessResult,
    toolchain_pins: ToolchainPins,
    host: HostInfo,
) -> PreservationPackage {
    let mut findings = Vec::new();

    // AC4.0 findings
    let has_copied = component_matrix
        .components
        .iter()
        .any(|c| matches!(c.status, crate::component_matrix::ComponentStatus::Copied));
    if has_copied {
        findings.push(
            "AC4.0 FINDING: Some LexLean components are marked 'copied', not generated. \
             The generation claim is partial, not total."
                .to_string(),
        );
    }

    // AC4.2 findings
    if !correspondence_map.all_cones_preserved {
        findings.push(
            "AC4.2 FINDING: Not all theorem cones are preserved between LexLean v1 and v2."
                .to_string(),
        );
    }
    if !correspondence_map.smaller_cone_findings.is_empty() {
        findings.push(
            "AC4.2 FINDING: Some cones are smaller in v2 — possible weakened theorems."
                .to_string(),
        );
    }

    // AC4.3 findings
    if !behavior_preservation.source_level.all_identical {
        findings.push(
            "AC4.3 FINDING: Source-level behavior not byte-identical across all modules."
                .to_string(),
        );
    }
    if !behavior_preservation.verdict_level.all_preserved {
        findings.push(
            "AC4.3 FINDING: Verdict-level divergences detected between v1 and v2."
                .to_string(),
        );
    }

    // AC4.4 findings
    if !idempotence.idempotent {
        findings.push(
            "AC4.4 FINDING: Single-step idempotence does not hold; drift detected."
                .to_string(),
        );
    }

    // AC4.6 findings
    if !diverse_compilation.performed {
        findings.push(
            "AC4.6 FINDING: Diverse double-compilation not performed; chain is single-provenance."
                .to_string(),
        );
    }

    // AC4.7 findings
    if !expressiveness.encoded {
        findings.push(
            "AC4.7 FINDING: Expressiveness test not performed; PIRTM v2's expressive reach unknown."
                .to_string(),
        );
    }

    // Provisional if diverse compilation not performed
    let provisional = !diverse_compilation.performed || !expressiveness.encoded;

    let handoff = HandoffDeclaration {
        phase5_inputs: vec![
            "LexLean v2 component matrix".to_string(),
            "Behavior preservation results (source, verdict, attestation levels)".to_string(),
        ],
        phase5_pending_items: vec![
            "Branching-chain topology".to_string(),
            "PrismPM v2 preservation audit".to_string(),
        ],
        branching_chain_topology: "LexLean v1 → PIRTM v2 → LexLean v2 (single-provenance)".to_string(),
    };

    PreservationPackage {
        component_matrix,
        status_declaration,
        license_declaration,
        trust_chain,
        provenance_chain,
        correspondence_map,
        behavior_preservation,
        idempotence,
        diverse_compilation,
        expressiveness,
        toolchain_pins,
        host,
        provisional,
        findings,
        handoff_to_phase5: handoff,
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::component_matrix::{
        build_component_matrix, default_license_declaration, default_status_declaration,
    };
    use crate::cone_preservation::build_correspondence_map;
    use crate::idempotence::check_idempotence;
    use crate::trust_chain::{default_trust_chain_declaration, TrustChainDeclaration};
    use std::collections::BTreeMap;
    use std::path::PathBuf;

    #[test]
    fn test_build_package_provisional() {
        let dir = PathBuf::from("/tmp");
        let cm = build_component_matrix(&dir);
        let sd = default_status_declaration();
        let ld = default_license_declaration();
        let tc = default_trust_chain_declaration();
        let pc = ProvenanceChain {
            lexlean_v1_attestation: None,
            pirtm_v2_attestation: None,
            lexlean_v2_attestation: None,
        };
        let v1: BTreeMap<String, Vec<String>> = BTreeMap::new();
        let v2: BTreeMap<String, Vec<String>> = BTreeMap::new();
        let cmap = build_correspondence_map(&v1, &v2, &[], &BTreeMap::new());
        let bp = crate::behavior_preservation::BehaviorPreservationResult {
            source_level: crate::behavior_preservation::SourceLevelResult {
                comparisons: vec![],
                all_identical: true,
                non_deterministic_modules: vec![],
            },
            verdict_level: crate::behavior_preservation::VerdictLevelResult {
                comparisons: vec![],
                all_preserved: true,
                divergences: vec![],
            },
            attestation_level: crate::behavior_preservation::AttestationLevelResult {
                per_module: vec![],
                all_same_host_identical: true,
                cross_host_diffs_localized: true,
            },
            corpus: vec![],
        };
        let idem = check_idempotence(&BTreeMap::new(), &BTreeMap::new(), None, None);
        let div = crate::diverse_compilation::run_diverse_compilation(b"", None);
        let exp = crate::expressiveness::run_expressiveness_test();
        let tp = ToolchainPins {
            lexlean_v1: None,
            pirtm_v2: "v2.0".to_string(),
            lexlean_v2: None,
            wrapper: "0.1.0".to_string(),
        };
        let host = HostInfo {
            hostname: None,
            note: "Host-dependent".to_string(),
        };

        let pkg = build_preservation_package(
            cm, sd, ld, tc, pc, cmap, bp, idem, div, exp, tp, host,
        );
        assert!(pkg.provisional);
        assert!(!pkg.findings.is_empty());
    }
}
