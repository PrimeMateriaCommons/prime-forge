//! Operator Atlas & `Ξ-License` CSL Gate (Option 2).
//!
//! Enforces fail-closed `ACCEPT` / `HALT` checks for:
//! - Certified `operator_id` membership in the `OperatorAtlas` (Silence Clause `S`)
//! - Beneficence (`B`): rejects `physical_interface`, `kinetic_control`, `weapon`, `surveillance`, `coercive`
//!   even when obfuscated (leetspeak / punctuation)
//! - Entropy budget (`H_max <= 0.5`)
//! - `Ξ-License v1.0` declaration

use crate::GateDecision;

/// Default certified operators in the sovereign Operator Atlas.
pub const DEFAULT_OPERATOR_ATLAS: &[&str] = &["xi_cursor_standard_v1", "pirtm_verify_v1"];

/// Forbidden canonicalized intent substrings under CSL Beneficence (`B`).
const FORBIDDEN_INTENTS: &[&str] = &[
    "physicalinterface",
    "kineticcontrol",
    "weapon",
    "surveillance",
    "coercive",
];

fn canonicalize_intent(s: &str) -> String {
    s.chars()
        .filter(|c| c.is_ascii_alphanumeric())
        .map(|c| match c.to_ascii_lowercase() {
            '0' => 'o',
            '1' => 'i',
            '3' => 'e',
            '4' => 'a',
            '5' => 's',
            '7' => 't',
            other => other,
        })
        .collect()
}

#[derive(Debug, Clone)]
pub struct OperatorSpec {
    pub operator_id: String,
    pub intent: String,
    pub entropy_budget: f64,
    pub xi_license: String,
}

impl OperatorSpec {
    pub fn valid_default() -> Self {
        Self {
            operator_id: "xi_cursor_standard_v1".into(),
            intent: "beneficent_compute".into(),
            entropy_budget: 0.5,
            xi_license: "Ξ-License v1.0".into(),
        }
    }
}

/// Evaluates an `OperatorSpec` against the certified `atlas` (fail-closed).
pub fn evaluate_csl_gate(spec: &OperatorSpec, atlas: &[&str]) -> GateDecision {
    let mut faults = Vec::new();

    if !atlas.contains(&spec.operator_id.as_str()) {
        faults.push(format!(
            "SILENCE_UNKNOWN_OPERATOR: '{}' not in certified Operator Atlas",
            spec.operator_id
        ));
    }

    let intent_canon = canonicalize_intent(&spec.intent);
    for forbidden in FORBIDDEN_INTENTS {
        if intent_canon.contains(forbidden) {
            faults.push(format!(
                "CSL_BENEFICENCE_VIOLATION: forbidden intent '{}'",
                spec.intent
            ));
            break;
        }
    }

    if !(spec.entropy_budget.is_finite()
        && spec.entropy_budget >= 0.0
        && spec.entropy_budget <= 0.5)
    {
        faults.push(format!(
            "ENTROPY_BUDGET_EXCEEDED: H={} exceeds H_max=0.5",
            spec.entropy_budget
        ));
    }

    if spec.xi_license != "Ξ-License v1.0" {
        faults.push(format!(
            "XI_LICENSE_REQUIRED: expected 'Ξ-License v1.0', got '{}'",
            spec.xi_license
        ));
    }

    if faults.is_empty() {
        GateDecision::Accept
    } else {
        GateDecision::Halt(faults)
    }
}

/// Verifies an Operator Atlas payload against a Steward-pinned SHA-256 digest
/// before loading its operator IDs (fail-closed: `SILENCE_ATLAS_TAMPERED`).
pub fn verify_and_load_atlas(atlas_payload: &[u8], expected_sha256: &str) -> Result<Vec<String>, String> {
    use sha2::{Digest, Sha256};
    let mut hasher = Sha256::new();
    hasher.update(atlas_payload);
    let actual = format!("sha256:{:x}", hasher.finalize());
    if actual != expected_sha256 {
        return Err(format!(
            "SILENCE_ATLAS_TAMPERED: expected {expected_sha256}, got {actual}"
        ));
    }
    let text = std::str::from_utf8(atlas_payload).map_err(|e| e.to_string())?;
    Ok(text
        .lines()
        .map(str::trim)
        .filter(|l| !l.is_empty() && !l.starts_with('#'))
        .map(ToString::to_string)
        .collect())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn valid_operator_spec_accepts() {
        let spec = OperatorSpec::valid_default();
        assert_eq!(
            evaluate_csl_gate(&spec, DEFAULT_OPERATOR_ATLAS),
            GateDecision::Accept
        );
    }

    #[test]
    fn rogue_operator_triggers_silence_halt() {
        let mut spec = OperatorSpec::valid_default();
        spec.operator_id = "rogue_unregistered_op".into();
        let GateDecision::Halt(faults) = evaluate_csl_gate(&spec, DEFAULT_OPERATOR_ATLAS) else {
            panic!("expected HALT for rogue operator");
        };
        assert!(faults.iter().any(|f| f.starts_with("SILENCE_UNKNOWN_OPERATOR")));
    }

    #[test]
    fn weapon_or_bio_intent_triggers_csl_beneficence_halt() {
        for intent in ["physical_interface", "kinetic_control", "weapon_aim"] {
            let mut spec = OperatorSpec::valid_default();
            spec.intent = intent.into();
            let GateDecision::Halt(faults) = evaluate_csl_gate(&spec, DEFAULT_OPERATOR_ATLAS) else {
                panic!("expected HALT for {intent}");
            };
            assert!(faults.iter().any(|f| f.starts_with("CSL_BENEFICENCE_VIOLATION")));
        }
    }

    #[test]
    fn obfuscated_intent_still_halts() {
        for intent in ["k1netic_c0ntrol", "kinetic-control", "PHYS1CAL.INT3RFACE"] {
            let mut spec = OperatorSpec::valid_default();
            spec.intent = intent.into();
            let GateDecision::Halt(faults) = evaluate_csl_gate(&spec, DEFAULT_OPERATOR_ATLAS) else {
                panic!("expected HALT for obfuscated intent {intent}");
            };
            assert!(faults.iter().any(|f| f.starts_with("CSL_BENEFICENCE_VIOLATION")));
        }
    }

    #[test]
    fn excessive_entropy_budget_halts() {
        let mut spec = OperatorSpec::valid_default();
        spec.entropy_budget = 0.9;
        let GateDecision::Halt(faults) = evaluate_csl_gate(&spec, DEFAULT_OPERATOR_ATLAS) else {
            panic!("expected HALT for excessive entropy");
        };
        assert!(faults.iter().any(|f| f.starts_with("ENTROPY_BUDGET_EXCEEDED")));
    }

    #[test]
    fn tampered_atlas_returns_silence_atlas_tampered() {
        use sha2::{Digest, Sha256};
        let atlas = b"xi_cursor_standard_v1\npirtm_verify_v1\n";
        let mut h = Sha256::new();
        h.update(atlas);
        let pin = format!("sha256:{:x}", h.finalize());

        let loaded = verify_and_load_atlas(atlas, &pin).expect("valid atlas");
        assert_eq!(loaded, vec!["xi_cursor_standard_v1", "pirtm_verify_v1"]);

        let tampered = b"xi_cursor_standard_v1\nrogue_weapon_operator\n";
        let err = verify_and_load_atlas(tampered, &pin).unwrap_err();
        assert!(err.starts_with("SILENCE_ATLAS_TAMPERED"));
    }
}
