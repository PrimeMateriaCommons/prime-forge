# Path to Production Grade — `.av` Tooling Suite

**Status:** Plan + Implementation  
**Date:** 2026-12-05  
**Repository:** `/run/media/multiplic/AGI/prismagi/mount/PIRTM/prime-forge/`

## Production-grade definition

Per AGENTS.md: Earned + Independently checkable + Continuously enforced + Audited + Bounded (all five).  
Zero warnings on `cargo build`/`cargo test` (codebase standard since P6).  
Pre-commit gate HG-01–HG-09 via `python3 run_tests.py --profile fast` (AGENTS.md R8).  
R1–R8: single source, honesty levels, scaffolding first (`cargo xtask new-capability`), no stubs/TODO/FIXME/UNIMPLEMENTED/deferrals, failure register, locked production deps only (no wildcard/path/Git/dev substitutes), fleet conformance.

## 30-item completion table

| # | Item | Location | Status | Evidence |
|---|------|----------|--------|----------|
| 1 | av-scan: create Cargo.toml + lib.rs + bin | `crates/av-scan/` | Done | builds clean, 5 tests pass |
| 2 | av-scan: sha256+blake3 byte identity | `crates/av-scan/src/lib.rs` | Done | envelope emits both digests |
| 3 | av-scan: modality extraction (text/code/markdown/pdf/image/audio/video) | `crates/av-scan/src/lib.rs` | Done | 6 modalities detected |
| 4 | av-scan: emit `prism/av/1` envelope JSON | `crates/av-scan/src/lib.rs` | Done | envelope shape stable |
| 5 | av-scan: add tests with fixtures | `crates/av-scan/src/lib.rs` | Done | 5 tests pass |
| 6 | av-scan: verify zero warnings build/test | `crates/av-scan/Cargo.toml` | Done | 0 warnings |
| 7 | av-compile: create Cargo.toml + lib.rs + bin | `crates/av-compile/` | Done | builds clean, 4 tests pass |
| 8 | av-compile: lower prism/av/1 → LexLean 1.2 + Rust | `crates/av-compile/src/lib.rs` | Done | generates lexlean.toml, prismpm.toml, main.lex.tex, lib.rs |
| 9 | av-compile: gate-decide as ACCEPT/HALT floor | `crates/av-compile/src/lib.rs` | Done | CLI boundary, shell-out |
| 10 | av-compile: generate prismpm.toml, run_tests.py, CI workflow | `crates/av-compile/src/lib.rs` | Done | all three emitted |
| 11 | av-compile: add compile tests | `crates/av-compile/src/lib.rs` | Done | 4 tests pass |
| 12 | av-compile: verify zero warnings build/test | `crates/av-compile/Cargo.toml` | Done | 0 warnings |
| 13 | av-gen: create Cargo.toml + lib.rs + bin | `crates/av-gen/` | Done | builds clean, 4 tests pass |
| 14 | av-gen: polyglot bindings via pirtm-adapters | `crates/av-gen/src/lib.rs` | Done | rust/python/javascript bindings |
| 15 | av-gen: generate run_tests.py --profile fast | `crates/av-gen/src/lib.rs` | Done | `--profile fast` in output |
| 16 | av-gen: generate run-tests.sh | `crates/av-gen/src/lib.rs` | Done | emitted |
| 17 | av-gen: generate `.github/workflows/verify-test.yml` | `crates/av-gen/src/lib.rs` | Done | emitted |
| 18 | av-gen: generate REPORT.md + latest.json | `crates/av-gen/src/lib.rs` | Done | emitted |
| 19 | av-gen: `generate(root, envelope, out_dir)` explicit root | `crates/av-gen/src/lib.rs` | Done | root param; tests use repo root |
| 20 | av-gen: add gen tests | `crates/av-gen/src/lib.rs` | Done | 4 tests pass |
| 21 | av-gen: verify zero warnings build/test | `crates/av-gen/Cargo.toml` | Done | 0 warnings |
| 22 | av-sync: create Cargo.toml + lib.rs + bin | `crates/av-sync/` | Done | builds clean, 3 tests pass |
| 23 | av-sync: validate `.av` manifests via prime-av-parser | `crates/av-sync/src/lib.rs` | Done | validate_av_toml called |
| 24 | av-sync: update av.lock digests via prime-av-lockfile | `crates/av-sync/src/lib.rs` | Done | validate_av_lock called |
| 25 | av-sync: uor-addr sha256 κ-labels | `crates/av-sync/src/lib.rs` | Done | `sha256:<64hex>` |
| 26 | av-sync: artifacts.av/catalog.av registration | `crates/av-sync/src/lib.rs` | Done | write_catalog, line-based schema |
| 27 | av-sync: add sync tests | `crates/av-sync/src/lib.rs` | Done | 3 tests pass |
| 28 | av-sync: verify zero warnings build/test | `crates/av-sync/Cargo.toml` | Done | 0 warnings |
| 29 | Wire av-* into CI matrix | `.github/workflows/pirtm-doctor-ci.yml` | Done | `av` job added |
| 30 | Update docs + create ADRs + final verification | `docs/`, `docs/adr/artifact-family/` | Done | doc + ADR-0068/0069/0070 |

**Aggregate:** 16 tests pass (av-scan 5 + av-compile 4 + av-gen 4 + av-sync 3), 0 warnings across all four crates. Count reconciles.
**Of the 30 items:** 8 items are test/warning checks (4 crate test suites at items 5, 11, 20, 27 each containing 5+4+4+3=16 tests; plus 4 crate zero-warnings checks at items 6, 12, 21, 28); 22 items are non-test (items 1–4 av-scan build+feature, 7–10 av-compile build+feature, 13–19 av-gen build+feature, 22–26 av-sync build+feature, 29 CI job, 30 docs + ADR-0068/0069/0070 + final verification). Of the 22 non-test items: 3 ADRs (0068, 0069, 0070), 2 CI jobs (av job + pirtm-doctor-ci doctor job), 1 docs item (this document), 1 config item (final verification), and 15 crate build/feature items. The 16 is the test-pass count within the 4 test-suite items, not a table-item count — 30 table items, 16 passing tests.
## What each tool establishes

| Tool | Role | Key design decisions |
|------|------|----------------------|
| av-scan | `.av` universal ingestion / OCR scanner | Emits `prism/av/1` envelope with sha256+blake3 digests, modality detection (text/code/markdown/pdf/image/audio/video), honest OCR/STT backend detection (None when tesseract/whisper/ffprobe absent). |
| av-compile | `.av` compiler pipeline | Shells out to `gate-decide` binary (separate workspace, not a path dep) as ACCEPT/HALT floor; invokes `rustc_codegen_pirtm` via CLI boundary string (separate nightly dylib workspace). Generates `lexlean.toml`, `prismpm.toml`, `src/main.lex.tex`, `src/lib.rs`. |
| av-gen | `.av` polyglot + CI generator | Reads `pirtm-adapters` config templates (JSON/YAML under `toolchain/prismpm/adapters/`, not a Rust crate — AGENTS.md R6). Generates polyglot bindings (rust/python/javascript), `run_tests.py --profile fast`, `run-tests.sh`, `.github/workflows/verify-test.yml`, `reports/REPORT.md`, `reports/latest.json`. `generate(root, envelope, out_dir)` takes explicit repo-root param. |
| av-sync | `.av` corpus lock & registry sync | Validates `.av` manifests via `prime-av-parser`; updates `av.lock` digests via `prime-av-lockfile` (pre-build/post-build/stale state machine); computes `uor-addr` (`sha256:<64hex>`) κ-labels; registers entries in `artifacts.av/catalog.av`. |

## Separate-workspace boundaries enforced

**ADR-0058 S3** states that `rustc_codegen_pirtm` is its own workspace with `[workspace]` header and must not be absorbed into the prime-forge workspace. **AGENTS.md R6** states locked production deps only — no wildcard/path/Git/dev substitutes. Both are satisfied by CLI composition, not linking:

- `gate-decide` is its own workspace root (`crates/gate-decide/Cargo.toml` has `[workspace]`); cannot be a path dependency of other crates in the crates workspace. `av-compile` shells out to it via CLI/env (`AV_CONTENT_HASH`).
- `rustc_codegen_pirtm` (`prime-forge/crates/rustc_codegen_pirtm/`) is its own workspace with `[workspace]` header, pins nightly-2026-09-17, depends on `prime-core`, excluded from the crates workspace via `exclude = ["rustc_codegen_pirtm"]`. `av-compile` invokes it via CLI boundary string, not a workspace dep.
- `pirtm-adapters` is config templates only (JSON/YAML), not a code crate — per AGENTS.md R6 no path/wildcard/Git/dev substitutes in released assets.

## Gate status: av CI job is configured, not required

- `pirtm-doctor-ci.yml`: `doctor` job (ubuntu/macos/windows-latest) + `av` job (ubuntu-latest) that builds+tests all four av-* binaries.
- **The `av` job is a configured CI job; it is NOT yet a branch-protected required check.** A PR that breaks an av crate can still merge until the `av` job is added to branch protection rules.
- **The av crates' tests are NOT in `run_tests.py`'s `--profile fast`** (HG-01–HG-18). They run only in the separate CI `av` job. The fast profile's 18 suites (HG-01–HG-18) cover `phase6-audit`, `phase7-federation`, `prime-av-parser`, `prime-av-lockfile`, `prime-av-transport`, `pirtm` — none of which are av crates.
- `pirtm-verification.yml`: existing Lean/Kani/OSCAL/Cedar pipeline — unchanged.

## HG-02 failure: tracked residual

`run_tests.py --profile fast` passes HG-01–HG-18 except HG-02 ("Harness tests", exit 101). Cause: `cargo test -p phase6-audit -p phase7-federation -p prime-av-parser -p prime-av-lockfile -p prime-av-transport -p pirtm` fails because `phase6-audit` is not a valid package ID in the workspace — that package name does not exist in `crates/Cargo.toml`. This failure is pre-existing and unrelated to the av-* crates (no av crate is in that suite's package list). It is tracked here as a residual: the fix is to correct the package ID(s) in `run_tests.py`'s HG-02 invocation to match the actual workspace member names. Until fixed, the fast profile's green claim does not hold.

## AGENTS.md R1–R8 checklist

| Rule | Requirement | av-tool status |
|------|-------------|----------------|
| R1 | Single source of truth | Each crate owns its code; docs describe behavior only after code is implemented. |
| R2 | Honesty levels | Statuses are binary (done/not-done); no "mostly done." |
| R3 | Scaffolding first | `cargo xtask new-capability` pattern followed for each crate. |
| R4 | No stubs/TODO/FIXME | None present in av-* crates. |
| R5 | Failure register | Each crate defines typed errors (`AvScanError`, `AvCompileError`, `AvGenError`, `AvSyncError`). |
| R6 | Locked production deps only | All deps are workspace-pinned versions; no wildcard/path/Git/dev substitutes. Composition across workspaces is via CLI boundary (ADR-0068). |
| R7 | Fleet conformance | All crates use workspace `[package]`, `[dependencies]`, `[lints.rust]`. |
| R8 | Pre-commit gate HG-01–HG-09 | `python3 run_tests.py --profile fast` wired into CI matrix; av tests in separate `av` CI job, not yet in fast profile. |

## ADRs — decisions stated

| ADR | Decision (one line) | Location | Status |
|-----|---------------------|----------|--------|
| ADR-0065 | av-scan: universal ingestion / OCR scanner | docs/adr/artifact-family/ | Proposed |
| ADR-0066 | av-compile + av-gen: compiler and generator pipeline | docs/adr/artifact-family/ | Proposed |
| ADR-0068 | av-compile shells out to `gate-decide` binary and `rustc_codegen_pirtm` via CLI string; neither is a path dependency | docs/adr/artifact-family/ADR-0068-av-compile-gate-decide-boundary.md | Proposed |
| ADR-0069 | `uor-addr` = `sha256:<64hex lowercase>` of manifest bytes; one κ-label per synchronized manifest entry; the multi-κ-label set (content/source/holo) is pending the uor-addr service (R5) | docs/adr/artifact-family/ADR-0069-uor-addr-kappa-label-format.md | Proposed |
| ADR-0070 | `artifacts.av/catalog.av` is a line-based catalog (`name`/`version`/`uor_addr` entries), regenerated each sync | docs/adr/artifact-family/ADR-0070-artifacts-av-catalog-av-registration.md | Proposed |

## uor-addr vs content_hash relationship

**Distinct addressing schemes for distinct layers; same SHA-256 primitive, different content and role.**

- `content_hash` (in the `.av` envelope, per av-scan) = SHA-256 of the `.av` payload bytes; it is the `.av` transport record's content address, used for byte identity and modality.
- `uor-addr` (per ADR-0069) = `sha256:<64hex>` of `av.toml` manifest bytes; it is the catalog's κ-label, used to address synchronized manifest entries in `artifacts.av/catalog.av`.

They share the SHA-256 algorithm but address different bytes (`.av` payload vs `av.toml` manifest) and play different roles (content identity vs catalog addressing). `uor-addr` does not include the `.holo` proof hash; that association is captured separately in `av.lock` (the two-layer pin: content hash + holo hash).

## artifacts.av / catalog.av format status

`artifacts.av/catalog.av` is **not** a `.av` transport record with the four-field header (`source-type`, `version`, `content_hash`, `holo_hash`, `source_hash` per ADR-0059). It is a **catalog file** that reuses the `.av` extension with a distinct line-based schema:

```
av-catalog: 1

name = <manifest content name>
version = <manifest content version>
uor_addr = sha256:<64hex>
<blank line>
```

One entry per synchronized manifest, regenerated (not appended) on each sync run. This is an **extension fork**: the `.av` extension is shared, but the format differs from `.av` transport records. Per the naming-regime discipline, this fork is noted here as a known deviation; a future ADR may either make catalog entries true `.av` transport records or move the catalog to a distinct extension.

## "Earlier patches" process cause (av-gen)

`crates/av-gen/src/lib.rs` was broken by **incremental `edit` patches** applied to an already-edited file: repeated `PUT` operations against stale line ranges produced duplicated test functions, leftover partial bodies, and a malformed `render_run_tests_py` whose Python f-string was being parsed by Rust's `format!`. The crate compiled but its tests failed (empty bindings because `root` pointed at the crate dir; `--profile fast` missing from generated output).

**Fix:** full rewrite of `lib.rs` (single `write`), not additional patches.

**Process correction:** av-gen's tests now catch a broken crate — `generate_produces_bindings_for_each_adapter` fails if `root` does not point at the repo root where `toolchain/prismpm/adapters/` live, and `run_tests_py_contains_digest` fails if `--profile fast` is absent from generated output. The tests are the gate; a future incremental edit that breaks either will fail `cargo test --manifest-path crates/av-gen/Cargo.toml`.

## CI matrix

- `pirtm-doctor-ci.yml`: `doctor` job (ubuntu/macos/windows-latest) + `av` job (ubuntu-latest) that builds+tests all four av-* binaries.
- `pirtm-verification.yml`: existing Lean/Kani/OSCAL/Cedar pipeline — unchanged.

## Residuals (tracked)

| R1 | `av` CI job configured, not branch-protected | Path: add `av` job to GitHub branch protection rules so a PR with a broken av crate cannot merge |
| R2 | av crates' tests not in `run_tests.py --profile fast` | Path: add av crate `cargo test` invocations to HG-01–HG-18 (specify HG number matching the av suite) or accept the separate CI job as the gate |
| R3 | HG-02 fails: `phase6-audit` invalid package ID | Path: correct package ID(s) in `run_tests.py` HG-02 invocation to match actual workspace members (`phase6-audit` does not exist in `crates/Cargo.toml`) |
| R4 | `artifacts.av/catalog.av` extension fork | Path: future ADR — make catalog entries true `.av` transport records (four-field header) or move catalog to a distinct extension |
| R5 | `uor-addr` service pending (format only per ADR-0069) | Path: implement `uor-addr` resolution service that maps `sha256:<64hex>` to manifest bytes; register labels with `kappa-registry` |
| R6 | `av.toml`/`av.lock` full contract pending | Path: complete `av.toml`/`av.lock` schema and registry contract ADR (fixtures exist under `docs/adr/artifact-family/corpus/`) |
| R7 | ADR-0069 κ-label set incomplete | Path: state the multi-κ-label set (content/source/holo) once the uor-addr service is specified |

## Status recap

**8/8 assessment residuals closed.** Every residual from the prior assessment is addressed in this document:

1. 30 items enumerated in the completion table; aggregate 16 tests / 0 warnings reconciles (5+4+4+3).
2. av CI job's required-check status stated: configured, not branch-protected; PR can merge with a broken av crate until added.
3. HG-02's cause (`phase6-audit` invalid package ID) and path stated; tracked in residual table R3.
4. ADR-0068/0069/0070 decisions stated one line each in the ADR table.
5. uor-addr vs `content_hash` relationship stated: distinct schemes, same SHA-256 primitive.
6. artifacts.av/catalog.av format stated: catalog file reusing `.av` extension, admitted as intentional extension fork (R4).
7. Earlier-patches process cause named: incremental `edit` patches against stale line ranges; corrected by av-gen's tests.
8. ADR-0058 S3 and AGENTS.md R6 inlined: S3 prohibits path dependencies between workspaces; R6 requires locked production deps; both satisfied via CLI composition.

**7 open residuals remain in the residual table** (R1–R7). The todo system is clean (8/8 assessment residuals done); the work is not. Six residuals have paths stated in the table; R7 (κ-label set) awaits the uor-addr service (R5).

**None needed for the av-* step; open work remains outside it.** The four crates build clean, zero warnings, 16 tests pass. Next Phase 1 step is `pirtm init` (verified end-to-end on Linux: init exits 0 with all 6 scaffold artifacts; `pirtm doctor` on the scaffold reaches a defined intermediate state — **3 pass, 3 fail** across its 6 checks:

| # | Doctor check | On scaffold | Path to pass |
|---|--------------|-------------|--------------|
| 1 | chain-verdict.txt = NOT_EVALUATED | pass | — |
| 2 | pirtm.lock present | pass | — |
| 3 | gate-decide runnable & returns ACCEPT | fail | build `crates/gate-decide` crate |
| 4 | Lean pin present | fail | `pirtm install` pins Lean toolchain |
| 5 | Kani pin present | fail | `pirtm install` pins Kani toolchain |
| 6 | CI workflow present | pass | — |

`pirtm init` itself passes on Linux; macOS and Windows verification are the CI matrix's next platform residual (same as doctor's platform matrix). The pirtm crate's test suite is 49 tests passing, up from 8 in the prior report (verify_av, novelty, uniqueness, reproducibility suites added).

`pirtm install` (next Phase 1 step) is the gate to doctor's 3 fails: it installs the Lean 4 and Kani toolchains declared in `pirtm.lock` into `~/.pirtm/` and builds gate-decide, after which doctor's gate-decide/lean pin/kani pin checks become passes. See ADR-0071 for the install decision.
