//! JSON Schema Draft 2020-12 validator for Lawfulness Tuples.

use jsonschema::Validator;
use serde_json::Value;

/// Raw embedded schema string for `lawfulness_tuple.schema.json`.
pub const LAWFULNESS_TUPLE_SCHEMA_STR: &str =
    include_str!("../../../schemas/lawfulness_tuple.schema.json");

/// Error indicating failure during schema validation.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct SchemaValidationError {
    /// Detailed validation error messages.
    pub errors: Vec<String>,
}

impl std::fmt::Display for SchemaValidationError {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        write!(f, "Schema validation failed: {}", self.errors.join("; "))
    }
}

impl std::error::Error for SchemaValidationError {}

/// Compiled schema validator instance.
pub struct LawfulnessSchemaValidator {
    validator: Validator,
}

impl Default for LawfulnessSchemaValidator {
    fn default() -> Self {
        Self::new().expect("Embedded lawfulness_tuple.schema.json must compile cleanly")
    }
}

impl LawfulnessSchemaValidator {
    /// Compiles the embedded Draft 2020-12 schema.
    pub fn new() -> Result<Self, String> {
        let schema_value: Value = serde_json::from_str(LAWFULNESS_TUPLE_SCHEMA_STR)
            .map_err(|e| format!("Failed to parse embedded schema JSON: {e}"))?;
        let validator = jsonschema::validator_for(&schema_value)
            .map_err(|e| format!("Failed to compile JSON Schema Draft 2020-12: {e}"))?;
        Ok(Self { validator })
    }

    /// Validates a parsed JSON value against the schema.
    pub fn validate_value(&self, value: &Value) -> Result<(), SchemaValidationError> {
        let mut errors = Vec::new();
        for error in self.validator.iter_errors(value) {
            errors.push(format!("path {}: {}", error.instance_path(), error));
        }

        if errors.is_empty() {
            Ok(())
        } else {
            Err(SchemaValidationError { errors })
        }
    }

    /// Validates a raw JSON string against the schema.
    pub fn validate_json_str(&self, json_str: &str) -> Result<Value, SchemaValidationError> {
        let val: Value = serde_json::from_str(json_str).map_err(|e| SchemaValidationError {
            errors: vec![format!("Malformed JSON: {e}")],
        })?;
        self.validate_value(&val)?;
        Ok(val)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn test_valid_tuple_schema_validation() {
        let validator = LawfulnessSchemaValidator::new().unwrap();
        let valid_tuple = json!({
            "receipt_id": "PRISMPM-PWEH-GATE-v1.0",
            "version": "1.0.0-pirtm",
            "lawfulness_certificate": {
                "pweh_hash": "a1b2c3d4e5f60718293a4b5c6d7e8f90a1b2c3d4e5f60718293a4b5c6d7e8f90",
                "poseidon_hash": "b1b2c3d4e5f60718293a4b5c6d7e8f90a1b2c3d4e5f60718293a4b5c6d7e8f90",
                "sha256_hash": "c1b2c3d4e5f60718293a4b5c6d7e8f90a1b2c3d4e5f60718293a4b5c6d7e8f90",
                "validity_window": {
                    "nbf": "2026-10-25T00:00:00Z",
                    "exp": "2026-10-26T00:00:00Z"
                },
                "declared_invariants": [
                    "L0_CONTRACTIVITY",
                    "CSL_COMMUTATION",
                    "PRIME_IDENTITY_UNIQUENESS"
                ]
            },
            "policy_budget": {
                "budget": { "num": 1, "den": 10 },
                "measured": { "num": 1, "den": 20 },
                "status": "BUDGETED_NON_COMMUTATION"
            },
            "contraction_witness": {
                "q": { "num": 3, "den": 4 },
                "epsilon": { "num": 1, "den": 10 },
                "spectral_norm_bound": { "num": 7, "den": 10 },
                "lipschitz_constant": { "num": 8, "den": 10 },
                "is_contractive": true
            },
            "provenance_lineage": {
                "prime_channel_index": 3,
                "parent_trace_hash": "d1b2c3d4e5f60718293a4b5c6d7e8f90a1b2c3d4e5f60718293a4b5c6d7e8f90",
                "l_trace_hash": "e1b2c3d4e5f60718293a4b5c6d7e8f90a1b2c3d4e5f60718293a4b5c6d7e8f90",
                "pweh_signature": "0x1234567890abcdef1234567890abcdef"
            }
        });

        assert!(validator.validate_value(&valid_tuple).is_ok());
    }

    #[test]
    fn test_invalid_den_zero_rejected_by_schema() {
        let validator = LawfulnessSchemaValidator::new().unwrap();
        let invalid_tuple = json!({
            "receipt_id": "PRISMPM-PWEH-GATE-v1.0",
            "version": "1.0.0-pirtm",
            "lawfulness_certificate": {
                "pweh_hash": "a1b2c3d4e5f60718293a4b5c6d7e8f90a1b2c3d4e5f60718293a4b5c6d7e8f90",
                "poseidon_hash": "b1b2c3d4e5f60718293a4b5c6d7e8f90a1b2c3d4e5f60718293a4b5c6d7e8f90",
                "sha256_hash": "c1b2c3d4e5f60718293a4b5c6d7e8f90a1b2c3d4e5f60718293a4b5c6d7e8f90",
                "validity_window": {
                    "nbf": "2026-10-25T00:00:00Z",
                    "exp": "2026-10-26T00:00:00Z"
                },
                "declared_invariants": [
                    "L0_CONTRACTIVITY",
                    "CSL_COMMUTATION",
                    "PRIME_IDENTITY_UNIQUENESS"
                ]
            },
            "policy_budget": {
                "budget": { "num": 1, "den": 0 }, // INVALID: den must be >= 1
                "measured": { "num": 1, "den": 20 },
                "status": "BUDGETED_NON_COMMUTATION"
            },
            "contraction_witness": {
                "q": { "num": 3, "den": 4 },
                "epsilon": { "num": 1, "den": 10 },
                "spectral_norm_bound": { "num": 7, "den": 10 },
                "lipschitz_constant": { "num": 8, "den": 10 },
                "is_contractive": true
            },
            "provenance_lineage": {
                "prime_channel_index": 3,
                "parent_trace_hash": "d1b2c3d4e5f60718293a4b5c6d7e8f90a1b2c3d4e5f60718293a4b5c6d7e8f90",
                "l_trace_hash": "e1b2c3d4e5f60718293a4b5c6d7e8f90a1b2c3d4e5f60718293a4b5c6d7e8f90",
                "pweh_signature": "0x1234567890abcdef1234567890abcdef"
            }
        });

        assert!(validator.validate_value(&invalid_tuple).is_err());
    }
}
