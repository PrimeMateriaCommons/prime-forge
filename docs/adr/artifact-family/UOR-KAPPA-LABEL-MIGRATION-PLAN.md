# UOR κ-Label Migration Plan — Primary Mission

**Status:** Active (primary mission)  
**Date:** 2026-12-07  
**ADR:** ADR-0071 (`.av` header hashes as UOR-ADDR κ-labels with ruleset tags)  
**Mission:** Convert `.av` header hashes (`content_hash`, `holo_hash`, `source_hash`) from raw untyped SHA-256 hex to typed κ-labels (`sha256:<64hex>`) with ruleset tags, reserving `pirtm-tensor-v1` for the tensor-block canonicalization pinned by ADR-0055.

## Why this is a primary mission

The `.holo` artifact is already universal; its **address** in the `.av` header is not. Raw-hex hashes make encoder disagreements compare as MISMATCH instead of UNKNOWN — the false positive nest-uor's ruleset-tagging discipline exists to remove. κ-labels make the `.holo`'s address universal too, and align the `.av` header with ADR-0069's `uor-addr` form so the catalog (`artifacts.av/catalog.av`) addresses content immutably with one label scheme.

## Work items (ordered)

| # | File | Change | Verifies | Status |
|---|------|--------|----------|--------|
| 1 | `crates/prime-av-parser/src/bin/av-emit.rs` | Emit `sha256:<hex>` κ-labels for `content_hash`, `holo_hash`, `source_hash` | ADR-0071 C1 | **DONE** (commit 07596724) |
| 2 | `crates/prime-av-parser/src/parser.rs` | Accept κ-label `sha256:<64hex>` header form; accept legacy raw-hex leniently on input | ADR-0071 C1 | **DONE** (commit 07596724) |
| 2b | `crates/prime-av-parser/av-schema.json` | Header items 3–5 pattern `^sha256:[0-9a-f]{64}$` (was `^[0-9a-f]{64}$`) | ADR-0071 C2 | **DONE** (commit 1644bdcc) |
| 2b | `docs/adr/artifact-family/corpus/av/positive/reference.av` | Regenerate header to κ-labels | ADR-0055 consequence / ADR-0071 C2 | **DONE** (commit 1644bdcc) |
| 2b | `docs/adr/artifact-family/corpus/av/positive/minimal.av` | Regenerate header to κ-labels | ADR-0055 consequence / ADR-0071 C2 | **DONE** (commit 1644bdcc) |
| 3 | `crates/gate-decide/src/main.rs` | Accept κ-label header; strip `sha256:` prefix before using parts[3]/[4]/[5] as digest/signer_id | ADR-0071 C3 | PENDING |
| 4 | `rust-av/rust-main/scripts/pirtm-verify.sh` | Extract κ-label header fields; compare hex portion; catalog output uses κ-labels | ADR-0071 C4 | PENDING |
| 5 | `rust-av/rust-main/scripts/emit-av.sh` | `HOLO_HASH_FILE` grep expects κ-label in `.holo` header | ADR-0071 C3/C4 | PENDING |
| 6 | `rust-av/rust-main/scripts/test-out/av.lock` | `content_hash`, `holo_hash`, `manifest_hash` → κ-labels | ADR-0071 C5 | PENDING |
| 7 | `rust-av/rust-main/scripts/test-out/catalog.av` | `content_hash`, `holo_hash`, `source_hash` → κ-labels | ADR-0071 C4/C5 | PENDING |
| 8 | `artifacts.av/catalog.av` | Release-entry hashes → κ-labels where present | ADR-0071 C5 | PENDING |
| 9 | `crates/prime-av-parser/tests/content_hash.rs` (new) | Corpus test: `reference.av` header κ-label equals SHA-256 of tensor-block bytes | ADR-0055 C1 + ADR-0071 C1 | PENDING |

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

## Deferred — ADR-0072+ (to spec when implementing)

The following out-of-scope items were discussed as the natural extension of κ-labeled `.av` addresses into a proof-based namespace. They are **not** part of this migration and have **no implementation** in this codebase. Generate ADR-0072 when implementation begins.

**Concept:** `.av` as a proof-based namespace — the domain name is something you *prove* (via ZK-proof to `MTPI_Core`), not something you purchase from a registrar. The `.av` address becomes a `bytes32` on-chain commitment; the smart contract issues a PQC (Dilithium5 / ML-DSA-87) certificate; a local `.av` resolver daemon (SideDNS/Yerd-style) intercepts `.av` queries and resolves them to verified `.holo` content addresses without a traditional CA or public DNS.

**Deferred work items (no code exists yet):**
- `.av` domain identity: ZK-proof of ownership bound to `bytes32` commitment `keccak256("av:" + entity_identity + purpose)` on-chain
- On-chain certificate issuance: `AttestationRegistry.sol` verifies ZK-proof, binds to PQC public key, emits certificate
- Local `.av` resolver daemon: intercepts `.av` TLD queries, queries `RootVerifier`/local light-client cache, resolves name → IP or content hash
- PQC TLS gateway: terminates TLS locally with Dilithium certificate, reverse-proxies to the actual server / `.holo` polyglot
- Revocation check: resolver checks `usedNullifier` / `triggerL0Halt` on `AttestationRegistry` to reject revoked certs
- `.av` domain → `.holo` content-address mapping: domain resolves to κ-label of `.holo` artifact; resolver fetches `.holo`, runs `uorust-cone-bridge` / `pirtm verify` to confirm cone match against trust base (e.g. `["Quot.sound", "propext"]`)
- Constitutional binding: resolver verifies certificate against on-chain `constitutionHash`

**None of the above exists in this repo.** Do not implement until ADR-0072 is written and accepted.

## Open items

- Commit `56d8760f5` (Layer 3: compiled unit + T2 tensor-correspondence + catalog derivation) pushed to `PrimeMateriaCommons/PrismPM` main (Phase A complete, verified via `ls-remote`).
- `prime-forge/feature/kappa-labels` pushed to `PrimeMateriaCommons/prime-forge` (Work Items 1–2b complete, verified via push output).
- This plan's remaining code changes (items 3–9) stack on top of the pushed base.
