//! The MCP surface's protocol properties, observed over a real pipe.
//!
//! Why a process and not a function call: the properties here are about what a
//! *client* can observe. `initialize` returning the right JSON, a tool call
//! before the handshake being refused, and the server exiting rather than
//! starting are all facts about the process boundary, and an in-process test
//! would assert on internals that a client never sees.
//!
//! Every test drives the compiled binary with a string of newline-delimited
//! JSON-RPC, exactly as an MCP stdio client would. Nothing here requires a
//! network, a fixture server, or a model.

use std::io::Write;
use std::process::{Command, Stdio};

/// A nonce long enough to satisfy the redactor's minimum. Not a real secret and
/// not used as one.
const NONCE: &str = "0123456789abcdef0123456789abcdef";

/// Run `pm-mcp`, feed it `requests`, and return (exit code, stdout lines).
fn session(requests: &[String]) -> (Option<i32>, Vec<serde_json::Value>) {
    let mut child = Command::new(env!("CARGO_BIN_EXE_pm-mcp"))
        .env("MIRROR_DISSONANCE_NONCE", NONCE)
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .spawn()
        .expect("pm-mcp should start");

    {
        let stdin = child.stdin.as_mut().expect("stdin was piped");
        for line in requests {
            writeln!(stdin, "{line}").expect("write a request");
        }
    }

    let output = child.wait_with_output().expect("pm-mcp should exit");
    let messages = String::from_utf8_lossy(&output.stdout)
        .lines()
        .filter(|l| !l.trim().is_empty())
        .map(|l| serde_json::from_str(l).expect("each response line is one JSON object"))
        .collect();
    (output.status.code(), messages)
}

/// The two messages a well-behaved client sends before anything else.
fn handshake() -> Vec<String> {
    vec![
        r#"{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2024-11-05","capabilities":{},"clientInfo":{"name":"test","version":"1"}}}"#.to_string(),
        r#"{"jsonrpc":"2.0","method":"notifications/initialized"}"#.to_string(),
    ]
}

/// Convenience for the many tests that pass a single literal request.
fn session_lines(lines: &[&str]) -> (Option<i32>, Vec<serde_json::Value>) {
    let owned: Vec<String> = lines.iter().map(|s| s.to_string()).collect();
    session(&owned)
}

fn result_of(messages: &[serde_json::Value], id: u64) -> &serde_json::Value {
    messages
        .iter()
        .find(|m| m.get("id").and_then(|i| i.as_u64()) == Some(id))
        .unwrap_or_else(|| panic!("no response for id {id}"))
        .get("result")
        .unwrap_or_else(|| panic!("id {id} carried an error, not a result"))
}

#[test]
fn initialize_advertises_the_protocol_version_it_speaks() {
    let (_, messages) = session(&handshake());
    let result = result_of(&messages, 1);
    assert_eq!(
        result["protocolVersion"], "2024-11-05",
        "the advertised revision is what a client checks; a server that \
         negotiates a version it does not implement is the defect this \
         server was written to avoid"
    );
    assert!(result["serverInfo"]["name"].is_string());
}

#[test]
fn only_the_capabilities_that_are_implemented_are_declared() {
    let (_, messages) = session(&handshake());
    let caps = &result_of(&messages, 1)["capabilities"];
    let declared: Vec<&String> = caps.as_object().expect("capabilities is an object").keys().collect();
    assert_eq!(
        declared,
        vec!["tools"],
        "declaring a capability that is not implemented is how a client comes \
         to rely on behaviour that is not there"
    );
}

#[test]
fn a_tool_call_before_the_handshake_is_refused() {
    // The property `assets/phase-mirror-automation/src/kilo_mcp.rs` does not
    // have: it answers tools/list and tools/call without ever negotiating a
    // protocol version, so there is no version to be wrong about.
    let (_, messages) = session_lines(&[
        r#"{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"mirror_dissonance_rules","arguments":{}}}"#,
    ]);
    let error = messages[0]
        .get("error")
        .expect("an uninitialized tool call must be an error, not a result");
    assert_eq!(error["code"], -32002);
}

#[test]
fn the_tool_set_is_exactly_three_read_only_tools() {
    let mut requests = handshake();
    requests.push(r#"{"jsonrpc":"2.0","id":2,"method":"tools/list"}"#.to_string());
    let (_, messages) = session(&requests);

    let tools = result_of(&messages, 2)["tools"]
        .as_array()
        .expect("tools is an array")
        .clone();
    let names: Vec<&str> = tools.iter().map(|t| t["name"].as_str().expect("a name")).collect();

    assert_eq!(
        names,
        vec![
            "mirror_dissonance_run",
            "mirror_dissonance_rules",
            "mirror_dissonance_schema",
        ],
        "the tool set is the surface; adding one changes what an agent can do"
    );

    // Every tool declares an object schema and every schema requires nothing
    // that writes. A tool with no `inputSchema` would be undocumented to a
    // client, which is the same defect as a document pointing at absent content.
    for tool in &tools {
        assert_eq!(
            tool["inputSchema"]["type"], "object",
            "{} has no object input schema",
            tool["name"]
        );
    }

    // The run tool must require a directory. Without `required`, a call with no
    // arguments would reach the oracle with no evidence.
    let run = tools.iter().find(|t| t["name"] == "mirror_dissonance_run").unwrap();
    assert_eq!(
        run["inputSchema"]["required"],
        serde_json::json!(["artifacts_dir"]),
        "the run tool must require a directory to examine"
    );
}

#[test]
fn no_tool_can_write_or_execute() {
    // Containment, not enumeration. If a future tool is added that writes a file
    // or runs a command, this fails even though `the_tool_set_is_exactly_three`
    // would need updating too.
    let mut requests = handshake();
    requests.push(r#"{"jsonrpc":"2.0","id":2,"method":"tools/list"}"#.to_string());
    let (_, messages) = session(&requests);

    let tools = result_of(&messages, 2)["tools"].as_array().expect("tools").clone();

    for tool in &tools {
        let blob = tool.to_string();
        for forbidden in ["output_path", "write", "execute", "command", "shell", "run_build"] {
            assert!(
                !blob.contains(forbidden),
                "{} mentions {forbidden:?}; this surface is read-only",
                tool["name"]
            );
        }
    }

    // And the whole surface reaches the mirror, not the transducer. There is no
    // tool that takes a CNL line, because a tool that did would be a step toward
    // the chat surface AGENTS.md §6.1 forbids.
    assert!(
        !tools
            .iter()
            .any(|t| t["name"].as_str().unwrap_or("").starts_with("pm_")),
        "a pm_* tool would expose the civic transducer over MCP, which this \
         surface deliberately does not reach"
    );
}

#[test]
fn an_empty_artifacts_directory_blocks_rather_than_passing() {
    // The asymmetry the protocol is built on, at the surface a client reads. A
    // mistyped path must never read as a clean repository.
    let dir = std::env::temp_dir().join("pm-mcp-test-empty-artifacts");
    let _ = std::fs::remove_dir_all(&dir);
    std::fs::create_dir_all(&dir).expect("create an empty artifacts directory");

    let mut requests = handshake();
    requests.push(format!(
        r#"{{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{{"name":"mirror_dissonance_run","arguments":{{"artifacts_dir":"{}"}}}}}}"#,
        dir.display()
    ));
    let (_, messages) = session(&requests);

    let structured = &result_of(&messages, 2)["structuredContent"];
    assert_eq!(structured["report"]["machine_decision"]["outcome"], "block");
    assert_eq!(structured["contract"]["exit_code"], 2);
    assert_eq!(structured["report"]["machine_decision"]["metadata"]["no_evidence"], true);

    let _ = std::fs::remove_dir_all(&dir);
}

#[test]
fn a_finding_is_carried_as_data_rather_than_as_a_protocol_error() {
    // A tool that finds something is not a broken server. Collapsing the two
    // would make a repository finding indistinguishable from a fault, which is
    // the same substitution the no-evidence handling exists to prevent.
    let dir = std::env::temp_dir().join("pm-mcp-test-finding-artifacts");
    let _ = std::fs::remove_dir_all(&dir);
    std::fs::create_dir_all(&dir).expect("create an artifacts directory");
    // Two unpinned actions, which is one above the default high threshold.
    std::fs::write(dir.join("a.yml"), "steps:\n  - uses: act\n").unwrap();
    std::fs::write(dir.join("b.yml"), "steps:\n  - uses: act\n").unwrap();

    let mut requests = handshake();
    requests.push(format!(
        r#"{{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{{"name":"mirror_dissonance_run","arguments":{{"artifacts_dir":"{}"}}}}}}"#,
        dir.display()
    ));
    let (_, messages) = session(&requests);

    let response = result_of(&messages, 2);
    assert_eq!(
        response["isError"], false,
        "a finding is a result, not a tool failure"
    );
    let structured = &response["structuredContent"];
    assert_eq!(structured["report"]["machine_decision"]["outcome"], "block");
    assert!(!structured["report"]["items"].as_array().unwrap().is_empty());

    let _ = std::fs::remove_dir_all(&dir);
}

#[test]
fn an_unknown_tool_is_refused_rather_than_ignored() {
    let mut requests = handshake();
    requests.push(
        r#"{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"pm_run","arguments":{}}}"#.to_string(),
    );
    let (_, messages) = session(&requests);
    let result = result_of(&messages, 2);
    assert_eq!(result["isError"], true);
    assert!(
        result["content"][0]["text"]
            .as_str()
            .unwrap()
            .contains("unknown tool"),
        "an unknown tool must say so"
    );
}

#[test]
fn an_undocumented_mode_is_refused() {
    let dir = std::env::temp_dir().join("pm-mcp-test-mode-artifacts");
    let _ = std::fs::remove_dir_all(&dir);
    std::fs::create_dir_all(&dir).unwrap();
    std::fs::write(dir.join("a.yml"), "steps:\n  - uses: act\n").unwrap();

    let mut requests = handshake();
    requests.push(format!(
        r#"{{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{{"name":"mirror_dissonance_run","arguments":{{"artifacts_dir":"{}","mode":"bogus"}}}}}}"#,
        dir.display()
    ));
    let (_, messages) = session(&requests);
    assert_eq!(result_of(&messages, 2)["isError"], true);

    let _ = std::fs::remove_dir_all(&dir);
}

#[test]
fn an_unknown_method_is_a_protocol_error() {
    let (_, messages) = session_lines(&[r#"{"jsonrpc":"2.0","id":1,"method":"nope"}"#]);
    assert_eq!(messages[0]["error"]["code"], -32601);
}

#[test]
fn malformed_json_is_a_parse_error_and_the_session_continues() {
    // One bad message from a client is not a reason to drop a session.
    let mut requests = vec!["{not json at all".to_string()];
    requests.extend(handshake());
    requests.push(r#"{"jsonrpc":"2.0","id":2,"method":"ping"}"#.to_string());
    let (_, messages) = session(&requests);

    assert_eq!(messages[0]["error"]["code"], -32700);
    assert!(result_of(&messages, 1).get("protocolVersion").is_some());
    assert!(result_of(&messages, 2).is_object());
}

#[test]
fn a_notification_earns_no_response() {
    // A notification carries no id, so answering it would put a message on the
    // wire that no request asked for and a client would have to discard.
    let (_, messages) = session_lines(&[r#"{"jsonrpc":"2.0","method":"notifications/initialized"}"#]);
    assert!(
        messages.is_empty(),
        "a notification produced {} responses",
        messages.len()
    );
}

#[test]
fn the_server_refuses_to_start_without_a_nonce() {
    // Fail-closed, and observable as an exit code rather than a warning on
    // stderr followed by a server that emits unattestable reports. This is the
    // defect ADR-PM-AGENT-022 §3.4.6 records the oracle's own history for.
    let output = Command::new(env!("CARGO_BIN_EXE_pm-mcp"))
        .env_remove("MIRROR_DISSONANCE_NONCE")
        .stdin(Stdio::null())
        .output()
        .expect("pm-mcp should be runnable");

    assert_eq!(
        output.status.code(),
        Some(64),
        "a server that cannot attest its redactions must not serve"
    );
    let stderr = String::from_utf8_lossy(&output.stderr);
    assert!(
        stderr.contains("refusing"),
        "the refusal must be stated, not implied: {stderr}"
    );
}