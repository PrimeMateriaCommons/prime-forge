# ADR-0059: Phase S2 — MIR-to-PIRTM-MLIR Lowering Design Record

| Field | Value |
|-------|-------|
| **ID** | ADR-0059 |
| **Status** | Accepted |
| **Date** | 2026-12-02 |
| **Authors** | PRIME Engineering |
| **Deciders** | Architecture Review / Phase Mirror Governance |
| **Supersedes** | — |
| **Amends** | ADR-0003 (L3) — adds the lowering table its Phase 3a requires |
| **Related** | ADR-0056, ADR-0058, ADR-0060 (S4 scaffold) |

---

## Context

ADR-0003 names "MIR-to-gate lowering" as an L3 precondition and lists
`crates/prime-mir-lower/` as a Phase 3a deliverable, but never states **which
MIR constructs map to which PIRTM tensor operations**. Without that table the
lowering is unconstrained, and the differential suite has nothing to check
against.

This ADR records the mapping. It is a design record, not an implementation:
the lowering library is S4/Phase T work.

---

## Decision

### The PIRTM operator model

The Sentinel Gate constrains one operator `G` with `‖G‖₁ < 1`. A Rust
function is a candidate `G` when it is annotated
`#[pirtm_tensor(operator = "G")]`; the lowering derives `G` from the MIR of
that function's body.

### Lowering table

| MIR construct | PIRTM MLIR | Notes |
|---------------|-----------|-------|
| `Assign` of `BinOp::Mul` on floats | `pirtm.mul` | Scalar multiply; coefficient enters the norm |
| `Assign` of `BinOp::Add` / `Sub` | `pirtm.add` | Column/row accumulation |
| `Array` / slice indexing `[_]` | `pirtm.tensor_node` | Index maps to row/column position |
| `Call` to an annotated `#[pirtm_tensor]` fn | `pirtm.compose` | Composition; norms multiply |
| `Call` to an unannotated fn | **refused** | Unknown operator; the lowering must not guess |
| `Loop` over a fixed trip count | `pirtm.unroll` | Only when the trip count is a MIR constant |
| `Loop` with a data-dependent bound | **refused** | Unroll is not total; the bound is unknowable at codegen |
| `Match` / `SwitchInt` | **refused** | Control flow is not a tensor operator |
| `Drop` / `StorageLive` / `StorageDead` | ignored | Lifetime bookkeeping, no numeric content |
| `Const` scalar | `pirtm.num` | Exact rational when the constant is representable |

### The refusal rule

The lowering is **total on the accepted subset and refuses everything else**.
A refused function is a compile error naming the MIR construct, not a silent
approximation. This is the same posture as the Sentinel Gate's strict `<`:
a boundary the lowering cannot establish is a rejection, never a default.

Rationale: an unannotated call lowered as identity would understate the norm
and could turn an expansive operator into an accepted one — a false negative
in the safety direction. Refusal is the only safe default.

### Trust boundary

The lowering is a **PRIME-side artefact** not covered by LexLean's or
PrismPM's audits (ADR-0003). Its correctness is established by the Phase 3a
differential suite (ADR-0058 S1), not by a Lean proof. This residual is
declared in every `.prism-contractivity` section.

### Deliverables unchanged

`crates/prime-mir-lower/` (library), `crates/prime-sentinel-xtask/` (runner),
`evidence/sentinel-gate.json` (per-build evidence).

---

## Consequences

**Positive:** the lowering is now specified tightly enough to implement and to
test; the refusal rule makes the safety direction explicit.

**Negative:** many Rust functions will be refused; only tensor-shaped code
lowers. That is the intended scope.

**Neutral:** no code changes; S1 (ADR-0058) remains the entry gate.

---

## Compliance

- ADR-0003 Phase 3a: the lowering table it requires now exists.
- ADR-0056 condition 2: satisfied by this record.
- Cross-phase Invariant 3: satisfied — no verdict change.