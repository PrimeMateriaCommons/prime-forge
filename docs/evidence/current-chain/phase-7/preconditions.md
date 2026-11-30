# Phase 7 Preconditions: Federation Package & Boundary Re-Check Baseline

> **RECORD TYPE:** Precondition Evaluation & Scope Baseline
> **PHASE:** Phase 7 — Federation Package & Final Crossing
> **DATE:** 2026-11-29
> **CHAIN ANCHOR:** `977e3bfb4eeeca01b3ca9e4d631fd4cc9e07703462c7fff32357314be68477f1`

```text
Current-chain verdict: NOT_EVALUATED. This is not Absent, Claimed, Witnessed, or Impassable.
phase7_preconditions_status: PRECONDITIONS_EVALUATED
judge_architecture: ISOLATED_PURE_FUNCTION (verdict = evaluate(package, config))
verdict_constructors: EXHAUSTIVE_SEVEN_VARIANTS (Proven via Kani)
priority_dominance: unreadable > malformed > absent > failed > impassable > witnessed > claimed
evidence_keys_contract: EXACTLY_NINE_CANONICAL_KEYS
gate_status: G1_G2_UNMET_CROSSING_BLOCKED
```

## 1. Hard Preconditions (G1 through G5)

| Gate | Description | Status | Evidence / Notes |
| :--- | :--- | :---: | :--- |
| **G1 Governance** | Named owner, review procedure, and approval record for receiving and acting on a verdict. | **UNMET** | No external sovereign governance approval record executed (`machine_usability: NOT_ESTABLISHED`). |
| **G2 Phase 6 + DDC** | Witnessed Phase 6 result, including generation-level DDC for the Phase 6-to-Phase 7 bridge. | **UNMET** | Phase 6 closed as `Claimed`, not `Witnessed`. Generation-level DDC is unrooted by an independent second party. |
| **G3 Versioned Package**| Versioned, content-addressed `phase7/package/1` package supplied for the current chain. | **SATISFIED** | Versioned, content-addressed package `current_chain_claimed_package.json` supplied and validated via `phase7-package-check`. |
| **G4 Instrument** | Rust judge, Prism model, and replay bridge verified at their recorded pins. | **SATISFIED** | `crates/phase7-federation` passes all unit tests, Kani proofs (16 harnesses), and 29 falsification tests. |
| **G5 Jurisdiction** | All inputs, outputs, and evidence stored inside `PRIME/`. | **SATISFIED** | All evidence paths bound strictly within `/run/media/multiplic/AGI/prismagi/mount/PRIME/docs/evidence/current-chain/phase-7/`. |

## 2. Structural Contract & Exact Nine Evidence Keys
The judge strictly requires and verifies **exactly nine canonical evidence keys**:
1. `pin_map`
2. `recheck_protocol`
3. `witness_format`
4. `receipt_trust`
5. `license_boundary`
6. `revocation_plan`
7. `transparency_status`
8. `cross_pin_results`
9. `federation_attestation`

Any missing key triggers `Absent`; any unrecognized extra key is rejected before judging.
