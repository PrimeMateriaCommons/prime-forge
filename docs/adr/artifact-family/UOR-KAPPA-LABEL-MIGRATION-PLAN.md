# UOR κ-Label Migration Plan — Primary Mission

**Status:** Active (primary mission)  
**Date:** 2026-12-07  
**ADR:** ADR-0071 (`.av` header hashes as UOR-ADDR κ-labels with ruleset tags)  
**Mission:** Convert `.av` header hashes (`content_hash`, `holo_hash`, `source_hash`) from raw untyped SHA-256 hex to typed κ-labels (`sha256:<64hex>`) with ruleset tags, reserving `pirtm-tensor-v1` for the tensor-block canonicalization pinned by ADR-0055.

## Why this is a primary mission

The `.holo` artifact is already universal; its **address** in the `.av` header is not. Raw-hex hashes make encoder disagreements compare as MISMATCH instead of UNKNOWN — the false positive nest-uor's ruleset-tagging discipline exists to remove. κ-labels make the `.holo`'s address universal too, and align the `.av` header with ADR-0069's `uor-addr` form so the catalog (`artifacts.av/catalog.av`) addresses content immutably with one label scheme.

## Work items (ordered)

| # | File | Change | Verifies |
|---|------|--------|----------|
| 1 | `crates/prime-av-parser/src/bin/av-emit.rs` | Emit `sha256:<hex>` κ-labels for `content_hash`, `holo_hash`, `source_hash` (currently raw hex via `content_hash()`) | ADR-0071 C1 |
| 2 | `crates/prime-av-parser/av-schema.json` | Header items 3–5 pattern `^sha256:[0-9a-f]{64}$` (currently `^[0-9a-f]{64}$`) | ADR-0071 C2 |
| 3 | `crates/prime-av-parser/src/av_schema.rs` | Validate header against new κ-label pattern | ADR-0071 C2 |
| 4 | `crates/gate-decide/src/main.rs` | Accept κ-label header; strip `sha256:` prefix before using parts[3]/[4]/[5] as digest/signer_id | ADR-0071 C3 |
| 5 | `rust-av/rust-main/scripts/pirtm-verify.sh` | Extract κ-label header fields; compare hex portion; catalog output uses κ-labels | ADR-0071 C4 |
| 6 | `rust-av/rust-main/scripts/emit-av.sh` | `HOLO_HASH_FILE` grep expects κ-label in `.holo` header | ADR-0071 C3/C4 |
| 7 | `rust-av/rust-main/scripts/test-out/av.lock` | `content_hash`, `holo_hash`, `manifest_hash` → κ-labels | ADR-0071 C5 |
| 8 | `rust-av/rust-main/scripts/test-out/catalog.av` | `content_hash`, `holo_hash`, `source_hash` → κ-labels | ADR-0071 C4/C5 |
| 9 | `artifacts.av/catalog.av` | Release-entry hashes → κ-labels where present | ADR-0071 C5 |
| 10 | `crates/prime-av-parser/tests/content_hash.rs` (new) | Corpus test: `reference.av` header κ-label equals SHA-256 of tensor-block bytes (ADR-0055) | ADR-0055 C1 + ADR-0071 C1 |

## Constraints

- **Do not change** the tensor-block canonicalization byte range (pinned by ADR-0055; unchanged).
- **Do not change** the `.holo` internal certificate format (only its *address* in the `.av` header becomes a κ-label).
- **Do not change** `av-sync`'s `uor_addr` computation (ADR-0069 already covers it).
- This is a **breaking format change**: every existing `.av`, `av.lock`, and catalog entry with raw-hex hashes must be regenerated. One-time migration, not incremental.

## Exit criteria (mission complete)

1. `av-emit` emits κ-label headers; `cargo test -p prime-av-parser` passes (new content_hash test included).
2. `gate-decide` ACCEPTs a κ-label `.av` manifest (CLI test in `cli_modes.rs`).
3. `pirtm-verify.sh` derives a catalog whose `content_hash`/`holo_hash`/`source_hash` are κ-labels.
4. Test `av.lock` and `catalog.av` use κ-labels in the two-layer pin.
5. `artifacts.av/catalog.av` release entries use κ-labels where hashes appear.

## Open items

- Commit `56d8760f5` (Layer 3: compiled unit + T2 tensor-correspondence + catalog derivation) is local HEAD in both `pirtm-adapters` and `rust-av/rust-main`; remote is `git@github.com:PhaseMirror/PrismPM.git`. Push requires a credentialed machine (SSH agent currently has no identities). This plan's code changes stack on top of `56d8760f5`.
