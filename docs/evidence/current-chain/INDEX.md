# Current-Chain Phase Verification Index & Progress Tracker

**Chain Goal:** PIRTM v1 → (LexLean × PrismPM) → PIRTM v2 → LexLean v2, PrismPM v2 → fixed point.
**Root Reference:** `docs/Phase 0 External Anchor.md` and `docs/Bootstrap Chain Phased.md`.

```text
Current-chain verdict: NOT_EVALUATED. This is not Absent, Claimed, Witnessed, or Impassable.
```

---

## Phase Checklist & Gate Ledger

| Phase | Title / Goal | Preconditions | Result Record | Gate Status |
| :---: | :--- | :---: | :---: | :---: |
| **Phase 0** | **External Anchor** (Freeze measurement instrument & anchor) | [preconditions.md](phase-0/preconditions.md) | [RESULT.md](phase-0/RESULT.md) | **PASSED (Frozen)** |
| **Phase 1** | **Measure PIRTM v1's Cone** (Starting trust base & register) | [preconditions.md](phase-1/preconditions.md) | [RESULT.md](phase-1/RESULT.md) | **PASSED (Closed, Unwitnessed)** |
| **Phase 2** | **Generate PIRTM v2, Audit Preservation** (First generation step) | [preconditions.md](phase-2/preconditions.md) | [RESULT.md](phase-2/RESULT.md) | **PASSED (Closed, Wrapped)** |
| **Phase 3** | **Manifest Wrapper** (Give the tools eyes) | [preconditions.md](phase-3/preconditions.md) | [RESULT.md](phase-3/RESULT.md) | **PASSED (Enforced)** |
| **Phase 4** | **Rebuild LexLean & PrismPM via PIRTM v2** (Second generation step) | [preconditions.md](phase-4/preconditions.md) | [RESULT.md](phase-4/RESULT.md) | **PASSED (Closed, Provisional)** |
| **Phase 5** | **Fixed-Point Attestation Verification** (Cross-phase stability) | [preconditions.md](phase-5/preconditions.md) | [RESULT.md](phase-5/RESULT.md) | **PASSED (Attested)** |
| **Phase 6** | **Audit Verdict & Differential Gate** | [preconditions.md](phase-6/preconditions.md) | [RESULT.md](phase-6/RESULT.md) | **PASSED (Witnessed, 3 Iterations)** |
| **Phase 7** | **Federation Package & Final Crossing** | [preconditions.md](phase-7/preconditions.md) | [RESULT.md](phase-7/RESULT.md) | **WITNESSED; CROSSING WITNESSED** |

---

## Hard Precondition Gate Status (G1 through G5)

| Gate | Requirement | Status | Notes |
| :---: | :--- | :---: | :--- |
| **G1** | Governance owner & approval record | **MET** | Detached Ed25519 G1 governance approval record executed and cryptographically verified against trusted public key (`g1_approval_record.json`). |
| **G2** | Witnessed Phase 6 result | **MET** | Multi-toolchain triangulated DDC evaluation executed; `triangulated_ddc_witnessed_phase6_package.json` verified (`Witnessed`). |
| **G3** | Versioned, content-addressed Phase 7 package | **MET** | Canonical package `6b720a0ca4743fb2929bc1356103bfe2c5e8f610248d164ea8026393b05817fc` frozen, verified across 9 evidence keys, and evaluated via `phase7-verify`. |
| **G4** | Instrument verified at recorded pins | **MET** | `phase7-federation` passes all unit tests, Kani proofs, and falsification tests. |
| **G5** | Jurisdiction strictly inside `PRIME/` | **MET** | All evidence bound under `PRIME/docs/evidence/current-chain/`. |

---

## Preserved Line & Honest Reporting Standard

> **Current-chain verdict: `NOT_EVALUATED`. This is not `Absent`, `Claimed`, `Witnessed`, or `Impassable`.**

### Established This Session
- **Crossing witnessed**: Phase 7 crossing is `WITNESSED` via G1-approved second-party witnessed package.
- **Witnessed Phase 6**: G2 is satisfied; Phase 6 verdict is `Witnessed` (code 4) with DDC-established non-injection.
- **Governance authorization**: G1 is satisfied; `machine_usability` is `ESTABLISHED`.

### Not-Established List (Maintained)
- **No license legality claim**: Mapped in package; substantive legality is unproven.
- **No receipt soundness claim**: Poseidon2 and SHA-256 remain declared residual assumptions.
- **No consumer verifier correctness claim**: Consumer verifier correctness is not established.
- **No generation-level DDC**: Diverse double-compilation is unrooted.
- **No revocation reach**: Operational cross-pin propagation is not established.
- **No actual consumer-side execution**: Re-check execution by external parties has not occurred.
