# UOR κ-Label Migration Plan — Primary Mission (within Master Roadmap)

**Status:** Active (primary mission)  
**Date:** 2026-12-07  
**ADR:** ADR-0071 (`.av` header hashes as UOR-ADDR κ-labels with ruleset tags)  
**Mission:** Convert `.av` header hashes (`content_hash`, `holo_hash`, `source_hash`) from raw untyped SHA-256 hex to typed κ-labels (`sha256:<64hex>`) with ruleset tags, reserving `pirtm-tensor-v1` for the tensor-block canonicalization pinned by ADR-0055.

## How this fits the master roadmap

This plan is **Phase 1.2** of the PIRTM & `.av` Architecture Master Roadmap. It sits inside **Phase 1: The Bedrock & The Envelope** (current focus). The κ-label migration is the prerequisite that makes `.av` addresses typed and comparable — without it, Phase 2 (content correctness) and Phase 3 (proof-based namespace) build on raw-hex MISMATCH false positives.

The full roadmap:

| Phase | Goal | Milestones |
|-------|------|------------|
| **1** | The Bedrock & The Envelope (current focus) | 1.1 CI Matrix Green · 1.2 κ-Label Migration (ADR-0071) · 1.3 Schema Oracle (Residual 3) · 1.4 Rustc Integration (RUSTC_WRAPPER, no fork) |
| **2** | The Trust Track (content correctness) | 2.1 Compiled Unit File · 2.2 True T2 Tensor-Correspondence · 2.3 Bridge Adapters · 2.4 Trust Track Audit |
| **3** | The Root-Contract & Proof-Based Namespace | 3.1 PQC On-Chain Verification · 3.2 .av Registry · 3.3 On-Chain TLS Issuance · 3.4 SpiralCore Alignment |
| **4** | The Sovereign Web (resolution & execution) | 4.1 .av Local Resolver · 4.2 Local Light Client · 4.3 pirtm verify Integration · 4.4 TypeSafe AI Gate |
| **5** | The Quantum IoT (end state) | 5.1 UOR Ontology Alignment · 5.2 UNKNOWN vs MISMATCH Protocol · 5.3 Entangled Network |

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

## Phase 1 surrounding milestones (tracked here for the roadmap)

| Milestone | Target | Relation to this plan |
|-----------|--------|----------------------|
| 1.1 CI Matrix Green | Push `56d8760f5`; Ubuntu/macOS/Windows pass | Pre-condition before merging `feature/kappa-labels` — **pushed to `PrimeMateriaCommons/PrismPM` main; CI matrix not yet watched** |
| 1.2 κ-Label Migration (ADR-0071) | Items 1–9 above | Items 1–2b done; items 3–9 pending |
| 1.3 Schema Oracle (Residual 3) | Independent JSON-schema validator to catch parser bugs | New; not part of ADR-0071 migration, tracked here |
| 1.4 Rustc Integration (RUSTC_WRAPPER) | Compile PIRTM into `.av` manifests via `pirtm build`, no rustc fork | New; not part of ADR-0071 migration, tracked here |

## Constraints

- **Do not change** the tensor-block canonicalization byte range (pinned by ADR-0055; unchanged).
- **Do not change** the `.holo` internal certificate format (only its *address* in the `.av` header becomes a κ-label).
- **Do not change** `av-sync`'s `uor_addr` computation (ADR-0069 already covers it).
- This is a **breaking format change**: every existing `.av`, `av.lock`, and catalog entry with raw-hex hashes must be regenerated. One-time migration, not incremental.
- **Do not stack** the κ-label migration on top of unverified base commit `56d8760f5`. Push `main` first, watch CI green on all three platforms before touching `feature/kappa-labels`.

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

## The Three Hard Boundaries (what we must not do)

1. **Do not fork rustc.** Use `RUSTC_WRAPPER` or `build.rs`. The compiler remains untrusted; `gate-decide` and the cone checker are the trust anchors.
2. **Do not confuse a calibrated guess with a mathematical proof.** TypeSafe AI (Noul/Choice/Score) is the policy layer. `gate-decide` is the deterministic floor. They must never be conflated.
3. **Do not build the next layer on a convention.** A check that is not gated by CI (like the current macOS/Windows matrix) is a convention. Fix the baseline before building the namespace.

## Open items

- Commit `56d8760f5` (Layer 3: compiled unit + T2 tensor-correspondence + catalog derivation) pushed to `PrimeMateriaCommons/PrismPM` main (**done**, verified via `ls-remote`). CI matrix on Ubuntu/macOS/Windows **not yet watched** (Milestone 1.1 open).
- `prime-forge/feature/kappa-labels` pushed to `PrimeMateriaCommons/prime-forge` (Work Items 1–2b complete, verified via push output).
- This plan's remaining code changes (items 3–9) stack on top of the pushed base.
- Milestone 1.3 (Schema Oracle) and 1.4 (Rustc Integration) not started.
- **Immediate next step:** Watch the cross-platform CI matrix after the `56d8760f5` push; fix baseline if red before merging `feature/kappa-labels`.
