# ADR-0070: artifacts.av/catalog.av registration

**Status:** Proposed  
**Date:** 2026-12-05  
**Project:** PRIME / prime-forge (`crates/av-sync/`)  
**Supersedes:** none  
**Related:** ADR-0067 (av-sync corpus lock & registry sync)

## 1. Problem

`av-sync` must register synchronized `.av` content in a catalog so that consumers can discover artifacts by `uor_addr`. The catalog file `artifacts.av/catalog.av` was previously listed as "MISSING" in the av-tooling handoff. This ADR supplies its format and the registration behavior.

## 2. Decision

The catalog lives at `artifacts.av/catalog.av` (relative to repo root) and is written by `av_sync::write_catalog` after each sync run. Format (line-based, human-readable, append-style):

```
av-catalog: 1

name = <manifest content name>
version = <manifest content version>
uor_addr = sha256:<64hex>
<blank line>
```

One entry per synchronized manifest, in sorted manifest-path order. The catalog is regenerated (not appended) on each sync run so it always reflects the current corpus.

Catalog entry fields:
- `name` — from `av.toml` `[content].name` (default `"unknown"`)
- `version` — from `av.toml` `[content].version` (default `"0.0.0"`)
- `uor_addr` — the κ-label computed per ADR-0069

## 3. Consequences

### Positive
- Deterministic: same corpus → same catalog bytes.
- Human-readable and grep-friendly; no binary format or external dependency.
- `uor_addr` is the lookup key; consumers can find artifacts by content address.

### Negative
- Catalog is regenerated wholesale each sync; concurrent syncs could race (file-write atomicity not guaranteed — write directly, no temp+rename).
- No index/search structure beyond linear scan; adequate for corpus scale, not for large registries.

## 4. Does Not Establish
- A full registry service with query API (registration is file-based only).
- Catalog integrity proofs or signatures (those belong to the `.holo`/attestation layer).
- Concurrency-safe catalog updates.

## 5. References
- ADR-0067 — av-sync corpus lock & registry sync
- ADR-0069 — uor-addr κ-label format
- ADR-0036 — `av.toml`/`av.lock` schema

## Changelog
| Version | Date | Changes |
|---------|------|---------|
| 1.0.0 | 2026-12-05 | Initial decision: `artifacts.av/catalog.av` line-based catalog with `name`/`version`/`uor_addr` entries |
