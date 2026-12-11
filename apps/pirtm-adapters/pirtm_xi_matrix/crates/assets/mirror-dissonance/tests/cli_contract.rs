//! The CLI's exit-code contract, observed from outside the process.
//!
//! Why this file exists rather than a `#[cfg(test)] mod tests` in the binary:
//! the contract is about **process exit codes**, and `CARGO_BIN_EXE_*` is not
//! defined for a binary's own unit tests. An in-process assertion cannot see the
//! thing that was broken.
//!
//! The defect this pins is recorded in ADR-PM-AGENT-022 §2.2. `clap` exits `2`
//! on a parse error, and `2` is `BLOCK` in this crate's contract, so a mistyped
//! flag was reported to a CI gate as a finding against the repository. The
//! README also documented `--print-schema` for a flag named `--schema`, which
//! made the documented invocation itself a usage error — and therefore a
//! `BLOCK`. A reader following the documentation could not tell a
//! documentation bug from a finding.
//!
//! `docs/testing-conventions.md` asks whether a test would still pass if the
//! feature were deleted, and whether it fails for the right reason. The first
//! version of the collision test asserted `USAGE != BLOCK` on two constants in
//! the same module: it would have passed if the mapping in `main` were deleted
//! outright, because the constants are not what was wrong. These tests run the
//! binary.

use std::process::Command;

/// A nonce long enough to satisfy the redactor's minimum. Not a real secret and
/// not used as one; the redactor only needs something present to establish a
/// redaction boundary.
const NONCE: &str = "0123456789abcdef0123456789abcdef";

fn oracle(args: &[&str]) -> std::process::Output {
    Command::new(env!("CARGO_BIN_EXE_mirror-dissonance"))
        .args(args)
        .env("MIRROR_DISSONANCE_NONCE", NONCE)
        .output()
        .expect("the oracle binary should be runnable")
}

fn code_of(args: &[&str]) -> i32 {
    oracle(args)
        .status
        .code()
        .expect("the process should exit normally rather than be signalled")
}

#[test]
fn a_usage_fault_never_reads_as_a_policy_block() {
    // The property: a caller can distinguish "I invoked this wrong" from "your
    // repository has a finding". If these ever share a code, a misconfigured
    // runner is reported as a policy block and an operator debugs the wrong
    // thing.
    for args in [
        vec!["--nonsense"],
        vec!["--mode", "bogus"],
        // The name the README used to document. It must fail as a usage error,
        // not as a BLOCK, or the documentation and the contract disagree again.
        vec!["--print-schema"],
    ] {
        assert_eq!(
            code_of(&args),
            mirror_dissonance::exit_codes::USAGE as i32,
            "{args:?} exited {}. A usage fault that reads as BLOCK is reported \
             to the gate as a finding against the repository.",
            code_of(&args),
        );
    }
}

#[test]
fn an_unwritable_output_path_is_a_usage_fault_and_not_a_panic() {
    // The panic this replaces exited 101 — a code outside the contract
    // altogether — and printed a source path in the message.
    let output = oracle(&[
        "--allow-no-artifacts",
        "--output",
        "/nonexistent-dir-for-tests/report.json",
    ]);
    assert_eq!(
        output.status.code(),
        Some(mirror_dissonance::exit_codes::USAGE as i32),
        "an unwritable output path must be a usage fault"
    );
    let stderr = String::from_utf8_lossy(&output.stderr);
    assert!(
        !stderr.contains("panicked"),
        "the oracle still panics on an unwritable path:\n{stderr}"
    );
}

#[test]
fn a_well_formed_invocation_still_reaches_its_own_decision() {
    // The other half of the property. Mapping everything to USAGE would satisfy
    // the collision test by refusing to answer, so at least one documented
    // invocation has to still produce its own code.
    //
    // An empty permitted run is WARN: artifacts are absent and the operator
    // asserted that was expected.
    assert_eq!(
        code_of(&["--mode", "pull_request", "--allow-no-artifacts"]),
        mirror_dissonance::exit_codes::WARN as i32,
        "a documented invocation no longer reaches its own decision"
    );
}

#[test]
fn an_unexamined_run_blocks_by_default_and_warns_when_permitted() {
    // The asymmetry the protocol is built on, at the level a gate reads it. A
    // run that examined nothing must not exit 0, whether or not the operator
    // permitted it — the difference is WARN versus BLOCK, not PASS versus
    // not-PASS.
    assert_eq!(
        code_of(&["--mode", "pull_request"]),
        mirror_dissonance::exit_codes::BLOCK as i32,
        "an unexamined run must not certify a repository"
    );
}

#[test]
fn a_missing_nonce_is_fatal() {
    // Fail-closed on the secret the report's integrity depends on. C-009.
    let output = Command::new(env!("CARGO_BIN_EXE_mirror-dissonance"))
        .args(["--mode", "pull_request", "--allow-no-artifacts"])
        .env_remove("MIRROR_DISSONANCE_NONCE")
        .output()
        .expect("the oracle binary should be runnable");
    assert_eq!(
        output.status.code(),
        Some(mirror_dissonance::exit_codes::USAGE as i32),
        "a report whose redactions cannot be verified must not be emitted"
    );
}

#[test]
fn the_documented_schema_flag_works() {
    // `--schema` prints the schema and exits PASS. If the flag were renamed
    // again without the README following, this fails and so does the
    // documentation's only automated witness.
    let output = oracle(&["--schema"]);
    assert_eq!(output.status.code(), Some(0));
    let stdout = String::from_utf8_lossy(&output.stdout);
    assert!(
        stdout.contains("dissonance-report.schema.json") || stdout.contains("$schema"),
        "--schema did not print a schema"
    );
}