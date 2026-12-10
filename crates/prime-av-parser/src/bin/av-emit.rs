use prime_av_parser::{AvFile, AvHeader, AvMetadata, TensorResult, TensorValue};
use sha2::{Digest, Sha256};
use std::fs;
use std::path::{Path, PathBuf};

/// Computes the UOR-ADDR κ-label for a file's bytes: `sha256:<64hex lowercase>`.
/// The `sha256:` prefix makes the address typed and comparable across encoders
/// (ADR-0069 / ADR-0071).
fn content_hash(path: &Path) -> String {
    let bytes = fs::read(path).expect("read input");
    format!("sha256:{:x}", Sha256::digest(&bytes))
}

/// Emits a `prism/av/1` `.av` transport record manifest for a rust-av
/// compilation unit. Invoked by rust-av's build via CLI boundary (separate
/// workspace; no path dependency).
///
/// Emits the line-based `.av` format (ADR-0070 / ADR-0040):
///   av: PIRTM-AV 1 <content_hash> <holo_hash> <source_hash>
///   tensors:
///     <name>: "<value>"
///   meta:
///     <key>: "<value>"
///   end:
fn main() {
    let args: Vec<String> = std::env::args().collect();
    if args.len() < 3 {
        eprintln!("usage: av-emit <source.pirtm> <payload> [output.av]");
        std::process::exit(2);
    }
    let source = PathBuf::from(&args[1]);
    let payload_path = PathBuf::from(&args[2]);
    let output = if args.len() > 3 {
        PathBuf::from(&args[3])
    } else {
        source.with_extension("av")
    };

    let ch = content_hash(&source);
    let ph = content_hash(&payload_path);

    let av = AvFile {
        header: AvHeader {
            magic: "PIRTM-AV".into(),
            version: "1".into(),
            content_hash: ch.clone(),
            holo_hash: ph,
            source_hash: ch,
        },
        tensors: vec![TensorResult {
            name: "compiled_unit".into(),
            value: TensorValue::String(payload_path.display().to_string()),
            annotation: Some("emitted by rust-av + prime-av-parser".to_string()),
        }],
        metadata: AvMetadata {
            fields: vec![
                ("compiler".into(), "rust-av".into()),
                ("backend".into(), "rustc_codegen_pirtm".into()),
            ],
        },
    };

    // Serialize to line-based .av text, then round-trip parse to validate.
    let text = av_to_text(&av);
    let _reparsed: AvFile = prime_av_parser::parse(&text).expect("self-validating av manifest");

    fs::write(&output, &text).expect("write av manifest");
    println!("{}", output.display());
}

/// Serialize an `AvFile` to the line-based `.av` transport record format.
fn av_to_text(av: &AvFile) -> String {
    let mut s = String::new();
    s.push_str(&format!(
        "av: {} {} {} {} {}\n",
        av.header.magic,
        av.header.version,
        av.header.content_hash,
        av.header.holo_hash,
        av.header.source_hash
    ));
    s.push_str("tensors:\n");
    for t in &av.tensors {
        let value = match &t.value {
            TensorValue::Number(n) => n.to_string(),
            TensorValue::String(v) => format!("\"{}\"", v),
            TensorValue::Array(items) => {
                format!("[{}]", items.iter().map(vstr).collect::<Vec<_>>().join(", "))
            }
            TensorValue::Object(pairs) => {
                format!(
                    "{{{}}}",
                    pairs
                        .iter()
                        .map(|(k, v)| format!("{}: {}", k, vstr(v)))
                        .collect::<Vec<_>>()
                        .join(", ")
                )
            }
        };
        s.push_str(&format!("  {}: {}\n", t.name, value));
    }
    s.push_str("meta:\n");
    for (k, v) in &av.metadata.fields {
        s.push_str(&format!("  {}: \"{}\"\n", k, v));
    }
    s.push_str("end:\n");
    s
}

/// Render a `TensorValue` as a scalar string for array/object display.
fn vstr(v: &TensorValue) -> String {
    match v {
        TensorValue::Number(n) => n.to_string(),
        TensorValue::String(s) => format!("\"{}\"", s),
        TensorValue::Array(_) => "[...]".into(),
        TensorValue::Object(_) => "{...}".into(),
    }
}
