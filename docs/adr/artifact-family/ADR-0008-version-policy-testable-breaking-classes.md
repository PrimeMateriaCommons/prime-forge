# ADR-0008: Version Policy with Testable Breaking Classes

**Status:** Accepted
**Date:** 2026-11-30
**Supersedes:** None
**Related:** ADR-0001, ADR-0002, ADR-0003, ADR-0004, ADR-0005, ADR-0006, Phase 0 Format Specification (P0.5)

## Context

Phase 0 Format Specification identifies that "Major bump permits breaking changes" is a label, not a policy. A version policy must specify what counts as breaking, additive, patch; the deprecation window; and the migration path. Every bump must not be a judgment call.

## Decision

We define a **testable version policy** with explicit breaking/additive/patch classes, a named deprecation window, and a migration command with corpus.

### Edition Identifier

```
edition = "pirtm/{major}.{minor}"
# Examples: "pirtm/1.0", "pirtm/2.0", "pirtm/2.1"
```

The edition is recorded in:
- `pirtm.toml`: `[project].edition`
- `pirtm.lock`: `[lock].edition`
- `.holo`/`.pholo` attestation: `edition`

### Breaking Change Classes (Major Bump Required)

| Class | Definition | Example | Migration Required |
|-------|------------|---------|-------------------|
| **Schema field removal** | Required field removed from schema | Remove `[cone].admitted` | Yes — manifest must be updated |
| **Grammar form removal** | Syntactic form no longer valid | Remove `compose {}` | Yes — source must be rewritten |
| **Required field addition** | New required field in schema | Add `[governance]` required | Yes — manifest must add field |
| **Semantics change** | Existing field meaning changes | `admitted` changes from array to map | Yes — manifest must be migrated |
| **Container format change** | `.holo` → `.pholo` default | Posture change (ADR-0004) | Yes — artifacts must be rebuilt |
| **Anchor interface change** | Preflight attestation format changes | New `observable_axioms` field | Yes — lockfile must be regenerated |

### Additive Change Classes (Minor Bump Permitted)

| Class | Definition | Example |
|-------|------------|---------|
| **New optional field** | New field, not required | Add `[build].optimization` optional |
| **New grammar form (non-conflicting)** | New syntax doesn't conflict | Add `export {}` declaration |
| **New value for open type** | Enum-like field adds value | Add `"new-kind"` to `artifact_type` |
| **New optional section in container** | Additive `.holo` section | Add PIRTM-specific metadata section |
| **New toolchain pin field** | Additional pin, not required | Pin `lake` version alongside `lean` |

### Patch Change Classes (Patch Bump Permitted)

| Class | Definition | Example |
|-------|------------|---------|
| **Bug fix, no schema change** | Fix incorrect behavior | Fix parser off-by-one |
| **Documentation update** | Schema/docs only | Fix typo in schema description |
| **Performance improvement** | No observable behavior change | Faster canonical serialization |
| **Test corpus addition** | More negative tests | Add boundary test for Unicode |

### Deprecation Window

**Named, not implied**: An old edition is supported for **2 major versions** after a new major release.

| Current Edition | Supported Editions | Unsupported |
|-----------------|-------------------|-------------|
| `pirtm/2.0` | `pirtm/1.x`, `pirtm/2.x` | `pirtm/0.x` |
| `pirtm/3.0` | `pirtm/2.x`, `pirtm/3.x` | `pirtm/1.x` |

Support means: the tool can read, validate, build, and verify the old edition. Migration tooling exists for each supported→current transition.

### Migration Tooling

For each major version bump, a `pirtm migrate` command:

```
pirtm migrate --from pirtm/1.0 --to pirtm/2.0 <pirtm.toml> [--output <path>]
```

**Migration is tested against a corpus** of old-edition inputs:
- Corpus is checked into repository
- Each corpus entry has: input manifest, expected migrated manifest
- CI runs migration on corpus; output must match expected byte-for-byte
- Corpus grows with each major release (synthetic downgrade + real old editions)

### Compatibility Matrix

Published with each release as `COMPATIBILITY.md`:

| Manifest Edition | Lockfile Edition | Tool Version | Supported |
|------------------|------------------|--------------|-----------|
| `pirtm/1.0` | `pirtm/1.0` | `pirtm/1.x` | ✅ |
| `pirtm/1.0` | `pirtm/1.0` | `pirtm/2.x` | ✅ (via migrate) |
| `pirtm/2.0` | `pirtm/2.0` | `pirtm/2.x` | ✅ |
| `pirtm/2.0` | `pirtm/2.0` | `pirtm/1.x` | ❌ |

### CI Enforcement

- Major bump without breaking change → CI fails
- Minor bump with breaking change → CI fails
- Patch bump with schema change → CI fails
- Release without migration corpus for new major → CI fails

## Consequences

### Positive
- Version bumps are testable, not judgment calls
- Consumers can plan migrations (named deprecation window)
- Migration tooling is tested, not aspirational
- Compatibility matrix is authoritative and machine-readable

### Negative
- Migration corpus maintenance burden
- Synthetic downgrade for new major requires tooling investment
- Compatibility matrix must be kept current with each release

### Neutral
- Edition is distinct from tool semantic version (tool can be `v0.4.0` while edition is `pirtm/1.0`)
- `pirtm migrate` only handles manifest; lockfile is regenerated via `pirtm lock`
- Deprecation window starts at major release, not at deprecation announcement

## Compliance with Phase 0 Criteria

| Criterion | Satisfaction |
|-----------|--------------|
| P0.5 | Version policy specifies breaking/additive/patch classes, deprecation window, migration path; compatibility matrix recorded |

## Does Not Establish

- That the version policy is adopted by any tool (P3+ implementation scope)
- That consumers will migrate (adoption, not release scope)
- That the release process is followed by all maintainers (governance scope)

## References

- Phase 0 Format Specification: P0.5 Versioning Policy
- ADR-0003: Grammar changes are breaking/additive
- ADR-0004: Container format changes are breaking
- ADR-0006: Lockfile schema changes are breaking/additive
- ADR-0014: Release process enforcement