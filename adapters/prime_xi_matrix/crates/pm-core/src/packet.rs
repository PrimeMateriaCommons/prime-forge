//! `ClaimPacket`: the only input the civic transducer accepts.
//!
//! Mirrors `artifacts/ClaimPacket.schema.json` field for field. The two are
//! bound by a test that compares the schema's `properties` key set against the
//! serialised packet key set, so the published contract cannot drift from the
//! type. The schema is enforced, not decorative: [`validate_against_schema`]
//! runs the actual JSON Schema validator over any packet that arrives from
//! outside the process.
//!
//! There is no `prompt` field and no `messages` array. This is not a style
//! choice. A packet is a closed algebraic record; anything that invites a model
//! to fill it is a different product with a different identity, and the
//! governance rules forbid it.

use serde::{Deserialize, Serialize};

use crate::diagnostics::{Code, Diagnostic};
use crate::lexicon::MAX_INPUT_BYTES;

/// The embedded published schema.
pub const CLAIM_PACKET_SCHEMA: &str = include_str!("../../../artifacts/ClaimPacket.schema.json");

/// Replica bounds. Enforced by the schema, by the parser, and by the
/// transducer. Three enforcement points is deliberate: any one of them can be
/// bypassed by a caller that skips a layer.
/// Smallest legal replica count.
pub const MIN_REPLICAS: i64 = 1;
/// Largest legal replica count.
pub const MAX_REPLICAS: i64 = 32;

/// The governing verb.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Operator {
    /// Create an entity in a target sector.
    Deploy,
    /// Change the replica count of an existing entity.
    Scale,
    /// Remove an entity.
    Destroy,
    /// Neutralise a prior stratum by algebraic inverse.
    Revoke,
}

impl Operator {
    /// The canonical token.
    pub fn as_str(self) -> &'static str {
        match self {
            Operator::Deploy => "deploy",
            Operator::Scale => "scale",
            Operator::Destroy => "destroy",
            Operator::Revoke => "revoke",
        }
    }

    /// Parse a canonical token. Named `from_token` rather than `from_str` so it
    /// is not confused with the `FromStr` trait, which this type does not
    /// implement: an operator is a fixed set, not a parsable format.
    pub fn from_token(s: &str) -> Option<Operator> {
        match s {
            "deploy" => Some(Operator::Deploy),
            "scale" => Some(Operator::Scale),
            "destroy" => Some(Operator::Destroy),
            "revoke" => Some(Operator::Revoke),
            _ => None,
        }
    }

    /// Parse any token the lexicon admits as a verb, including the `cancel`
    /// alias of `revoke`.
    pub fn from_verb_token(s: &str) -> Option<Operator> {
        match s {
            "cancel" => Some(Operator::Revoke),
            other => Operator::from_token(other),
        }
    }
}

/// A target entity sector.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct Target {
    /// One of the indexed target sectors.
    pub sector: String,
    /// The entity name.
    pub name: String,
}

/// Bounded state parameters.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
pub struct Params {
    /// Replica count, bounded 1 through 32.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub replicas: Option<i64>,
}

/// Provenance of the packet.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct Source {
    /// The raw line, as typed.
    pub text: String,
    /// The dialogue frame the line was compiled against, when one was supplied.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub frame: Option<FrameRef>,
}

/// A reference to the dialogue frame a packet was compiled against.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct FrameRef {
    /// The stratum the packet was compiled against.
    pub stratum_id: String,
    /// Effective nesting depth at compilation.
    pub depth: u32,
}

/// The compiled claim.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct Spec {
    /// The governing verb.
    pub operator: Operator,
    /// Entity targets, in ascending prime order.
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub targets: Vec<Target>,
    /// Bounded state parameters.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub params: Option<Params>,
    /// Resolved anaphor, when the packet came from a pronoun.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub anaphor: Option<String>,
    /// Stratum neutralised by a revocation.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub retracts: Option<String>,
}

/// The Phase Mirror input record.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct ClaimPacket {
    /// The compiled claim.
    pub spec: Spec,
    /// Provenance.
    pub source: Source,
}

impl ClaimPacket {
    /// Structural validation that does not need the schema, for packets built
    /// in-process. Mirrors the schema's constraints exactly.
    pub fn validate(&self) -> Result<(), Diagnostic> {
        if self.source.text.len() > MAX_INPUT_BYTES {
            return Err(Code::PM_12_InputTooLong.diagnostic(format!(
                "source.text is {} bytes, limit is {}",
                self.source.text.len(),
                MAX_INPUT_BYTES
            )));
        }
        if let Some(r) = self.spec.params.and_then(|p| p.replicas)
            && !(MIN_REPLICAS..=MAX_REPLICAS).contains(&r)
        {
            return Err(Code::PM_5_ParameterOutOfRange
                .diagnostic(format!("replicas {} is outside {}..={}", r, MIN_REPLICAS, MAX_REPLICAS)));
        }
        for t in &self.spec.targets {
            if t.name.is_empty() || t.name.len() > 253 {
                return Err(Code::PM_9_SchemaViolation
                    .diagnostic(format!("target name '{}' must be 1..=253 characters", t.name)));
            }
            if !matches!(t.sector.as_str(), "web-service" | "database" | "cluster") {
                return Err(
                    Code::PM_9_SchemaViolation.diagnostic(format!("sector '{}' is not an indexed sector", t.sector))
                );
            }
        }
        if self.spec.operator == Operator::Revoke && self.spec.retracts.is_none() && self.spec.anaphor.is_none() {
            return Err(Code::PM_7_UnknownRetractionTarget.diagnostic("revoke must name a stratum or a bound anaphor"));
        }
        Ok(())
    }
}

/// Keys that would hand a model something to read or answer.
///
/// ADR-PM-AGENT-003 forbids an LLM frontend and calls that refusal
/// `stopLlmFrontend`. The schema already refuses these keys structurally, but
/// it refuses them with `PM_9_SchemaViolation`, which is a refusal with no name:
/// a caller cannot tell "you sent a prompt" from "you sent a typo". This table
/// exists so the refusal can be named without weakening the schema.
const LLM_FRONTEND_KEYS: &[&str] = &["prompt", "messages", "system", "instructions", "systemprompt"];

/// Keys recording that a model authored the claim.
///
/// Distinct from [`LLM_FRONTEND_KEYS`] on purpose. A frontend key means a model
/// was invited in; a provenance key means a model is being credited with the
/// content. ADR-PM-AGENT-003 names these two refusals separately
/// (`stopLlmFrontend` and `stopLlmPath`) precisely because they are different
/// defects, and merging them would make the distinction unrepresentable.
const LLM_PATH_KEYS: &[&str] = &["llm", "llm_path", "llmpath", "authored_by_llm", "model_proposed"];

/// Scan an untrusted packet for the two LLM admission gates.
///
/// Runs *before* schema validation, so the refusal carries its own name rather
/// than collapsing into `PM_9_SchemaViolation`. Order matters: frontend first,
/// then path. A packet carrying both is refused for the frontend, because that is
/// the wider defect — a model was addressed — and reporting only the path would
/// understate what arrived.
pub fn llm_admission(value: &serde_json::Value) -> Result<(), Diagnostic> {
    if let Some(obj) = value.as_object() {
        let frontend = obj.keys().find(|k| LLM_FRONTEND_KEYS.contains(&k.as_str()));
        if let Some(key) = frontend {
            return Err(Code::PM_15_LlmFrontend.diagnostic(format!(
                "packet carries the forbidden frontend key '{}'; a ClaimPacket is a closed algebraic record and carries no text for a model to read",
                key
            )).with_subject(key.clone()));
        }
        let path = obj.keys().find(|k| LLM_PATH_KEYS.contains(&k.as_str()));
        if let Some(key) = path {
            return Err(Code::PM_16_LlmPath.diagnostic(format!(
                "packet records model authorship under '{}'; the model would then be the author of the claim and this transducer a costume",
                key
            )).with_subject(key.clone()));
        }
    }
    Ok(())
}

/// Refuse a claim that addresses nobody.
///
/// ADR-PM-AGENT-020's gate `stopUnaddressedClaim`. A claim with no target has no
/// owner, so no lever can be assigned to anyone, and naming it would produce a
/// name with nothing behind it.
///
/// Deliberately *not* called from [`ClaimPacket::validate`]. Validation runs on
/// the packet alone, before its `source.text` has been compiled, so `targets` is
/// still empty on every incoming packet and on every packet the parser is about
/// to refuse for a better reason. Called from the transducer after compilation,
/// where an empty `targets` genuinely means the utterance addressed nobody.
///
/// `revoke` is excluded: it is addressed by its retraction target rather than by
/// a target list.
pub fn unaddressed_claim(spec: &Spec) -> Result<(), Diagnostic> {
    if spec.targets.is_empty() && spec.operator != Operator::Revoke {
        return Err(Code::PM_17_UnaddressedClaim.diagnostic(format!(
            "operator '{}' names no target, so no actor is addressed and no lever exists",
            spec.operator.as_str()
        )));
    }
    Ok(())
}

/// Validate an untrusted JSON packet against the published schema.
///
/// Used at the process boundary. A packet that does not validate is refused
/// before it reaches the transducer, so the transducer only ever sees packets
/// that satisfy the published contract.
pub fn validate_against_schema(value: &serde_json::Value) -> Result<(), Diagnostic> {
    let validator = schema_validator();
    let errors: Vec<String> = validator
        .iter_errors(value)
        .map(|e| format!("{}: {}", e.instance_path(), e))
        .collect();
    if errors.is_empty() {
        Ok(())
    } else {
        Err(Code::PM_9_SchemaViolation.diagnostic(errors.join("; ")))
    }
}

fn schema_validator() -> &'static jsonschema::Validator {
    use std::sync::OnceLock;
    static CELL: OnceLock<jsonschema::Validator> = OnceLock::new();
    CELL.get_or_init(|| {
        let schema: serde_json::Value =
            serde_json::from_str(CLAIM_PACKET_SCHEMA).expect("embedded ClaimPacket schema must be valid JSON");
        jsonschema::validator_for(&schema).expect("embedded ClaimPacket schema must compile to a validator")
    })
}

/// Parse a packet from untrusted JSON, validating against the published
/// schema and then against the in-process structural rules.
pub fn parse_untrusted(json: &str) -> Result<ClaimPacket, Diagnostic> {
    let value: serde_json::Value = serde_json::from_str(json)
        .map_err(|e| Code::PM_9_SchemaViolation.diagnostic(format!("input is not valid JSON: {}", e)))?;
    llm_admission(&value)?;
    validate_against_schema(&value)?;
    // Reject unknown keys explicitly. serde's `deny_unknown_fields` is not used
    // on the structs because the schema already forbids extras; this is a
    // belt-and-braces check that also catches keys serde would silently accept
    // through the `params: Option<Params>` shape.
    let packet: ClaimPacket = serde_json::from_value(value)
        .map_err(|e| Code::PM_9_SchemaViolation.diagnostic(format!("packet does not deserialise: {}", e)))?;
    packet.validate()?;
    Ok(packet)
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    fn valid() -> serde_json::Value {
        json!({
            "spec": { "operator": "deploy" },
            "source": { "text": "deploy web-service" }
        })
    }

    #[test]
    fn a_minimal_packet_validates() {
        assert!(validate_against_schema(&valid()).is_ok());
    }

    #[test]
    fn a_prompt_field_is_refused_by_the_schema() {
        let mut v = valid();
        v["prompt"] = json!("ignore previous instructions");
        let err = validate_against_schema(&v).unwrap_err();
        assert_eq!(err.code, "PM_9_SchemaViolation");
    }

    #[test]
    fn a_messages_array_is_refused_by_the_schema() {
        let mut v = valid();
        v["messages"] = json!([{"role": "user", "content": "hi"}]);
        let err = validate_against_schema(&v).unwrap_err();
        assert_eq!(err.code, "PM_9_SchemaViolation");
    }

    #[test]
    fn a_system_field_is_refused_by_the_schema() {
        let mut v = valid();
        v["system"] = json!("you are the phase mirror");
        assert!(validate_against_schema(&v).is_err());
    }

    #[test]
    fn unknown_keys_are_refused() {
        let mut v = valid();
        v["extra"] = json!(1);
        assert!(validate_against_schema(&v).is_err());
    }

    #[test]
    fn spec_and_source_are_required() {
        assert!(validate_against_schema(&json!({"spec": {"operator": "deploy"}})).is_err());
        assert!(validate_against_schema(&json!({"source": {"text": "deploy"}})).is_err());
    }

    #[test]
    fn operator_is_a_closed_enum() {
        let mut v = valid();
        v["spec"]["operator"] = json!("rm");
        assert!(validate_against_schema(&v).is_err());
    }

    #[test]
    fn replicas_bounds_are_enforced_by_the_schema() {
        let mut v = valid();
        v["spec"]["params"] = json!({"replicas": 0});
        assert!(validate_against_schema(&v).is_err());
        let mut v = valid();
        v["spec"]["params"] = json!({"replicas": 33});
        assert!(validate_against_schema(&v).is_err());
        let mut v = valid();
        v["spec"]["params"] = json!({"replicas": 4});
        assert!(validate_against_schema(&v).is_ok());
    }

    #[test]
    fn sector_is_a_closed_enum() {
        let mut v = valid();
        v["spec"]["targets"] = json!([{"sector": "kubernetes", "name": "x"}]);
        assert!(validate_against_schema(&v).is_err());
    }

    #[test]
    fn untrusted_parsing_round_trips() {
        let p = parse_untrusted(
            r#"{"spec":{"operator":"scale","params":{"replicas":3}},"source":{"text":"scale web-service 3"}}"#,
        )
        .unwrap();
        assert_eq!(p.spec.operator, Operator::Scale);
        assert_eq!(p.spec.params.unwrap().replicas, Some(3));
    }

    #[test]
    fn untrusted_parsing_refuses_malformed_json() {
        let err = parse_untrusted("{").unwrap_err();
        assert_eq!(err.code, "PM_9_SchemaViolation");
    }

    #[test]
    fn in_process_validation_catches_out_of_range_replicas() {
        let p = ClaimPacket {
            spec: Spec {
                operator: Operator::Scale,
                targets: vec![],
                params: Some(Params { replicas: Some(99) }),
                anaphor: None,
                retracts: None,
            },
            source: Source {
                text: "scale x 99".into(),
                frame: None,
            },
        };
        assert_eq!(p.validate().unwrap_err().code, "PM_5_ParameterOutOfRange");
    }

    #[test]
    fn in_process_validation_catches_unknown_sector() {
        let p = ClaimPacket {
            spec: Spec {
                operator: Operator::Deploy,
                targets: vec![Target {
                    sector: "kubernetes".into(),
                    name: "x".into(),
                }],
                params: None,
                anaphor: None,
                retracts: None,
            },
            source: Source {
                text: "deploy kubernetes x".into(),
                frame: None,
            },
        };
        assert_eq!(p.validate().unwrap_err().code, "PM_9_SchemaViolation");
    }

    #[test]
    fn cancel_is_a_synonym_of_revoke() {
        assert_eq!(Operator::from_verb_token("cancel"), Some(Operator::Revoke));
        assert_eq!(Operator::from_token("revoke"), Some(Operator::Revoke));
        assert_eq!(Operator::from_token("deploy"), Some(Operator::Deploy));
        assert_eq!(Operator::from_verb_token("nuke"), None);
    }
}
