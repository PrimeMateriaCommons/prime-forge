use std::process::Command;

const GATE_DECIDE: &str = env!("CARGO_BIN_EXE_gate-decide");

struct Case {
    name: &'static str,
    args: Vec<String>,
    expect_exit: i32,
    expect_output_contains: &'static str,
}

fn manifest_path() -> String {
    format!("{}/tests/fixtures/valid.av", env!("CARGO_MANIFEST_DIR"))
}

#[test]
fn cli_modes() {
    let holo_hash = "f6629868ff2ee6c6a40d83ce0239b52d73b32ffcde013e99c1f573cc58f3183a";
    let manifest = manifest_path();

    let cases: &[Case] = &[
        Case {
            name: "valid manifest --av",
            args: vec!["--av".to_string(), manifest.clone()],
            expect_exit: 0,
            expect_output_contains: "ACCEPT",
        },
        Case {
            name: "matching attestation digest",
            args: vec![
                "--av".to_string(),
                manifest.clone(),
                "--attestation-digest".to_string(),
                holo_hash.to_string(),
            ],
            expect_exit: 0,
            expect_output_contains: "ACCEPT",
        },
        Case {
            name: "mismatching attestation digest",
            args: vec![
                "--av".to_string(),
                manifest.clone(),
                "--attestation-digest".to_string(),
                "deadbeef".to_string(),
            ],
            expect_exit: 1,
            expect_output_contains: "HALT",
        },
        Case {
            name: "missing manifest file",
            args: vec!["--av".to_string(), "/nonexistent.av".to_string()],
            expect_exit: 1,
            expect_output_contains: "",
        },
        Case {
            name: "no --av required",
            args: vec![],
            expect_exit: 2,
            expect_output_contains: "",
        },
        Case {
            name: "--fault without --av",
            args: vec!["--fault".to_string()],
            expect_exit: 2,
            expect_output_contains: "",
        },
        Case {
            name: "unknown argument",
            args: vec!["--bogus".to_string()],
            expect_exit: 2,
            expect_output_contains: "",
        },
    ];

    for case in cases {
        let mut cmd = Command::new(GATE_DECIDE);
        cmd.args(&case.args);
        let output = cmd.output().unwrap_or_else(|e| {
            panic!("{}: failed to run: {e}", case.name)
        });
        let code = output.status.code().unwrap_or(255);
        assert_eq!(
            code, case.expect_exit,
            "{}: expected exit {}, got {}",
            case.name, case.expect_exit, code,
        );
        if !case.expect_output_contains.is_empty() {
            let stdout = String::from_utf8_lossy(&output.stdout);
            let stderr = String::from_utf8_lossy(&output.stderr);
            let combined = format!("{stdout}{stderr}");
            assert!(
                combined.contains(case.expect_output_contains),
                "{}: expected combined output to contain {:?}, got stdout={stdout:?} stderr={stderr:?}",
                case.name, case.expect_output_contains,
            );
        }
    }
}
