# ADR-0054: Rustc Integration — Re-baseline After T3 Closure and L1/L2 Delivery

| Field | Value |
|-------|-------|
| **ID** | ADR-0054 |
| **Status** | Proposed |
| **Date** | 2026-12-02 |
| **Authors** | PRIME Engineering |
| **Deciders** | Architecture Review / Phase Mirror Governance |
| **Supersedes** | — |
| **Amends** | ADR-0001 (L1), ADR-0002 (L2) — status only, not decisions |
| **Related** | ADR-0053, ADR-0055, ADR-0056, `Rustc Integration Plan.md` |

---

## Context

The four-layer rustc integration plan (`Rustc Integration Plan.md`, 2026-11-29)
was written when T3 was partial and L1/L2 were unbuilt. Both have changed:

- **T3 is closed.** `drift/phaseB/exhaustiveness.json` records
  `exhaustiveness: true`; the three elaboration-mechanism probes
  (`InstanceAxiom`, `NotationAxiom`, `OpenInAxiom`) are certified by gate-scan.
  The plan's "Partially Satisfied" for Artifact 1/3 no longer holds.
- **L1 and L2 are built.** `prime-cite-attr` (185 lines), `prime-cite-verify`
  (300 lines, 3 tests passing), `prime-cone-seal` (224 lines) exist in the
  workspace. The plan's "Not established" preconditions for the verifier and
  the section injector are satisfied in code.
- **Governance moved.** ADR-0053 made Phase Mirror the in-house governance
  party; Qortara became an external auditor. The plan's Qortara-as-governor
  references are stale.

The plan's *decisions* remain sound. Its *status table* does not.

---

## Decision

**Re-baseline the plan's status without changing its four layer decisions.**

1. L1 and L2 are **Built, tests thin** — proceed to hardening (Phase R), not
   to fresh design.
2. L1 citations are **`verified` by default**, not `provisional`, because T3 is
   closed. `provisional` becomes the exception, reserved for theorems whose
   cone is not yet established.
3. L3 remains **Not started**; its entry gate is ADR-0056.
4. L4 remains **Deferred** per ADR-0004; T3 closure removes one of its two
   gates, leaving L1–L3 stability.
5. Governance references re-point to Phase Mirror per ADR-0055.

---

## Consequences

**Positive:** the plan stops describing work already done as pending; L1/L2
effort shifts from design to test coverage; L3 starts from an honest baseline.

**Negative:** the plan document and ADR-0001/0002 carry dated status text that
must be edited, creating a small maintenance cost.

**Neutral:** no layer decision changes; the cone-before-contractivity ordering
and the "backend is PRIME-side, not a fifth party" conclusion are untouched.

---

## Compliance

- Cross-phase Invariant 3 (chain verdict unchanged by tooling): satisfied — this
  ADR changes plan status, not the verdict.
- Cross-phase Invariant 4 (four-party preserved): satisfied — ADR-0055 handles
  the party re-pointing.