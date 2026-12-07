# ADR-0061: Phase T — L3 Implementation (Attribute, Lowering, Composition)

| Field | Value |
|-------|-------|
| **ID** | ADR-0061 |
| **Status** | Accepted |
| **Date** | 2026-12-02 |
| **Authors** | PRIME Engineering |
| **Deciders** | Architecture Review / Phase Mirror Governance |
| **Supersedes** | — |
| **Amends** | ADR-0003 (L3) — delivers T1–T3 |
| **Related** | ADR-0056, ADR-0058, ADR-0059, ADR-0060 |

---

## Context

Phase S closed the L3 entry gate. This ADR records the T1–T3 implementation.

---

## Decision

### T1 — `#[pirtm::contractive]` (`crates/pirtm-attr`)

An attribute macro that is **inert on the function body** and records the claim
as a `const __PIRTM_CONTRACTIVE_<fn>: (&str, &str)` holding the operator name
and the function name. The backend reads the const rather than re-parsing the
attribute.

- **L3.1** — an attributed function compiles and the claim is recorded.
- **L3.3** — an unattributed function is untouched: pass-through, not opt-out.

### T2 — lowering and section (`crates/prime-mir-lower`)

`lower_stmt` implements the ADR-0059 table and is **total on the accepted
subset, refusing everything else**:

| MIR | Lowered |
|---|---|
| `Const` | `pirtm.num` |
| `BinOp` | `pirtm.mul` / `pirtm.add` |
| `Index` | `pirtm.tensor_node` |
| `Call` to annotated | `pirtm.compose` |
| `Call` to unannotated | **refused** |
| `Loop` with constant trip count | `pirtm.unroll` |
| `Loop` with data-dependent bound | **refused** |
| `Drop` / `StorageLive` / `StorageDead` | dropped |

`section.rs` encodes `prism/contractivity/1` as a length-prefixed JSON blob
(`u32` LE length + JSON), with ELF section `.prism-contractivity` and Mach-O
`__DATA,__prism_contract`. The declared trust residual is mandatory in every
record, so "no section" means "the check did not run" (ADR-0003 failure mode 3).

### T3 — L3+L2 composition (`composition.rs`)

The surfaces are independent; L3.6 is where they disagree. A function is
admitted only when contractive **and** its cited cone is within the admitted
cone. Non-contractivity takes precedence in the refusal reason.

---

## Consequences

**Positive:** L3.1–L3.4 and L3.6 have executable acceptance tests; the refusal
rule makes the safety direction explicit; the section format makes silent
pass-through detectable.

**Negative:** the lowering refuses most Rust code; only tensor-shaped functions
lower. Intended scope.

**Neutral:** L4 remains deferred (ADR-0004).

---

## Compliance

- L3.1, L3.3: T1 tests.
- L3.2, L3.4: T2 + S1 differential (ADR-0058).
- L3.6: T3 tests.
- Cross-phase Invariant 3: satisfied — no verdict change.