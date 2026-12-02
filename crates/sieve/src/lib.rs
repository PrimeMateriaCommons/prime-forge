//! Sieve: inspects arithmetic structure of failed dependency cones.
//!
//! Requires the witness to carry prime_signature. Without it, rejects
//! remain forensic (failure known, structural assumption unknown).

use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct PrimeSignature {
    pub extraction_method: String,
    pub delta: Vec<String>,
    pub reject_no_extractable_signature: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct RejectWitness {
    pub module: String,
    pub cone_hash: String,
    pub prime_signature: PrimeSignature,
    pub verdict: String,
    pub host: String,
    pub wrapper_version: String,
    pub input_hash: String,
}

/// Check the hard invariant: !(delta == empty && extraction_method != "none")
pub fn check_invariant(witness: &RejectWitness) -> bool {
    let ps = &witness.prime_signature;
    !(ps.delta.is_empty() && ps.extraction_method != "none")
}

/// Run the sieve on a failed dependency cone.
/// Returns the extracted structural assumptions (delta).
pub fn run_sieve(cone: &[String], forbidden_set: &[String]) -> PrimeSignature {
    let mut delta = Vec::new();
    for constant in cone {
        if forbidden_set.contains(constant) && !delta.contains(constant) {
            delta.push(constant.clone());
        }
    }
    delta.sort();

    let extraction_method = if delta.is_empty() {
        "none".to_string()
    } else {
        "cone-structure-sieve".to_string()
    };

    PrimeSignature {
        extraction_method,
        delta,
        reject_no_extractable_signature: false,
    }
}

/// Build a witness from a module audit result.
pub fn build_witness(
    module: &str,
    cone: &[String],
    forbidden_set: &[String],
    verdict: &str,
    host: &str,
    wrapper_version: &str,
    input_hash: &str,
) -> RejectWitness {
    let ps = run_sieve(cone, forbidden_set);
    let cone_hash = format!("sha256:{}", sha256_hex(cone.join(",").as_bytes()));

    RejectWitness {
        module: module.to_string(),
        cone_hash,
        prime_signature: ps,
        verdict: verdict.to_string(),
        host: host.to_string(),
        wrapper_version: wrapper_version.to_string(),
        input_hash: input_hash.to_string(),
    }
}

fn sha256_hex(data: &[u8]) -> String {
    use sha2::{Digest, Sha256};
    let mut hasher = Sha256::new();
    hasher.update(data);
    hasher.finalize().iter().map(|b| format!("{:02x}", b)).collect()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_invariant_holds_with_populated_delta() {
        let w = RejectWitness {
            module: "test".into(),
            cone_hash: "sha256:abc".into(),
            prime_signature: PrimeSignature {
                extraction_method: "cone-structure-sieve".into(),
                delta: vec!["sorryAx".into()],
                reject_no_extractable_signature: false,
            },
            verdict: "rejected".into(),
            host: "host".into(),
            wrapper_version: "0.1.0".into(),
            input_hash: "sha256:def".into(),
        };
        assert!(check_invariant(&w));
    }

    #[test]
    fn test_invariant_holds_with_none_method() {
        let w = RejectWitness {
            module: "test".into(),
            cone_hash: "sha256:abc".into(),
            prime_signature: PrimeSignature {
                extraction_method: "none".into(),
                delta: vec![],
                reject_no_extractable_signature: true,
            },
            verdict: "rejected".into(),
            host: "host".into(),
            wrapper_version: "0.1.0".into(),
            input_hash: "sha256:def".into(),
        };
        assert!(check_invariant(&w));
    }

    #[test]
    fn test_invariant_violated_empty_delta_with_extraction() {
        let w = RejectWitness {
            module: "test".into(),
            cone_hash: "sha256:abc".into(),
            prime_signature: PrimeSignature {
                extraction_method: "cone-structure-sieve".into(),
                delta: vec![],
                reject_no_extractable_signature: false,
            },
            verdict: "rejected".into(),
            host: "host".into(),
            wrapper_version: "0.1.0".into(),
            input_hash: "sha256:def".into(),
        };
        assert!(!check_invariant(&w));
    }

    #[test]
    fn test_sieve_extracts_forbidden() {
        let cone = vec!["sorryAx".to_string(), "Classical.choice".to_string()];
        let forbidden = vec!["sorryAx".to_string()];
        let ps = run_sieve(&cone, &forbidden);
        assert_eq!(ps.extraction_method, "cone-structure-sieve");
        assert_eq!(ps.delta, vec!["sorryAx"]);
    }

    #[test]
    fn test_sieve_empty_cone() {
        let ps = run_sieve(&[], &[]);
        assert_eq!(ps.extraction_method, "none");
        assert!(ps.delta.is_empty());
    }
}