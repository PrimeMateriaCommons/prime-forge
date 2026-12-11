//! End-to-end corpus test.
//!
//! Runs `artifacts/prototype_corpus.txt` through the real `pm` binary, in
//! release-agnostic debug build, and asserts the exact exit code and the exact
//! first diagnostic code for every entry.
//!
//! Why through the binary rather than through the library: the corpus is a
//! smoke test of the *shipped interface*, including the exit-code mapping and
//! the JSON shape a caller actually reads. A library-level corpus would pass
//! while the CLI mapped a refusal to the wrong exit code, which is the same
//! class of defect as reporting a machine limit as a property of a claim.
//!
//! Expectations are asserted exactly, not by substring. A corpus line that
//! starts passing for the wrong reason is worse than a corpus line that fails,
//! because the corpus is what a future contributor trusts to describe
//! behaviour.
//!
//! The corpus is a prototype artefact and may be edited alongside the code. It
//! is not the frozen surface; `artifacts/cnl_lexicon_v0.txt` is, and that file
//! is hash-bound and verified at build time.

use std::io::Write;
use std::path::PathBuf;
use std::process::{Command, Stdio};

const CORPUS: &str = include_str!("../../../artifacts/prototype_corpus.txt");

/// Parse one corpus entry: `<exit> <code> <line...>`.
fn parse_entry(raw: &str) -> Option<(i32, String, String)> {
    let line = raw.trim_end();
    if line.trim().is_empty() || line.trim_start().starts_with('#') {
        return None;
    }
    let mut parts = line.splitn(3, ' ');
    let exit: i32 = parts.next()?.parse().ok()?;
    let code = parts.next()?.trim().to_string();
    let cnl = parts.next()?.trim().to_string();
    Some((exit, code, cnl))
}

/// The first diagnostic code in a verdict JSON, or `NONE` when the line named.
fn first_code(stdout: &str) -> String {
    // Minimal extraction rather than a JSON dependency: the corpus test should
    // not need a parser to check a parser, and the verdict's code field is a
    // flat string value.
    let key = "\"code\":\"";
    if let Some(i) = stdout.find(key) {
        let rest = &stdout[i + key.len()..];
        if let Some(j) = rest.find('"') {
            return rest[..j].to_string();
        }
    }
    if stdout.contains("\"outcome\":\"named\"") {
        "NONE".to_string()
    } else {
        panic!("verdict JSON carried no code and was not a named verdict: {stdout}");
    }
}

fn pm_binary() -> PathBuf {
    // `CARGO_BIN_EXE_<name>` is set by Cargo for integration tests, and points at
    // the binary as built for this test run. Using it avoids assuming a target
    // directory layout and avoids picking up a stale binary.
    PathBuf::from(env!("CARGO_BIN_EXE_pm"))
}

fn run_line(bin: &PathBuf, cnl: &str) -> (i32, String) {
    let mut child = Command::new(bin)
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .spawn()
        .expect("failed to spawn the pm binary; the CLI is part of what this test checks");
    child
        .stdin
        .as_mut()
        .expect("stdin was piped")
        .write_all(cnl.as_bytes())
        .expect("failed to write the CNL line to the CLI");
    let out = child.wait_with_output().expect("failed to collect the CLI verdict");
    (
        out.status.code().expect("the CLI exited by signal"),
        String::from_utf8_lossy(&out.stdout).into_owned(),
    )
}

#[test]
fn the_prototype_corpus_holds() {
    let bin = pm_binary();
    let mut checked = 0usize;
    let mut named = 0usize;
    let mut refusals: std::collections::BTreeMap<String, usize> = std::collections::BTreeMap::new();

    for raw in CORPUS.lines() {
        let Some((expected_exit, expected_code, cnl)) = parse_entry(raw) else {
            continue;
        };
        let (exit, stdout) = run_line(&bin, &cnl);
        let code = first_code(&stdout);
        assert_eq!(
            (exit, code.as_str()),
            (expected_exit, expected_code.as_str()),
            "corpus entry disagrees with the binary\n  line:     {cnl:?}\n  expected: exit {expected_exit}, {expected_code}\n  \
             actual:   exit {exit}, {code}\n  verdict:  {stdout}"
        );
        checked += 1;
        if code == "NONE" {
            named += 1;
        } else {
            *refusals.entry(code).or_default() += 1;
        }
    }

    assert!(
        checked > 0,
        "the corpus parsed to zero entries; a test that checks nothing passes"
    );
    assert!(named > 0, "the corpus names nothing, so it only exercises refusals");
    assert!(
        refusals.len() >= 5,
        "the corpus exercises only {} distinct refusal codes ({refusals:?}), so it is not covering the \
         interface surface it claims to",
        refusals.len()
    );

    // A named verdict must carry a name and its exact figures. A corpus that
    // only checked exit codes would pass on a verdict with no `c` at all,
    // which is the stopped-without-metrics defect this project already had.
    let (exit, stdout) = run_line(&bin, "deploy web-service \"api\"");
    assert_eq!(exit, 0, "{stdout}");
    for field in [
        "\"name\"",
        "\"c\"",
        "\"rsc_cube\"",
        "\"multiplicity\"",
        "\"depth\"",
        "\"moc_word\"",
    ] {
        assert!(stdout.contains(field), "a named verdict is missing {field}: {stdout}");
    }
    assert!(
        stdout.contains("\"halt_silicon\":false") && stdout.contains("\"is_receipt\":false"),
        "a named verdict must bind both governance flags: {stdout}"
    );
}

/// A refusal must never carry figures. A `stopped` verdict that reports a
/// number invites a caller to act on a claim the system refused to name, which
/// is the same defect as a machine limit reported as a property of a claim.
#[test]
fn a_refusal_carries_no_figures() {
    let bin = pm_binary();
    for line in [
        "deploy the frobnicated gizmo",
        "deploy web-service \"api\" replicas 99",
        "deploy cluster \"a\" cluster \"b\" replicas 1",
    ] {
        let (exit, stdout) = run_line(&bin, line);
        assert_ne!(exit, 0, "{line:?} was expected to be refused: {stdout}");
        assert!(
            stdout.contains("\"outcome\":\"stopped\""),
            "a refusal must be stopped, not a partial naming: {line:?} -> {stdout}"
        );
        for field in ["\"c\"", "\"rsc_cube\"", "\"multiplicity\"", "\"name\"", "\"metrics\""] {
            assert!(
                !stdout.contains(field),
                "a refusal leaked {field} for {line:?}: {stdout}"
            );
        }
        assert!(
            stdout.contains("\"halt_silicon\":false") && stdout.contains("\"is_receipt\":false"),
            "a refusal must still bind both governance flags: {line:?} -> {stdout}"
        );
    }
}

/// The budget is discoverable before it is hit, and it is reported in depth
/// terms. A caller reading `--invariants` should learn the word budget and the
/// CNL ceiling together, and the latter must be the measured one rather than
/// `max_chain_len()`, which bounds input bytes.
#[test]
fn the_published_limits_are_discoverable_before_a_refusal() {
    let out = Command::new(pm_binary())
        .arg("--invariants")
        .output()
        .expect("failed to run --invariants");
    let stdout = String::from_utf8_lossy(&out.stdout);
    assert!(out.status.success(), "--invariants exited nonzero: {stdout}");

    assert!(
        stdout.contains(&format!("word depth <= {}", pm_core::moc::MAX_DEPTH_LIMIT)),
        "--invariants does not publish the word depth budget: {stdout}"
    );
    assert!(
        stdout.contains(&format!("cnl depth <= {}", pm_core::parser::CNL_MAX_DEPTH)),
        "--invariants does not publish the CNL ceiling: {stdout}"
    );
    // The byte bound must not be published as a depth or an arity. This is the
    // exact confusion that put `2048` in a CNL banner once.
    assert!(
        !stdout.contains(&format!("cnl arity <= {}", pm_core::invariants::max_chain_len())),
        "--invariants is publishing the input byte bound as a CNL arity: {stdout}"
    );
    // The closure table is part of the same surface.
    for code in [
        "PM_1_UnindexedToken",
        "L0_05_MaxDepthExceeded",
        "L0_11_SuccessorPredicate",
        "PM_9_SchemaViolation",
    ] {
        let out = Command::new(pm_binary())
            .arg("--codes")
            .output()
            .expect("failed to run --codes");
        let codes = String::from_utf8_lossy(&out.stdout);
        assert!(codes.contains(code), "--codes does not publish {code}");
    }
}
