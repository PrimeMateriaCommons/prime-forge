# ADR-0002: Format Specification Authority (Phase 0)

**Status:** Accepted
**Date:** 2026-11-30
**Supersedes:** None
**Related:** ADR-0001, ADR-0003, ADR-0004, ADR-0005, ADR-0006, ADR-0007, ADR-0008, Phase 0 Format Specification

## Context

The Phase 0 Format Specification identifies Structural Problem A: "Chronology as Authority" — the existing PIRTM code (compiled through LexLean × PrismPM, bridges to Node/C#/F#/.NET/Ruby, prototype `.elf` output) predates the format specification. If the existing code is treated as the de facto specification, Phase 0 becomes documentation rather than specification, and every downstream phase's "normative" claim is a fiction.

The Phase 0 framing must be explicitly **retrospective and normative**: it specifies what the formats *should* be, existing code is measured against the specification, and where they disagree, the code changes.

## Decision

**Phase 0 is retrospective and normative.** The specification is authoritative not because it was written first, but because it is the thing implementers are measured against.

### Formal Framing Statement (Required in Phase 0 Record)

> **Phase 0 framing.** This Phase 0 is retrospective and normative. The existing implementations are prototypes. Where the specification and the prototypes disagree, the prototypes are revised. A Phase 0 record that does not state this framing has not decided what kind of document it is.

### Specification Artifacts Required

1. **`.pirtm` grammar specification** — EBNF or equivalent, with production rules, examples for every syntactic form, and a conformance corpus (not just a list of forms)
2. **`pirtm.toml` schema** — JSON Schema or TOML Schema artifact with negative test corpus and change-control specification for protected fields
3. **`pirtm.lock` schema** — JSON Schema or TOML Schema artifact with three-state machine (`pre-build`, `post-build`, `stale`) and canonical serialization specified
4. **`.holo`/`.pholo` container decision** — recorded with security posture (ADR-0004) and tested against actual `.holo` reader
5. **Version policy** — with testable breaking/additive/patch classes, named deprecation window, and migration path

### CI Enforcement

All schema artifacts are checked into the repository **and run in CI on every commit**:
- Reference example must pass
- Negative corpus must fail with typed errors
- Schema version recorded in schema file (e.g., `$schema: pirtm.toml/v1`)

## Consequences

### Positive
- Specification authority is explicit and testable
- Prototypes cannot drift from specification without detection
- CI gate ensures schemas are living tests, not dead documents
- Retrospective framing resolves the "code exists" fallacy

### Negative
- Existing prototype code must be revised to conform (breaking changes expected)
- Negative corpus maintenance burden
- Schema versioning adds process overhead

### Neutral
- Phase 0 can be `closed, unwitnessed` (self-produced) or `closed, witnessed` (externally reproduced) — the record must state which
- Phase 1 parser work may proceed on `draft` Phase 0, but validator work is provisional until Phase 0 closes

## Completion Criteria (Binary — Phase 0 Gate)

Phase 0 closes (`closed`) when **all** of the following pass:

| Criterion | Test |
|-----------|------|
| P0.1 | Grammar spec exists with production rules + conformance corpus |
| P0.1a | Class 𝒞 named; extraction, auditability, embeddability rules recorded |
| P0.2 | `pirtm.toml` schema exists with negative corpus + change-control for protected fields |
| P0.2a | Corpus runs on every schema change; reference + negative both pass |
| P0.2b | Cone admissibility bounded by anchor preflight; anchor attestation recorded |
| P0.3 | `pirtm.lock` schema exists with three-state machine + canonical serialization |
| P0.4 | Container decision recorded with security posture + tested against actual reader |
| P0.5 | Version policy specifies breaking/additive/patch classes, deprecation window, migration path |
| P0.6 | All schemas checked in, versioned, run in CI |

A Phase 0 marked `closed` on smoke test alone is **not closed** — it is a `draft` with a mislabeled gate.

## Does Not Establish

- That the grammar is implementable (P3 scope)
- That schemas are complete (P5 fuzzing scope)
- That `.holo` reader tolerates PIRTM sections (P4 reader scope)
- That version policy is adopted by any tool (P3+ implementation scope)
- That schemas are the *correct* formats for artifact family purposes (design question)
- That retrospective-normative framing is honored (governance question; first test is P1)

## References

- Phase 0 Format Specification: Structural Problems A, C, D, E
- Cross-phase Invariant 1: Tests are the evidence
- Cross-phase Invariant 6: Not-established list preserved