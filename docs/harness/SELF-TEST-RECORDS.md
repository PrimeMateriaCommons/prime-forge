# Harness gate self-test records

This record is the M2 evidence register required by
`docs/adr/test-harness/ADR-TH-0009-gate-self-tests.tex`. Every entry shows a
planted defect failing the same gate that later passes with the defect removed.
Logs are quoted as excerpts; gate definitions and scripts remain in PRIME.

Local tool versions: `rustc 1.97.1`, `cargo 1.97.1`, `Kani 0.68.0 (standalone)`,
`CBMC 6.11.0`, `Python 3.15.2`, `Node v26.3.1`, `prism-code 0.11.1`.
The workflow pins `RUST_VERSION=1.99.1` and `KANI_VERSION=0.68.0`.

## M1 local gates

| Gate | Command | Result |
|---|---|---|
| Kani workspace | `cd crates && cargo kani --workspace` | 34 harnesses proved, 0 failures; 207 checks, 0 failed, 1 unreachable; `VERIFICATION:- SUCCESSFUL` |
| Workspace check | `cd crates && cargo check --workspace --all-targets` | Finished `dev` profile; warnings only in unrelated crates |
| Clippy | `cd crates && cargo clippy -p phase6-audit -p phase7-federation --all-targets -- -D warnings -A clippy::collapsible_if -A clippy::if_same_then_else` | Clean; two pre-existing style lints are explicitly named and allowed, not hidden |
| Bench compile | `cd crates && cargo bench --no-run -p phase6-audit -p phase7-federation` | Finished `bench` profile; both Criterion bench executables built |
| Harness tests | `cd crates && cargo test -p phase6-audit -p phase7-federation` | 8 unit + 29 integration tests passed; 0 failed |
| Replay identity | `python3 benches/scripts/check_replay_identity.py --cases /tmp/opencode/phase7-cases.jsonl` | pass; 90 sampled cases, all seven codes, `divergenceCount=0`, frozen history and holo digests match |
| Documentation | `scripts/check-docs.sh` | drift clean; 3 executable samples; 0 broken links |
| CI topology | `python3 scripts/check_ci_topology.py --protection /tmp/opencode/protection-full.json` | pass; six required checks, report sole PR writer |

Workspace-wide `cargo test --workspace` was also attempted. It fails in the
unrelated `cargo-oscal` crate because a test fixture is missing
(`No such file or directory` at `cargo-oscal/src/main.rs:8363`). That failure is
not hidden, is not treated as harness coverage, and is why the required test
job is explicitly scoped to the two harness crates.

## Kani: planted false assertion

A temporary copy of the Cargo workspace was used so the committed harnesses
were not modified. The same Kani command and harness name were used in both
states.

- Planted state: `assert!(value == 2)` after `kani::assume(value == 1)`.
- Command: `cargo kani --manifest-path Cargo.toml -p phase6-audit --harness planted_failure`
- Planted exit: `1`
- Log excerpt: `Failed Checks: "planted false property: value must be 2"`;
  `VERIFICATION:- FAILED`; `Complete - 0 successfully verified harnesses, 1 failures, 1 total.`
- Fixed state: `assert!(value == 1, "planted defect removed: same harness")`.
- Fixed exit: `0`
- Log excerpt: `VERIFICATION:- SUCCESSFUL`;
  `Complete - 1 successfully verified harnesses, 0 failures, 1 total.`

The committed harnesses include seven explicit verdict-constructor harnesses per
crate and no-panic harnesses for arbitrary selector words. The workspace run
also checks the finite 22-digit and 35-digit selector projections.

## Criterion: slowdown and configuration errors

Command: `python3 benches/scripts/test_check_regression.py -v`.

- Planted slowdown (95% CI lower bound 60% above baseline): gate exit `1`,
  `failing: ["phase6-selector/verdict_from_digits-22"]`, CI reported as
  `[60.00%, 70.00%]`.
- Fixed/non-regression (lower bound 20%): gate exit `0`, verdict `pass`.
- Missing lower bound: gate exit `2`, verdict `noise/config`, never a pass.
- Inverted CI and changing the shared-runner threshold both exit `2`.

All five self-tests passed. The focused benchmark names are pinned in
`benches/benchmark-config.toml`; the shared-runner threshold is 50% with a
95% CI lower-bound comparison.

## Replay: precedence corruption and wrong artifact identity

Command: `python3 benches/scripts/test_check_replay_identity.py -v`.

- Planted precedence defect: the `crossing-witnessed` probe was changed from
  code `3` to code `6`. Gate exit `1` with
  `selector probe crossing-witnessed: expected code 3 / 'crossing witnessed', observed 6 / 'crossing witnessed'`.
- Fixed state: frozen 90-case stream restored. Gate exit `0`.
- Wrong holo digest: expected label replaced with 64 zeroes. Gate exit `1`
  with both expected and observed BLAKE3 labels named.
- Wrong history digest and selector substitution also fail with named items.

All four self-tests passed. This compares identity and declared scope only. It
does not establish exhaustive coverage of `3^35`, generation-level DDC, receipt
soundness, or a boundary crossing.

## Documentation: planted undocumented symbol

Command: `python3 scripts/test-doc-gate.py -v`.

- Planted `pub fn planted_undocumented_symbol() {}` in a temporary crate copy:
  regenerated `crate-api.md` contains the symbol and differs from the committed
  copy; drift comparison fails and names the drifted file.
- Removed symbol: regenerated and committed API inventories are byte-identical.
- A `bash-run` block calling a missing Python module fails and names
  `bad-sample.md#block-1`; a broken relative link fails and names
  `does-not-exist.md`.

All three self-tests passed. The docs job is unconditional in CI.

## Sticky PR report: synthetic regression on a later push

Command: `python3 scripts/test-pr-report.py -v`.

- First push: four-section report generated with `pass` in every section.
- Later push: `performance.json` changed to `regress`, naming
  `phase7-selector/verdict_from_digits-35`. The planner returns `update` for
  comment id `202` rather than `create`, and the new body contains the failing
  benchmark and `Verdict: regress` under `## Performance`.
- A `regress` with no named failing item is rejected before generation.
- A surface skipped by a path filter is recorded as `noise` with the detail
  `skipped by path filter; not executed on this push`, not as a pass.

All four self-tests passed. The marker is `<!-- prime-harness-report -->`.

## CI topology: required check removed

Command: `python3 scripts/test-ci-topology.py -v`.

- Planted protection simulation missing `kani`: exit `1` with
  `branch protection simulation would ALLOW merge; missing required checks: kani`.
- Full simulation with all six checks: exit `0`.
- Removing `docs` from the job graph or granting `pull-requests: write` to
  `test` also fails with the offending item named.

All four self-tests passed. This is a topology simulation; it does not assert
that a real branch-protection rule is active.

## Local CI/CD reporting: planted failure, noise, and missing evidence

Command: `python3 scripts/test-local-report.py -v`.

- All-pass evidence and run data generate the JSON report, the five-section
  Markdown report, and the four-section sticky body with exit `0`.
- Planted `regress` performance evidence with
  `phase7-selector/verdict_from_digits-35` produces `FAIL`, names the benchmark,
  and exits `1`.
- A `noise` Kani surface produces `PASS_WITH_SKIPS` with `skipped: 1`; it is not
  counted as a pass.
- Deleting `kani.json` fails generation and names the missing file. With the
  explicit `--allow-missing` flag the absent surface is rendered as `noise`.

All four self-tests passed. The local pipeline itself was then exercised:

| Command | Result |
|---|---|
| `python3 run_tests.py --profile fast` | 8 suites; 6 PASS, 0 FAIL, 2 NOISE (`kani`, `performance`); report `PASS_WITH_SKIPS` |
| `python3 run_tests.py --profile report-only --evidence-dir reports/evidence/latest` | 4 synthesized surface suites; 2 PASS, 0 FAIL, 2 NOISE; exit `0` |
| `python3 run_tests.py --profile full` | 8 suites; 8 PASS, 0 FAIL, 0 NOISE; report `PASS` |
| `env -u GITHUB_EVENT_NAME PRIME_EVIDENCE_DIR=/tmp/opencode/perf-compare bash scripts/run-performance-gate.sh` | compare mode after baseline creation; gate verdict `pass`, focused CI lower bounds below the 50% threshold |

The latest full run recorded 34 Kani harnesses proved, 93 harness tests across
13 targets, the frozen 90-case replay identity, a clean docs gate, seven
self-test modules, and the CI topology check. The first full run saved the
Criterion baseline; later full runs compare against it. Timestamped reports and
evidence are under `reports/`, while `TEST_REPORT_LATEST.md`,
`test_report_latest.json`, and `PRIME_HARNESS_REPORT_LATEST.md` are regenerated
in place. The wiring is described in `docs/harness/LOCAL-CI-REPORTING.md`.

## Current-chain package-gated tooling: planted defects and fail-closed stops

Commands:

```sh
cargo test -p phase7-federation --bin phase7-package-check
python3 scripts/test-current-chain-freeze.py -v
```

Fail-then-pass evidence:

- The first `rejects_extra_and_missing_evidence_keys` case inserted an empty
  object as the extra evidence item. Deserialization failed on the missing
  `status` field before the intended key-drift check, so the assertion naming
  `pin_map` did not run. Cloning a valid `recheck_protocol` item for the extra
  key made the test reach the checker; 4/4 then passed.
- The first `test_template_rendering_fills_observed_fields_only` case parsed
  `root / ... / "a" * 64` as `(root / ... / "a") * 64` and raised `TypeError`.
  Parenthesizing `("a" * 64)` fixed the test; 5/5 then passed.
- The first full pipeline run after adding the package checker failed HG-01:
  `cargo clippy ... -D warnings` rejected the test-only `fixtures` import as
  unused in the non-test binary build. Marking it `#[cfg(test)]` made the exact
  runner clippy command clean, and the next full run was 8/8.

The freeze self-tests also cover four fail-closed stops before any canonical
evidence is written: missing PRIME root marker, package outside PRIME, gate
reference outside PRIME, and missing gate reference. The helper stages every
record in a temporary directory and publishes it only after all required files
exist; failures remove the staging directory.

This tooling remains pre-judge only. It does not verify G4/G5, invoke
`evaluate()`, or write `RESULT.md`. See `CURRENT-CHAIN-TOOLING.md`.

## Honest boundary statement

```text
Current-chain verdict: NOT_EVALUATED
machine_usability: NOT_ESTABLISHED
holo_regenerated: no
```

`NOT_EVALUATED` is a pre-judge reporting state, not an eighth `VerdictKind`.
The seven judge verdicts remain total on supplied packages. No gate above
establishes generation-level DDC, receipt soundness, consumer verifier
correctness, license legality, governance approval, or a boundary crossing.
