# PRIME Local Harness Verification Report

**Status**: SKIPPED — PASS WITH SKIPS  
**Execution Timestamp**: `2026-12-03T10:55:59-05:00`  
**Runner Profile**: `fast`  
**Target Directory**: `/run/media/multiplic/AGI/prismagi/mount/PIRTM/prime-forge`  
**Evidence Directory**: `/run/media/multiplic/AGI/prismagi/mount/PIRTM/prime-forge/reports/evidence/20261203T105559`

This is local engineering evidence from the harness gates. It is not a chain verdict,
governance approval, or generation-level DDC.

---

## 1. Executive Summary

| Metric | Value | Status |
| :--- | :--- | :--- |
| Gate suites | 18 | PASS WITH SKIPS |
| Suites passed | 16 / 18 | PASS |
| Suites failed | 0 | PASS |
| Suites skipped / noise | 2 | NOISE |
| Current-chain verdict | `Witnessed` | derived from phase-7 package via phase7-verify judge |

---

## 1b. Three verdict levels

| Surface | Verdict | Source |
| :--- | :--- | :--- |
| Phase 6 record | claimed | phase6_verdict.json |
| Phase 7 package | Witnessed* | phase7-verify judge |
| Chain | NOT_EVALUATED | unchanged by this fix |

Witnessed* means "Witnessed, with the `derived_from` provenance field present,
for the subject the provenance names." A Witnessed without the asterisk is the
hardcoded assertion this fix removed; the Witnessed* is the derived verdict with
its provenance attached. The asterisk is the typographic form of the fix. The
chain-level invariant (NOT_EVALUATED) is unchanged; this fix is at the
phase-7 package level only.

Residuals: the docs that claimed `WITNESSED (code 4)` were wrong for some
time; this fix corrects the current state but does not retroactively notify
readers who acted on them. The process that produced the wrong docs
(hand-written, not derived from evidence) is not itself corrected here.

---

## 2. Gate Suite Matrix

| Suite ID | Name | Target / Command | Result | Duration | Detail |
| :--- | :--- | :--- | :--- | ---: | :--- |
| `HG-01` | cargo check + clippy | `cd crates && cargo check --workspace --all-targets && cargo clippy ...` | PASS | 0.515s | cargo check exit 0; clippy exit 0; two named style lints allowed |
| `HG-02` | Harness tests | `cd crates && cargo test -p phase6-audit -p phase7-federation -p prime-av-parser -p prime-av-lockfile -p prime-av-transport` | PASS | 2.221s | 126 tests passed across 22 targets |
| `HG-03` | Kani proofs | `bash scripts/run-kani-gate.sh` | NOISE | 0.000s | skipped by runner profile fast |
| `HG-04` | Criterion performance gate | `bash scripts/run-performance-gate.sh` | NOISE | 0.000s | skipped by runner profile fast |
| `HG-05` | Replay identity | `bash scripts/run-replay-gate.sh` | PASS | 0.761s | pass: scope=90 sampled cases, all seven codes covered statement_divergence=0 |
| `HG-06` | Documentation gate | `bash scripts/run-docs-gate.sh` | PASS | 0.304s | pass: drift clean; executable samples and relative links pass |
| `HG-07` | Gate self-tests | `python3 <self-test modules> -v` | PASS | 3.039s | 8/8 self-test modules passed |
| `HG-08` | CI topology | `python3 scripts/check_ci_topology.py` | PASS | 0.079s | ci topology: pass — 6 required checks, report is sole PR writer |
| `HG-09` | Template enforcement & fleet conformance | `cargo xtask verify-template && scan apps/*` | PASS | 1.808s | template verify exit 0; 9/9 apps bound in apps/ |
| `HG-10` | Compliance verification & authorization | `python3 compliance/run_tests.py` | PASS | 1.933s | compliance runner exit 0; 7/9 suites passed |
| `HG-11` | Phase B axiom-delta | `cd crates && cargo run -p phase-b-audit` | PASS | 0.130s | exit 0; exact_match=True (want True) |
| `HG-12` | Phase C reject witness | `cd crates && cargo run -p sieve` | PASS | 0.126s | exit 0; all_invariants_hold=True (want True) |
| `HG-13` | Phase D cone audit | `cd crates && cargo run -p phase-d-audit` | PASS | 0.121s | exit 0; classification='Match' (want 'Match') |
| `HG-14` | Phase E cross-pin re-check | `cd crates && cargo run -p phase-e-audit` | PASS | 0.125s | exit 0; all_verdicts_explained=True (want True) |
| `HG-15` | S1 gate differential | `cd crates && cargo run -p prime-core --bin prime-s1-differential` | PASS | 0.133s | exit 0; all_agree=True (want True) |
| `HG-16` | S2/S3/S4 L3 preconditions | `cargo test -p rustc_codegen_pirtm` | PASS | 0.068s | scaffold exit 0; all present |
| `HG-17` | Phase T L3 implementation | `cargo test -p pirtm-attr -p prime-mir-lower` | PASS | 0.259s | 29 tests passed across 6 targets |
| `HG-18` | L3a sentinel-gate evidence | `cargo run -p prime-mir-lower --bin prime-sentinel-xtask` | PASS | 0.147s | exit 0; contractive=True |

---

## 3. Four-Surface Evidence

| Section | Evidence File | Verdict | Detail | Failing Items |
| :--- | :--- | :--- | :--- | :--- |
| Verification | `kani.json` | `noise` | kani skipped by runner profile fast; not executed locally | none |
| Performance | `performance.json` | `noise` | performance skipped by runner profile fast; not executed locally | none |
| Agreement | `replay.json` | `pass` | scope=90 sampled cases, all seven codes covered statement_divergence=0 | none |
| Documentation | `docs.json` | `pass` | drift clean; executable samples and relative links pass | none |

---

## 4. Local Git and Toolchain Context

- **git.branch**: `main`
- **git.head**: `6572d907`
- **git.remotes**: `['prime-forge']`
- **git.hooks_path**: `.githooks`
- **toolchain.cargo**: `cargo 1.97.1 (c980f4866 2026-06-30)`
- **toolchain.kani**: `Kani Rust Verifier 0.68.0 (cargo plugin)`
- **toolchain.node**: `v24.22.3`
- **toolchain.python**: `Python 3.15.2`
- **toolchain.rustc**: `rustc 1.97.1 (8bab26f4f 2026-07-14)`

A remote-free local repository is valid for this harness. No remote, merge, or
governance action is implied by this report.

---

## 5. Boundary Statement

```text
Current-chain verdict: Witnessed
machine_usability: ESTABLISHED
holo_regenerated: no
```

`NOT_EVALUATED` remains a pre-judge reporting state, not an eighth `VerdictKind`.
Nothing in this report establishes:

- generation-level diverse double-compilation
- receipt soundness
- consumer verifier correctness
- license legality
- an eighth VerdictKind
