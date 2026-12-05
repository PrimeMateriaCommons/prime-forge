# ADR-0059: `.av` Source Field Generalization — `source_pirtm` → `source`

**Status:** Proposed  
**Date:** 2026-12-05  
**Supersedes:** None  
**Related:** ADR-0035 (`.av` Grammar), ADR-0036 (`av.toml` Schema and `av.lock` State Machine), ADR-0055 (`content_hash` Semantics)

## Context

The `.av` transport record format was specified in ADR-0035/ADR-0036 with a source-tracking field named `source_pirtm` (manifest) and `source_pirtm_hash` (header semantics). This name is PIRTM-specific: it asserts that the source of any `.av` content is a `.pirtm` file.

Commit `7c869c0` added a Kuramoto `.av` transport-record corpus (`prime-kuramoto/docs/adr/artifact-family/corpus/av/`) using the `.av` format for Kuramoto content (Lean formalization + PrismPM release), not PIRTM content. That commit names its source field `source_pirtm` while pointing at Kuramoto Lean source (`src/Kuramoto/Main.lex.tex`).

This leaves three options, and ADR-0040's "one naming regime with two tracks" discipline requires an explicit choice:

1. **Generalize** — rename `source_pirtm` → `source` (and `source_pirtm_hash` → `source_hash`) so `.av` is genuinely general-purpose, source-agnostic. The field holds a source identifier + hash regardless of source type.
2. **Generic use** — keep the PIRTM-specific field name `source_pirtm` but allow it to hold any source type. Format general in use, PIRTM-specific in field name — a naming inconsistency.
3. **Fork** — define a Kuramoto-specific `.av` schema variant with its own source field set. Violates ADR-0040's "one naming regime" and fragments the format.

## Decision

We adopt **option 1: generalize**.

The `.av` source-tracking field is renamed:
- `source_pirtm` → `source` (in `av.toml` `[content]` and `av.lock` `content`)
- `source_pirtm_hash` → `source_hash` (in `.av` header semantics)

The field's semantic contract becomes source-agnostic: it names the source artifact that produced the `.av` content and carries its content hash. PIRTM is one possible source type; Kuramoto Lean formalization is another. The `.av` format's "one naming regime" is preserved — no fork, no PIRTM-specific field names leaking into general use.

## Completion Criteria (binary)

| ID | Criterion | Test |
|----|-----------|------|
| 1 | `av.toml` schema uses `source` | Schema parses a sample manifest with `source`; rejects `source_pirtm` |
| 2 | `av.lock` schema uses `source` | Schema parses a sample lockfile with `source`; rejects `source_pirtm` |
| 3 | Prime-forge `.av` corpus uses `source` | All prime-forge `.av` corpus files use `source`/`source_hash` |
| 4 | Prime-kuramoto `.av` corpus uses `source` | All kuramoto `.av` corpus files use `source`/`source_hash` |

## Consequences

### Positive
- `.av` is genuinely general-purpose: any source type can be pinned without field-name mismatch.
- No fork of the `.av` format; ADR-0040's single naming regime preserved.
- PIRTM and Kuramoto corpora share one schema, one lockfile state machine, one two-layer pin.

### Negative
- Breaking change to existing `.av` corpus: `source_pirtm` → `source` in all prime-forge corpus files.
- ADR-0036's example manifest (`source_pirtm = "example.pirtm"`) becomes `source = "example.pirtm"`; the field name no longer asserts PIRTM.

## Does Not Establish
- The source-type taxonomy (how consumers distinguish PIRTM vs. Kuramoto vs. other sources). Source type is a declared residual, not part of this ADR.
- Any consumer that branches on source type. Two-layer pin verifies hashes, not source identity.

## References
- ADR-0035 — `.av` Grammar Specification (header semantics)
- ADR-0036 — `av.toml` Schema and `av.lock` State Machine
- ADR-0055 — `content_hash` Semantics (canonical content bytes)
- ADR-0040 — `.av` Transport Record File Type (one naming regime)
- Commit `7c869c0` — kuramoto `.av` transport-record corpus (motivating instance)

## Changelog
| Version | Date | Changes |
|---------|------|---------|
| 1.0.0 | 2026-12-05 | Initial generalization decision: `source_pirtm` → `source` |

---
