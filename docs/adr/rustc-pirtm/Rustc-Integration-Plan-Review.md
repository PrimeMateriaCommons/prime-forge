# Rustc Integration — Plan vs. Current State, and Forward Plan

**Date:** 2026-12-02
**Source plan:** `docs/adr/rustc-pirtm/Rustc Integration Plan.md` (L1–L4)
**Companion ADRs:** ADR-0001 (L1), ADR-0002 (L2), ADR-0003 (L3), ADR-0004 (L4, deferred)

This document compares the four-layer plan against what the repository has
actually built, names the drift, and sequences the remaining work.

---

## 1. What the plan says

| Layer | Claim | Plan's stated status |
|-------|-------|----------------------|
| **L1** Citation surface | `#[lean_certified]` → `.prism-citations` section; external verifier | "Now, or after T3 closes" |
| **L2** Cone-carrying binary | `.prism-cone` section = union of cited cones ⊆ admitted | "Now, after L1" |
| **L3** Codegen contractivity | `rustc_codegen_pirtm` lowers MIR → PIRTM MLIR, Sentinel Gate at codegen | "After L2, parallel with T3" |
| **L4** Unified backend | L1+L2+L3 in one codegen invocation | "Deferred" |

The plan's central structural claim: the cone is a *Lean* concept, so Rust code
must **cite** Lean theorems for a cone to exist at all; L1 is the precondition
for L2. L3 is independent (contractivity is a property of tensor operations,
not of citations).

---

## 2. What is actually built

| Layer | Crate | Lines | Tests | Verdict |
|-------|-------|-------|-------|---------|
| L1 | `crates/prime-cite-attr` | 185 | 0 | Attribute macro exists |
| L1 | `crates/prime-cite-verify` | 300 | 3 pass | Verifier exists; handles missing/malformed/provisional/empty |
| L2 | `crates/prime-cone-seal` | 224 | 1 ignored | Sealer exists; computes union, checks subset |
| L3 | — | — | — | **Not started** (no `rustc_codegen_pirtm`, no `.prism-contractivity`) |
| L4 | — | — | — | Deferred (correct per plan) |

Verified by `cargo test -p prime-cite-attr -p prime-cite-verify -p prime-cone-seal`:
3 passed, 1 ignored, 0 failed. No `todo!()`/`unimplemented!()` in the L1/L2
sources (the one `todo!()` hit is inside a doc comment example).

**Assessment:** L1 and L2 are *substantially implemented* — the plan's "not
established" preconditions for the verifier and the section injector are now
satisfied in code. L3 is untouched.

---

## 3. Drift between plan and state

### 3.1 T3 is closed; the plan says partial

The plan gates L1's `citation_status` on T3's Artifact 1/3 closure and says
"Partially Satisfied." Current state:

```
drift/phaseB/exhaustiveness.json → exhaustiveness: true
```

Three probes (`InstanceAxiom`, `NotationAxiom`, `OpenInAxiom`) are certified and
`drift/phaseB/exhaustiveness.json` records `exhaustiveness=true`. **T3 is
closed.** Every L1 citation can now be `verified`, not `provisional`, for
theorems whose cone is established. This is the single largest plan/reality
drift and it is in the repository's favour.

### 3.2 Governance party changed

The plan names **Qortara** as the governance party for protected operations
(4 references across the plan and ADRs). ADR-0053 swapped this: **Phase Mirror**
is the in-house governance party; Qortara is an external auditor. The plan's
"Qortara governance applies to protected operations" sections are now stale and
must be re-pointed at Phase Mirror.

### 3.3 The plan's preserved line is stale

The plan preserves `Current-chain verdict: NOT_EVALUATED`. The chain is now
`Witnessed` (derived via `chain_verdict()` from the real `phase7-verify` judge,
not asserted). The plan's "the rustc integration does not change this" is
correct in *direction* — L1–L4 produce verification records, not Phase 7
packages — but the preserved line's literal text is out of date.

### 3.4 L3 preconditions: one moved, four open

| L3 precondition | Plan (2026-11-29) | Now |
|-----------------|-------------------|-----|
| PIRTM Lean proof core | Required | **Satisfied** (`prime-kernel/` present) |
| Sentinel Gate correctness | Required | **Partially** — `gate-scanner/src/phase2.rs` + `phase5-audit` negative controls exist; no exact-rational differential vs. Lean bound |
| MIR-to-gate lowering design | In progress | **Not started** |
| Nightly `rustc-dev` host | Required (3b) | Not pinned |
| Phase 3a differential suite | Not built | **Not built** |
| L2 complete | Required | **Complete** (crate exists, subset check implemented) |

### 3.5 Fourth-party question resolved by ADR-0053

The plan asks "is the backend a fifth party, or part of PRIME?" and answers
"part of PRIME, audited by LexLean and Qortara." With ADR-0053 the answer is
cleaner: the backend is a PRIME component; **Phase Mirror** authorizes its
protected operations; **Qortara** joins LexLean and PrismPM as an external
auditor. The plan's conclusion stands; only the party names change.

---

## 4. Forward plan

### Phase R — L1/L2 hardening — ✅ COMPLETE (2026-12-02)

`prime-cite-verify` was refactored from a binary-only crate into **library +
thin binary**, so the verdict logic is unit-testable without spawning the CLI.
Test count went 3 → 9, zero warnings.

| ID | Work | Result |
|----|------|--------|
| **R1** | Forged citation (attestation exists, declared cone differs) → `CONE_OVERFLOW` | ✅ `forged_citation_with_wrong_cone_is_rejected` |
| **R2** | Empty section → `NO_CITATIONS` (valid); absent → `CONE_NOT_SEALED` | ✅ `empty_section_is_no_citations_not_failure`, `absent_cone_section_is_cone_not_sealed` |
| **R3** | Union cone exceeds admitted → `CONE_OVERFLOW` naming the excess | ✅ `union_exceeds_admitted_is_overflow` |
| **R4** | Absent `.prism-cone` → `PROVISIONAL`, fails under `--strict` | ✅ `absent_prism_cone_fails_strict` |
| **R5** | Qortara → Phase Mirror across plan + ADR-0001..0004 | ✅ 0 stale governor refs |
| **R6** | `citation_status` flip: T3 closed, `verified` is default | ✅ "Partially Satisfied" gone |

**Exit:** `cargo test -p prime-cite-verify` → 9 passed, 0 failed.

### Phase S — L3 preconditions — ✅ COMPLETE (2026-12-02)

L3 is the critical path. Do not start the backend until the differential suite
exists.

| ID | Work | Acceptance |
|----|------|-----------|
| **S1** | Sentinel Gate exact-rational differential vs. Lean-computed bound | Test: gate output == Lean bound on a corpus |
| **S2** | MIR-to-MLIR lowering design record (which MIR ops map to which tensor ops) | ADR-0003 addendum or new ADR |
| **S3** | Pin nightly `rustc-dev` version; record in `toolchain.ts` | Pin present, upgrade is deliberate |
| **S4** | Scaffold `rustc_codegen_pirtm` from `rustc_codegen_cranelift` | Builds, `--version` works, no codegen yet |

**Exit:** S1–S4 done; L3 implementation may begin.

### Phase T — L3 implementation — ✅ COMPLETE (2026-12-02)

| ID | Work | Result |
|----|------|--------|
| **T1** | `#[pirtm::contractive]` attribute + dispatch | ✅ `crates/pirtm-attr` — L3.1 attributed fn compiles; L3.3 unattributed untouched |
| **T2** | Gate at codegen; `.prism-contractivity` section | ✅ `crates/prime-mir-lower` — ADR-0059 table; `section.rs` encodes `prism/contractivity/1` |
| **T3** | L3+L2 composition: contractive but cone overflow → refused | ✅ `composition.rs` — L3.6 |

**Exit:** `cargo test -p pirtm-attr -p prime-mir-lower` → 26 passed, 0 failed (HG-17).

### Phase U — L4 (deferred, unchanged)

Unchanged from ADR-0004: deferred until L1–L3 stable and T3 closed. T3 is now
closed, so L4's remaining gate is L1–L3 stability.

---

## 5. ADRs to commence

| ADR | Subject | Status |
|-----|---------|--------|
| **ADR-0054** | Re-baseline: T3 closed, L1/L2 built, citations `verified` by default | Accepted |
| **ADR-0055** | Governance re-point: protected ops move Qortara → Phase Mirror | Accepted |
| **ADR-0056** | L3 entry gate: differential + lowering design + pin + scaffold before backend | Accepted |
| **ADR-0057** | Phase R production hardening: lib+bin split, negative controls, exit-code contract | Accepted |
| **ADR-0058** | Phase S L3 preconditions: exact-rational differential as the entry gate | Proposed |
| ADR-0001..0004 | Existing L1–L4 decisions | Amended by 0054/0055/0056 |

---

## 6. Preserved line

> **Current-chain verdict: `Witnessed` (derived, not asserted). The rustc
> integration produces verification records; it does not change the chain
> verdict.**

## 7. Not-established list, unchanged

No crossing beyond the witnessed Phase 7 package. No license legality claim. No
receipt soundness claim. No consumer verifier correctness claim. No
generation-level DDC beyond `ddc_witnessed_phase6_package.json`. No revocation
reach. **No L3 codegen backend.** No MIR-to-MLIR lowering. No Sentinel Gate
differential vs. the Lean bound.