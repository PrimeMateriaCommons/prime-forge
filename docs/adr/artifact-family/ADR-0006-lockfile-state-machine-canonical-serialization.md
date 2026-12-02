# ADR-0006: Lockfile State Machine and Canonical Serialization

**Status:** Accepted
**Date:** 2026-11-30
**Supersedes:** None
**Related:** ADR-0001, ADR-0002, ADR-0005, ADR-0007, Phase 0 Format Specification (Structural Problem D)

## Context

`pirtm.lock` is **generated, not authored**, and has fields whose required-ness depends on the lockfile's state (Phase 0 Structural Problem D). A schema that marks `artifact_blake3` as required always will reject a valid pre-build lockfile. A schema that marks it as optional always will accept a post-build lockfile missing its artifact pin. Neither is correct.

Additionally, canonical serialization is a Phase 0 concern, not a Phase 2 invention. P2.2 requires byte-identical lockfiles, which requires canonical serialization specified in the schema.

## Decision

We define a **three-state machine** for `pirtm.lock` with state-dependent required fields, and specify **canonical serialization** as part of the schema.

### Lockfile States

| State | Trigger | Required Fields | Forbidden Fields |
|-------|---------|-----------------|------------------|
| `pre-build` | `pirtm lock` (initial) | `[lock]`, `[project]`, `[toolchain]`, `[[dependencies]]` (possibly empty), `cone_root_hash` | `[attestation].artifact_blake3`, `[attestation].artifact_type`, `[attestation].body_digest` |
| `post-build` | `pirtm build` (success) | All `pre-build` + `[attestation].artifact_blake3`, `[attestation].artifact_type`, `[attestation].body_digest` | None |
| `stale` | Manifest changed since lock | All `post-build` fields present | N/A (state detected by hash mismatch) |

### State Detection Algorithm

```
function detect_lockfile_state(lockfile, current_manifest_hash):
  if lockfile.attestation.artifact_blake3 is absent:
    return "pre-build"
  else if lockfile.project.manifest_hash != current_manifest_hash:
    return "stale"
  else:
    return "post-build"
```

### Schema Validation Rules by State

- **`pre-build`**: `artifact_blake3` **absent** (not optional — absent). Presence → `Malformed`
- **`post-build`**: `artifact_blake3` **required**. Absence → `Malformed`
- **`stale`**: Fields may be present but `manifest_hash` mismatch → `Stale` verdict (distinct from `Malformed`)

The validator reports the state as part of the parse result. A lockfile whose fields are inconsistent with its state is `Malformed`.

### Canonical Serialization

The lockfile's byte representation is **canonical** — identical inputs produce identical bytes. Specification:

1. **Key ordering**: Lexicographic sort of all object keys at every nesting level
2. **Array ordering**: 
   - `[[dependencies]]` sorted by `name` then `version` then `hash`
   - `[cone].admitted` entries sorted by axiom constant (κ-label)
3. **Whitespace**: 
   - 2-space indentation
   - No trailing whitespace
   - Single trailing newline
   - No blank lines between top-level sections
4. **Numeric format**: Integers without leading zeros; floats with minimal representation
5. **String quoting**: Double quotes; escape per TOML spec; no single quotes
6. **Boolean**: `true`/`false` lowercase
7. **Dates**: RFC 3339 UTC (e.g., `2026-11-30T17:00:00Z`)

### Canonical Serialization Test (P2.2)

```
Test: Run `pirtm lock` twice on identical inputs
Assert: Byte-identical lockfiles (SHA-256 match)
Test: Permute `[dependencies]` in `pirtm.toml`, run `pirtm lock`
Assert: Same lockfile bytes (order-independence)
```

### Negative Corpus for Lockfile (Extends ADR-0005)

Additional negative tests specific to state machine:

| Test | Input | Expected |
|------|-------|----------|
| `pre-build-with-artifact.toml` | `artifact_blake3` present in pre-build | `Malformed` (field forbidden in state) |
| `post-build-without-artifact.toml` | `artifact_blake3` absent in post-build | `Malformed` (field required in state) |
| `stale-lockfile.toml` | `manifest_hash` mismatch | `Stale` verdict |
| `wrong-state-fields.toml` | `pre-build` with `artifact_type` | `Malformed` |

## Consequences

### Positive
- State machine makes lockfile validation precise and unambiguous
- Canonical serialization enables byte-identical reproducibility (P2.2)
- State is reported to user — clear error messages (`Stale` vs `Malformed`)
- Pre-build lockfiles are valid artifacts (can be committed, shared)

### Negative
- Validator complexity increases (state detection + state-specific rules)
- Schema must encode state-dependent requirements (JSON Schema `if/then/else` or custom validator)
- `stale` is a distinct verdict from `Malformed` — tooling must handle both

### Neutral
- Lockfile version includes state machine version (e.g., `lockfile_version = 2` for three-state)
- `pirtm lock --check` exits 0 on `post-build` match, non-zero with typed refusal on `stale` or `Malformed`
- Cross-platform reproducibility depends on canonical serialization being implemented identically

## Compliance with Phase 0 Criteria

| Criterion | Satisfaction |
|-----------|--------------|
| P0.3 | Lockfile schema with three-state machine |
| P0.3a | State machine specified; validator reports state; inconsistent fields → `Malformed` |
| P0.3 (residual) | Canonical serialization specified in schema (not deferred to P2) |

## Does Not Establish

- That the lockfile's `artifact_blake3` matches a real built artifact (P3 scope)
- That dependency resolution handles all real-world graphs (P5 scope)
- That lockfile is cross-platform reproducible (P6 scope — depends on canonical serialization implementation)

## References

- Phase 0 Format Specification: Structural Problem D (Lockfile State Machine)
- ADR-0005: Negative corpus for lockfile schema
- ADR-0007: Cone root hash in lockfile bounded by anchor preflight
- P2.2: Canonical serialization test