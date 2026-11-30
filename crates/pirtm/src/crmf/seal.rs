use sha2::{Digest, Sha256};
use crate::ast::PirtmExpr;
use crate::registry::PrimeRegistry;
use crate::crmf::canonical::canonical_json;

/// Serializes the canonical JSON of an expression and registry into deterministic UTF-8 bytes.
pub fn canonical_bytes(expr: &PirtmExpr, registry: &PrimeRegistry) -> Vec<u8> {
    let val = canonical_json(expr, registry).expect("Canonical JSON serialization must succeed");
    serde_json::to_vec(&val).expect("Serialization to canonical bytes must succeed")
}

/// Computes the 32-byte SHA-256 seal of the expression under the dynamic prime registry.
pub fn seal(expr: &PirtmExpr, registry: &PrimeRegistry) -> [u8; 32] {
    let bytes = canonical_bytes(expr, registry);
    Sha256::digest(&bytes).into()
}

/// Formats the 32-byte seal as a hex string.
pub fn seal_hex(expr: &PirtmExpr, registry: &PrimeRegistry) -> String {
    let hash = seal(expr, registry);
    let mut s = String::with_capacity(64);
    for b in hash {
        use std::fmt::Write;
        write!(s, "{:02x}", b).unwrap();
    }
    s
}

#[cfg(test)]
mod tests {
    use super::*;
    use num_rational::BigRational;

    #[test]
    fn test_seal_stability() {
        let mut reg1 = PrimeRegistry::new();
        let e1 = PirtmExpr::scale(
            BigRational::new(1.into(), 2.into()),
            PirtmExpr::FreeVar {
                name: "x".into(),
                prime: reg1.resolve("x"),
            },
        );

        let mut reg2 = PrimeRegistry::new();
        let e2 = PirtmExpr::scale(
            BigRational::new(1.into(), 2.into()),
            PirtmExpr::FreeVar {
                name: "x".into(),
                prime: reg2.resolve("x"),
            },
        );

        assert_eq!(seal_hex(&e1, &reg1), seal_hex(&e2, &reg2));
    }
}
