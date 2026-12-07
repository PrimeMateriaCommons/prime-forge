# ADR-0062: Phase U — L4 Deferral Assessment and the Unified Verifier

| Field | Value |
|-------|-------|
| **ID** | ADR-0062 |
| **Status** | Accepted |
| **Date** | 2026-12-02 |
| **Authors** | PRIME Engineering |
| **Deciders** | Architecture Review / Phase Mirror Governance |
| **Supersedes** | — |
| **Amends** | ADR-0004 (L4) — records the deferral assessment; does not lift it |
| **Related** | ADR-0001..0004, ADR-0055, ADR-0061 |

---

## Context

Phase U is L4: the unified backend. ADR-0004 defers L4 behind seven gate
criteria. This ADR records the assessment and delivers the one criterion that
was both unmet and achievable.

### Gate criteria assessment

| # | Criterion | Status |
|---|-----------|--------|
| 1 | L1 implemented + regression green | ✅ `prime-cite-verify`, 9 tests |
| 2 | L2 implemented + regression green | ✅ `prime-cone-seal` |
| 3 | L3a lowering + Sentinel Gate integrated | ✅ `evidence/sentinel-gate.json` (this ADR) |
| 4 | L3b stable — 3 consecutive nightly upgrades, no regression | ❌ scaffold only; no `rustc_codegen_ssa` impl |
| 5 | T3 Artifact 1 formally closed | ✅ `exhaustiveness: true` |
| 6 | T3 Artifact 3 formally closed | ✅ |
| 7 | Phase Mirror governance authorization | ❌ no signed record |

**5 of 7 met. L4 remains deferred.** Criteria 4 and 7 are not engineering
tasks that can be closed by writing code: 4 requires a real nightly codegen
backend plus three upgrade cycles, and 7 requires a governance signature.

---

## Decision

### L4 stays deferred

Shipping L4 now would violate ADR-0004. The unified backend's value is that it
claims cone and contractivity *at codegen*; with L3b a scaffold, that claim
would be unbacked.

### Criterion 3 is delivered

`crates/prime-mir-lower/src/bin/prime-sentinel-xtask.rs` lowers a function via
the ADR-0059 table, computes the L1 norm exactly, runs the real
`SentinelGate`, and writes `evidence/sentinel-gate.json` with the declared
lowering residual. Gated by HG-18.

### `prime-verify` is specified, not built

The unified verifier (ADR-0004) reads three sections and aggregates. Its
verdict logic is already factored: `prime_cite_verify::{citation_verdict,
cone_verdict, aggregate}` cover L1+L2, and `prime_mir_lower::composition`
covers the L3+L2 conjunction. What is missing is the three-section reader and
the `NOT_CONTRACTIVE` / `INCOMPLETE` verdicts — small, but premature while L3b
is a scaffold, because the verifier's contract is defined by the backend that
produces the sections.

---

## Consequences

**Positive:** the deferral is now evidence-backed rather than asserted; the one
achievable criterion is closed and gated.

**Negative:** L4 is not delivered; two criteria remain open.

**Neutral:** no verdict change; `NOT_EVALUATED` stands.

---

## Compliance

- ADR-0004 gate criteria: assessed, 5/7 met, deferral upheld.
- Cross-phase Invariant 3: satisfied — no verdict change.