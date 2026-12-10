//! Parser for `.av` transport record files (ADR-0035, ADR-0040).
//!
//! A `.av` file is a transport record:
//!   origin → payload → proof reference
//! where origin is `content_hash`, payload is the tensor block, and proof
//! reference is `holo_hash` (the `.holo` bill of lading).

pub mod ast;
pub mod av_schema;
pub mod docker_av;
mod error;
mod parser;

pub use ast::{AvFile, AvHeader, AvMetadata, TensorResult, TensorValue};
pub use av_schema::{av_to_json, load_schema, validate_av_file};
pub use docker_av::{DockerAvEnvelope, DockerAvError};
pub use error::AvError;
/// IANA registration is a separate operational step; the spec registers this string.
pub const AV_MIME_TYPE: &str = "application/vnd.pirtm.av+json";

/// Convert `.av` text to JSON for schema validation (test helper).
#[cfg(test)]
pub fn av_to_json_for_schema(input: &str) -> Option<serde_json::Value> {
    av_to_json(input).ok()
}

/// Load the compiled JSON schema validator for `.av` format.
#[cfg(test)]
pub fn av_schema_validator() -> Option<jsonschema::JSONSchema> {
    load_schema().ok()
}
/// Returns `Err(AvError)` for any malformed input. Every error variant is a
/// `Malformed` verdict per ADR-0001 premise #6.
pub fn parse(input: &str) -> Result<AvFile, AvError> {
    parser::parse(input)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn mime_type_is_declared() {
        assert_eq!(AV_MIME_TYPE, "application/vnd.pirtm.av+json");
        assert!(AV_MIME_TYPE.starts_with("application/vnd.pirtm.av"));
    }
}
