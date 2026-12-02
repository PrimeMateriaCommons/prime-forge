# Production-Grade PIRTM Artifact Family — Phased Development Plan

**Status:** Plan only. Not execution evidence, not a governance approval, not a Qortara check result, not a crossing record.
**Date:** 2026-11-30
**Format:** Keep a Changelog structure; milestone-tracked with binary completion criteria.
**Cross-references:** ADR-NNNN Rev 2 (template-as-cone-carrier); `TEMPLATE-PLAN.md` T1–T7; the rustc harness plan (Kani/Criterion/Docs gates); the PIRTM artifact-family specification (`.pirtm` / `pirtm.toml` / `pirtm.lock` → `.holo`/`.pholo`).
**Current-chain reporting state:** `NOT_EVALUATED` (unchanged by this plan).

> **Plan discipline:** Every phase's completion criteria are binary — pass or fail, no "mostly done." Every phase names what it does *not* establish. Every residual is declared. The plan adopts the same discipline the chain has maintained through every prior turn: **a specification is a claim, and a test is the evidence.**

---

## Architectural premises

Before phases begin, the plan adopts these premises (from the artifact-family specification and the chain's precedents):

1. **The Cargo triple.** `.pirtm` + `pirtm.toml` + `pirtm.lock` mirrors `src/` + `Cargo.toml` + `Cargo.lock`. The manifest is human-authored; the lockfile is generated; the artifact is compiled.
2. **The cone-carrier architecture.** The admitted cone is declared in `pirtm.toml` (`[cone].admitted`); the resolved cone root hash is pinned in `pirtm.lock`. A manifest cone edit is a protected operation; a lockfile that disagrees with the manifest is `Malformed`.
3. **The receipt framing.** `.holo` is both the packaged runtime and the receipt: it contains the compiled runtime, the proof transcript, and the attestation. `.pholo` is reserved for the case where the PIRTM content requires a container structure a standard `.holo` reader cannot parse.
4. **Reproducible builds.** Identical inputs (source + manifest + lockfile + toolchain pin) produce byte-identical artifacts. This is the lockfile's reason for existing.
5. **Fail-closed defaults.** Missing cone declaration → refuse to build. Missing lockfile → refuse to build (except `pirtm lock` mode). Malformed input → `Malformed` verdict, not best-effort parse.
6. **The two-audit split.** The tool's exit code ("build succeeded") is separate from the verifier's verdict ("lockfile valid, artifact reproducible, cone within admitted"). Both must be reported.
7. **Auditor independence.** The tool that generates the artifact must not be modifiable by the parties that verify it. LexLean and PrismPM remain external auditors; they read `pirtm.lock` and the artifact, but they do not modify the tool.

---

## Milestone Traceability Matrix

| Phase | Target Version | Scope | Governing ADR | Status |
|---|---|---|---|---|
| **P0** | `v0.1.0-p0` | Format specification: `.pirtm` grammar, `pirtm.toml` schema, `pirtm.lock` schema, `.holo`/`.pholo` container | ADR-TBD | Not started |
| **P1** | `v0.2.0-p1` | Schema validation: parsers, validators, fail-closed behavior | ADR-TBD | Not started |
| **P2** | `v0.3.0-p2` | Lockfile generation: deterministic, content-addressed, reproducible | ADR-TBD | Not started |
| **P3** | `v0.4.0-p3` | Build pipeline: source → artifact (the `cargo build` analogue) | ADR-TBD | Not started |
| **P4** | `v0.5.0-p4` | Artifact packaging: `.holo` reader, `.pholo` escalation, verification | ADR-TBD | Not started |
| **P5** | `v0.6.0-p5` | Test infrastructure: golden, property-based, fuzz, differential | ADR-TBD | Not started |
| **P6** | `v0.7.0-p6` | CI/CD integration: all gates required, docs-before-merge | ADR-TBD | Not started |
| **P7** | `v0.8.0-p7` | Release process: semver, migration, compatibility matrix | ADR-TBD | Not started |
| **P8** | `v1.0.0-p8` | Chain integration: PIRTM v2 consumption by template, LexLean, PrismPM | ADR-TBD | Not started |

---

## Phase 0 — Format Specification

**Goal:** Before any code, the formats must be specified. The grammar of `.pirtm`, the schemas of `pirtm.toml` and `pirtm.lock`, and the container format of `.holo`/`.pholo` are normative documents that all subsequent phases implement against.

**Deliverables:**
- **`.pirtm` grammar specification.** Controlled natural language (CNL) grammar, or structured syntax — the decision determines what class 𝒞 looks like for `.pirtm` (see the template's cone-carrier work). Includes: comments, declarations, axiom markers, imports, composition.
- **`pirtm.toml` schema.** JSON Schema or TOML schema for the manifest: `[project]`, `[cone]`, `[governance]`, `[build]`, `[dependencies]`. Required vs. optional fields. Fail-closed behavior for each missing field.
- **`pirtm.lock` schema.** Generated, not authored. `[lock]`, `[project]`, `[toolchain]`, `[[dependencies]]`, `[attestation]` with `artifact_blake3` and `artifact_type`.
- **`.holo` container compatibility specification.** What PIRTM-specific sections a `.holo` may add; how a standard `.holo` reader is expected to handle unknown sections. If the answer is "the reader errors on unknown sections," `.pholo` is forced and its format is specified separately.
- **Version and compatibility policy.** `edition = "pirtm/1"`, `"pirtm/2"`, etc. What a major vs. minor version means. Backward compatibility matrix for `.pirtm` sources, `pirtm.toml` manifests, and `pirtm.lock` lockfiles.

**Completion criteria (binary):**
- **P0.1** — `.pirtm` grammar specification exists as a normative document, with a grammar (EBNF or equivalent) and examples for every syntactic form.
- **P0.2** — `pirtm.toml` schema exists, validates against a reference example, and fails on a missing required field (tested).
- **P0.3** — `pirtm.lock` schema exists, validates against a reference example, and fails on a missing or malformed required field (tested).
- **P0.4** — `.holo`/`.pholo` container decision is recorded: either "PIRTM sections are additive and `.holo` is the default" or "PIRTM requires `.pholo`" with the format specified.
- **P0.5** — Versioning policy is recorded, with a compatibility matrix listing what a version bump permits.
- **P0.6** — Every schema has a corresponding JSON Schema or TOML Schema artifact checked into the repository.

**What Phase 0 does not establish:**
- That the `.pirtm` grammar is implementable (that is P3's parsing work).
- That `pirtm.toml` schemas are complete (that is P5's fuzzing work).
- That the `.holo` reader tolerates PIRTM sections (that is P4's reader work).
- That the version policy is adopted by any tool (that is P3+ implementation).

**Failure mode if Phase 0 is skipped:** Phase 1+ builds against undefined formats; every subsequent phase's changes are format changes; there is no basis for compatibility claims.

---

## Phase 1 — Schema Validation

**Goal:** Every input to the PIRTM toolchain is validated against its schema **before** processing. Malformed input is `Malformed`, not best-effort parse. Missing required fields are `Absent`, not defaulted.

**Deliverables:**
- **`.pirtm` parser.** Emits the AST defined by P0.1. Fail-closed on syntax errors. No partial parses.
- **`pirtm.toml` validator.** Validates against P0.2's schema. Each field's missing-or-malformed behavior is tested.
- **`pirtm.lock` validator.** Validates against P0.3's schema. A lockfile that disagrees with the manifest is `Malformed`.
- **Cone declaration extraction.** Reads `[cone].admitted` from `pirtm.toml`, canonicalizes to the sorted κ-labeled axiom hash set, computes the root hash. Fail-closed if the cone is absent or malformed.
- **Refusal records.** Typed refusal IDs for each validation failure: `P0-REFUSAL-MALFORMED-TOML`, `P0-REFUSAL-MISSING-CONE`, `P0-REFUSAL-LOCK-MANIFEST-MISMATCH`, etc.

**Completion criteria (binary):**
- **P1.1** — A valid `.pirtm` file parses to a well-formed AST; an invalid file produces a typed refusal with the error location.
- **P1.2** — A valid `pirtm.toml` validates; each of: missing `[project]`, missing `[cone]`, invalid `[cone].composition`, malformed TOML syntax produces a distinct typed refusal (tested for each).
- **P1.3** — A valid `pirtm.lock` validates; a lockfile whose `[project].manifest_hash` does not match the current `pirtm.toml` produces `Malformed` (tested).
- **P1.4** — Cone root hash computation is deterministic: a manifest with the same admitted set in different order produces the same root hash (permutation-invariance test, same as the template's P11 test).
- **P1.5** — Every refusal record carries a `reason_class` field (`malformed`, `absent`, `semantic_violation`, `parser_limitation`) so that a user's remediation is unambiguous.
- **P1.6** — The validators are property-tested against a fuzzing corpus (minimum 1,000 generated inputs, 0 panics, 0 untyped errors).

**What Phase 1 does not establish:**
- That the parsers are correct for all `.pirtm` sources (that is P5's fuzzing + P3's integration).
- That the cone root hash computation agrees with the kernel's actual cone (that is P3's build pipeline; the computation here is the *declared* cone, not the *actual* cone).
- That the validators are fast enough for production (that is P6's benchmarks).

**Failure mode if Phase 1 is skipped:** Every subsequent phase encounters malformed inputs at unpredictable points; error diagnostics are untyped; fuzzing finds crashes late.

---

## Phase 2 — Lockfile Generation

**Goal:** `pirtm lock` generates `pirtm.lock` deterministically. Identical inputs produce byte-identical lockfiles. The lockfile is content-addressed, toolchain-pinned, and reproducible.

**Deliverables:**
- **`pirtm lock` command.** Reads `pirtm.toml`, resolves dependencies (named, with content-addressed hashes), computes the cone root hash, pins the toolchain, and writes `pirtm.lock`.
- **Deterministic serialization.** The lockfile's byte representation is canonical: sorted dependencies, sorted cone entries, stable key ordering. Two runs on identical inputs produce identical bytes.
- **Toolchain pinning.** The lockfile records the Lean version, PIRTM version, and (if applicable) the `.pirtm` edition. A toolchain change is a lockfile change.
- **Dependency resolution.** Named dependencies are resolved to content-addressed hashes. Resolution is deterministic (same input, same output); no network calls during `pirtm lock` after the initial fetch.
- **Lockfile drift detection.** `pirtm lock --check` verifies that the lockfile matches the manifest; exits 0 on match, non-zero on drift.

**Completion criteria (binary):**
- **P2.1** — `pirtm lock` on a reference project produces a `pirtm.lock` that validates against P0.3's schema.
- **P2.2** — Running `pirtm lock` twice on identical inputs produces byte-identical lockfiles (canonical serialization test).
- **P2.3** — Permuting the `[dependencies]` in `pirtm.toml` produces the same lockfile (order-independence test).
- **P2.4** — Changing `[cone].admitted` changes `cone_root_hash` in the lockfile; changing nothing else does not (cone-stability test).
- **P2.5** — `pirtm lock --check` exits 0 when the lockfile matches, non-zero with a typed refusal when it does not.
- **P2.6** — Dependency resolution is offline after the initial fetch (no network calls during lockfile generation, verified by test).
- **P2.7** — The lockfile pins the toolchain, and a toolchain change requires a lockfile regeneration (tested by changing the pin and confirming `pirtm lock --check` fails).

**What Phase 2 does not establish:**
- That the lockfile's `artifact_blake3` matches a real built artifact (that is P3's build; the lockfile at this phase has no artifact pin yet).
- That dependency resolution handles all real-world dependency graphs (that is P5's property tests).
- That the lockfile is cross-platform reproducible (that is P6's cross-host test).

**Failure mode if Phase 2 is skipped:** The lockfile is hand-edited; non-determinism makes "reproducible build" a claim rather than a test; toolchain drift is invisible.

---

## Phase 3 — Build Pipeline

**Goal:** `pirtm build` reads `pirtm.toml` and `pirtm.lock`, compiles `.pirtm` sources, and emits the artifact. This is the `cargo build` analogue. The build is fail-closed: a cone violation, a lockfile drift, or a compilation failure all prevent artifact emission.

**Deliverables:**
- **`pirtm build` command.** Reads manifest and lockfile; validates both (P1); verifies the lockfile matches the manifest (P2); compiles `.pirtm` to the runtime; runs the chain's verification (LexLean → Lean → Kani); emits the artifact.
- **Build script.** The `.pirtm` source's lowering to Lean and Rust (the analogue of `build.rs`), if a build script is part of the design.
- **Artifact emission.** The compiled runtime is packaged into a `.holo` (or `.pholo`) with the proof transcript and the attestation (P4's format).
- **Artifact pinning.** The lockfile's `[attestation]` section is populated with `body_digest`, `artifact_blake3`, and `artifact_type`.
- **Cone verification at build.** The built artifact's actual cone (from `#print axioms` on the elaborated Lean) is compared against the manifest's declared cone. A violation is a typed refusal (`P3-REFUSAL-CONE-VIOLATION`), and no artifact is emitted.
- **Build reproducibility.** Identical inputs (source + manifest + lockfile + toolchain) produce byte-identical artifacts.

**Completion criteria (binary):**
- **P3.1** — `pirtm build` on a reference project emits an artifact that validates against P4's packaging spec.
- **P3.2** — Running `pirtm build` twice on identical inputs produces byte-identical artifacts (build reproducibility test).
- **P3.3** — A `.pirtm` source that uses an axiom outside the admitted cone is refused with `P3-REFUSAL-CONE-VIOLATION`, and no artifact is emitted (negative control).
- **P3.4** — A `pirtm.toml` whose lockfile is stale (manifest changed since lock) is refused with `P3-REFUSAL-STALE-LOCK`.
- **P3.5** — The artifact's `body_digest` and `artifact_blake3` in the lockfile match the emitted artifact (lockfile-after-build verification).
- **P3.6** — A build that fails mid-compilation leaves no partial artifact in the output directory (atomicity test — the template's P5 analogue).
- **P3.7** — The build is offline after the initial dependency fetch (no network calls during build, verified by test).

**What Phase 3 does not establish:**
- That the `.pirtm` compiler is correct for all syntactically valid `.pirtm` sources (that is P5's differential test).
- That the artifact's runtime behaves as the `.pirtm` source claims (that is the chain's verification, established by LexLean/PrismPM, not by this phase).
- That the artifact is production-safe (that is P6's benchmarks and P7's release process).

**Failure mode if Phase 3 is skipped:** There is no build; the lockfile's artifact pin is a claim about an artifact that has never been built; the whole "receipt" framing is aspirational.

---

## Phase 4 — Artifact Packaging and Verification

**Goal:** The `.holo` (or `.pholo`) is a well-formed package that a verifier can read, validate, and confirm. The verifier's verdict is separate from the build's exit code (the two-audit split).

**Deliverables:**
- **`.holo` reader.** Reads a standard `.holo` and exposes its sections (runtime, transcript, attestation, PIRTM-specific sections). Unknown sections are ignored (if P0.4 chose the additive reading) or the reader is `.pholo`-specific.
- **`.pholo` reader.** If P0.4 chose the distinct-container reading, a `.pholo` reader that handles the PIRTM-specific format.
- **`pirtm verify` command.** Reads an artifact, verifies: `body_digest` matches the lockfile, `artifact_blake3` matches the lockfile, the PIRTM sections are well-formed, the attestation is valid. Emits a verdict separate from `pirtm build`'s exit code.
- **Two-audit report.** `pirtm verify` reports: `artifact_readable`, `body_digest_match`, `artifact_blake3_match`, `cone_matches_admitted`, `attestation_valid`, and an overall verdict (`verified` | `partial` | `failed`).
- **Verifier determinism.** `pirtm verify` produces byte-identical output for identical inputs (canonical reporting).

**Completion criteria (binary):**
- **P4.1** — A standard `.holo` produced by the chain (e.g., Phase 7's `f51a12e...` artifact) is readable by the reader; the reader correctly identifies its sections.
- **P4.2** — A `.holo` with PIRTM-specific sections is readable; the reader correctly identifies both the standard and PIRTM sections (or produces `P4-REFUSAL-UNKNOWN-SECTION` if P0.4 chose the non-additive reading, forcing `.pholo`).
- **P4.3** — `pirtm verify` on a valid artifact and matching lockfile returns `verified` with all sub-verdicts true.
- **P4.4** — `pirtm verify` on an artifact whose `artifact_blake3` differs from the lockfile returns `failed` with `P4-FAILURE-ARTIFACT-MISMATCH` and the two hashes.
- **P4.5** — `pirtm verify` is deterministic: two runs on identical inputs produce byte-identical output (canonical report test).
- **P4.6** — A `.pholo` artifact (if P0.4 chose the distinct-container reading) is readable by the `.pholo` reader, and the verifier's output distinguishes `artifact_type: holo` from `artifact_type: pholo` (test for each).

**What Phase 4 does not establish:**
- That the artifact's runtime is correct (that is the chain's verification, not the packaging).
- That the artifact is safe to execute (that is the consumer's responsibility; the receipt says what was built, not what it does).
- That the `.holo` format is stable across tool versions (that is P7's compatibility policy).

**Failure mode if Phase 4 is skipped:** The artifact is emitted but cannot be verified; the lockfile's pins are unverifiable; the receipt framing is unestablished.

---

## Phase 5 — Test Infrastructure

**Goal:** The toolchain's correctness is established by tests, not by claims. Golden files for every format, property tests for every parser, fuzzing for every input, differential tests for the build pipeline.

**Deliverables:**
- **Golden file tests.** For each format (`.pirtm` grammar, `pirtm.toml` schema, `pirtm.lock` schema, `.holo`/`.pholo` packaging): a set of canonical inputs and their expected outputs, checked into the repository, run on every commit.
- **Property-based tests.** For parsers: "for any valid input, parse succeeds and round-trips." For validators: "for any valid input, validation passes; for any input with one field corrupted, validation fails with a typed error."
- **Fuzzing.** `cargo-fuzz` or equivalent against `.pirtm`, `pirtm.toml`, `pirtm.lock`, and `.holo` inputs. Continuous fuzzing in CI (minimum run time per PR).
- **Differential tests.** Two builds of the same source produce byte-identical artifacts (build reproducibility at scale). The artifact's actual cone matches the manifest's declared cone (differential between the model's computation and `#print axioms`).
- **Benchmark suite.** Criterion benchmarks for: parse time (`.pirtm`, `pirtm.toml`, `pirtm.lock`), build time (end-to-end, per module), verify time.
- **Cross-platform test matrix.** Linux, macOS, Windows (or the project's supported platforms) build the same source and produce byte-identical artifacts (modulo host metadata in the lockfile, which is declared).
- **Test report generation.** Human-readable test report (markdown) and machine-readable (JSON), checked into the repository and diffed on each run.

**Completion criteria (binary):**
- **P5.1** — Golden files exist for all four formats; each is checked in with its expected output; the test suite passes on the reference implementation.
- **P5.2** — Property tests pass for all parsers; minimum 100 generated cases per parser, zero failures.
- **P5.3** — Fuzzing runs for at least 10 minutes per PR without crashes; the corpus is checked in and grows with each CI run.
- **P5.4** — Differential tests: two builds of the same source produce byte-identical artifacts on the same host (reproducibility at scale).
- **P5.5** — Differential tests: the artifact's actual cone (from `#print axioms`) matches the manifest's declared cone for all golden test cases.
- **P5.6** — Benchmarks exist for parse, build, and verify; the baseline is recorded.
- **P5.7** — Cross-platform matrix: at least two supported platforms produce byte-identical artifacts (excluding the declared host-dependent fields).
- **P5.8** — Test report is generated in markdown and JSON; both are checked into the repository.

**What Phase 5 does not establish:**
- That the tests cover all real-world inputs (that is an unachievable claim; the coverage argument is named as a residual).
- That the benchmarks are meaningful without cross-runner controls (that is P6's CI integration).
- That the toolchain is correct for adversarial inputs (that is a threat model, not this phase's scope).

**Failure mode if Phase 5 is skipped:** "It works" is claimed, not tested; regressions are discovered by users, not by CI; the differential tests that would catch subtle cone-computation bugs do not exist.

---

## Phase 6 — CI/CD Integration

**Goal:** Every phase's completion criteria are enforced as required CI checks. A PR that fails any check cannot merge. Docs are updated before merge, not after.

**Deliverables:**
- **Required CI jobs:**
  - `cargo check` + `cargo clippy` (fast, required).
  - `cargo test` (unit + integration).
  - `cargo kani --workspace` (per the rustc harness plan's Kani integration).
  - `cargo bench` (focused subset, with 95% CI lower bound gating per the rustc harness plan).
  - Golden file tests.
  - Property tests.
  - Fuzzing (minimum 10 minutes).
  - Cross-platform builds.
  - `pirtm lock --check` (lockfile parity).
  - `pirtm verify` on the emitted artifact.
- **Documentation gate.** Doc drift check: schemas, README, and reference examples are regenerated and diffed; a non-empty diff fails the job (the docs-as-code pattern). Code samples in docs are executed.
- **PR comment report.** One sticky comment per PR with a four-section summary (verification, performance, agreement, documentation) — the rustc harness plan's pattern.
- **Branch protection.** All required checks are branch protection rules; a PR with any red check cannot merge.

**Completion criteria (binary):**
- **P6.1** — All required checks are branch protection rules.
- **P6.2** — A PR with a failing test cannot merge (verified by a deliberate-failure branch).
- **P6.3** — A PR that changes a schema without regenerating the docs fails the doc gate (verified by a deliberate-drift branch).
- **P6.4** — A PR that changes the manifest without regenerating the lockfile fails `pirtm lock --check`.
- **P6.5** — The PR comment is updated on each push (sticky comment, not a new comment per push).
- **P6.6** — CI runs in a time budget (declared) and the budget is honored (measured).

**What Phase 6 does not establish:**
- That the CI infrastructure is available in all environments (it is a documented requirement).
- That the tests catch all regressions (they catch what they cover; the coverage argument is a residual).
- That the branch protection rules cannot be bypassed by administrators (a governance question, not a CI question).

**Failure mode if Phase 6 is skipped:** Tests exist but do not gate; the docs drift; the toolchain's discipline is a convention, not a property.

---

## Phase 7 — Release Process

**Goal:** Releases are versioned, changelogged, and backwards-compatible. A version bump has a defined meaning. Migration tooling exists for breaking changes.

**Deliverables:**
- **Semantic versioning.** `MAJOR.MINOR.PATCH` with a compatibility policy: what a major bump permits (breaking schema change), what a minor bump permits (additive schema change), what a patch permits (bug fix, no schema change).
- **Changelog discipline.** Keep a Changelog format; every release has an entry; every entry links to the PR(s) that produced it.
- **Migration tooling.** For each major version bump, a `pirtm migrate` command that upgrades a `pirtm.toml` or `pirtm.lock` from the old edition to the new. Migration is tested against a corpus of old-edition inputs.
- **Compatibility matrix.** A table of: `pirtm.toml` edition × `pirtm.lock` edition × tool version → supported/unsupported. Published with each release.
- **Deprecation policy.** How long an old edition is supported after a new one is released. Named, not implied.
- **Release artifact.** Each release ships with: the tool binary, the schemas, the reference examples, the changelog, the compatibility matrix.

**Completion criteria (binary):**
- **P7.1** — Semantic versioning policy exists and is enforced in the release process (a major bump without a breaking change fails CI; a minor bump with a breaking change fails CI).
- **P7.2** — The changelog is kept current; each release's entry is complete (added / changed / deprecated / removed / fixed / security).
- **P7.3** — Migration tooling exists for at least one major version bump; tested against a corpus of old-edition inputs.
- **P7.4** — The compatibility matrix is published with each release.
- **P7.5** — The deprecation policy is published (how many releases an old edition is supported).
- **P7.6** — A release can be reproduced from its changelog entry and the tagged commit (release reproducibility).

**What Phase 7 does not establish:**
- That the release is secure (that is the threat model's scope).
- That consumers will migrate (that is adoption, not release).
- That the release process is followed by all maintainers (that is a governance question).

**Failure mode if Phase 7 is skipped:** Versions are arbitrary; breaking changes are undocumented; users cannot tell what a version bump means.

---

## Phase 8 — Chain Integration

**Goal:** PIRTM v2's artifact family is consumed by the rest of the chain: the template can emit `.pirtm` / `pirtm.toml` / `pirtm.lock` projects; LexLean and PrismPM can read `pirtm.lock` for verification evidence; the chain's Phase 7 package format accepts PIRTM artifacts as evidence.

**Deliverables:**
- **Template extension.** The template's cone-carrier architecture (README cone declaration, P9 structural removal, P11 format spec) is extended to `.pirtm` sources. The template can activate a `.pirtm` project with the same two-step minimal activation (README + folder content).
- **LexLean/PrismPM integration.** `pirtm.lock`'s `artifact_blake3` and `artifact_type` are readable by LexLean's and PrismPM's verification records (as evidence, not as verdicts).
- **Chain Phase 7 evidence.** A PIRTM artifact can be supplied as an evidence item in a Phase 7 package, subject to the same `body_digest` and `scan_status` rules as `.lex.tex` artifacts.
- **Documentation.** The chain's README and ADR series reference the PIRTM artifact family; the PIRTM artifact family's docs reference the chain.
- **Four-party structure preserved.** The PIRTM tool is PRIME-side; LexLean and PrismPM remain external auditors; Qortara governance applies to protected operations (manifest cone edits, lockfile regeneration).

**Completion criteria (binary):**
- **P8.1** — The template can activate a `.pirtm` project with the two-step minimal activation (README + folder content); tested on a reference project.
- **P8.2** — LexLean's and PrismPM's verification records can reference a PIRTM artifact's `pirtm.lock` pin (tested by reading a real lockfile).
- **P8.3** — A PIRTM artifact can be an evidence item in a Phase 7 package; the package's verdict is consistent with the artifact's `scan_status`.
- **P8.4** — The chain's docs and the PIRTM docs cross-reference each other.
- **P8.5** — The four-party structure is preserved: the PIRTM tool is not modifiable by Qortara, LexLean, or PrismPM; the auditor-independence test (the P5-analogue for the PIRTM tree) passes.

**What Phase 8 does not establish:**
- That the chain's verdict changes (it does not; the current-chain verdict remains `NOT_EVALUATED` until a versioned, content-addressed Phase 7 package is supplied and evaluated).
- That the PIRTM artifact's cone is established (that is P3's build and the chain's verification, not this phase's integration).
- That the four-party governance is established (that is G1, which remains `NOT_ESTABLISHED`).

**Failure mode if Phase 8 is skipped:** The PIRTM artifact family exists but is isolated; the chain's evidence surface does not include it; the "receipt" framing is local, not chain-wide.

---

## Cross-phase invariants

1. **The plan is a specification; the tests are the evidence.** Every phase's completion criteria are tests, not descriptions. "Completed" means "the tests pass and the report is checked in."
2. **Every phase declares its residual.** The residual is what the phase does not establish and what makes the next phase's scope larger than a phase would suggest.
3. **The chain's verdict is unchanged.** PIRTM v2's artifact family is a layer of PRIME; it does not advance the chain's `NOT_EVALUATED` verdict. The chain's verdict changes when a Phase 7 package is supplied and evaluated, not when PIRTM's tooling is completed.
4. **The four-party structure is preserved.** PIRTM's tool is PRIME-side; LexLean and PrismPM are external auditors; Qortara's governance applies to protected operations.
5. **The tool is not the proof.** PIRTM's toolchain verifies that the artifact matches the manifest and the lockfile. It does not prove the artifact's runtime is correct; that is the chain's verification.
6. **The not-established list is preserved.** No crossing, no witnessed Phase 6, no governance authorization, no license legality claim, no receipt soundness claim, no consumer verifier correctness claim, no generation-level DDC, no revocation reach.
7. **No phase advances P2/P4/P6 of the template.** PIRTM's artifact family is a separate layer; its preconditions are its own (call them Q1–Q8, per phase), not the template's P1–P11. The coupling is in P8 (chain integration), not in the earlier phases.

---

## Preconditions table (PIRTM-specific)

| Precondition | Phase | Status |
|---|---|---|
| Q1 — `.pirtm` grammar specified | P0 | Not started |
| Q2 — `pirtm.toml` schema specified | P0 | Not started |
| Q3 — `pirtm.lock` schema specified | P0 | Not started |
| Q4 — `.holo`/`.pholo` container decision recorded | P0 | Not started |
| Q5 — Schema validation implemented and fuzzed | P1 | Not started |
| Q6 — Lockfile generation deterministic and offline | P2 | Not started |
| Q7 — Build pipeline emits artifacts reproducibly | P3 | Not started |
| Q8 — Artifact verification separated from build exit code | P4 | Not started |
| Q9 — Test infrastructure (golden, property, fuzz, differential) | P5 | Not started |
| Q10 — CI gates required and docs-before-merge enforced | P6 | Not started |
| Q11 — Release process with semver and migration | P7 | Not started |
| Q12 — Chain integration with four-party structure preserved | P8 | Not started |

---

## What this plan does not establish

- **That the PIRTM artifact family is complete.** Zero of the Q1–Q12 preconditions are satisfied. The plan specifies what each phase's completion means; it does not claim any phase is complete.
- **That the toolchain will be production-ready at v1.0.0-p8.** The plan's "v1.0.0-p8" is a milestone name, not a production-readiness claim; the preconditions are the readiness test.
- **That the chain's `NOT_EVALUATED` verdict changes.** It does not; PIRTM's artifact family is a layer of PRIME, and the chain's verdict is downstream of a Phase 7 package supply and evaluation.
- **That the four-party structure is preserved by the plan.** It is preserved by the plan's discipline (the P8 auditor-independence test), which is a test, not a plan claim.

No crossing. No witnessed Phase 6. No governance authorization. No license legality claim. No receipt soundness claim. No consumer verifier correctness claim. No generation-level DDC. No revocation reach.

> **Current-chain verdict: `NOT_EVALUATED`. This is not `Absent`, `Claimed`, `Witnessed`, or `Impassable`.**

---

**The single sentence that summarizes this plan:**

> *Nine phases (P0–P8) for the production-grade development of the PIRTM artifact family (`.pirtm` / `pirtm.toml` / `pirtm.lock` → `.holo`/`.pholo`), each with binary completion criteria, each declaring its residual, none claiming completion, and the chain's `NOT_EVALUATED` verdict preserved because completing PIRTM's toolchain is not evaluating a Phase 7 package.*
