# ADR-0058: Phase S — L3 Preconditions, Exact-Rational Gate Differential First

| Field | Value |
|-------|-------|
| **ID** | ADR-0058 |
| **Status** | Proposed |
| **Date** | 2026-12-02 |
| **Authors** | PRIME Engineering |
| **Deciders** | Architecture Review / Phase Mirror Governance |
| **Supersedes** | — |
| **Amends** | ADR-0003 (L3), ADR-0056 (entry gate) — adds the first concrete task |
| **Related** | ADR-0054, ADR-0056, ADR-0057 |

---

## Context

ADR-0056 gates L3 behind four conditions. This ADR names the **first** one and
its acceptance test, so Phase S can start without ambiguity.

Current L3 preconditions:

| Precondition | State |
|--------------|-------|
| PIRTM Lean proof core | Satisfied (`prime-kernel/`) |
| L2 complete | Satisfied (`prime-cone-seal`, ADR-0057) |
| Sentinel Gate correctness (Lean proof) | **Partial** — `gate-scanner/src/phase2.rs` + `phase5-audit` negative controls exist; **no exact-rational differential against the Lean-computed bound** |
| MIR-to-MLIR lowering design | Not started |
| Nightly `rustc-dev` pin | Not pinned |
| Phase 3a differential suite | Not built |

The plan names the primary L3 hazard: "the backend lowers MIR incorrectly, the
Gate runs on a different operator, and the check is meaningless." The only
defense is a differential that pins the Gate's output to the Lean theorem.

---

## Decision

**S1 is the first Phase S task and the hardest gate.** Build an exact-rational
differential between the Sentinel Gate implementation and the Lean-computed
contractivity bound, on a fixed corpus.

### S1 contract

| Element | Requirement |
|---------|-------------|
| **Corpus** | A checked-in set of operators (matrices / tensors) with known `‖G‖₁`, spanning: contractive (`<1`), boundary (`=1`), expansive (`>1`), and degenerate (zero, negative) |
| **Gate side** | `gate-scanner` exact-rational output (`num/den`, no floats) |
| **Lean side** | The bound computed by `prime-kernel`'s contractivity theorem, exported as a fixture |
| **Assertion** | For every corpus element, gate output == Lean bound, exactly |
| **Failure mode** | Any mismatch is a **finding**, naming the corpus element and both values |
| **Determinism** | No floats, no tolerance, no `approx`; the test is total over the corpus |

### Ordering within Phase S

1. **S1** — exact-rational differential (this ADR). Blocks everything else.
2. **S2** — MIR-to-MLIR lowering design record.
3. **S3** — nightly `rustc-dev` pin in `toolchain.ts`.
4. **S4** — `rustc_codegen_pirtm` scaffold (builds, `--version`, no codegen).

No backend code before S1–S4 are all green.

---

## Consequences

**Positive:** the Gate's verdict becomes verifiable before it gates anything;
the "meaningless check" hazard is closed by construction.

**Negative:** S1 requires exporting Lean-computed bounds as fixtures — a small
amount of new infrastructure.

**Neutral:** L1/L2 (Phase R) complete and unaffected.

---

## Compliance

- ADR-0056 conditions 1–4: S1–S4 map one-to-one.
- Plan L3.4: satisfied by S1.
- Cross-phase Invariant 3: satisfied — no verdict change.