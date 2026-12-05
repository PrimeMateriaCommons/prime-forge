# ADR-0056: `.av` Uniqueness and Novelty Claim Residuals — Path to Evidence

**Status:** Proposed  
**Date:** 2026-12-04  
**Supersedes:** None  
**Related:** ADR-0038 (criteria 7–8, residuals), PIRTM .av Adoption Plan (criteria 7–8), ADR-0034 (layer separation is load-bearing)

## Context

ADR-0038 establishes two claims as claims-with-tests, not established facts:

- **Claim 1 (Uniqueness):** PIRTM `.av` content produces tensor results unique even in the hologram universe — no result from another stack produces the same addressable content for the same source.
- **Claim 2 (Novelty):** PIRTM is not a language like anything else that currently exists.

`crates/pirtm/tests/uniqueness.rs` (3 tests, passing) and `crates/pirtm/tests/novelty.rs` (4 tests, passing) implement the evidence structure. Both pass, but ADR-0038 explicitly declares both claims **residual**:

> Uniqueness test establishes file-container separation only — `.av` and `.holo` are different files with different hashes. It does not establish result uniqueness across stacks.
> Novelty test establishes format-structure novelty only (4 byte-verified + 1 interpretive difference). It does not establish language novelty.

Per ADR-0034, `.av` earns its file type from the **load-bearing layer separation** (source ≠ content ≠ proof), not from uniqueness/novelty. So the `.av` adoption does not depend on claims 1–2 passing. But the plan's discipline requires that each residual have an explicit path to evidence, not remain an implicit open question.

## Decision

We declare the explicit path to evidence for each residual, and mark both criteria **structure-complete / claim-residual** (tests implemented and passing; claims not established):

### Claim 1: Uniqueness — path to evidence

**What would establish it:** Compare PIRTM's computed tensor results against equivalent computations from other stacks (e.g., the hologram stack's `Calculator.holo` applied to the same calculator-source intent), and show the SHA-256 of the `.av` content differs from the SHA-256 of the other stack's result for the same input.

**Where it lives:** A cross-stack comparison harness (out of scope for this phase). The existing `uniqueness.rs` remains the file-container baseline.

**Residual statement:** Result uniqueness is **not established**. `uniqueness.rs` proves container separation, not result uniqueness.

### Claim 2: Novelty — path to evidence

**What would establish it:** Compare PIRTM's grammar, semantics, and expressiveness against all existing language stacks and show no existing stack has PIRTM's combination (Class C grammar, content-addressed `.av` + two-layer `av.lock` pin, `.pirtm` → `.av` → `.holo` pipeline).

**Where it lives:** A cross-stack language comparison (out of scope for this phase). The existing `novelty.rs` remains the format-structure baseline (4 byte-verified differences, 1 interpretive).

**Residual statement:** Language novelty is **not established**. `novelty.rs` proves format-structure novelty, not language novelty.

### Criterion status (updated)

| ID | Criterion | Status |
|----|-----------|--------|
| 7 | Uniqueness claim evidenced | Structure complete: `uniqueness.rs` implemented and passing. Claim residual — result uniqueness not established. |
| 8 | Novelty claim evidenced | Structure complete: `novelty.rs` implemented and passing. Claim residual — language novelty not established. |

## Consequences

### Positive
- `.av` adoption is not blocked: the load-bearing argument is layer separation (ADR-0034), which is implemented and tested.
- Claims are honest about their evidentiary status: claims-with-tests, not assertions. No silent upgrade from "test passes" to "claim established."
- Each residual has a named path, so the absence of evidence is visible, not permanent-by-default.

### Negative
- Neither uniqueness nor novelty is established as fact. Any deployment material that claims "`.av` is unique/novel" must be revised to say "`.av` is justified by layer separation; uniqueness/novelty are claims under evidence."
- Item 5 in `novelty.rs` (source tracking) is interpretive, not byte-verified; it must not be cited as byte evidence.

## Does Not Establish
- `.av` content is actually unique (result uniqueness requires cross-stack tensor-result comparison).
- PIRTM is actually novel (language novelty requires cross-stack language comparison).
- The claims are true; they are claims with tests pending evidence.

## References
- ADR-0038 — `.av` Uniqueness and Novelty Claims as Evidence (criteria 7–8, residuals)
- ADR-0034 — Layer Distinction (load-bearing argument: content ≠ proof ≠ source)
- PIRTM .av Adoption Plan — completion criteria #7 and #8

## Changelog

| Version | Date | Changes |
|---------|------|---------|
| 1.0.0 | 2026-12-04 | Declared explicit paths to uniqueness/novelty residuals; criteria marked structure-complete/claim-residual |
