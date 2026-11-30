//! AC4.0 — Component matrix, fraction map, status declaration, provenance, license inheritance.
//!
//! Models the seven LexLean components and their generation status per PIRTM v2:
//! Parser, Lexicon/glossary resolver, IR generator, Lean emitter, LaTeX emitter,
//! Audit probe, CLI.

use serde::{Deserialize, Serialize};
use std::path::PathBuf;

/// Per-component generation status.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum ComponentStatus {
    Generated,
    Partial,
    Copied,
}

/// A LexLean component with its generation status.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Component {
    pub name: String,
    pub status: ComponentStatus,
    /// Path to the `.lex.tex` source file(s) for generated or partial components.
    pub source_paths: Vec<PathBuf>,
    /// What the component does.
    pub description: String,
}

/// The complete component matrix for LexLean.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ComponentMatrix {
    pub components: Vec<Component>,
    /// Per-file fraction mapping source lines to generated vs copied.
    pub fraction_map: FractionMap,
}

/// One entry in the fraction map: per-file source line accounting.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct FractionEntry {
    pub path: PathBuf,
    pub total_lines: usize,
    pub generated_lines: usize,
    pub copied_lines: usize,
    /// Path to the generation model that produced the generated portion.
    pub model_path: Option<PathBuf>,
}

/// The fraction map: per-file accounting of generated vs copied lines.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct FractionMap {
    pub entries: Vec<FractionEntry>,
}

/// Maturity status declaration for LexLean v1/v2.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum MaturityStatus {
    PreProduction,
    Production,
    Experimental,
}

/// Status declaration: LexLean v1's maturity, inherited by v2.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct StatusDeclaration {
    pub lexlean_v1_status: MaturityStatus,
    pub lexlean_v2_inherits: bool,
    /// "Verified" means verified against the manifest, not production-ready.
    pub verified_means: String,
}

/// License relicensing status.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum RelicensingStatus {
    Relicensed,
    LegacyPending,
    Hybrid,
}

/// License declaration for the generation chain.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LicenseDeclaration {
    pub generator_license: String,
    pub source_license: String,
    pub artifact_license: String,
    pub relicensing_status: RelicensingStatus,
}

/// Build the default LexLean v1 component matrix based on observed source.
pub fn build_component_matrix(lexlean_v1_dir: &PathBuf) -> ComponentMatrix {
    let components = vec![
        Component {
            name: "Parser".to_string(),
            status: ComponentStatus::Partial,
            source_paths: vec![
                lexlean_v1_dir.join("compiler/src/TargetSyntax.lex.tex"),
                lexlean_v1_dir.join("compiler/src/RustSyntax.lex.tex"),
            ],
            description: "`.lex.tex` → AST parsing".to_string(),
        },
        Component {
            name: "Lexicon/glossary resolver".to_string(),
            status: ComponentStatus::Partial,
            source_paths: vec![
                lexlean_v1_dir.join("language/core-1.2/lexicon.toml"),
            ],
            description: r#"Resolves \useglossary references to types"#.to_string(),
        },
        Component {
            name: "IR generator".to_string(),
            status: ComponentStatus::Partial,
            source_paths: vec![
                lexlean_v1_dir.join("compiler/src/TargetSemantics.lex.tex"),
                lexlean_v1_dir.join("compiler/src/RustSemantics.lex.tex"),
            ],
            description: "AST → typed IR".to_string(),
        },
        Component {
            name: "Lean emitter".to_string(),
            status: ComponentStatus::Partial,
            source_paths: vec![
                lexlean_v1_dir.join("compiler/src/Main.lex.tex"),
            ],
            description: "IR → Lean theorems".to_string(),
        },
        Component {
            name: "LaTeX emitter".to_string(),
            status: ComponentStatus::Copied,
            source_paths: Vec::new(),
            description: "IR → canonical document".to_string(),
        },
        Component {
            name: "Audit probe".to_string(),
            status: ComponentStatus::Copied,
            source_paths: vec![
                lexlean_v1_dir.join("compiler/src/RuntimeProbe.lex.tex"),
            ],
            description: "Invoke `#print axioms`, emit attestation".to_string(),
        },
        Component {
            name: "CLI".to_string(),
            status: ComponentStatus::Copied,
            source_paths: Vec::new(),
            description: "Argument parsing, orchestration".to_string(),
        },
    ];

    let fraction_map = FractionMap {
        entries: vec![
            FractionEntry {
                path: lexlean_v1_dir.join("compiler/src/Main.lex.tex"),
                total_lines: 28,
                generated_lines: 28,
                copied_lines: 0,
                model_path: None,
            },
            FractionEntry {
                path: lexlean_v1_dir.join("compiler/src/TargetSyntax.lex.tex"),
                total_lines: 0,
                generated_lines: 0,
                copied_lines: 0,
                model_path: None,
            },
        ],
    };

    ComponentMatrix {
        components,
        fraction_map,
    }
}

/// Default status declaration: LexLean v1 is pre-production, inherited by v2.
pub fn default_status_declaration() -> StatusDeclaration {
    StatusDeclaration {
        lexlean_v1_status: MaturityStatus::PreProduction,
        lexlean_v2_inherits: true,
        verified_means: "verified against the manifest, not verified to production standard".to_string(),
    }
}

/// Default license declaration: single-license PMC/Ξ with hybrid relicensing status.
pub fn default_license_declaration() -> LicenseDeclaration {
    LicenseDeclaration {
        generator_license: "Prime Materia Commons License and Ξ-License v1.0 (PMC/Ξ)".to_string(),
        source_license: "MIT OR Apache-2.0 (legacy, pending relicensing to PMC/Ξ)".to_string(),
        artifact_license: "Prime Materia Commons License and Ξ-License v1.0 (PMC/Ξ)".to_string(),
        relicensing_status: RelicensingStatus::Hybrid,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_component_matrix_seven_components() {
        let dir = PathBuf::from("/run/media/multiplic/AGI/prismagi/mount/PRIME/toolchain/lexlean");
        let matrix = build_component_matrix(&dir);
        assert_eq!(matrix.components.len(), 7);
    }

    #[test]
    fn test_component_statuses() {
        let dir = PathBuf::from("/run/media/multiplic/AGI/prismagi/mount/PRIME/toolchain/lexlean");
        let matrix = build_component_matrix(&dir);

        let latex_emitter = matrix
            .components
            .iter()
            .find(|c| c.name == "LaTeX emitter")
            .unwrap();
        assert_eq!(latex_emitter.status, ComponentStatus::Copied);

        let parser = matrix
            .components
            .iter()
            .find(|c| c.name == "Parser")
            .unwrap();
        assert_eq!(parser.status, ComponentStatus::Partial);

        let lean_emitter = matrix
            .components
            .iter()
            .find(|c| c.name == "Lean emitter")
            .unwrap();
        assert_eq!(lean_emitter.status, ComponentStatus::Partial);
    }

    #[test]
    fn test_default_status_declaration() {
        let status = default_status_declaration();
        assert_eq!(status.lexlean_v1_status, MaturityStatus::PreProduction);
        assert!(status.lexlean_v2_inherits);
        assert!(status.verified_means.contains("manifest"));
    }

    #[test]
    fn test_default_license_declaration() {
        let license = default_license_declaration();
        assert_eq!(license.relicensing_status, RelicensingStatus::Hybrid);
        assert!(license.source_license.contains("MIT"));
        assert!(license.artifact_license.contains("PMC"));
    }
}
