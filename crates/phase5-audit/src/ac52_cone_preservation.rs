//! AC5.2 — Cone preservation with generator traceability.
//!
//! For every theorem in PMC|Ξ: `cone(PMC|Ξ) ⊆ cone(parent PMC v1) ∪ declared_extensions(PMC|Ξ)`.
//! Any constant not in the parent's cone must be traceable to either a declared
//! §4b extension or a named generation template in PIRTM v2.
//! If traceable only to PIRTM v2's own cone, that is generator injection and
//! must be declared as an extension of the generated tool.

use serde::{Deserialize, Serialize};
use std::collections::{BTreeMap, HashSet};

/// Source of a cone constant's traceability.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum TraceabilitySource {
    /// Constant exists in parent PMC v1's cone.
    ParentCone,
    /// Constant is a declared §4b extension of PMC|Ξ.
    DeclaredExtension,
    /// Constant comes from a named generation template in PIRTM v2.
    PirtmTemplate,
    /// Constant is generator injection (not declared, not in parent).
    GeneratorInjection,
    /// Constant is unexplained (no traceability source).
    Unexplained,
}

/// Per-theorem cone comparison result.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TheoremConeResult {
    pub theorem: String,
    pub cone_pmc_v1: Vec<String>,
    pub cone_pmc_psi: Vec<String>,
    pub cone_preserved: bool, // cone_pmc_psi ⊆ cone_pmc_v1 ∪ declared_extensions
    pub unexplained_constants: Vec<String>,
    pub generator_injections: Vec<String>,
    pub traceability_map: BTreeMap<String, TraceabilitySource>,
}

/// AC5.2 combined result.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ConePreservationResult {
    pub theorems: Vec<TheoremConeResult>,
    pub all_cones_preserved: bool,
    pub unexplained_primes: Vec<String>,
    pub generator_injections: Vec<String>,
}

impl Default for ConePreservationResult {
    fn default() -> Self {
        Self {
            theorems: Vec::new(),
            all_cones_preserved: true,
            unexplained_primes: Vec::new(),
            generator_injections: Vec::new(),
        }
    }
}

/// Build the cone preservation comparison between PMC v1 and PMC|Ξ.
///
/// # Arguments
/// * `pmc_v1_cones` — Parent PMC v1 theorem-cone map (source-level enumeration)
/// * `pmc_psi_cones` — PMC|Ξ theorem-cone map (from Gate 3 scan results)
/// * `declared_extensions` — §4b declared extensions of PMC|Ξ
/// * `pirtm_templates` — Named generation templates in PIRTM v2 that may introduce constants
///
/// Returns the ConePreservationResult.
pub fn build_cone_preservation(
    pmc_v1_cones: &BTreeMap<String, Vec<String>>,
    pmc_psi_cones: &BTreeMap<String, Vec<String>>,
    declared_extensions: &[String],
    pirtm_templates: &[String],
) -> ConePreservationResult {
    let mut theorems = Vec::new();
    let mut all_cones_preserved = true;
    let mut unexplained_primes = Vec::new();
    let mut generator_injections = Vec::new();
    let declared_set: HashSet<&str> = declared_extensions.iter().map(|s| s.as_str()).collect();
    let template_set: HashSet<&str> = pirtm_templates.iter().map(|s| s.as_str()).collect();

    // Process PMC|Ξ theorems
    for (theorem, cone_psi) in pmc_psi_cones {
        let cone_v1 = pmc_v1_cones.get(theorem.as_str());
        let mut traceability_map = BTreeMap::new();
        let mut unexplained = Vec::new();
        let mut injections = Vec::new();

        for constant in cone_psi {
            let source = if let Some(v1_cone) = cone_v1 {
                if v1_cone.iter().any(|c| c == constant) {
                    TraceabilitySource::ParentCone
                } else if declared_set.contains(constant.as_str()) {
                    TraceabilitySource::DeclaredExtension
                } else if template_set.contains(constant.as_str()) {
                    TraceabilitySource::PirtmTemplate
                } else {
                    TraceabilitySource::GeneratorInjection
                }
            } else if declared_set.contains(constant.as_str()) {
                TraceabilitySource::DeclaredExtension
            } else if template_set.contains(constant.as_str()) {
                TraceabilitySource::PirtmTemplate
            } else {
                TraceabilitySource::GeneratorInjection
            };

            traceability_map.insert(constant.clone(), source);

            match source {
                TraceabilitySource::GeneratorInjection => {
                    injections.push(constant.clone());
                    generator_injections.push(format!("{}:{}", theorem, constant));
                    all_cones_preserved = false;
                }
                TraceabilitySource::Unexplained => {
                    unexplained.push(constant.clone());
                    unexplained_primes.push(format!("{}:{}", theorem, constant));
                    all_cones_preserved = false;
                }
                _ => {}
            }
        }

        // Check cone preservation: cone_pmc_psi ⊆ cone_pmc_v1 ∪ declared_extensions ∪ pirtm_templates
        let cone_preserved = if let Some(v1_cone) = cone_v1 {
            cone_psi.iter().all(|c| {
                v1_cone.iter().any(|v| v == c)
                    || declared_set.contains(c.as_str())
                    || template_set.contains(c.as_str())
            })
        } else {
            cone_psi.iter().all(|c| {
                declared_set.contains(c.as_str()) || template_set.contains(c.as_str())
            })
        };

        if !cone_preserved {
            all_cones_preserved = false;
        }

        theorems.push(TheoremConeResult {
            theorem: theorem.clone(),
            cone_pmc_v1: cone_v1.cloned().unwrap_or_default(),
            cone_pmc_psi: cone_psi.clone(),
            cone_preserved,
            unexplained_constants: unexplained,
            generator_injections: injections,
            traceability_map,
        });
    }

    ConePreservationResult {
        theorems,
        all_cones_preserved,
        unexplained_primes,
        generator_injections,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_cone_preserved_all_parent() {
        let mut v1 = BTreeMap::new();
        v1.insert("ThmA".to_string(), vec!["Classical.choice".to_string()]);

        let mut psi = BTreeMap::new();
        psi.insert("ThmA".to_string(), vec!["Classical.choice".to_string()]);

        let declared: Vec<String> = vec![];
        let templates: Vec<String> = vec![];

        let result = build_cone_preservation(&v1, &psi, &declared, &templates);
        assert!(result.all_cones_preserved);
        assert_eq!(result.theorems[0].cone_preserved, true);
        assert!(result.unexplained_primes.is_empty());
        assert!(result.generator_injections.is_empty());
    }

    #[test]
    fn test_declared_extension_allowed() {
        let mut v1 = BTreeMap::new();
        v1.insert("ThmA".to_string(), vec![]);

        let mut psi = BTreeMap::new();
        psi.insert("ThmA".to_string(), vec!["Classical.choice".to_string()]);

        let declared = vec!["Classical.choice".to_string()];
        let templates: Vec<String> = vec![];

        let result = build_cone_preservation(&v1, &psi, &declared, &templates);
        assert!(result.all_cones_preserved);
        assert_eq!(result.theorems[0].cone_preserved, true);
    }

    #[test]
    fn test_generator_injection_detected() {
        let mut v1 = BTreeMap::new();
        v1.insert("ThmA".to_string(), vec![]);

        let mut psi = BTreeMap::new();
        psi.insert("ThmA".to_string(), vec!["sorryAx".to_string()]);

        let declared: Vec<String> = vec![];
        let templates: Vec<String> = vec![];

        let result = build_cone_preservation(&v1, &psi, &declared, &templates);
        assert!(!result.all_cones_preserved);
        assert!(!result.theorems[0].cone_preserved);
        assert!(result.generator_injections.contains(&"ThmA:sorryAx".to_string()));
    }

    #[test]
    fn test_removed_theorem_not_flagged() {
        // PMC|Ξ removes a theorem — that's fine for cone preservation (we only check what exists in Ξ)
        let mut v1 = BTreeMap::new();
        v1.insert("ThmA".to_string(), vec![]);
        v1.insert("ThmB".to_string(), vec![]);

        let mut psi = BTreeMap::new();
        psi.insert("ThmB".to_string(), vec![]);

        let declared: Vec<String> = vec![];
        let templates: Vec<String> = vec![];

        let result = build_cone_preservation(&v1, &psi, &declared, &templates);
        assert!(result.all_cones_preserved);
        assert_eq!(result.theorems.len(), 1);
    }

    #[test]
    fn test_pirtm_template_traceable() {
        let mut v1 = BTreeMap::new();
        v1.insert("ThmA".to_string(), vec![]);

        let mut psi = BTreeMap::new();
        psi.insert("ThmA".to_string(), vec!["TemplateConstant".to_string()]);

        let declared: Vec<String> = vec![];
        let templates = vec!["TemplateConstant".to_string()];

        let result = build_cone_preservation(&v1, &psi, &declared, &templates);
        assert!(result.all_cones_preserved);
        assert_eq!(
            result.theorems[0].traceability_map.get("TemplateConstant"),
            Some(&TraceabilitySource::PirtmTemplate)
        );
    }
}
