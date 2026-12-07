# ADR-0069: uor-addr κ-label format (`sha256:<64hex>`)

**Status:** Proposed  
**Date:** 2026-12-05  
**Project:** PRIME / prime-forge (`crates/av-sync/`)  
**Supersedes:** none  
**Related:** ADR-0067 (av-sync corpus lock & registry sync)

## 1. Problem

`av-sync` must compute a content-addressed κ-label for each synchronized `.av` manifest (av.toml/av.lock) so that the catalog (`artifacts.av/catalog.av`) can address content immutably. The κ-label must be deterministic, collision-resistant, and human-readable. `uor-addr` was previously listed as "MISSING code" in the av-tooling handoff — this ADR supplies it.

## 2. Decision

The `uor-addr` κ-label is `sha256:<64hex lowercase>`:

```
uor_addr = "sha256:" || hex(SHA-256(canonical_bytes))
```

- `canonical_bytes` = the raw UTF-8 bytes of the manifest file (av.toml) being synchronized.
- `<64hex>` = lowercase hex of the SHA-256 digest (64 characters).
- Computed by `av_sync::sha256_hex(bytes)` in `crates/av-sync/src/lib.rs`.
- Format enforced by tests: prefix `sha256:`, total length 71 (7 + 64), deterministic across runs, differs for different inputs.

## 3. Consequences

### Positive
- Content-addressed: identical manifest bytes produce identical uor_addr; any byte change changes the label.
- Deterministic and offline (no network, no external service).
- Consistent with `.pirtm`/`pirtm.lock` content-hash addressing in the PIRTM artifact family (ADR-0001).

### Negative
- SHA-256 of raw file bytes is not canonicalized across serialization forms (TOML whitespace changes change the label). This is intentional: the label addresses *this exact file*, not a normalized logical content.
- Does not include the `.holo` proof hash; that association is captured separately in `av.lock` (the two-layer pin).

## 4. Does Not Establish
- That `uor-addr` is globally unique (collision resistance of SHA-256 is assumed, not proven here).
- That `uor-addr` resolves to content at runtime (resolution is a registry concern, outside av-sync's scope).
- The full `uor-addr` service (ADR-0069 names the label format only; service integration is pending).

## 5. References
- ADR-0001 — artifact family content addressing
- ADR-0036 — `av.toml`/`av.lock` schema
- ADR-0067 — av-sync corpus lock & registry sync

## Changelog
| Version | Date | Changes |
|---------|------|---------|
| 1.0.0 | 2026-12-05 | Initial decision: uor-addr = `sha256:<64hex lowercase>` of manifest bytes |
