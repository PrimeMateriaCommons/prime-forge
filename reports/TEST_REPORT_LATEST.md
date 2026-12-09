# PRIME Local Harness Verification Report

**Status**: SKIPPED — PASS WITH SKIPS  
**Execution Timestamp**: `2026-12-09T00:21:45-05:00`  
**Runner Profile**: `fast`  
**Target Directory**: `/run/media/multiplic/AGI/prismagi/mount/PIRTM/prime-forge`  
**Evidence Directory**: `/run/media/multiplic/AGI/prismagi/mount/PIRTM/prime-forge/reports/evidence/20261209T002145`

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
| Current-chain verdict | `Witnessed` | pre-judge reporting state |

---

## 2. Gate Suite Matrix

| Suite ID | Name | Target / Command | Result | Duration | Detail |
| :--- | :--- | :--- | :--- | ---: | :--- |
| `HG-01` | cargo check + clippy | `cd crates && cargo check --workspace --all-targets && cargo clippy ...` | PASS | 27.062s | cargo check exit 0; clippy exit 0; two named style lints allowed |
| `HG-02` | Harness tests | `cd crates && cargo test -p phase6-audit -p phase7-federation -p prime-av-parser -p prime-av-lockfile -p pirtm -p av-scan -p av-compile -p av-gen -p av-sync` | PASS | 39.996s | 199 tests passed across 42 targets |
| `HG-03` | Kani proofs | `bash scripts/run-kani-gate.sh` | NOISE | 0.000s | skipped by runner profile fast |
| `HG-04` | Criterion performance gate | `bash scripts/run-performance-gate.sh` | NOISE | 0.000s | skipped by runner profile fast |
| `HG-05` | Replay identity | `bash scripts/run-replay-gate.sh` | PASS | 1.431s | pass: scope=90 sampled cases, all seven codes covered statement_divergence=0 |
| `HG-06` | Documentation gate | `bash scripts/run-docs-gate.sh` | PASS | 0.321s | pass: drift clean; executable samples and relative links pass |
| `HG-07` | Gate self-tests | `python3 <self-test modules> -v` | PASS | 3.641s | 8/8 self-test modules passed |
| `HG-08` | CI topology | `python3 scripts/check_ci_topology.py` | PASS | 0.081s | ci topology: pass — 6 required checks, report is sole PR writer |
| `HG-09` | Template enforcement & fleet conformance | `cargo xtask verify-template && scan apps/*` | PASS | 4.957s | template verify exit 0; 9/9 apps bound in apps/ |
| `HG-10` | Compliance verification & authorization | `python3 compliance/run_tests.py` | PASS | 2.435s | compliance runner exit 0; 7/9 suites passed |
| `HG-11` | Phase B axiom-delta | `cd crates && cargo run -p phase-b-audit` | PASS | 0.164s | exit 0; exact_match=True (want True) |
| `HG-12` | Phase C reject witness | `cd crates && cargo run -p sieve` | PASS | 0.149s | exit 0; all_invariants_hold=True (want True) |
| `HG-13` | Phase D cone audit | `cd crates && cargo run -p phase-d-audit` | PASS | 0.160s | exit 0; classification='Match' (want 'Match') |
| `HG-14` | Phase E cross-pin re-check | `cd crates && cargo run -p phase-e-audit` | PASS | 0.166s | exit 0; all_verdicts_explained=True (want True) |
| `HG-15` | S1 gate differential | `cd crates && cargo run -p prime-core --bin prime-s1-differential` | PASS | 0.165s | exit 0; all_agree=True (want True) |
| `HG-16` | S2/S3/S4 L3 preconditions | `cargo test -p rustc_codegen_pirtm` | PASS | 0.277s | scaffold exit 0; all present |
| `HG-17` | Phase T L3 implementation | `cargo test -p pirtm-attr -p prime-mir-lower` | PASS | 26.053s | 29 tests passed across 6 targets |
| `HG-18` | L3a sentinel-gate evidence | `cargo run -p prime-mir-lower --bin prime-sentinel-xtask` | PASS | 15.917s | exit 0; contractive=True |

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

- **git.branch**: `feature/kappa-labels`
- **git.head**: `83ca9b55`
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
