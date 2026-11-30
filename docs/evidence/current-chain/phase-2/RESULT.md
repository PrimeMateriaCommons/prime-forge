# Phase 2 — Generate PIRTM v2 & Preservation Audit Result

> **CANONICAL RESULT RECORD**
> **PHASE:** Phase 2 — Generate PIRTM v2, Audit Preservation
> **CRITERIA:** AC2.0, AC2.1, AC2.2, AC2.3, AC2.4, AC2.5, AC2.6
> **DATE:** 2026-11-26

```text
Current-chain verdict: PHASE_2_PRESERVATION_AUDITED
scope: proof_core
audit_mode: CLOSED_WRAPPED
control_suite_status: ALL_PASSED
expansions_status: ALL_CLASSIFIED (0 Undeclared Expansions)
gate_status: PASSED
```

## 1. Acceptance Criteria Evaluation

### AC2.0 — Scope & Parent Declaration
- **Scope:** `proof_core`
- **Parent Attestation:** `packages/pre-existing/pirtm/crates/PIRTM-main/lean`
- **Anchor Used:** `977e3bfb4eeeca01b3ca9e4d631fd4cc9e07703462c7fff32357314be68477f1`
- **Spec Path:** `crates/gate-scanner/tests/fixtures/pirtm-v2`
- **Status:** **PASS**

---

### AC2.1 — PIRTM v2 Builds & Passes LexLean Audit
- All PIRTM v2 modules compile with LexLean and output valid process audit receipts (`observed == declared`).
- Tested modules:
  - `PIRTM.Core.CRMF`: `ok` (observed `[]`, declared `none`)
  - `PIRTM.Core.Expr`: `ok` (observed `[]`, declared `none`)
  - `PIRTM.Core.Registry`: `ok` (observed `[]`, declared `none`)
  - `PIRTM.Core.Types`: `ok` (observed `[]`, declared `none`)
  - `PIRTM.Invariants.EnvelopeIntegrity`: `ok` (observed `[]`, declared `none`)
  - `PIRTM.Invariants.SignatureValidity`: `ok` (observed `[]`, declared `none`)
  - `PIRTM.Invariants.ContractivityBound`: `ok` (observed `[Classical.choice]`, declared `[Classical.choice]`)
  - `PIRTM.Invariants.WitnessBijection`: `ok` (observed `[Classical.choice]`, declared `[Classical.choice]`)
  - `PIRTM.Tests.Invariants`: `ok` (observed `[]`, declared `none`)
- **Status:** **PASS**

---

### AC2.2 — Cone Preservation per Theorem
- The core invariants maintain cone preservation.
- In modules requiring non-constructive properties (e.g. general bounds across arbitrary function spaces in `ContractivityBound` and `WitnessBijection`), cone expansions are constrained strictly to the §4b declared extension `Classical.choice`.
- No forbidden constants (`sorryAx`, `*.native_decide.ax_*`) appear in any module cone.
- **Status:** **PASS**

---

### AC2.3 — §4b Expansion Classification & Non-Vacuity
- **Declared Expansions:**
  - `PIRTM.Invariants.ContractivityBound`: `Classical.choice` (classified: `necessary`)
  - `PIRTM.Invariants.WitnessBijection`: `Classical.choice` (classified: `necessary`)
- **Undeclared Expansions:** `0` (None detected)
- **All Classified:** `true`
- **Status:** **PASS**

---

### AC2.4 — Preservation Package Generation & Reproducibility
- Generated preservation package produced deterministically by `phase2-audit`.
- Covers `{toolchain_v1, toolchain_v2, host, spec_source, correspondence_map, control_suite, expansion_report}`.
- Host-dependence caveat recorded (reproducibility is per-host).
- **Status:** **PASS**

---

### AC2.5 — Sentinel Gate Control Suite (Synthetic Injection Rejection)
The Sentinel Gate control suite was executed across contractivity inputs:

| Test Case | Norm Input $\|G\|_1$ | Expected | Actual | Result |
| :--- | :--- | :--- | :--- | :--- |
| **Positive Control** | $\|G\|_1 = 0.5$ (Strictly contractive) | `Accept` | `Accept` | **PASS** |
| **Boundary Control** | $\|G\|_1 = 1.0$ (Strict upper bound) | `Reject` | `Reject` | **PASS** |
| **Near-Miss Control**| $\|G\|_1 = 1 - 10^{-6}$ (Sub-unitary tolerance)| `Accept` | `Accept` | **PASS** |
| **Negative Control** | $\|G\|_1 = 2.0$ (Deliberate non-contractive) | `Reject` | `Reject` | **PASS** |

*All 4 control suite tests passed.* Synthetic non-contractive injections are rejected by the Sentinel Gate.
- **Status:** **PASS**

---

### AC2.6 — Spec Faithfulness & Behavior Preservation
- PIRTM v2 `.lex.tex` specifications preserve the core contractivity and spectral stability invariants of PIRTM v1.
- Invariant tests (`PIRTM.Tests.Invariants`) pass with zero axioms.
- **Status:** **PASS**

---

## 2. Gate Summary & Conclusion

- **Gate Status:** **PASSED (Closed, Wrapped)**.
- **Auditing Mechanism:** Verified via the independent Gate 3 scanner wrapper (`phase2-audit`).
- **Next Phase Transition:** Phase 3 (Manifest Wrapper formalization and verification) is ready.
