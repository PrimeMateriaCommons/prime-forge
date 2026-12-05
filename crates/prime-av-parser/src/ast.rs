use serde::{Deserialize, Serialize};

/// A parsed `.av` transport record file.
///
/// Fields mirror ADR-0040:
///   - `origin` — the `content_hash`, traceability back to the `.pirtm` source pin
///   - `destination` — the content address carried by `holo_hash`
///   - `payload` — the tensor results
///   - `proof_reference` — the `holo_hash`, the `.holo` bill of lading
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct AvFile {
    pub header: AvHeader,
    pub tensors: Vec<TensorResult>,
    pub metadata: AvMetadata,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct AvHeader {
    pub magic: String,
    pub version: String,
    pub content_hash: String,
    pub holo_hash: String,
    pub source_hash: String,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct TensorResult {
    pub name: String,
    pub value: TensorValue,
    pub annotation: Option<String>,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub enum TensorValue {
    Number(f64),
    String(String),
    Array(Vec<TensorValue>),
    Object(Vec<(String, TensorValue)>),
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct AvMetadata {
    pub fields: Vec<(String, String)>,
}
