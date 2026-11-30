use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use crate::ast::PirtmExpr;
use crate::crmf::seal_hex;
use crate::registry::PrimeRegistry;

/// Interface Contract Envelope for Rust <-> Lean boundary exchange (Spec §5).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct PirtmEnvelope {
    pub version: String,
    pub source_digest: String,
    pub prime_registry: PrimeRegistry,
    pub expr: PirtmExpr,
    pub crmf_digest: String,
}

impl PirtmEnvelope {
    pub fn new(source_text: &str, expr: PirtmExpr, registry: PrimeRegistry) -> Self {
        let mut hasher = Sha256::new();
        hasher.update(source_text.as_bytes());
        let src_hash = hasher.finalize();
        let mut src_digest = String::with_capacity(64);
        for b in src_hash {
            use std::fmt::Write;
            write!(src_digest, "{:02x}", b).unwrap();
        }

        let crmf_digest = seal_hex(&expr, &registry);

        Self {
            version: "0.1.0".to_string(),
            source_digest: src_digest,
            prime_registry: registry,
            expr,
            crmf_digest,
        }
    }

    /// Verifies that the internal crmf_digest matches the calculated seal.
    pub fn verify_integrity(&self) -> bool {
        let expected = seal_hex(&self.expr, &self.prime_registry);
        self.crmf_digest == expected
    }

    pub fn to_json_pretty(&self) -> serde_json::Result<String> {
        serde_json::to_string_pretty(self)
    }

    pub fn from_json_str(s: &str) -> serde_json::Result<Self> {
        serde_json::from_str(s)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use num_rational::BigRational;

    #[test]
    fn test_envelope_roundtrip_and_integrity() {
        let mut reg = PrimeRegistry::new();
        let p = reg.resolve("X");
        let expr = PirtmExpr::FreeVar {
            name: "X".into(),
            prime: p,
        };
        let env = PirtmEnvelope::new("X", expr, reg);
        assert!(env.verify_integrity());

        let json = env.to_json_pretty().unwrap();
        let deserialized: PirtmEnvelope = PirtmEnvelope::from_json_str(&json).unwrap();
        assert_eq!(env, deserialized);
        assert!(deserialized.verify_integrity());
    }
}
