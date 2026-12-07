# ADR-0053: Phase Mirror as In-House Governance; Qortara as External Auditor

**Status:** Accepted
**Date:** 2026-12-02
**Supersedes:** ADR-0010 (party-4 role assignment only)
**Related:** ADR-0010, ADR-0012, ADR-0015, Phase I (Qortara Q1–Q6)

## Context

ADR-0010 assigns the four-party structure as PRIME (tool), LexLean (external
auditor), PrismPM (external auditor), and Qortara (governance). Qortara was
named the governance party controlling protected operations, signing keys, and
branch protection.

Qortara is an external product, not in-house infrastructure. Relying on it for
the governance party couples the chain's authorization path to an outside
vendor. Phase Mirror (`phase-mirror-governor` and the `phase-mirror-mcp`
attestation surface) is the in-house governance solution: it already routes
proposals through a Tropical router, evaluates admissibility with the
multiplicity engines, triple-locks the decision, and attests a signed receipt
(`RECEIPT-PMGOV-…`) with a SHA-256 witness hash.

## Decision

We swap the governance party from Qortara to **Phase Mirror**, and reassign
Qortara to the **external auditor** set.

### Revised Party Roles

| Party | Role | Artifacts They Control | Artifacts They Verify |
|-------|------|------------------------|----------------------|
| **PRIME** | Tool operator | `pirtm` source, `pirtm.toml` schema, build pipeline | Build exit code, lockfile generation |
| **LexLean** | External auditor (Lean) | Lean kernel, `prime-kernel`, Lean proof transcripts | `cone_matches_admitted`, `#print axioms`, Lean kernel soundness |
| **PrismPM** | External auditor (Prism) | Prism kernel, `.holo` verification logic | `artifact_readable`, `attestation_valid`, Prism proof validity |
| **Qortara** | External auditor (governance product) | External governance product, its own signing infrastructure | External audit reports, cross-checks against Phase Mirror receipts |
| **Phase Mirror** | In-house governance | Protected-operation policy, in-house signing keys, attestation receipts | Governance records (`RECEIPT-PMGOV-…`), access-control compliance |

### Protected Operations (Require Phase Mirror Governance Record)

| Operation | Governance Record Required | Parties Involved |
|-----------|---------------------------|------------------|
| Manifest cone edit (`[cone].admitted` change) | Yes — Phase Mirror attestation | PRIME proposes, Phase Mirror authorizes, LexLean/PrismPM audit |
| Lockfile regeneration (without source change) | Yes — Phase Mirror attestation | PRIME proposes, Phase Mirror authorizes |
| Container format posture change (`.holo` ↔ `.pholo`) | Yes — Phase Mirror attestation | PRIME proposes, Phase Mirror authorizes |
| Anchor preflight attestation update | Yes — Phase Mirror attestation | LexLean produces, Phase Mirror authorizes |
| Schema version bump (major) | Yes — Phase Mirror attestation | PRIME proposes, Phase Mirror authorizes |

### Qortara's New Role (External Auditor)

Qortara becomes an **external auditor** alongside LexLean and PrismPM. It does
not authorize protected operations. It independently audits the chain and
cross-checks Phase Mirror's governance receipts. A Qortara audit report is
evidence, not authorization — the same boundary LexLean and PrismPM hold.

### Phase I (Q1–Q6) Reassignment

The former "Qortara Q1–Q6" governance instrument items map to Phase Mirror:

| Former item | New owner | Mechanism |
|-------------|-----------|-----------|
| Q1 governance instrument | Phase Mirror | `phase-mirror-governor` + `phase-mirror-mcp` attest surface |
| Q3 continuous authorization | Phase Mirror | `check_governed_bridge` / `sovereign_posture` MCP tools |
| Q4 policy enforcement | Phase Mirror | Tropical router + triple-lock in `phase-mirror-governor` |
| Q5 audit trail | Phase Mirror | `RECEIPT-PMGOV-…` signed receipts + witness hash |
| Q6 revocation reach | Phase Mirror | `revocation-rollback.md` + Phase Mirror receipt revocation |

## Consequences

### Positive
- Governance authorization is in-house (Phase Mirror), not vendor-coupled.
- Qortara's external-auditor role adds independent cross-checking without
  holding authorization.
- Phase Mirror already produces signed, content-addressed receipts — the
  governance-record format ADR-0010 required.

### Negative
- Phase Mirror must be reachable and its keys managed in-house.
- Two governance-adjacent parties (Phase Mirror authorizes, Qortara audits)
  require clear role separation to avoid confusion.

### Neutral
- Cross-phase Invariant 4 (four-party structure preserved) still holds: the
  parties are configuration roles, and the set is now PRIME, LexLean, PrismPM,
  Qortara (auditor), Phase Mirror (governance).
- "No receipt grants authorization" still applies: a Phase Mirror receipt is
  necessary but not sufficient for trust.

## Compliance with Cross-phase Invariants

- **Invariant 4 (four-party preserved):** Satisfied — roles reassigned, not
  removed.
- **Invariant 3 (chain verdict unchanged by tooling):** Satisfied — this ADR
  changes the governance party, not the chain verdict.