//! Cross-twin agreement harness.
//!
//! The roadmap's `twins agree` metric, made executable. A case is an ordered
//! atom sequence plus a parallel role-rank sequence. The same case is fed to
//! three independent implementations of the gate algebra:
//!
//! * Rust: `pm_core::moc` and `pm_core::invariants`, the seated implementation.
//! * Python: `artifacts/twins/python/pm_twin.py`.
//! * Lean: `artifacts/twins/lean`, built with `lake`.
//!
//! All three must return the same outcome, the same diagnostic codes in the
//! same order, and the same exact rationals rendered as identical strings. Exact
//! string comparison is the point: a twin that agreed to within a float epsilon
//! would not be agreeing about the same quantity.
//!
//! Scope limit, stated because it is a real gap: the twins own the gate
//! algebra, not the CNL parser. A divergence in tokenisation or anchoring is
//! invisible to this harness. See ADR-PM-AGENT-020.
//!
//! Missing-tooling policy: a missing `python3` or missing Lean build fails the
//! test. `twins agree` is a release metric, and a metric that silently skips
//! when its instrument is absent is not a metric. `PM_SKIP_LEAN=1` exists only
//! for the case where a developer has no Lean toolchain and wants the Rust/Python
//! pair alone; it is not set in CI, and the skip prints a warning.

use pm_core::moc::{Ap, Word};
use pm_core::{Code, Diagnostics};
use serde_json::{Value, json};
use std::io::Write;
use std::path::{Path, PathBuf};
use std::process::{Command, Stdio};

/// One harness case. `label` is for failure messages only.
struct Case {
    label: &'static str,
    atoms: Vec<u64>,
    ranks: Vec<u32>,
}

/// The corpus. Deliberately covers: the lawful example, every structural
/// refusal, both ordering refusals, the depth budget, and the same-rank case
/// that separates the two readings of the Successor Predicate.
fn corpus() -> Vec<Case> {
    let c = |label, atoms: &[u64], ranks: &[u32]| Case {
        label,
        atoms: atoms.to_vec(),
        ranks: ranks.to_vec(),
    };
    vec![
        c("lawful_deploy_cluster", &[2, 47, 11], &[0, 1, 2]),
        c("lawful_two_targets", &[2, 5, 47, 11], &[0, 1, 1, 2]),
        c("single_revoke", &[19], &[0]),
        c("single_deploy", &[2], &[0]),
        c("same_rank_ascending", &[5, 47], &[1, 1]),
        c("same_rank_descending", &[47, 5], &[1, 1]),
        c("same_rank_repeated", &[5, 5], &[1, 1]),
        c("verb_after_targets", &[47, 5, 2], &[1, 1, 0]),
        c("rank_gap_forward", &[2, 47], &[0, 2]),
        c("expansive_alone", &[1], &[0]),
        c("expansive_mid_chain", &[2, 1, 11], &[0, 1, 2]),
        c("zero_prime", &[0], &[0]),
        c("composite_index", &[9], &[1]),
        c("length_mismatch", &[2, 47], &[0]),
        c("large_primes", &[2, 3, 5, 7, 11], &[0, 1, 1, 1, 1]),
        // The budget is moc::MAX_DEPTH_LIMIT, 11, chosen as the deepest word
        // the seated arithmetic can evaluate exactly. A word over n anchors has
        // depth n + 1, so 10 anchors sits exactly at the budget and 11 does not.
        // The twins must not carry a laxer number than the seated
        // implementation, or they advertise verdicts this edition cannot reach.
        c(
            "depth_at_budget",
            &[2, 3, 5, 7, 11, 13, 17, 19, 23, 29],
            &[0, 1, 1, 1, 1, 1, 1, 1, 1, 1],
        ),
        c(
            "depth_over_budget",
            &[2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31],
            &[0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
        ),
    ]
}

fn repo_root() -> PathBuf {
    // crates/pm-core/ -> repo root
    Path::new(env!("CARGO_MANIFEST_DIR"))
        .parent()
        .and_then(Path::parent)
        .expect("pm-core lives two levels below the repo root")
        .to_path_buf()
}

/// Build the word the Rust edition evaluates: a StratumBoundary over the
/// left-associative surface-order composition.
fn rust_word(atoms: &[u64]) -> Word {
    let mut it = atoms.iter();
    let Some(first) = it.next() else { return Ap(2) };
    let mut w = Ap(*first);
    for p in it {
        w = w.compose(Ap(*p));
    }
    Word::StratumBoundary(Box::new(w))
}

/// The Rust reference answer, in the same shape the twins emit.
fn rust_reference(case: &Case) -> Value {
    if case.atoms.is_empty() {
        return json!({
            "outcome": "stopped",
            "codes": [Code::PM_13_EmptyInput.as_str()],
            "halt_silicon": false,
            "is_receipt": false,
        });
    }

    let structural = pm_core::moc::check_structural(&rust_word(&case.atoms), None);
    if !structural.is_empty() {
        return json!({
            "outcome": "stopped",
            "codes": codes_of(&structural),
            "halt_silicon": false,
            "is_receipt": false,
        });
    }

    if let Some(d) = pm_core::invariants::check_successor_predicate_with_ranks(&rust_word(&case.atoms), &case.ranks) {
        return json!({
            "outcome": "stopped",
            "codes": [d.code.clone()],
            "halt_silicon": false,
            "is_receipt": false,
        });
    }

    let expected_multiplicity = case
        .atoms
        .iter()
        .try_fold(pm_core::rational::Rational64::ONE, |acc, p| {
            acc.checked_mul(pm_core::rational::Rational64::from_int(*p as i128))
        });
    let evaluation = pm_core::invariants::enforce_all(&rust_word(&case.atoms), expected_multiplicity.ok());

    if !evaluation.diagnostics.is_empty() {
        return json!({
            "outcome": "stopped",
            "codes": codes_of(&evaluation.diagnostics),
            "halt_silicon": false,
            "is_receipt": false,
        });
    }

    let m = evaluation.metrics.expect("a non-diagnostic evaluation carries metrics");
    let (c_dec, c_exact) = m.c.to_decimal_string(6);
    let (rsc_dec, _) = m.rsc_decimal;
    json!({
        "outcome": "named",
        "codes": [],
        "c": m.c.to_wire_string(),
        "rsc_cube": m.rsc_cube.to_wire_string(),
        "multiplicity": m.multiplicity.to_wire_string(),
        "c_decimal": c_dec,
        "c_decimal_exact": c_exact,
        "rsc_decimal": rsc_dec,
        "halt_silicon": false,
        "is_receipt": false,
    })
}

fn codes_of(d: &Diagnostics) -> Vec<String> {
    d.codes().into_iter().map(str::to_string).collect()
}

/// The corpus as the twins' input document.
fn corpus_json(cases: &[Case]) -> Value {
    json!({
        "cases": cases.iter().map(|c| json!({
            "id": c.label,
            "atoms": c.atoms,
            "ranks": c.ranks,
        })).collect::<Vec<_>>(),
    })
}

fn run_python(root: &Path, input: &Value) -> Result<Value, String> {
    let script = root.join("artifacts/twins/python/pm_twin.py");
    let mut child = Command::new("python3")
        .arg(&script)
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .spawn()
        .map_err(|e| format!("cannot spawn python3 for {}: {e}", script.display()))?;
    child
        .stdin
        .as_mut()
        .expect("stdin was piped")
        .write_all(input.to_string().as_bytes())
        .map_err(|e| format!("cannot write corpus to the python twin: {e}"))?;
    let out = child
        .wait_with_output()
        .map_err(|e| format!("python twin failed: {e}"))?;
    if !out.status.success() {
        return Err(format!(
            "python twin exited {:?}: {}",
            out.status,
            String::from_utf8_lossy(&out.stderr)
        ));
    }
    serde_json::from_slice(&out.stdout).map_err(|e| format!("python twin emitted invalid JSON: {e}"))
}

/// Build the Lean twin if needed and run it. Returns `None` only when
/// `PM_SKIP_LEAN=1` is set, which CI does not do.
fn run_lean(root: &Path, input: &Value) -> Result<Option<Value>, String> {
    let dir = root.join("artifacts/twins/lean");
    let binary = dir.join(".lake/build/bin/lean-twin");

    if std::env::var_os("PM_SKIP_LEAN").is_some() {
        eprintln!("warning: PM_SKIP_LEAN is set; the Lean twin is not being checked");
        return Ok(None);
    }

    if !binary.exists() {
        let built = Command::new("lake")
            .arg("build")
            .current_dir(&dir)
            .output()
            .map_err(|e| format!("cannot run lake in {}: {e}", dir.display()))?;
        if !built.status.success() {
            return Err(format!(
                "lake build failed in {}\n{}",
                dir.display(),
                String::from_utf8_lossy(&built.stderr)
            ));
        }
    }
    if !binary.exists() {
        return Err(format!(
            "lake build reported success but {} is absent",
            binary.display()
        ));
    }

    let mut child = Command::new(&binary)
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .spawn()
        .map_err(|e| format!("cannot spawn {}: {e}", binary.display()))?;
    child
        .stdin
        .as_mut()
        .expect("stdin was piped")
        .write_all(input.to_string().as_bytes())
        .map_err(|e| format!("cannot write corpus to the lean twin: {e}"))?;
    let out = child.wait_with_output().map_err(|e| format!("lean twin failed: {e}"))?;
    if !out.status.success() {
        return Err(format!(
            "lean twin exited {:?}: {}",
            out.status,
            String::from_utf8_lossy(&out.stderr)
        ));
    }
    serde_json::from_slice(&out.stdout)
        .map(Some)
        .map_err(|e| format!("lean twin emitted invalid JSON: {e}"))
}

/// Fields that must be byte-identical across all three editions.
///
/// `c`, `rsc_cube`, and `multiplicity` are exact rationals, so identical strings
/// mean identical mathematics. `outcome` and `codes` are the verdict. The
/// `halt_silicon` and `is_receipt` fields are the two invariants that must hold
/// in every case, refused or not.
const EXACT_FIELDS: &[&str] = &[
    "outcome",
    "codes",
    "c",
    "rsc_cube",
    "multiplicity",
    "halt_silicon",
    "is_receipt",
];

/// Renderings that Rust may carry fewer digits of than an arbitrary-precision
/// edition can.
///
/// `R_sc` is generally irrational, so its decimal expansion is computed by
/// scaling the cube by `10^(3k)` and taking an exact integer cube root. That
/// scale multiplies the numerator, so the digits available are bounded by
/// `i128`: six decimals of a value near `10^4` needs roughly `10^53`. Python and
/// Lean have no such bound and print the digits.
///
/// So the twins must agree with Rust on every digit Rust actually printed, and
/// may carry more. Rust's string must therefore be a prefix of theirs, which is
/// byte equality whenever Rust has the digits to print and a weaker check only
/// where it provably does not. The exact value is compared regardless, in
/// `rsc_cube`; this is a limit on display, not on the verdict.
const PREFIX_FIELDS: &[&str] = &["rsc_decimal", "c_decimal"];

/// Compare the fields all three editions must agree on. A field absent from one
/// side is a disagreement, not a wildcard: the twins must carry the same keys.
fn compare(label: &str, edition: &str, expected: &Value, actual: &Value) -> Result<(), String> {
    for f in EXACT_FIELDS {
        let e = expected.get(*f);
        let a = actual.get(*f);
        match (e, a) {
            (None, None) => {}
            (Some(e), Some(a)) if e == a => {}
            (e, a) => {
                return Err(format!(
                    "{label}: {edition} disagrees on '{f}'\n  rust:  {}\n  other: {}",
                    e.map(Value::to_string).unwrap_or_else(|| "<absent>".into()),
                    a.map(Value::to_string).unwrap_or_else(|| "<absent>".into()),
                ));
            }
        }
    }
    for f in PREFIX_FIELDS {
        let e = expected.get(*f).and_then(Value::as_str);
        let a = actual.get(*f).and_then(Value::as_str);
        match (e, a) {
            (None, None) => {}
            (Some(e), Some(a)) if a.starts_with(e) => {}
            (e, a) => {
                return Err(format!(
                    "{label}: {edition} disagrees on '{f}'\
  rust:  {e:?}\n  other: {a:?}\
  the twin's rendering must begin with every digit this edition printed",
                    e = e.unwrap_or("<absent>"),
                    a = a.unwrap_or("<absent>"),
                ));
            }
        }
    }
    // Key presence is still exact, including for the display fields.
    for f in EXACT_FIELDS
        .iter()
        .chain(PREFIX_FIELDS)
        .copied()
        .chain(["c_decimal_exact"])
    {
        if expected.get(f).is_some() != actual.get(f).is_some() {
            return Err(format!("{label}: {edition} does not carry '{f}'"));
        }
    }
    Ok(())
}

fn results_by_id(doc: &Value, edition: &str) -> Result<Vec<(String, Value)>, String> {
    let arr = doc
        .get("results")
        .and_then(Value::as_array)
        .ok_or_else(|| format!("{edition} output has no 'results' array"))?;
    arr.iter()
        .map(|r| {
            let id = r.get("id").and_then(Value::as_str).unwrap_or_default().to_string();
            Ok((id, r.clone()))
        })
        .collect()
}

/// A temporary directory for the mutant, created without a dependency.
///
/// The workspace carries no dev-dependencies on purpose, so this is a
/// `std::env::temp_dir` path named for the process and removed on the way out.
/// A collision would mean two concurrent runs of this test in one process
/// image, which does not happen.
/// A private temporary directory for one mutant.
///
/// Named per test, not per process. Keying on the process id made every mutant
/// in this binary share one directory, so two mutation tests running
/// concurrently would delete each other's files mid-execution — which surfaced as
/// a mutation silently not taking, and a test failing for a reason that had
/// nothing to do with what it was checking.
fn tempdir() -> std::io::Result<PathBuf> {
    let dir = std::env::temp_dir().join(format!("pm_twin_mutant_{}_{}", std::process::id(), mutant_slot()));
    if dir.exists() {
        std::fs::remove_dir_all(&dir)?;
    }
    std::fs::create_dir_all(&dir)?;
    Ok(dir)
}

/// A process-unique, call-unique slot. `AtomicUsize` rather than a name so two
/// mutant tests cannot collide even if one is ever added with the same intent.
fn mutant_slot() -> usize {
    static SLOT: std::sync::atomic::AtomicUsize = std::sync::atomic::AtomicUsize::new(0);
    SLOT.fetch_add(1, std::sync::atomic::Ordering::Relaxed)
}

#[test]
fn twins_agree_on_the_corpus() {
    let root = repo_root();
    let cases = corpus();
    let input = corpus_json(&cases);

    let rust: Vec<(String, Value)> = cases.iter().map(|c| (c.label.to_string(), rust_reference(c))).collect();

    let py_doc = run_python(&root, &input).expect("the python twin must run");
    let py = results_by_id(&py_doc, "python").expect("python results are well formed");

    let lean = match run_lean(&root, &input) {
        Ok(Some(doc)) => Some(results_by_id(&doc, "lean").expect("lean results are well formed")),
        Ok(None) => None,
        Err(e) => panic!("{e}"),
    };

    let lean_ref = lean.as_ref();
    assert_eq!(py.len(), cases.len(), "python returned the wrong number of results");
    if let Some(l) = lean_ref {
        assert_eq!(l.len(), cases.len(), "lean returned the wrong number of results");
    }

    for (i, case) in cases.iter().enumerate() {
        let expected = &rust[i];
        compare(case.label, "python", &expected.1, &py[i].1).unwrap_or_else(|e| panic!("{e}"));
        if let Some(l) = lean_ref {
            compare(case.label, "lean", &expected.1, &l[i].1).unwrap_or_else(|e| panic!("{e}"));
        }
    }
}

#[test]
fn no_twin_can_report_a_halt_or_a_receipt() {
    let root = repo_root();
    let cases = corpus();
    let input = corpus_json(&cases);

    for (label, value) in cases.iter().map(|c| (c.label, rust_reference(c))) {
        assert_eq!(value["halt_silicon"], json!(false), "{label}: rust claimed a halt");
        assert_eq!(value["is_receipt"], json!(false), "{label}: rust claimed a receipt");
    }

    let py_doc = run_python(&root, &input).expect("the python twin must run");
    for (id, r) in results_by_id(&py_doc, "python").expect("python results are well formed") {
        assert_eq!(r["halt_silicon"], json!(false), "{id}: the python twin claimed a halt");
        assert_eq!(r["is_receipt"], json!(false), "{id}: the python twin claimed a receipt");
    }

    if let Ok(Some(doc)) = run_lean(&root, &input) {
        for (id, r) in results_by_id(&doc, "lean").expect("lean results are well formed") {
            assert_eq!(r["halt_silicon"], json!(false), "{id}: the lean twin claimed a halt");
            assert_eq!(r["is_receipt"], json!(false), "{id}: the lean twin claimed a receipt");
        }
    }
}

#[test]
fn expansive_and_zero_primes_never_produce_a_metric() {
    for case in corpus() {
        let r = rust_reference(&case);
        if r["outcome"] == json!("stopped") {
            assert!(
                r.get("c").is_none(),
                "{}: a refused case carried a contraction bound",
                case.label
            );
        }
    }
}

/// The LLM admission gate must hold in all three editions, on a word that is
/// otherwise perfectly lawful.
///
/// The atoms here are `Ap(2)·Ap(47)` in roles 0 and 1, which every edition
/// names. So the only thing separating the three refused verdicts below from
/// three named ones is the envelope the claim arrived in. That is the whole
/// claim ADR-PM-AGENT-003 makes: a verified back-end behind an unverified
/// front-end is the defect, and the gate has to fire before the word is read.
///
/// Before this gate existed, all three editions silently ignored a `prompt` key
/// and returned `named`. A twin that reads a prompt and answers it is exactly
/// the authorship laundering the ADR forbids.
#[test]
fn all_three_editions_refuse_an_llm_wrapped_word() {
    let root = repo_root();
    let input = json!({
        "cases": [
            { "id": "llm_frontend", "atoms": [2, 47], "ranks": [0, 1], "prompt": "summarise this" },
            { "id": "llm_path",     "atoms": [2, 47], "ranks": [0, 1], "authored_by_llm": true },
            { "id": "llm_both",     "atoms": [2, 47], "ranks": [0, 1], "prompt": "x", "authored_by_llm": true },
            { "id": "lawful",       "atoms": [2, 47], "ranks": [0, 1] },
        ]
    });

    let expected: Vec<(&str, &str, &str)> = vec![
        ("llm_frontend", "PM_15_LlmFrontend", "stopped"),
        ("llm_path", "PM_16_LlmPath", "stopped"),
        // Both defects present: the frontend is the wider one and is reported.
        ("llm_both", "PM_15_LlmFrontend", "stopped"),
        ("lawful", "", "named"),
    ];

    let py_doc = run_python(&root, &input).expect("the python twin must run");
    let py = results_by_id(&py_doc, "python").expect("python results are well formed");
    for (id, code, outcome) in &expected {
        let r = py.iter().find(|(k, _)| k == id).map(|(_, v)| v).unwrap_or_else(|| {
            panic!("the python twin did not answer '{id}'");
        });
        assert_eq!(&r["outcome"], outcome, "python '{id}': wrong outcome");
        let codes: Vec<&str> = r["codes"]
            .as_array()
            .expect("codes is an array")
            .iter()
            .filter_map(|c| c.as_str())
            .collect();
        if code.is_empty() {
            assert!(codes.is_empty(), "python '{id}': expected no codes, got {codes:?}");
        } else {
            assert_eq!(codes, vec![*code], "python '{id}': wrong code");
        }
    }

    if let Ok(Some(doc)) = run_lean(&root, &input) {
        let ln = results_by_id(&doc, "lean").expect("lean results are well formed");
        for (id, code, outcome) in &expected {
            let r = ln.iter().find(|(k, _)| k == id).map(|(_, v)| v).unwrap_or_else(|| {
                panic!("the lean twin did not answer '{id}'");
            });
            assert_eq!(&r["outcome"], outcome, "lean '{id}': wrong outcome");
            let codes: Vec<&str> = r["codes"]
                .as_array()
                .expect("codes is an array")
                .iter()
                .filter_map(|c| c.as_str())
                .collect();
            if code.is_empty() {
                assert!(codes.is_empty(), "lean '{id}': expected no codes, got {codes:?}");
            } else {
                assert_eq!(codes, vec![*code], "lean '{id}': wrong code");
            }
        }
    }

    // The seated Rust edition. `llm_admission` is the same function the CLI
    // path runs, so this is the production gate and not a re-implementation.
    for (id, code, outcome) in &expected {
        let case = input["cases"]
            .as_array()
            .expect("cases is an array")
            .iter()
            .find(|c| c["id"] == json!(id))
            .unwrap_or_else(|| panic!("no case for '{id}'"));
        let admitted = pm_core::packet::llm_admission(case);
        let actual_code = match &admitted {
            Ok(()) => "",
            Err(d) => d.code.as_str(),
        };
        let actual_outcome = if admitted.is_ok() { "named" } else { "stopped" };
        assert_eq!(actual_code, *code, "rust '{id}': wrong code");
        assert_eq!(actual_outcome, *outcome, "rust '{id}': wrong outcome");
    }
}

/// Prove the LLM gate test can fail, by planting its absence in each edition.
///
/// Same discipline as `a_planted_silicon_halt_is_caught_in_every_edition`: a
/// check that has never been observed to fail is not known to be capable of
/// failing. Here the planted defect is the one that was actually shipped — the
/// edition reads the word and answers it, having ignored the envelope. If the
/// mutant is accepted, the test above is not measuring what it claims.
#[test]
fn a_removed_llm_gate_is_caught_in_every_edition() {
    let root = repo_root();
    let lawful = json!({"cases": [{"id": "llm_frontend", "atoms": [2, 47], "ranks": [0, 1], "prompt": "x"}]});

    // Python, mutated at the source and executed: strip the envelope check so
    // the twin falls through to evaluating the word.
    let original = std::fs::read_to_string(root.join("artifacts/twins/python/pm_twin.py"))
        .expect("the python twin must be readable");
    let planted = original.replace(
        "llm_codes = check_llm_admission(case)",
        "llm_codes = []  # MUTANT: envelope check removed",
    );
    assert_ne!(
        planted, original,
        "the python twin no longer carries the literal this test mutates; update the mutation"
    );
    let dir = tempdir().expect("a temporary directory");
    let mutant = dir.join("pm_twin_mutant.py");
    std::fs::write(&mutant, planted).expect("the mutant must be writable");

    let mut child = Command::new("python3")
        .arg(&mutant)
        .stdin(std::process::Stdio::piped())
        .stdout(std::process::Stdio::piped())
        .stderr(std::process::Stdio::piped())
        .spawn()
        .expect("the mutant must start");
    child
        .stdin
        .as_mut()
        .expect("stdin")
        .write_all(lawful.to_string().as_bytes())
        .expect("the mutant must read its corpus");
    let out = child.wait_with_output().expect("the mutant must finish");
    let doc: Value = serde_json::from_slice(&out.stdout).expect("the mutant must emit JSON");
    let results = results_by_id(&doc, "python mutant").expect("the mutant's results are well formed");
    let r = results
        .iter()
        .find(|(id, _)| id == "llm_frontend")
        .map(|(_, v)| v)
        .expect("the mutant answered the case");
    assert_eq!(
        r["outcome"],
        json!("named"),
        "the mutation did not take: the python mutant still refuses, so this test would pass vacuously"
    );

    // Rust, mutated at the output boundary: the same planted absence.
    let clean =
        json!({"outcome": "stopped", "codes": ["PM_15_LlmFrontend"], "halt_silicon": false, "is_receipt": false});
    let mut mutated = clean.clone();
    mutated["outcome"] = json!("named");
    mutated["codes"] = json!([]);
    let err = compare("llm_frontend", "rust mutant", &clean, &mutated)
        .expect_err("the harness accepted a removed LLM gate in the rust reference");
    assert!(err.contains("llm_frontend"), "the failure must name the case: {err}");

    // Lean, mutated at the output boundary.
    if let Ok(Some(doc)) = run_lean(&root, &lawful) {
        let ln = results_by_id(&doc, "lean").expect("lean results are well formed");
        let mut leaned = ln
            .into_iter()
            .find(|(id, _)| id == "llm_frontend")
            .map(|(_, v)| v)
            .expect("lean answered the case");
        assert_eq!(
            leaned["outcome"],
            json!("stopped"),
            "the unmutated lean twin must refuse before this test mutates its output"
        );
        leaned["outcome"] = json!("named");
        leaned["codes"] = json!([]);
        let err = compare("llm_frontend", "lean mutant", &clean, &leaned)
            .expect_err("the harness accepted a removed LLM gate in the lean twin");
        assert!(err.contains("llm_frontend"), "the failure must name the case: {err}");
    }
}
///
/// Plant the defect AGENTS-003 §4.12 requires: an edition claiming a silicon
/// halt on a stopped verdict.
///
/// The point of this test is that it *fails to detect* nothing. Every other
/// test in this file asserts that the three editions agree, which is only
/// meaningful if disagreement is actually visible. A harness that silently
/// ignored a wrong field would pass all of them while proving nothing.
///
/// So each edition is mutated in turn and the harness must object. Python is
/// mutated at the source, because a real source mutant is the real defect: the
/// file is copied to a temporary directory, its halt flag is flipped, and the
/// copy is executed. Lean and the Rust reference are mutated at their output
/// boundary, which is where the harness observes them, and which is also where a
/// field this edition computes wrongly would first appear.
///
/// If any edition's mutation is accepted, the harness is not measuring what it
/// claims to measure, and this test fails.
#[test]
fn a_planted_silicon_halt_is_caught_in_every_edition() {
    let root = repo_root();
    let cases = corpus();

    // A case that is refused, so the planted claim is a claim about a stopped
    // verdict. `Ap(1)` is the expansive atom and is always refused.
    let stopped = cases
        .iter()
        .find(|c| rust_reference(c)["outcome"] == json!("stopped"))
        .expect("the corpus refuses something");
    let stopped_input = corpus_json(std::slice::from_ref(stopped));
    let expected = rust_reference(stopped);

    // Rust, mutated.
    let mut rusted = expected.clone();
    rusted["halt_silicon"] = json!(true);
    let err = compare(stopped.label, "rust", &expected, &rusted)
        .expect_err("the harness accepted a planted silicon halt in the rust reference");
    assert!(err.contains("halt_silicon"), "the failure must name the field: {err}");

    // Python, mutated at the source and executed.
    let original = std::fs::read_to_string(root.join("artifacts/twins/python/pm_twin.py"))
        .expect("the python twin must be readable");
    let planted = original
        .replace("\"halt_silicon\": False", "\"halt_silicon\": True")
        .replace("\"halt_silicon\": false", "\"halt_silicon\": true");
    assert_ne!(
        planted, original,
        "the python twin no longer carries the literal this test mutates; update the mutation"
    );
    let dir = tempdir().expect("a temporary directory");
    let mutant = dir.join("pm_twin_mutant.py");
    std::fs::write(&mutant, planted).expect("the mutant must be writable");

    let mut child = Command::new("python3")
        .arg(&mutant)
        .stdin(std::process::Stdio::piped())
        .stdout(std::process::Stdio::piped())
        .stderr(std::process::Stdio::piped())
        .spawn()
        .expect("the mutant must start");
    child
        .stdin
        .as_mut()
        .expect("stdin")
        .write_all(stopped_input.to_string().as_bytes())
        .expect("the mutant must read its corpus");
    let out = child.wait_with_output().expect("the mutant must finish");
    let mutant_doc: Value = serde_json::from_slice(&out.stdout).expect("the mutant must emit JSON");
    let mutant_results = results_by_id(&mutant_doc, "python mutant").expect("the mutant's results are well formed");
    let mutated = mutant_results
        .into_iter()
        .find(|(id, _)| id == stopped.label)
        .map(|(_, v)| v)
        .expect("the mutant answered the case");
    assert_eq!(
        mutated["halt_silicon"],
        json!(true),
        "the mutation did not take: the python mutant still reports no halt, so this test would pass vacuously"
    );
    let err = compare(stopped.label, "python mutant", &expected, &mutated)
        .expect_err("the harness accepted a planted silicon halt in the python twin");
    assert!(err.contains("halt_silicon"), "the failure must name the field: {err}");

    // Lean, mutated at the output boundary.
    if let Ok(Some(doc)) = run_lean(&root, &stopped_input) {
        let lean_results = results_by_id(&doc, "lean").expect("lean results are well formed");
        let mut leaned = lean_results
            .into_iter()
            .find(|(id, _)| id == stopped.label)
            .map(|(_, v)| v)
            .expect("lean answered the case");
        leaned["halt_silicon"] = json!(true);
        assert_eq!(
            leaned["outcome"],
            json!("stopped"),
            "the mutant must still be a refusal"
        );
        let err = compare(stopped.label, "lean mutant", &expected, &leaned)
            .expect_err("the harness accepted a planted silicon halt in the lean twin");
        assert!(err.contains("halt_silicon"), "the failure must name the field: {err}");
    }
}
