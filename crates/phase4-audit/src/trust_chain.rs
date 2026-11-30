//! AC4.5 — Trust-chain declaration.
//!
//! Declares the root, generator, audit instrument, status inheritance,
//! license inheritance, and provenance topology.

use serde::{Deserialize, Serialize};

/// Trust-chain declaration tying together all trust assumptions.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TrustChainDeclaration {
    pub root: String,
    pub generator: String,
    pub audit_instrument: String,
    pub status_inheritance: String,
    pub license_inheritance: String,
    pub provenance_topology: String,
    pub diverse_compilation_performed: bool,
}

/// Build the default trust-chain declaration.
pub fn default_trust_chain_declaration() -> TrustChainDeclaration {
    TrustChainDeclaration {
        root: "LexLean v1 (hand-written, partially self-hosting)".to_string(),
        generator: "PIRTM v2 (trust established in Phase 2 + Phase 3)".to_string(),
        audit_instrument: "Phase 3 Gate 3 Scanner wrapper (trust established in Phase 3)".to_string(),
        status_inheritance: "LexLean v2 inherits LexLean v1's pre-production status".to_string(),
        license_inheritance: "Single-license PMC/Ξ; artifact inherits from source".to_string(),
        provenance_topology: "Single-provenance; diverse double-compilation not yet performed".to_string(),
        diverse_compilation_performed: false,
    }
}

/// Validate the trust chain declaration for completeness.
pub fn validate_trust_chain(tc: &TrustChainDeclaration) -> Vec<String> {
    let mut issues = Vec::new();

    if tc.root.is_empty() {
        issues.push("Trust chain root is not declared".to_string());
    }
    if tc.generator.is_empty() {
        issues.push("Generator is not declared".to_string());
    }
    if tc.audit_instrument.is_empty() {
        issues.push("Audit instrument is not declared".to_string());
    }
    if !tc.diverse_compilation_performed {
        issues.push(
            "Diverse double-compilation not performed; trust chain is single-provenance".to_string(),
        );
    }

    issues
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_default_trust_chain() {
        let tc = default_trust_chain_declaration();
        assert!(!tc.root.is_empty());
        assert!(!tc.generator.is_empty());
        assert!(!tc.audit_instrument.is_empty());
        assert!(!tc.diverse_compilation_performed);
    }

    #[test]
    fn test_validate_trust_chain_issues() {
        let tc = default_trust_chain_declaration();
        let issues = validate_trust_chain(&tc);
        assert!(!issues.is_empty());
        assert!(issues.iter().any(|i| i.contains("single-provenance")));
    }

    #[test]
    fn test_validate_trust_chain_clean() {
        let mut tc = default_trust_chain_declaration();
        tc.diverse_compilation_performed = true;
        let issues = validate_trust_chain(&tc);
        assert!(issues.is_empty());
    }
}
