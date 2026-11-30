//! `pm-mcp` — the Mirror Dissonance MCP surface.
//!
//! # What this is
//!
//! A Model Context Protocol server, speaking JSON-RPC 2.0 over stdio, exposing
//! three read-only tools that wrap the [`mirror_dissonance`] oracle:
//!
//! | Tool | Answers |
//! |------|---------|
//! | `mirror_dissonance_run` | What does the protocol find in this artifacts directory? |
//! | `mirror_dissonance_rules` | Which rules exist, at what version and status? |
//! | `mirror_dissonance_schema` | What shape is the report? |
//!
//! # What this is not, and why each exclusion is deliberate
//!
//! **It is a second `[[bin]]` in `assets/mirror-dissonance`, not a seventh
//! workspace member.** Claim C-001 registers the workspace as exactly six
//! packages. Adding a binary to an existing member changes no package count, no
//! dependency edge, and therefore leaves C-001, C-003, C-004, and C-011 reading
//! exactly as they do today. Adding a crate would have falsified four registered
//! claims on the same commit that added automation, which is the wrong trade for
//! a convenience.
//!
//! **It is stdio only.** There is no `--transport tcp`, no `--ws`, no port. Three
//! of the four MCP trees under `assets/` offer an HTTP or WebSocket listener; a
//! fifth would falsify C-003, which registers that no built-surface member
//! depends on a server crate.
//!
//! **It exposes no tool that writes.** No file creation, no build invocation, no
//! `--output` forwarding, no call into `run()`. The MCP surface reaches the
//! mirror, not the transducer. `pm-core` is not a dependency of this binary, and
//! a tool that named a CNL line would be a step toward the forbidden coat
//! AGENTS.md §6.1 names — a chat surface over the civic interface.
//!
//! **It does not answer `tools/call` before `initialize`.** An earlier server in
//! this tree (`assets/phase-mirror-automation/src/kilo_mcp.rs`) hand-rolls
//! JSON-RPC over stdin lines and answers `tools/list` and `tools/call` with no
//! handshake, so it has no negotiated protocol version and no client
//! capabilities. That is the same defect class as a document that points at
//! content it does not contain, and this server implements the handshake
//! because the protocol version is the thing a client checks.
//!
//! **The nonce is required, and the requirement is not bypassable here.** The
//! oracle's redaction boundary cannot be established without it, so a missing or
//! short nonce refuses rather than degrading to "no secrets were found". A tool
//! that quietly supplied a default would defeat the only thing the MAC in a
//! report attests.
//!
//! # Protocol
//!
//! Implemented: `initialize`, `notifications/initialized`, `ping`, `tools/list`,
//! `tools/call`. Advertised revision is `2024-11-05`, matching the other server
//! in this repository.
//!
//! Unknown methods return a JSON-RPC error rather than silence. Silence would let
//! a client believe a call succeeded.

use std::io::{BufRead, BufReader, Write};
use std::path::Path;
use std::sync::Arc;

use mirror_dissonance::{
    InMemoryBlockCounter, InMemoryFpStore, MirrorDissonanceOracle, NonceRedactor, OracleConfig,
    RuleRegistry, SecretSource, initialize_redactor, schemas::OracleInput, types::Artifacts,
};

/// The MCP protocol revision this server speaks.
const PROTOCOL_VERSION: &str = "2024-11-05";

const SERVER_NAME: &str = "phase-mirror-mirror-dissonance";
const SERVER_VERSION: &str = env!("CARGO_PKG_VERSION");

/// JSON-RPC 2.0.
const JSONRPC: &str = "2.0";

/// The report schema, compiled in so the tool has no filesystem dependency and
/// cannot be pointed at a substituted file.
const REPORT_SCHEMA: &str = include_str!("../../schemas/dissonance-report.schema.json");

fn main() -> std::process::ExitCode {
    // The redactor takes the *name* of the environment variable holding the
    // nonce, not the nonce. Passing the value here reads the variable whose
    // name is the nonce, which is absent, which fails closed — correctly, and
    // for the wrong reason. The CLI's `--nonce-env` names the same variable;
    // this server has no flag for it because an MCP server is configured by its
    // environment, not by arguments.
    const NONCE_ENV: &str = "MIRROR_DISSONANCE_NONCE";

    if let Err(e) = initialize_redactor(SecretSource::Env(NONCE_ENV.to_string())) {
        eprintln!("pm-mcp: cannot establish a redaction boundary from ${NONCE_ENV}: {e}");
        eprintln!("pm-mcp: refusing to serve tools that emit unattestable reports.");
        return std::process::ExitCode::from(mirror_dissonance::exit_codes::USAGE);
    }

    let stdin = std::io::stdin();
    let stdout = std::io::stdout();
    let mut out = stdout.lock();
    let mut input = BufReader::new(stdin.lock());

    if serve(&mut input, &mut out).is_err() {
        return std::process::ExitCode::from(mirror_dissonance::exit_codes::USAGE);
    }
    std::process::ExitCode::SUCCESS
}

/// Read newline-delimited JSON-RPC from `input`, write responses to `output`.
///
/// One JSON value per line, per the MCP stdio transport. Returns `Err` only on
/// an I/O failure on either side; a malformed request is answered with a
/// JSON-RPC error and the loop continues, because one bad message from a client
/// is not a reason to drop a session.
fn serve(input: &mut impl BufRead, output: &mut impl Write) -> std::io::Result<()> {
    let mut initialized = false;

    for line in input.lines() {
        let line = line?;
        if line.trim().is_empty() {
            continue;
        }

        let request: serde_json::Value = match serde_json::from_str(&line) {
            Ok(v) => v,
            Err(e) => {
                // -32700 Parse error. The id is unknown because the message did
                // not parse, which the specification permits.
                write_message(
                    output,
                    &error_response(
                        serde_json::Value::Null,
                        -32700,
                        &format!("invalid JSON: {e}"),
                    ),
                )?;
                continue;
            }
        };

        let method = request.get("method").and_then(|m| m.as_str()).unwrap_or("");

        // A notification carries no id and takes no response. `ping` is
        // permitted as a notification per the specification, so it is not
        // filtered here; a client that sends one simply gets nothing back.
        let Some(id) = request.get("id").cloned() else {
            if method == "notifications/initialized" {
                initialized = true;
            }
            continue;
        };

        let params = request.get("params").cloned().unwrap_or(serde_json::Value::Null);

        let response = match method {
            "initialize" => {
                // The client acknowledges with a notification, which has no id
                // and is handled above. Treat a second `initialize` as a client
                // restarting its handshake, which is legal and idempotent.
                result_response(id, initialize_result())
            }
            "ping" => result_response(id, serde_json::json!({})),
            "tools/list" => result_response(id, serde_json::json!({ "tools": tool_list() })),
            "tools/call" => {
                if !initialized {
                    // -32002, "server not initialized". Answering `tools/call`
                    // without a negotiated protocol version is the defect this
                    // server exists not to repeat; see the module docs on
                    // `assets/phase-mirror-automation/src/kilo_mcp.rs`.
                    error_response(
                        id,
                        -32002,
                        "server not initialized: send `initialize` and wait for its \
                         result before calling tools",
                    )
                } else {
                    call_tool(id, &params)
                }
            }
            other => error_response(id, -32601, &format!("unknown method: {other}")),
        };

        write_message(output, &response)?;
    }
    Ok(())
}

fn initialize_result() -> serde_json::Value {
    serde_json::json!({
        "protocolVersion": PROTOCOL_VERSION,
        "capabilities": {
            // Only tools. This server declares no resources, no prompts, no
            // logging, and no completions, because it implements none of them.
            // Declaring a capability that is not implemented is how a client
            // comes to rely on behaviour that is not there.
            "tools": {}
        },
        "serverInfo": {
            "name": SERVER_NAME,
            "version": SERVER_VERSION
        },
        "instructions": concat!(
            "Read-only access to the Mirror Dissonance oracle. ",
            "Three tools: run the protocol over an artifacts directory, list the rule set, ",
            "read the report schema. No tool writes a file, runs a build, or calls the civic ",
            "transducer. A report is an observation, not an authorisation: PASS means the ",
            "protocol found nothing above threshold, not that a repository is approved."
        )
    })
}

fn tool_list() -> Vec<serde_json::Value> {
    vec![
        serde_json::json!({
            "name": "mirror_dissonance_run",
            "description": concat!(
                "Run the Mirror Dissonance protocol against a directory of repository ",
                "artifacts and return the report. Read-only: nothing is written. ",
                "The `artifacts_dir` must contain at least one recognised file, otherwise ",
                "the run has no evidence and BLOCKS rather than passing — that asymmetry ",
                "is deliberate and means a mistyped path is never read as a clean result. ",
                "Requires a redaction nonce in $MIRROR_DISSONANCE_NONCE; the server refuses ",
                "to start without one."
            ),
            "inputSchema": {
                "type": "object",
                "properties": {
                    "artifacts_dir": {
                        "type": "string",
                        "description": concat!(
                            "Directory to examine. Recognised files, each optional: ",
                            "diffs.txt, branch-protection.json, manifest.json, baseline.json, ",
                            "dissonance-report.schema.json, and any *.yml / *.yaml as workflows. ",
                            "A directory containing none of these is no evidence and blocks."
                        )
                    },
                    "mode": {
                        "type": "string",
                        "enum": ["pull_request", "merge_group", "schedule", "drift_detection", "incident_response"],
                        "default": "pull_request",
                        "description": "Invocation mode. One of exactly five; anything else is refused."
                    },
                    "strict": {
                        "type": "boolean",
                        "default": false,
                        "description": concat!(
                            "Lower thresholds: one finding blocks rather than two. ",
                            "Off by default because it changes whether the advisory ",
                            "`block_recommended` field is effectively enforced, and claim ",
                            "C-010 records that question as deliberately undecided."
                        )
                    },
                    "dry_run": {
                        "type": "boolean",
                        "default": false,
                        "description": "Soften every block to warn. Does not soften the exit code to pass."
                    }
                },
                "required": ["artifacts_dir"],
                "additionalProperties": false
            }
        }),
        serde_json::json!({
            "name": "mirror_dissonance_rules",
            "description": concat!(
                "List the rule set: each rule's id, version, tier, status, and false-positive ",
                "tolerance ceiling, plus the hash over the rule set. Answers 'what does this ",
                "oracle actually check', which is not answerable by reading the rule sources."
            ),
            "inputSchema": {
                "type": "object",
                "properties": {},
                "additionalProperties": false
            }
        }),
        serde_json::json!({
            "name": "mirror_dissonance_schema",
            "description": concat!(
                "Return the JSON Schema for a dissonance report. Call this before writing a ",
                "parser for the report, rather than inferring the shape from one sample."
            ),
            "inputSchema": {
                "type": "object",
                "properties": {},
                "additionalProperties": false
            }
        }),
    ]
}

fn call_tool(id: serde_json::Value, params: &serde_json::Value) -> serde_json::Value {
    let name = params.get("name").and_then(|n| n.as_str()).unwrap_or("");
    let arguments = params.get("arguments").cloned().unwrap_or(serde_json::Value::Null);

    let outcome = match name {
        "mirror_dissonance_run" => run_tool(&arguments),
        "mirror_dissonance_rules" => Ok(rules_tool()),
        "mirror_dissonance_schema" => Ok(serde_json::json!({
            "schema": serde_json::from_str::<serde_json::Value>(REPORT_SCHEMA)
                .unwrap_or(serde_json::Value::Null)
        })),
        "" => Err((-32602, "tools/call carried no tool name".to_string())),
        other => Err((-32602, format!("unknown tool: {other}"))),
    };

    match outcome {
        Ok(value) => result_response(
            id,
            serde_json::json!({
                "content": [{
                    "type": "text",
                    "text": serde_json::to_string_pretty(&value)
                        .unwrap_or_else(|e| format!("cannot serialise: {e}"))
                }],
                "structuredContent": value,
                "isError": false
            }),
        ),
        Err((_code, message)) => {
            // A tool that fails is reported in the result with `isError: true`
            // rather than as a protocol error, per the MCP tool convention: the
            // call succeeded, the tool did not. Collapsing the two would make a
            // repository finding indistinguishable from a broken server, which
            // is the same substitution the oracle's own no-evidence handling
            // exists to prevent.
            result_response(
                id,
                serde_json::json!({
                    "content": [{ "type": "text", "text": message }],
                    "isError": true
                }),
            )
        }
    }
}

fn run_tool(arguments: &serde_json::Value) -> Result<serde_json::Value, (i32, String)> {
    let dir = arguments
        .get("artifacts_dir")
        .and_then(|d| d.as_str())
        .ok_or((-32602, "artifacts_dir is required".to_string()))?;

    let mode = match arguments.get("mode").and_then(|m| m.as_str()) {
        None | Some("pull_request") => "pull_request",
        Some("merge_group") => "merge_group",
        Some("schedule") => "schedule",
        Some("drift_detection") => "drift_detection",
        Some("incident_response") => "incident_response",
        Some(other) => {
            return Err((
                -32602,
                format!(
                    "unknown mode {other:?}; expected one of pull_request, merge_group, \
                     schedule, drift_detection, incident_response"
                ),
            ))
        }
    };

    let artifacts = load_artifacts(Path::new(dir));

    // No `--allow-no-artifacts` on this tool, deliberately. The CLI flag exists
    // for an operator who has a reason to accept an empty run; a tool caller
    // asking an oracle to look at a directory has not been granted that
    // judgement, and offering the flag would hand it to every caller of the
    // server. An empty result blocks here, as it should.

    let input = OracleInput {
        mode: mode.to_string(),
        strict: arguments.get("strict").and_then(|s| s.as_bool()).unwrap_or(false),
        dry_run: arguments.get("dry_run").and_then(|s| s.as_bool()).unwrap_or(false),
        allow_no_artifacts: false,
        artifacts,
    };

    let oracle = build_oracle();
    let rt = tokio::runtime::Runtime::new()
        .map_err(|e| (-32603, format!("cannot start a runtime: {e}")))?;

    let report = rt
        .block_on(oracle.run(input))
        .map_err(|e| (-32603, format!("oracle error: {e}")))?;

    let outcome = report.machine_decision.outcome;
    let exit = mirror_dissonance::exit_codes::for_outcome(outcome);

    // The exit code travels with the report rather than replacing it. A tool
    // result is not a process, so the contract's integers are carried as data
    // and the caller decides what to do with them — which is the whole point of
    // `block_recommended` being advisory.
    Ok(serde_json::json!({
        "report": report,
        "contract": {
            "exit_code": exit,
            "exit_code_meaning": match exit {
                mirror_dissonance::exit_codes::PASS => "PASS: nothing above threshold. Not an authorisation.",
                mirror_dissonance::exit_codes::WARN => "WARN: a finding below the blocking threshold.",
                mirror_dissonance::exit_codes::BLOCK => "BLOCK: a finding above threshold, or no evidence was supplied.",
                _ => "USAGE: the oracle could not reach a decision.",
            },
            "source": "mirror_dissonance::exit_codes"
        }
    }))
}

fn rules_tool() -> serde_json::Value {
    let registry = RuleRegistry::new(Arc::new(NonceRedactor));
    let rule_set = registry.rule_set();
    serde_json::json!({
        "rules": rule_set.rules,
        "rules_hash": rule_set.rules_hash,
        "note": concat!(
            "status is Warn for every rule, and `block_recommended` is not read by any ",
            "gating decision. Claim C-010 registers that as deliberate and undecided."
        )
    })
}

fn build_oracle() -> MirrorDissonanceOracle {
    let config = OracleConfig {
        oracle_version: SERVER_VERSION.to_string(),
        ..Default::default()
    };
    MirrorDissonanceOracle::new(
        config,
        Arc::new(InMemoryFpStore::new()),
        Arc::new(InMemoryBlockCounter::new()),
        Arc::new(NonceRedactor),
    )
}

/// Read recognised artifacts from a directory.
///
/// Each file optional. An absent file leaves its field `None`, which is what
/// the rules branch on, so a partially-populated directory narrows coverage
/// rather than widening claims.
fn load_artifacts(dir: &Path) -> Artifacts {
    let read = |name: &str| std::fs::read_to_string(dir.join(name)).ok();

    let workflows = std::fs::read_dir(dir)
        .ok()
        .map(|entries| {
            let mut v: Vec<String> = entries
                .filter_map(|e| e.ok())
                .filter(|e| {
                    e.path()
                        .extension()
                        .map(|x| x == "yml" || x == "yaml")
                        .unwrap_or(false)
                })
                .filter_map(|e| std::fs::read_to_string(e.path()).ok())
                .collect();
            v.sort();
            v
        })
        .unwrap_or_default();

    Artifacts {
        diffs: read("diffs.txt"),
        workflows: if workflows.is_empty() { None } else { Some(workflows) },
        protection_json: read("branch-protection.json"),
        manifests: read("manifest.json").map(|m| vec![m]),
        baseline: read("baseline.json"),
        schema: read("dissonance-report.schema.json"),
    }
}

fn result_response(id: serde_json::Value, result: serde_json::Value) -> serde_json::Value {
    serde_json::json!({ "jsonrpc": JSONRPC, "id": id, "result": result })
}

fn error_response(id: serde_json::Value, code: i32, message: &str) -> serde_json::Value {
    serde_json::json!({
        "jsonrpc": JSONRPC,
        "id": id,
        "error": { "code": code, "message": message }
    })
}

/// Write one message and a newline, flushing so a client reading line by line
/// is not left waiting on a buffer.
fn write_message(out: &mut impl Write, value: &serde_json::Value) -> std::io::Result<()> {
    let line = serde_json::to_string(value)
        .map_err(|e| std::io::Error::new(std::io::ErrorKind::InvalidData, e))?;
    out.write_all(line.as_bytes())?;
    out.write_all(b"\n")?;
    out.flush()
}