# PRIME Local Harness Verification Report

**Status**: SKIPPED — PASS WITH SKIPS  
**Execution Timestamp**: `2026-11-29T20:58:54-05:00`  
**Runner Profile**: `fast`  
**Target Directory**: `/run/media/multiplic/AGI/prismagi/mount/REPOS/prime-forge`  
**Evidence Directory**: `/run/media/multiplic/AGI/prismagi/mount/REPOS/prime-forge/reports/evidence/20261129T205854`

This is local engineering evidence from the harness gates. It is not a chain verdict,
governance approval, or generation-level DDC.

---

## 1. Executive Summary

| Metric | Value | Status |
| :--- | :--- | :--- |
| Gate suites | 10 | PASS WITH SKIPS |
| Suites passed | 8 / 10 | PASS |
| Suites failed | 0 | PASS |
| Suites skipped / noise | 2 | NOISE |
| Current-chain verdict | `NOT_EVALUATED` | pre-judge reporting state |

---

## 2. Gate Suite Matrix

| Suite ID | Name | Target / Command | Result | Duration | Detail |
| :--- | :--- | :--- | :--- | ---: | :--- |
| `HG-01` | cargo check + clippy | `cd crates && cargo check --workspace --all-targets && cargo clippy ...` | PASS | 11.110s | cargo check exit 0; clippy exit 0; two named style lints allowed |
| `HG-02` | Harness tests | `cd crates && cargo test -p phase6-audit -p phase7-federation` | PASS | 1.465s | 98 tests passed across 14 targets |
| `HG-03` | Kani proofs | `bash scripts/run-kani-gate.sh` | NOISE | 0.000s | skipped by runner profile fast |
| `HG-04` | Criterion performance gate | `bash scripts/run-performance-gate.sh` | NOISE | 0.000s | skipped by runner profile fast |
| `HG-05` | Replay identity | `bash scripts/run-replay-gate.sh` | PASS | 1.066s | pass: scope=90 sampled cases, all seven codes covered statement_divergence=0 |
| `HG-06` | Documentation gate | `bash scripts/run-docs-gate.sh` | PASS | 0.299s | pass: drift clean; executable samples and relative links pass |
| `HG-07` | Gate self-tests | `python3 <self-test modules> -v` | PASS | 4.376s | 8/8 self-test modules passed |
| `HG-08` | CI topology | `python3 scripts/check_ci_topology.py` | PASS | 0.077s | ci topology: pass — 6 required checks, report is sole PR writer |
| `HG-09` | Template enforcement & fleet conformance | `cargo xtask verify-template && scan apps/*` | PASS | 31.882s | template verify exit 0; 9/9 apps bound in apps/ |
| `HG-10` | Compliance verification & authorization | `python3 compliance/run_tests.py` | PASS | 1.818s | compliance runner exit 0; 7/9 suites passed |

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
- **git.head**: `42e3ef4a`
- **git.remotes**: `['prime-forge']`
- **git.hooks_path**: `.githooks`
- **toolchain.cargo**: `cargo 1.97.1 (c980f4866 2026-06-30)`
- **toolchain.kani**: `Kani Rust Verifier 0.68.0 (cargo plugin)`
- **toolchain.node**: `v26.3.1`
- **toolchain.python**: `Python 3.15.2`
- **toolchain.rustc**: `rustc 1.97.1 (8bab26f4f 2026-07-14)`

A remote-free local repository is valid for this harness. No remote, merge, or
governance action is implied by this report.

---

## 5. Boundary Statement

```text
Current-chain verdict: NOT_EVALUATED
machine_usability: NOT_ESTABLISHED
holo_regenerated: no
```

`NOT_EVALUATED` remains a pre-judge reporting state, not an eighth `VerdictKind`.
Nothing in this report establishes:

- generation-level diverse double-compilation
- receipt soundness
- consumer verifier correctness
- license legality
- governance approval
- a real boundary crossing
- an eighth VerdictKind
