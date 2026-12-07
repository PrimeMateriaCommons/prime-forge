use crate::error::{AvLockfileError, LockfileState, LockfileValidationResult};
use serde_json::Value;

pub fn validate_av_toml(toml_text: &str) -> Result<(), AvLockfileError> {
    let schema_text = include_str!(
        "../../../docs/adr/artifact-family/schemas/av.toml.schema.json"
    );
    let schema: Value =
        serde_json::from_str(schema_text).map_err(AvLockfileError::Json)?;

    let compiled = jsonschema::Validator::new(&schema)
        .map_err(|e| AvLockfileError::SchemaValidation(e.to_string()))?;
    // Parse TOML to JSON for schema validation.
    let value: toml::Value = toml::from_str(toml_text)
        .map_err(|e| AvLockfileError::TomlParse {
            line: 0,
            col: 0,
            message: e.to_string(),
        })?;

    let json_value = toml_to_json(&value);

    compiled
        .validate(&json_value)
        .map_err(|e| AvLockfileError::SchemaValidation(e.to_string()))?;

    Ok(())
}

/// Detect the state of an `av.lock` lockfile and validate state-dependent fields.
///
/// Implements the state detection algorithm from ADR-0006:
/// - no attestation → `pre-build`
/// - attestation present + manifest_hash matches → `post-build`
/// - attestation present + manifest_hash mismatch → `stale`
///
/// State-dependent rules:
/// - `pre-build`: attestation.content_hash forbidden → `Malformed`
/// - `post-build`: attestation.content_hash + attestation.holo_hash required → `Malformed`
/// - `stale`: manifest_hash mismatch → `Stale` verdict (distinct from `Malformed`)
pub fn validate_av_lock(
    lock_text: &str,
    current_manifest_hash: &str,
) -> Result<LockfileValidationResult, AvLockfileError> {
    let schema_text = include_str!(
        "../../../docs/adr/artifact-family/schemas/av.lock.schema.json"
    );
    let schema: Value =
        serde_json::from_str(schema_text).map_err(AvLockfileError::Json)?;

    let compiled = jsonschema::Validator::new(&schema)
        .map_err(|e| AvLockfileError::SchemaValidation(e.to_string()))?;

    let value: Value = serde_json::from_str(lock_text).map_err(AvLockfileError::Json)?;

    // Run JSON schema validation first (catches state-dependent field rules).
    compiled
        .validate(&value)
        .map_err(|e| AvLockfileError::SchemaValidation(e.to_string()))?;

    // Extract state from lock.
    let state = value
        .get("lock")
        .and_then(|l| l.get("state"))
        .and_then(|s| s.as_str())
        .ok_or_else(|| AvLockfileError::Malformed("lock.state is required".to_string()))?;

    let manifest_hash = value
        .get("source")
        .and_then(|s| s.get("manifest_hash"))
        .and_then(|h| h.as_str())
        .ok_or_else(|| AvLockfileError::Malformed("source.manifest_hash is required".to_string()))?;

    let attestation = value.get("attestation");
    let attestation_present = attestation.is_some();

    let detected_state = match state {
        "pre-build" => {
            // attestation.content_hash is forbidden in pre-build (schema enforces).
            LockfileState::PreBuild
        }
        "post-build" => {
            // attestation.content_hash + holo_hash required (schema enforces).
            LockfileState::PostBuild
        }
        "stale" => LockfileState::Stale,
        other => {
            return Err(AvLockfileError::Malformed(format!(
                "unknown lock state {other:?}"
            )))
        }
    };

    // State detection: compare manifest_hash to current manifest.
    // If declared state is post-build but manifest_hash mismatches → Stale.
    if detected_state == LockfileState::PostBuild && manifest_hash != current_manifest_hash {
        return Ok(LockfileValidationResult {
            state: LockfileState::Stale,
            attestation_present,
        });
    }

    Ok(LockfileValidationResult {
        state: detected_state,
        attestation_present,
    })
}

/// Convert a TOML value to a JSON value for schema validation.
fn toml_to_json(value: &toml::Value) -> Value {
    match value {
        toml::Value::String(s) => Value::String(s.clone()),
        toml::Value::Integer(i) => Value::Number(serde_json::Number::from(*i)),
        toml::Value::Float(f) => Value::Number(
            serde_json::Number::from_f64(*f).unwrap_or(serde_json::Number::from(0)),
        ),
        toml::Value::Boolean(b) => Value::Bool(*b),
        toml::Value::Array(arr) => Value::Array(
            arr.iter().map(toml_to_json).collect(),
        ),
        toml::Value::Table(table) => Value::Object(
            table
                .iter()
                .map(|(k, v)| (k.clone(), toml_to_json(v)))
                .collect(),
        ),
        toml::Value::Datetime(dt) => Value::String(dt.to_string()),
    }
}
