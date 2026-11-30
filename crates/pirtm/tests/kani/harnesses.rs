// Kani Harness: Witness Construction and Envelope Verification
// Verifies memory safety, panic freedom, and functional contracts for PIRTM core operations
// Bound: N=32 (matches PIRTM's fixed witness size)

#![cfg(kani)]

use kani::*;
use pirtm::{PirtmEnvelope, PirtmExpr, PrimeRegistry};
use num_rational::BigRational;
use std::collections::HashMap;

/// Stub for Goldilocks field reduction (f64 -> mod p)
/// Used by stub_float bridge strategy
#[cfg(kani)]
fn stub_mod_p(x: f64, y: f64) -> f64 {
    // Goldilocks prime: p = 2^64 - 2^32 + 1
    // For bounded verification, we model the reduction
    let p = 18446744069414584321.0f64; // 2^64 - 2^32 + 1
    if x.is_finite() && y.is_finite() && y != 0.0 {
        let mut result = x % y;
        if result < 0.0 {
            result += y;
        }
        // Ensure result is in [0, p)
        if result >= p {
            result = result % p;
        }
        result
    } else {
        0.0 // Default for invalid inputs
    }
}

/// Harness: Witness construction and envelope verification
/// Verifies:
/// - Memory safety (no OOB, no UAF, no null deref)
/// - Panic freedom (no unwrap, no overflow, no div-by-zero)
/// - Functional contracts (pre/postconditions, round-trip canonicality)
#[kani::proof]
#[kani::unwind(32)]
fn verify_witness_construction() {
    // Bounded input: source text up to 32 bytes
    let input_len: usize = any();
    assume(input_len <= 32);
    
    let mut source_bytes = vec![0u8; input_len];
    for byte in &mut source_bytes {
        *byte = any();
    }
    
    let source_text = String::from_utf8_lossy(&source_bytes).into_owned();
    
    // Construct PIRTM expression with bounded complexity
    let mut reg = PrimeRegistry::new();
    let var_name = "x"; // Fixed variable for bounded verification
    let prime = reg.resolve(var_name);
    
    let expr = PirtmExpr::FreeVar {
        name: var_name.to_string(),
        prime,
    };
    
    // Create envelope - this exercises the critical path
    let envelope = PirtmEnvelope::new(&source_text, expr, reg);
    
    // Verify integrity - core functional contract
    let integrity_ok = envelope.verify_integrity();
    assert!(integrity_ok, "Envelope integrity verification must pass");
    
    // Verify round-trip serialization
    let json = envelope.to_json_pretty().expect("JSON serialization must succeed");
    let deserialized: PirtmEnvelope = PirtmEnvelope::from_json_str(&json).expect("JSON deserialization must succeed");
    
    // Round-trip preserves equality
    assert!(envelope == deserialized, "Envelope round-trip must preserve equality");
    assert!(deserialized.verify_integrity(), "Deserialized envelope must verify");
}

/// Harness: Prime registry deterministic assignment
/// Verifies prime registry is deterministic and collision-free
#[kani::proof]
#[kani::unwind(16)]
fn verify_prime_registry_determinism() {
    let num_vars: usize = any();
    assume(num_vars <= 16);
    
    let mut reg1 = PrimeRegistry::new();
    let mut reg2 = PrimeRegistry::new();
    
    for i in 0..num_vars {
        let var_name = format!("var{}", i);
        let p1 = reg1.resolve(&var_name);
        let p2 = reg2.resolve(&var_name);
        assert!(p1 == p2, "Prime assignment must be deterministic");
    }
    
    // Verify no collisions
    let mut seen = HashMap::new();
    for (name, prime) in reg1.entries() {
        assert!(!seen.contains_key(prime), "Prime collision detected");
        seen.insert(*prime, name.clone());
    }
}

/// Harness: CRMF seal stability
/// Verifies that equivalent expressions produce identical seals
#[kani::proof]
#[kani::unwind(16)]
fn verify_crmf_seal_stability() {
    let num_vars: usize = any();
    assume(num_vars <= 8);
    
    let mut reg1 = PrimeRegistry::new();
    let mut reg2 = PrimeRegistry::new();
    
    // Build equivalent expressions with same variable order
    for i in 0..num_vars {
        let var_name = format!("v{}", i);
        reg1.resolve(&var_name);
        reg2.resolve(&var_name);
    }
    
    // Simple rational expression
    let coeff = BigRational::new(1i64.into(), 2i64.into());
    let var_prime = reg1.get("v0").unwrap_or(19);
    
    let expr1 = PirtmExpr::Scale {
        coefficient: coeff.clone(),
        expr: Box::new(PirtmExpr::FreeVar {
            name: "v0".to_string(),
            prime: var_prime,
        }),
    };
    
    let var_prime2 = reg2.get("v0").unwrap_or(19);
    let expr2 = PirtmExpr::Scale {
        coefficient: coeff,
        expr: Box::new(PirtmExpr::FreeVar {
            name: "v0".to_string(),
            prime: var_prime2,
        }),
    };
    
    let seal1 = pirtm::crmf::seal_hex(&expr1, &reg1);
    let seal2 = pirtm::crmf::seal_hex(&expr2, &reg2);
    
    assert!(seal1 == seal2, "CRMF seal must be stable across equivalent registries");
}

/// Harness: Envelope integrity with corrupted data
/// Verifies that verify_integrity correctly detects corruption
#[kani::proof]
#[kani::unwind(8)]
fn verify_envelope_integrity_detection() {
    let mut reg = PrimeRegistry::new();
    let prime = reg.resolve("x");
    let expr = PirtmExpr::FreeVar {
        name: "x".to_string(),
        prime,
    };
    
    let envelope = PirtmEnvelope::new("test source", expr, reg);
    
    // Valid envelope must verify
    assert!(envelope.verify_integrity(), "Valid envelope must verify");
    
    // Corrupted envelope must not verify
    let mut corrupted = envelope.clone();
    corrupted.crmf_digest = "corrupted".to_string();
    assert!(!corrupted.verify_integrity(), "Corrupted envelope must fail verification");
}

/// Harness: Binary operation construction
/// Verifies memory safety for binary operations
#[kani::proof]
#[kani::unwind(16)]
fn verify_binary_operations() {
    let mut reg = PrimeRegistry::new();
    let p1 = reg.resolve("a");
    let p2 = reg.resolve("b");
    
    let left = PirtmExpr::FreeVar {
        name: "a".to_string(),
        prime: p1,
    };
    let right = PirtmExpr::FreeVar {
        name: "b".to_string(),
        prime: p2,
    };
    
    // Addition
    let add_expr = PirtmExpr::BinaryOp {
        op: pirtm::ast::BinOpKind::Add,
        left: Box::new(left.clone()),
        right: Box::new(right.clone()),
    };
    
    // Multiplication
    let mul_expr = PirtmExpr::BinaryOp {
        op: pirtm::ast::BinOpKind::Mul,
        left: Box::new(left),
        right: Box::new(right),
    };
    
    let env_add = PirtmEnvelope::new("a+b", add_expr, reg.clone());
    let env_mul = PirtmEnvelope::new("a*b", mul_expr, reg);
    
    assert!(env_add.verify_integrity(), "Addition envelope must verify");
    assert!(env_mul.verify_integrity(), "Multiplication envelope must verify");
}

/// Harness: Fixpoint unroll with Lipschitz witness
/// Verifies contractivity witness handling
#[kani::proof]
#[kani::unwind(8)]
fn verify_fixpoint_unroll() {
    let mut reg = PrimeRegistry::new();
    let body = PirtmExpr::FreeVar {
        name: "x".to_string(),
        prime: reg.resolve("x"),
    };
    
    let coeff = BigRational::new(1i64.into(), 2i64.into());
    let lip = BigRational::new(1i64.into(), 2i64.into()); // Contractive: 1/2 < 1
    
    let unroll_expr = PirtmExpr::Unroll {
        kind: pirtm::ast::FixpointKind::Mu,
        steps: 10,
        seed: coeff.clone(),
        lip: lip.clone(),
        body: Box::new(body),
        witness: Some(pirtm::ast::LipschitzWitness {
            constant: lip,
            proof_tag: "contractive".to_string(),
        }),
    };
    
    let envelope = PirtmEnvelope::new("μx. 1/2 * x", unroll_expr, reg);
    assert!(envelope.verify_integrity(), "Fixpoint envelope must verify");
}

/// Harness: Tensor node with witness
/// Verifies tensor node construction and witness attachment
#[kani::proof]
#[kani::unwind(8)]
fn verify_tensor_node() {
    let mut reg = PrimeRegistry::new();
    let body = PirtmExpr::FreeVar {
        name: "x".to_string(),
        prime: reg.resolve("x"),
    };
    
    let tensor_expr = PirtmExpr::TensorNode {
        operator: "conv2d".to_string(),
        prime: reg.resolve("w"),
        subs: vec![],
        sups: vec![],
        body: Box::new(body),
        witness: Some(pirtm::ast::Witness {
            tag: "tensor_witness".to_string(),
            payload: "proof_data".to_string(),
        }),
    };
    
    let envelope = PirtmEnvelope::new("tensor", tensor_expr, reg);
    assert!(envelope.verify_integrity(), "Tensor envelope must verify");
}

/// Configuration for Kani verification
#[cfg(kani)]
#[kani::proof]
#[kani::unwind(32)]
fn verify_all_operations() {
    // Run all individual verifications in sequence
    verify_witness_construction();
    verify_prime_registry_determinism();
    verify_crmf_seal_stability();
    verify_envelope_integrity_detection();
    verify_binary_operations();
    verify_fixpoint_unroll();
    verify_tensor_node();
}

#[cfg(test)]
mod kani_stub_tests {
    use super::*;
    
    #[test]
    fn test_stub_mod_p_basic() {
        // Test that stub compiles and runs
        let result = stub_mod_p(100.0, 7.0);
        assert_eq!(result, 2.0);
    }
}