# ADR-0056: L3 Entry Gate — No Backend Work Before the Differential and the Lowering Design

| Field | Value |
|-------|-------|
| **ID** | ADR-0056 |
| **Status** | Proposed |
| **Date** | 2026-12-02 |
| **Authors** | PRIME Engineering |
| **Deciders** | Architecture Review / Phase Mirror Governance |
| **Supersedes** | — |
| **Amends** | ADR-0003 (L3) — adds an entry gate, does not change the layer |
| **Related** | ADR-0054, `Rustc Integration Plan.md` §Layer 3 |

---

## Context

ADR-0003 accepts L3 (codegen-level contractivity) but records its preconditions
as "Required / In progress / Not yet built." Current state:

| Precondition | State |
|--------------|-------|
| PIRTM Lean proof core | **Satisfied** (`prime-kernel/`) |
| L2 complete | **Satisfied** (`prime-cone-seal` exists) |
| Sentinel Gate correctness (Lean proof) | **Partial** — `gate-scanner/src/phase2.rs` and `phase5-audit` negative controls exist; **no exact-rational differential vs. the Lean-computed bound** |
| MIR-to-MLIR lowering design | **Not started** |
| Nightly `rustc-dev` pin | **Not pinned** |
| Phase 3a differential suite | **Not built** |

L3 is the critical path and the most expensive layer. Starting the backend
before the differential exists would make the Gate's verdict unverifiable — the
exact failure mode the plan names as L3's primary hazard ("the backend lowers MIR
incorrectly, the Gate runs on a different operator, the check is meaningless").

---

## Decision

**L3 implementation is gated.** No `rustc_codegen_pirtm` code may be written
until all four entry conditions hold:

1. **Sentinel Gate differential** — the Gate's exact-rational output equals the
   Lean-computed bound on a corpus (L3.4).
2. **Lowering design record** — which MIR operations map to which tensor
   operations, with the attribute-directed (option 1) choice recorded.
3. **Toolchain pin** — nightly `rustc-dev` version recorded in `toolchain.ts`;
   an upgrade is a deliberate change.
4. **Scaffold only** — `rustc_codegen_pirtm` builds and reports `--version`, with
   no codegen yet.

Until then, L3 effort goes to S1–S4 (Phase S), not to the backend.

---

## Consequences

**Positive:** the Gate's verdict is verifiable before it gates anything; the
"silent pass-through" and "backend bug" failure modes are addressed by
construction.

**Negative:** L3 slips behind the differential work; the critical path lengthens.

**Neutral:** L1/L2 hardening (Phase R) proceeds in parallel and is unaffected.

---

## Compliance

- Cross-phase Invariant 3: satisfied — no verdict change.
- Plan §"The critical question L3 must answer": satisfied — the lowering design
  is a precondition, not an afterthought.