//! .av JSON Schema Validator - Shared Module
//! 
//! Shared functionality for converting `.av` text to JSON for schema validation.

use jsonschema::{JSONSchema, ValidationError};
use serde_json::Value;
use std::fs;
use std::path::PathBuf;
use thiserror::Error;

#[derive(Error, Debug)]
pub enum ValidatorError {
    #[error("JSON parse failed: {0}")]
    JsonParse(#[from] serde_json::Error),
    #[error("IO error: {0}")]
    Io(#[from] std::io::Error),
    #[error("Validation failed: {0}")]
    Validation(String),
    #[error("Schema compile failed: {0}")]
    SchemaCompile(#[from] ValidationError<'static>),
}

pub fn av_to_json(input: &str) -> Result<Value, ValidatorError> {
    // Parse the line-based .av format into JSON for schema validation
    let mut lines = input.lines().peekable();
    
    // Parse header
    let header_line = lines.next().ok_or_else(|| ValidatorError::Validation("Missing header line".into()))?;
    let header_parts: Vec<&str> = header_line.split_whitespace().collect();
    
    // Handle malformed headers (missing hashes) by producing JSON that fails schema validation
    // We need at least "av: PIRTM-AV 1" to proceed
    if header_parts.len() < 3 || header_parts[0] != "av:" || header_parts[1] != "PIRTM-AV" {
        return Err(ValidatorError::Validation(format!("Invalid header: {}", header_line)));
    }
    
    let version = if header_parts.len() > 2 { header_parts[2] } else { "" };
    let content_hash = if header_parts.len() > 3 { header_parts[3] } else { "" };
    let holo_hash = if header_parts.len() > 4 { header_parts[4] } else { "" };
    let source_hash = if header_parts.len() > 5 { header_parts[5] } else { "" };
    
    let av_header = vec![
        Value::String(header_parts[1].to_string()), // magic
        Value::String(version.to_string()),         // version
        Value::String(content_hash.to_string()),    // content_hash
        Value::String(holo_hash.to_string()),       // holo_hash
        Value::String(source_hash.to_string()),     // source_hash
    ];
    
    // Parse tensors block
    let mut tensors = serde_json::Map::new();
    let mut in_tensors = false;
    
    while let Some(line) = lines.next() {
        let trimmed = line.trim();
        if trimmed == "tensors:" {
            in_tensors = true;
            continue;
        }
        if trimmed == "meta:" || trimmed == "q_sqd:" {
            in_tensors = false;
            continue;
        }
        if trimmed == "end:" {
            break;
        }
        
        if in_tensors && !trimmed.is_empty() {
            if let Some((name, value)) = trimmed.split_once(':') {
                let name = name.trim();
                let value = value.trim();
                tensors.insert(name.to_string(), parse_tensor_value(value)?);
            }
        }
    }
    
    // Parse meta block (re-read lines since we consumed them)
    let mut lines = input.lines().peekable();
    let mut meta = serde_json::Map::new();
    let mut in_meta = false;
    
    while let Some(line) = lines.next() {
        let trimmed = line.trim();
        if trimmed == "meta:" {
            in_meta = true;
            continue;
        }
        if trimmed == "end:" {
            break;
        }
        if in_meta && !trimmed.is_empty() {
            if let Some((key, val)) = trimmed.split_once(':') {
                let key = key.trim();
                let val = val.trim().trim_matches('"');
                meta.insert(key.to_string(), Value::String(val.to_string()));
            }
        }
    }
    
    Ok(serde_json::json!({
        "av": av_header,
        "tensors": tensors,
        "meta": meta,
        "end": true
    }))
}

fn parse_tensor_value(s: &str) -> Result<Value, ValidatorError> {
    let s = s.trim();
    // String literal
    if s.starts_with('"') && s.ends_with('"') {
        return Ok(Value::String(s[1..s.len()-1].to_string()));
    }
    // Array
    if s.starts_with('[') && s.ends_with(']') {
        let inner = &s[1..s.len()-1].trim();
        if inner.is_empty() {
            return Ok(Value::Array(vec![]));
        }
        let items: Result<Vec<Value>, _> = inner.split(',')
            .map(|item| parse_tensor_value(item.trim()))
            .collect();
        return Ok(Value::Array(items?));
    }
    // Object
    if s.starts_with('{') && s.ends_with('}') {
        let inner = &s[1..s.len()-1].trim();
        if inner.is_empty() {
            return Ok(Value::Object(serde_json::Map::new()));
        }
        let mut map = serde_json::Map::new();
        for pair in inner.split(',') {
            if let Some((k, v)) = pair.split_once(':') {
                let k = k.trim().trim_matches('"');
                let v = parse_tensor_value(v.trim())?;
                map.insert(k.to_string(), v);
            }
        }
        return Ok(Value::Object(map));
    }
    // Number
    if let Ok(num) = s.parse::<f64>() {
        return Ok(Value::Number(serde_json::Number::from_f64(num).unwrap()));
    }
    Err(ValidatorError::Validation(format!("Cannot parse tensor value: {}", s)))
}

pub fn load_schema() -> Result<JSONSchema, ValidatorError> {
    let schema_json = include_str!("../av-schema.json");
    let schema_value: Value = serde_json::from_str(schema_json)?;
    let compiled = jsonschema::validator_for(&schema_value)?;
    Ok(compiled)
}

pub fn validate_av_file(path: &PathBuf, schema: &JSONSchema) -> Result<(), ValidatorError> {
    let content = fs::read_to_string(path)?;
    let json = av_to_json(&content)?;
    
    let result = schema.validate(&json);
    if let Err(errors) = result {
        let msgs: Vec<String> = errors.map(|e| e.to_string()).collect();
        return Err(ValidatorError::Validation(msgs.join("; ")));
    }
    Ok(())
}
