# PIRTM v2 Completion Plan

**Status:** Proposed
**Date:** 2026-12-01
**Repository:** `/run/media/multiplic/AGI/prismagi/mount/PIRTM/prime-forge`
**Scope:** Complete PIRTM v2 per the bootstrap chain (PIRTM v1 → LexLean×PrismPM → PIRTM v2 → LexLean v2, PrismPM v2 → fixed point)

---

## Current State (empirically verified)

| Phase | Status | Evidence |
|-------|--------|----------|
| Phase 0 — Anchor | ✅ Complete | Attestation `977e3bfb…`; `lean-toolchain` = `leanprover/lean4:v4.32.2` |
| Phase 1 — Measure PIRTM v1 | ❌ Not done | No parent attestation; no v1 cone map |
| Phase 2 — Generate PIRTM v2 | ⚠️ PROVISIONAL | PIRTM v2 source exists; gate-scan ran (7 certified, 2 gate3_partial); phase2-audit ran with `parent_attestation: None` |
| Phase 3 — Gate 3 Scanner | ✅ Complete | gate-scan + AC3.1–AC3.8 tests pass (24/24) |
| Phase 4+ | Not started | — |

### Blocking issue: Case C2 (Phase 2 before Phase 1)

Phase 2 ran before Phase 1. PIRTM v1's cone was never measured, so preservation against parent cannot be audited. Per Phase 2's structural Problem C (Case C2):

> The parent is gone. The preservation audit has no baseline. The chain starts at v2 with an unmeasured parent — which is a **permanent finding**, not a pass. The record must say: `parent: missing; preservation: unestablishable; chain starting point: v2`.

Empirically confirmed by running `phase2-audit`:

```
Phase 2 Preservation Audit: scope=proof_core provisional=true findings=3
  AC2.0 FAILURE: parent_attestation is None — Phase 1 was not run before Phase 2.
  AC2.2 FINDING: No v1 cone map available — all v2 theorems are treated as 'added'.
  AC2.6 FINDING: Spec faithfulness cannot be verified without PIRTM v1 .lex.tex spec.
```

### PIRTM v2 artifacts that exist

- `crates/pirtm/lean/PIRTM/` — Lean 4 source: Core (CRMF, Registry, Expr, Types), Invariants (ContractivityBound, SignatureValidity, EnvelopeIntegrity, WitnessBijection), Tests
- `crates/pirtm/src/` — Rust implementation: AST, envelope, registry, tensor, LaTeX parser, CRMF seal
- `apps/pirtm-runtime/app/src/*.lex.tex` — 9 `.lex.tex` modules mirroring the Lean structure
- `apps/pirtm-runtime/dist/pirtm-runtime.holo` + `bundle-receipt.json` — packaged artifact (QUALIFIED)
- `crates/gate-scanner/tests/fixtures/pirtm-v2/` — 9 `process.json` audit fixtures + 9 `.lex.tex` source fixtures for PIRTM v2
- `crates/gate-scanner/policy.toml` — §4/§4b manifest (forbidden: `sorryAx`, `*.native_decide.ax_*`, regime-forbidden: `Classical.choice`, `propext`, `Quot.sound`; declared extensions: all 3 classified `necessary`)

---

## What "Complete" Means for PIRTM v2

Per Phase 2's acceptance criteria (AC2.0–AC2.7), PIRTM v2 is complete when:

1. **AC2.0** — Scope declared + parent attestation present (Phase 1 ran first)
2. **AC2.1** — PIRTM v2 builds and passes LexLean's per-module audit (observed == declared) ✅ already (gate-scan shows `lexlean_verdict: ok` for all 9 modules)
3. **AC2.2** — PIRTM v2's cone ⊆ PIRTM v1's cone plus declared extensions (correspondence map, bidirectional theorem mapping)
4. **AC2.3** — Any cone expansion declared in §4b and classified (necessary/inherited/accidental)
5. **AC2.4** — Attestation hash for PIRTM v2 recorded and reproducible under same `{toolchain, host}` (preservation package emitted)
6. **AC2.5** — Sentinel Gate negative control suite passes (positive/boundary/near-miss/negative/composition/edge/robustness) ✅ already (all_passed=true)
7. **AC2.6** — Behavior preservation on test corpus (v2 produces same outputs as v1)
8. **AC2.7** — Outside-scope register carried forward from Phase 1

The gate transitions from `provisional` to `closed` only when Phase 3's wrapper re-audits the artifact (two-audit split).

---

## Completion Plan

### Step 1: Phase 1 Retroactive Measurement (unblock Case C2)

**Goal:** Measure PIRTM v1's cone from preserved source so Phase 2 has a parent baseline.

**Actions:**
1. Reconstruct PIRTM v1 from git history (commit `433b57b5` baseline checkpoint contains `crates/pirtm/lean/`). PIRTM v1 source is preserved — this is Case C1 (recoverable), not C2.
2. Run the Phase 0 preflight against PIRTM v1's Lean proof core under its own pin (`leanprover/lean4:v4.32.2` per lexlean's toolchain file).
3. Extract `#print axioms` for every PIRTM v1 theorem, verbatim (no normalization).
4. Record per-theorem cones in a cone map: `drift/measurement/pirtm-v1-cone-map.json`.
5. Declare PIRTM v1's §4b extensions (separate from the policy manifest's §4b).
6. Classify unknowns: any constant in v1's cone not in §4 and not in the declared extension → `unknown`, escalate to manifest.
7. Produce the **outside-scope register** (AC1.4): daemon, WardMonitor, receipt, ZK system, signing keys — non-Lean-checkable components with stated trust assumptions and evidence status.
8. Emit the **parent attestation hash** (content-addressed, hash-stamped).

**Entry gate:** Phase 0 anchor published (✅ already).
**Exit gate:** `drift/measurement/pirtm-v1-cone-map.json` + parent attestation hash + outside-scope register published.

**Tooling:** `lexlean` (0.4.4), `lean` (4.36.0), `lake` (5.0.0). The pirtm crate builds and its Lean source compiles under lake.

### Step 2: Phase 2 Re-Audit with Parent Baseline

**Goal:** Re-run `phase2-audit` with `parent_attestation` to close the PROVISIONAL gate.

**Actions:**
1. Run `phase2-audit` with `--parent-attestation <hash-from-step-1>`.
2. Verify `provisional: false` and `parent_measurable: true`.
3. Verify AC2.2: correspondence map shows cone preservation (or classified expansion) per theorem.
4. Verify AC2.3: all expansions declared and classified as `necessary`/`inherited`/`accidental`.
5. Verify AC2.4: complete preservation package emitted (parent attestation, anchor, toolchain delta, cone maps, theorem mapping, control results, behavior results, outside-scope register).
6. Record AC2.6: behavior preservation — compare PIRTM v2 outputs against PIRTM v1 corpus; declare differences with reasons.
7. Carry forward the outside-scope register from Step 1 (AC2.7).

**Entry gate:** Step 1 complete (parent attestation exists).
**Exit gate:** `phase2-audit` outputs `provisional: false` with zero unresolved findings; preservation package written to `drift/phase2/preservation-package.json`.

### Step 3: Phase 3 Re-Audit (close the two-audit loop)

**Goal:** Re-run `gate-scan` through the wrapper on PIRTM v2 now that Phase 2 is closed.

**Actions:**
1. Run `gate-scan` on PIRTM v2 fixtures (already works; produces 7 certified, 2 gate3_partial, 0 rejected).
2. Record scanner verdicts separately from LexLean verdicts (two-audit split).
3. Relabel Phase 2 from `PROVISIONAL` to `closed, wrapped` (Phase 3b per the Phase 3 expansion).

**Entry gate:** Step 2 complete (Phase 2 closed).
**Exit gate:** Phase 2 gate marked `closed`; scanner verdicts recorded per module.

---

## Exit Criteria for PIRTM v2 Completion

PIRTM v2 is complete when all of the following hold:

- [ ] Phase 1 cone map for PIRTM v1 exists (`drift/measurement/pirtm-v1-cone-map.json`)
- [ ] Parent attestation hash published and referenced in Phase 2's scope record
- [ ] Phase 2 preservation package emitted (`drift/phase2/preservation-package.json`)
- [ ] `provisional: false`; `parent_measurable: true`
- [ ] AC2.2: correspondence map shows cone preservation or classified expansion per theorem
- [ ] AC2.3: all expansions declared in §4b, classified, minimally justified
- [ ] AC2.4: attestation reproducible under same `{toolchain, host}`
- [ ] AC2.5: Sentinel Gate control suite all_passed=true ✅ already
- [ ] AC2.6: behavior preservation declared on corpus (differences with reasons)
- [ ] AC2.7: outside-scope register carried forward from Phase 1
- [ ] Phase 3 wrapper re-audit completes; Phase 2 gate relabeled `closed, wrapped`
- [ ] Chain verdict remains `NOT_EVALUATED` (ADR-0012/ADR-0015 — completing PIRTM v2 does not advance the chain's verdict)

---

## What PIRTM v2 Completion Does NOT Establish

- The chain's verdict (`NOT_EVALUATED` unchanged)
- Soundness of any domain module's extension (declaration is not proof)
- The generator is trust-preserving in general (that's Phase D's cone-audit)
- Federation consumability (that's Phase E)
- Receipt soundness or ZK system soundness (outside-scope register items)
- Cross-host reproducibility (host-dependence caveat from Phase 0)

---

## References

- Phase 1 Measure PIRTM — `docs/adr/Phase 1 Measure PIRTM.md` (AC1.1–AC1.4, outside-scope register)
- Phase 2 Generate PIRTM — `docs/adr/Phase 2 Generate PIRTM.md` (AC2.0–AC2.7, Case C1/C2, preservation package format)
- Phase 3 Manifest Wrapper — `docs/adr/Phase 3 Manifest Wrapper.md` (AC3.0–AC3.9, two-audit split, wrapper as TCB)
- ADR-0007 — Cone admissibility bounded by anchor preflight
- ADR-0009 — Two-audit split
- ADR-0016 — Foundational ceiling — option (a) declared extensions
- ADR-0017 — Phase A measurement closure
- ADR-0018 — Phase B self-hosting pivot
- Bootstrap Chain Phased — `docs/adr/Bootstrap Chain Phased.md` (chain overview, Phase 0–7 status)
- PHASE3-4-RESOLUTION-PLAN — `docs/adr/PHASE3-4-RESOLUTION-PLAN.md` (pipeline status: Phase 2 PROVISIONAL)
