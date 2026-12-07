# ADR-0071: `.av` Header Hashes as UOR-ADDR κ-Labels with Ruleset Tags

**Status:** Proposed  
**Date:** 2026-12-07  
**Project:** PRIME / prime-forge (`crates/prime-av-parser`, `crates/gate-decide`) + rust-av (`rust-main/scripts`)  
**Supersedes:** None  
**Related:** ADR-0040 (`.av` transport record), ADR-0055 (`content_hash` semantics), ADR-0069 (`uor-addr` κ-label format), ADR-0070 (`artifacts.av`/`catalog.av` registration)

## 1. Problem

The `.av` transport record header carries three hashes as **raw, untyped SHA-256 hex**:

```
av: PIRTM-AV 1 acf31c… 32f0e5… acf31c…
   ↑content_hash   ↑holo_hash   ↑source_hash
```

There is no algorithm prefix and no ruleset tag, so two addresses that disagree only in canonicalization ruleset compare as MISMATCH instead of UNKNOWN. Nest-UOR's key insight: *an encoder disagreement is not evidence of tampering, and reporting it as such is the false positive a typed address layer exists to remove.* ADR-0069 already defines the κ-label form (`sha256:<64hex>`) but only for `av-sync` manifest bytes; the `.av` header hashes and `av.lock` hashes remain raw hex, and no ruleset tag exists for the tensor-block canonicalization that ADR-0055 pins.

## 2. Decision

The `.av` header's `content_hash`, `holo_hash`, and `source_hash` become **κ-labels**: `<algorithm>:<hex>`, where the algorithm is part of the address. A new ruleset tag `pirtm-tensor-v1` names the tensor-block canonicalization pinned by ADR-0055.

### Header form (new)

```
av: PIRTM-AV 1 sha256:<64hex> sha256:<64hex> sha256:<64hex>
   ↑content_hash  ↑holo_hash   ↑source_hash   (all κ-labeled)
```

### Ruleset tags

| Hash | Realization / ruleset | Bytes hashed |
|------|----------------------|--------------|
| `content_hash` | `pirtm-tensor-v1` | canonical tensor-block bytes (ADR-0055) |
| `holo_hash` | `sha256` (raw file) | `.holo` proof carrier bytes |
| `source_hash` | `sha256` (raw file) | `.pirtm` source pin bytes |

κ-label construction: `sha256:` + lowercase hex of SHA-256(canonical_bytes). Total length 71 (7 + 64).

### Scope of conversion

| File | Field | Change |
|------|-------|--------|
| `crates/prime-av-parser/src/bin/av-emit.rs` | `content_hash`, `holo_hash`, `source_hash` | Emit `sha256:<hex>` κ-labels |
| `crates/prime-av-parser/av-schema.json` | header items 3–5 | Pattern `^sha256:[0-9a-f]{64}$` |
| `crates/prime-av-parser/src/av_schema.rs` | header validation | Match new κ-label pattern |
| `crates/gate-decide/src/main.rs` | parts[3]/[4]/[5] | Accept κ-label; strip `sha256:` prefix before using as digest/signer_id |
| `rust-av/rust-main/scripts/pirtm-verify.sh` | header fields 4–6 | Extract κ-label; compare hex portion |
| `rust-av/rust-main/scripts/emit-av.sh` | HOLO_HASH_FILE handling | Expect κ-label in `.holo` header |
| `rust-av/rust-main/scripts/polyglot-emit.sh` | tensor-correspondence | Unchanged (operates on tensor block, not header hashes) |
| `rust-av/rust-main/scripts/test-out/av.lock` | `content_hash`, `holo_hash`, `manifest_hash` | Convert to κ-labels |
| `rust-av/rust-main/scripts/test-out/catalog.av` | `content_hash`, `holo_hash`, `source_hash` | Convert to κ-labels |
| `artifacts.av/catalog.av` | release entries | κ-label where hashes appear |

### Out of scope (deliberately)

- The tensor-block canonicalization byte range itself (pinned by ADR-0055; unchanged).
- The `.holo` internal certificate format (it remains the universal artifact; only its *address* in the `.av` header becomes a κ-label).
- `av-sync`'s `uor_addr` computation (ADR-0069 already covers it; this ADR aligns the `.av` header to the same form).
- `pirtm-tensor-v1` encoder implementation beyond declaring the ruleset tag (a new realization is a future track; this ADR only reserves the tag).

## 3. Consequences

### Positive

- Header hashes are typed and comparable across encoders; ruleset disagreement yields UNKNOWN, not false MISMATCH.
- `.holo`'s address in the `.av` header becomes universal (κ-label), matching the `.holo` artifact's own addressability.
- Aligns the `.av` header with ADR-0069's `uor-addr` form, so the catalog (`artifacts.av/catalog.av`) can address `.av` content immutably with the same label scheme.

### Negative

- Breaks all existing `.av` manifests, `av.lock` files, and catalog entries that carry raw-hex hashes. One-time migration required: regenerate every `.av` header with κ-labels and re-pin `av.lock`.
- `gate-decide` must strip the `sha256:` prefix before comparing `--attestation-digest` to the header's `holo_hash`; callers passing raw hex will now mismatch unless they also adopt κ-labels.

## 4. Does Not Establish

- That `pirtm-tensor-v1` is implemented as an encoder (tag reserved only).
- That all existing corpus `.av` files are regenerated (migration is a separate track).
- That `content_hash` prevents content-proof mismatch (the two-layer pin with `holo_hash` in `av.lock` remains the binding mechanism).

## 5. References

- ADR-0040 — `.av` transport record (origin/destination/proof_reference mapping)
- ADR-0055 — `content_hash` = SHA-256 of canonical tensor-block bytes
- ADR-0069 — `uor-addr` κ-label format (`sha256:<64hex>`)
- ADR-0070 — `artifacts.av`/`catalog.av` registration

## 6. Completion Criteria (binary)

| ID | Criterion | Test |
|----|-----------|------|
| 1 | `.av` header emits κ-labels `sha256:<64hex>` | `av-emit` output header matches `^av: PIRTM-AV 1 sha256:[0-9a-f]{64} sha256:[0-9a-f]{64} sha256:[0-9a-f]{64}$` |
| 2 | Schema rejects raw-hex header hashes | `av-schema.json` pattern `^sha256:[0-9a-f]{64}$` rejects `^[0-9a-f]{64}$` |
| 3 | `gate-decide` accepts κ-label header | CLI accepts `--av` manifest with κ-label hashes and ACCEPTs |
| 4 | `pirtm-verify` derives catalog with κ-labels | Catalog output `content_hash`/`holo_hash`/`source_hash` are κ-labels |
| 5 | `av.lock` two-layer pin uses κ-labels | `content_hash`/`holo_hash`/`manifest_hash` in test `av.lock` are κ-labels |

## Changelog

| Version | Date | Changes |
|---------|------|---------|
| 1.0.0 | 2026-12-07 | Proposed: `.av` header hashes become κ-labels with ruleset tags; `pirtm-tensor-v1` realization reserved |
