# ADR-0040: `.av` Transport Record File Type — File-Type Track

**Status:** Accepted  
**Date:** 2026-12-03  
**Supersedes:** None  
**Related:** ADR-0034, ADR-0035, ADR-0036, ADR-0037, ADR-0039, ADR-0042

## Context

The transport frame (ADR-0039) names `.av` as the payload layer. But the `.av` file itself must be shaped by that frame: a `.av` file that carries only the payload is a content container with a name that promises more than it delivers. A transport record carries origin, destination, payload, and proof reference.

This is the file-type track — the tooling track's deliverable (P0-level spec, P4-level verifier).

## Decision

We specify the `.av` file as a **transport record**:

| Field | What it carries |
|-------|-----------------|
| `origin` | Source hash — the `.pirtm` family's pin |
| `destination` | Content's address — the hash or the `.av` domain |
| `payload` | The tensor results |
| `proof_reference` | The `.holo`'s hash, or the `.holo` itself |

Canonical structure:

```
.av transport record:
  origin:       SHA-256 of the source .pirtm family pin
  destination:  content address (hash or .av domain)
  payload:      tensor results
  proof_reference: SHA-256 of the associated .holo, or embedded .holo
```

The `origin` field enables traceability back to the source layer; the `proof_reference` enables verification against the proof layer; the `destination` field enables resolution to the content.

## MIME Type

The `.av` transport record declares the media type `application/vnd.pirtm.av+json` (the suffix `+json` reflects that `.av` headers are structured key/value fields). Under RFC 6838 (`vnd.<vendor>.<name>+<suffix>`), `pirtm` is used as the vendor namespace for the PIRTM toolchain family and `av` as the format subtype, rather than `architectural-vectors` (the human-readable `.av` claim name). IANA registration is a separate operational step; the spec registers the string as the declared media type.

## Hash Semantics

In the `.av` header (ADR-0035) and `av.lock` (ADR-0036): `content_hash` is the SHA-256 of the `.av` payload bytes (the tensor block, i.e., the content address / `destination` in transport terms), `source_pirtm_hash` is the SHA-256 of the source `.pirtm` family pin (`origin` in transport terms), and `holo_hash` is the SHA-256 of the pinned `.holo` proof (`proof_reference` in transport terms).

## Completion Criteria (binary)

| ID | Criterion | Test |
|----|-----------|------|
| 1 | `.av` transport record format specified | Spec parses a sample transport record without error |
| 2 | `av.toml` schema declares origin/destination fields | Schema parses a sample manifest |
| 3 | `av.lock` pins origin hash + holo hash | Lockfile two-layer pin tested |
| 4 | MIME type declared | `application/vnd.pirtm.av+json` registered in spec |

## Consequences

### Positive

- The `.av` spec is sharper than "a content container": the transport frame tells the spec exactly which fields belong.
- Origin → payload → proof reference is a verifiable chain: content at `destination` is verified by `proof_reference`, traced to `origin`.

### Negative

- The MIME type declaration is a registration action; the spec registers the string, IANA registration is a separate operational step.
- `av.toml`/`av.lock` fields mirror ADR-0036; this ADR does not re-specify them, it declares the transport-record fields live in the `.av` file itself.

## Does Not Establish

- IANA MIME registration is complete (declared, pending operational registration).
- The transport record format is complete for all PIRTM tensor operations (completeness is a declared residual).
- `pirtm` crate gating in `HG-02`: `pirtm` has a pre-existing unit test failure (`pirtm::latex::parser::tests::test_rejects_trailing` at `pirtm/src/latex/parser.rs:542`) and is excluded from `HG-02` in `run_tests.py` until that parser failure is resolved on the toolchain/parser track, at which point `pirtm` will be added to `HG-02`.

## References

- ADR-0034 — Layer Distinction
- ADR-0035 — `.av` Grammar Specification
- ADR-0036 — `av.toml` Schema and `av.lock` State Machine
- ADR-0037 — `.av` Verifier Path and Reproducibility Test
- ADR-0039 — Transport Frame

## Hash mapping (restated from pre-flight)

| ADR-0040 field | `.av` header / `av.lock` field | Role |
|---|---|---|
| `origin` | `source_pirtm_hash` | SHA-256 of the source `.pirtm` family pin |
| `destination` | `content_hash` | SHA-256 of the `.av` payload bytes (content address) |
| `proof_reference` | `holo_hash` | SHA-256 of the pinned `.holo` proof |

## Earned-closure conditions

1. Crates anchoring items 1–3 are untracked (`??`); continuity is with the working tree.
2. Working tree carries 57 modified tracked files incl. 19 governance files.
3. PartialEq/Eq removal and `verify_lockfile` wiring are uncommitted decisions.
4. The pre-flight checklist is itself untracked (`??`).

## Changelog

| Version | Date | Changes |
|---------|------|---------|
| 1.0.0 | 2026-12-03 | Initial transport record file type decision |
| 1.1.0 | 2026-12-03 | MIME type declared (`application/vnd.pirtm.av+json`); criterion 4 value updated to match |
| 1.2.0 | 2026-12-03 | Clarified `content_hash` / `source_pirtm_hash` / `holo_hash` mapping, MIME vendor rationale, and `pirtm` HG-02 exclusion residual |

---
