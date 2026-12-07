# ADR-0055: Rustc-pirtm Protected Operations Move to Phase Mirror Governance

| Field | Value |
|-------|-------|
| **ID** | ADR-0055 |
| **Status** | Proposed |
| **Date** | 2026-12-02 |
| **Authors** | PRIME Engineering |
| **Deciders** | Architecture Review / Phase Mirror Governance |
| **Supersedes** | — |
| **Amends** | ADR-0001, ADR-0002, ADR-0003, ADR-0004 — governance party references |
| **Related** | ADR-0053, ADR-0054 |

---

## Context

ADR-0053 replaced Qortara with Phase Mirror as the in-house governance party and
reassigned Qortara to external auditor. The rustc-pirtm plan and its four ADRs
still name Qortara as the governance authority for protected operations:

- `Rustc Integration Plan.md` — 4 references
- ADR-0001 (L1) — 3 references
- ADR-0002 (L2) — 2 references
- ADR-0003 (L3) — 1 reference
- ADR-0004 (L4) — 6 references

The plan's protected operations are: changes to a crate's admitted cone in
`prime-cone.toml` or README; changes to the backend's lowering logic; changes to
the citation registry.

---

## Decision

**Governance of rustc-pirtm protected operations moves from Qortara to Phase
Mirror.** Qortara retains its external-auditor role and cross-checks Phase
Mirror receipts; it does not authorize.

| Protected operation | Authorizer | Auditors |
|---------------------|------------|----------|
| `prime-cone.toml` admitted-cone change | Phase Mirror | LexLean, PrismPM, Qortara |
| Backend lowering-logic change | Phase Mirror | Qortara (external audit) |
| Citation-registry change | Phase Mirror | Qortara (external audit) |

The plan's conclusion that the backend is **a PRIME component, not a fifth
party** is unchanged. Only the authorizer's name changes.

---

## Consequences

**Positive:** one governance authority across the repository; no vendor coupling
for authorization; Qortara's independence is preserved as an auditor.

**Negative:** the plan and four ADRs need textual edits (mechanical, no decision
change).

**Neutral:** auditor-independence is unchanged — Phase Mirror authorizes, the
external parties audit.

---

## Compliance

- Cross-phase Invariant 4: satisfied — the party set is PRIME, LexLean, PrismPM,
  Qortara (auditor), Phase Mirror (governance).
- ADR-0010 as amended by ADR-0053: satisfied.