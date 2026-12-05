# ADR-0035: `.av` Grammar Specification

**Status:** Accepted  
**Date:** 2026-12-03  
**Supersedes:** None  
**Related:** ADR-0034, ADR-0036, ADR-0037, ADR-0038, ADR-0003 (grammar precedent), Phase 0 Format Specification

## Context

The `.av` content layer needs a grammar — what `.av` content looks like as a file. This is distinct from the `.pirtm` source grammar (ADR-0003) and distinct from the `.holo` proof envelope. The `.av` grammar describes the tensor results that `.holo` certifies, expressed as addressable content. The `.av` format is source-agnostic (ADR-0059): any source type can produce `.av` content.

## Decision

We specify the `.av` grammar as a Class C grammar (hybrid structured + controlled natural language, per ADR-0003 precedent), with the following structure:

```
.av file:
  header:        magic + version + content_hash + holo_hash + source_hash
  tensor_block:  one or more named tensor results
  metadata:      provenance, source_hash, build_toolchain, timestamp
  trailer:       canonical serialization terminator
```

Each `.av` file carries:

- `content_hash` — SHA-256 of the canonical content bytes (the address).
- `holo_hash` — SHA-256 of the associated `.holo` proof carrier (the two-layer pin).
- `source_hash` — SHA-256 of the source artifact that produced this content (traceability back to the source layer; source type is declared residual).

## Completion Criterion (binary)

| ID | Criterion | Test |
|----|-----------|------|
| 1 | `.av` grammar specified in spec | The spec parses a sample `.av` file without error; a malformed `.av` returns `Malformed` verdict |

## Does Not Establish

- `.av` content is unique among tensor-result formats (requires ADR-0038).
- The grammar is complete for all `.av` tensor operations (completeness is a declared residual; the spec covers the initial tensor block set).

## References

- ADR-0003 — grammar decision and Class C precedent
- ADR-0034 — layer distinction
- Phase 0 Format Specification

## Changelog

| Version | Date | Changes |
|---------|------|---------|
| 1.0.0 | 2026-12-03 | Initial grammar decision |
| 1.1.0 | 2026-12-05 | `source_pirtm_hash` → `source_hash` (source-type generalization, ADR-0059) |

---
