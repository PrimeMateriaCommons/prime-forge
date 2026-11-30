//! AC5.5 — Attestation package generation.
//!
//! The Phase 5 attestation must reference the Phase 0 anchor, Phase 1 parent
//! register, Phase 2/4 preservation packages, toolchain pins, PMC|Ξ's cone map,
//! the behavioral differential, negative-control outputs, and host/toolchain coverage.

use serde::{Deserialize, Serialize};

/// Toolchain pin for reproducibility.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ToolchainPin {
    pub name: String,
    pub version: String,
    pub sha256: Option<String>,
}

/// Coverage declaration: what hosts/toolchains were tested.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CoverageDeclaration {
    pub hosts_tested: Vec<String>,
    pub toolchains_tested: Vec<String>,
    pub note: String,
}

/// AC5.5 attestation package.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AttestationPackage {
    pub attestation_id: String,
    /// Phase 0 anchor attestation hash.
    pub phase0_anchor: String,
    /// Phase 1 parent register hash (None if Phase 1 not run).
    pub phase1_parent: Option<String>,
    /// Phase 2 preservation package hash.
    pub phase2_package: Option<String>,
    /// Phase 4 preservation package hash.
    pub phase4_package: Option<String>,
    /// Toolchain pins used.
    pub toolchain_pins: Vec<ToolchainPin>,
    /// PMC|Ξ cone map hash.
    pub pmc_psi_cone_map_hash: Option<String>,
    /// Behavioral differential hash.
    pub behavioral_differential_hash: Option<String>,
    /// Negative control results hash.
    pub negative_controls_hash: Option<String>,
    /// Host/toolchain coverage.
    pub coverage: CoverageDeclaration,
    /// Whether the attestation is reproducible under recorded coverage.
    pub reproducible: bool,
}

impl Default for AttestationPackage {
    fn default() -> Self {
        Self {
            attestation_id: "phase5-pending".to_string(),
            phase0_anchor: "eef6328231e059690b525c25da1bb34a9a68ec284836e11638bdfd41e9f996db".to_string(),
            phase1_parent: None,
            phase2_package: None,
            phase4_package: None,
            toolchain_pins: vec![
                ToolchainPin {
                    name: "PIRTM v2".to_string(),
                    version: "v2.0".to_string(),
                    sha256: None,
                },
                ToolchainPin {
                    name: "LexLean".to_string(),
                    version: "0.4.3".to_string(),
                    sha256: None,
                },
                ToolchainPin {
                    name: "Lean 4".to_string(),
                    version: "4.32.2".to_string(),
                    sha256: None,
                },
            ],
            pmc_psi_cone_map_hash: None,
            behavioral_differential_hash: None,
            negative_controls_hash: None,
            coverage: CoverageDeclaration {
                hosts_tested: vec![],
                toolchains_tested: vec![],
                note: "Host-dependence caveat: reproducibility is per-host, like Phase 0.".to_string(),
            },
            reproducible: false,
        }
    }
}

/// Build the AC5.5 attestation package from all Phase 5 results.
pub fn build_attestation(
    scope_anchor: &str,
    phase1_parent: Option<&str>,
    phase2_package: Option<&str>,
    phase4_package: Option<&str>,
    toolchain_pins: Vec<ToolchainPin>,
    cone_map_hash: Option<String>,
    behavioral_hash: Option<String>,
    negative_controls_hash: Option<String>,
    coverage: CoverageDeclaration,
) -> AttestationPackage {
    let reproducible = !coverage.hosts_tested.is_empty();
    AttestationPackage {
        attestation_id: format!("phase5-{}", scope_anchor.chars().take(12).collect::<String>()),
        phase0_anchor: scope_anchor.to_string(),
        phase1_parent: phase1_parent.map(|s| s.to_string()),
        phase2_package: phase2_package.map(|s| s.to_string()),
        phase4_package: phase4_package.map(|s| s.to_string()),
        toolchain_pins,
        pmc_psi_cone_map_hash: cone_map_hash,
        behavioral_differential_hash: behavioral_hash,
        negative_controls_hash: negative_controls_hash,
        coverage,
        reproducible,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_default_attestation() {
        let att = AttestationPackage::default();
        assert!(!att.phase0_anchor.is_empty());
        assert!(att.phase1_parent.is_none());
        assert!(!att.reproducible);
    }

    #[test]
    fn test_build_attestation_with_phase1() {
        let coverage = CoverageDeclaration {
            hosts_tested: vec!["host1".to_string()],
            toolchains_tested: vec!["lean4:v4.32.2".to_string()],
            note: "Test coverage".to_string(),
        };
        let att = build_attestation(
            "anchor-hash",
            Some("phase1-hash"),
            Some("phase2-hash"),
            Some("phase4-hash"),
            vec![],
            Some("cone-hash".to_string()),
            Some("behavior-hash".to_string()),
            Some("negative-hash".to_string()),
            coverage,
        );
        assert_eq!(att.phase1_parent, Some("phase1-hash".to_string()));
        assert_eq!(att.phase2_package, Some("phase2-hash".to_string()));
        assert_eq!(att.phase4_package, Some("phase4-hash".to_string()));
        assert!(att.reproducible);
    }

    #[test]
    fn test_attestation_id_format() {
        let att = AttestationPackage::default();
        assert!(att.attestation_id.starts_with("phase5-"));
    }
}
