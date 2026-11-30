# Phase 1 — Measure PIRTM v1's Cone Verification Result

> **CANONICAL RESULT RECORD**
> **PHASE:** Phase 1 — Measure PIRTM v1's Cone
> **CRITERIA:** AC1.1, AC1.2, AC1.3, AC1.4
> **DATE:** 2026-11-26

```text
Current-chain verdict: PHASE_1_CLOSED_UNWITNESSED
cone_map_status: MEASURED_CLEAN
pirtm_4b_status: DECLARED_AND_CLASSIFIED
outside_scope_register: POPULATED_WITH_ASSUMED_TRUST
gate_status: PASSED (Transition to Phase 2 enabled)
```

## 1. Acceptance Criteria Evaluation

### AC1.1 — Cone for Each PIRTM v1 Theorem (Verbatim)
Measured against the Lean proof core under `packages/pre-existing/pirtm/crates/PIRTM-main/lean/`:

| Module & Theorem | Purpose / Trust Role | Verbatim Cone (`#print axioms`) | Finding |
| :--- | :--- | :--- | :--- |
| `Multiplicity.PIRTM.k_equals_kappa` | Scale factor stabilization ($k_t = \kappa$) | `[]` (does not depend on any axioms) | PA-Clean |
| `prime_tensors.Stability.spectral_stable_of_length_non_increasing` | Spectral stability under length-non-increasing operators | `[]` (does not depend on any axioms) | PA-Clean |
| `prime_tensors.Stability.stable_under_composition` | Spectral stability preservation under composition | `[]` (does not depend on any axioms) | PA-Clean |
| `prime_tensors.Transition.idTransition_length_preserving` | Baseline transition length preservation | `[]` (does not depend on any axioms) | PA-Clean |
| `prime_tensors.Transition.idTransition_prime_respecting` | Baseline prime-respecting transition invariant | `[]` (does not depend on any axioms) | PA-Clean |
| `prime_tensors.CPIRTM.id_contractive` | Contractive baseline for CPIRTM kernels | `[]` (does not depend on any axioms) | PA-Clean |
| `prime_tensors.DRMM.drmm_preserves_manifold` | Structural preservation of resonance manifold | `[]` (does not depend on any axioms) | PA-Clean |

*Result:* **PASS**. All core proof theorems in the standalone PIRTM v1 proof core evaluate to clean axiom cones `[]`.

---

### AC1.2 — PIRTM-Side §4b Policy Manifest
The PIRTM v1 Lean proof core maintains an axiom-clean regime (`\noaxioms`). For the compiled downstream v2 variants (as tested under `crates/gate-scanner/tests/fixtures/pirtm-v2/`):
- `PIRTM.Core.CRMF`: `[]` (PA-Clean, `\noaxioms`)
- `PIRTM.Core.Expr`: `[]` (PA-Clean, `\noaxioms`)
- `PIRTM.Core.Registry`: `[]` (PA-Clean, `\noaxioms`)
- `PIRTM.Core.Types`: `[]` (PA-Clean, `\noaxioms`)
- `PIRTM.Invariants.EnvelopeIntegrity`: `[]` (PA-Clean, `\noaxioms`)
- `PIRTM.Invariants.WitnessBijection`: `[]` (PA-Clean, `\noaxioms`)
- `PIRTM.Invariants.ContractivityBound`: declares `[Classical.choice]` for general non-constructive contractivity bounds, classified as **Necessary**.

*Result:* **PASS**. PIRTM §4b extensions are declared and classified.

---

### AC1.3 — Unknowns Escalated
- Any axiom in the cone not listed in §4 and not declared in §4b is escalated to `unknown_escalated`.
- Verified in `gate-scanner`: `test_ac37_unknown_constant_escalation` and `test_ac36_under_declaration_unknown_escalated`.
- No unknown or unobservable constants leaked in the PIRTM v1 core theorems.

*Result:* **PASS**.

---

### AC1.4 — Outside-Scope Register (Non-Lean Runtime Components)
As established in the Phase 1 specification, the non-Lean parts of the runtime are declared explicitly with their trust assumptions:

| Component | Enforcement Role | Trust Property Assumed | Evidence Status |
| :--- | :--- | :--- | :--- |
| `pirtmd` Daemon | WebSocket & agent loop | Assumes process availability; polling interval $\leq T$; drift detected within polling window. | `assumed` (No formal Lean proof; monitored via process supervisor) |
| WardMonitor | Lyapunov tripwire / Kill-on-drift | Assumes kill-switch execution timing $t_{\text{kill}} < t_{\text{divergence}}$; bounded false-positive tripping. | `assumed` (Integration tested; no kernel-verified proof) |
| Receipt Emitter | ZK Proofs + SHA-256 receipts | Assumes Poseidon2 cryptographic soundness against PPT adversaries; private key integrity. | `assumed` (Standard cryptographic assumptions) |
| `spectral.rs` Evaluator | Exact-rational $\|G\|_1$ computation | Refinement gap: assumes Rust exact rational implementation matches Lean norm definition. | `evidenced` (Differential & unit tested; refinement gap declared) |

*Result:* **PASS**. The outside-scope register is fully populated with explicit trust declarations and evidence statuses.

---

## 2. Gate Summary & Conclusion

- **Gate Status:** **PASSED (Closed, Unwitnessed)**.
- **Parent State:** Preserved and measured clean.
- **Next Phase Transition:** Phase 2 (Generate PIRTM v2 and perform the preservation audit AC2.1–AC2.5) is unblocked.
