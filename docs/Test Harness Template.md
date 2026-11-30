# Production-Grade Test Harness Plan — Rust/Kani, Benchmarks, Automated Reporting, Docs-Before-Merge

> **Decision record:** this plan is expanded into the `.tex` ADR series in
> [`docs/adr/test-harness/test-harness-adr-index.tex`](adr/test-harness/test-harness-adr-index.tex).
> The advisory-model boundary is recorded separately in
> [`docs/adr/advisory-model/advisory-model-adr-index.tex`](adr/advisory-model/advisory-model-adr-index.tex).
> All production records remain inside PRIME.
>
> **Implementation status:** M0–M2 are implemented inside PRIME. The local gate
> and planted-defect evidence is in
> [`docs/harness/SELF-TEST-RECORDS.md`](harness/SELF-TEST-RECORDS.md); the CI
> topology is in `.github/workflows/prime-harness.yml` and checked by
> `scripts/check_ci_topology.py`. The remote-free local runner and generated
> human-readable reports are described in
> [`docs/harness/LOCAL-CI-REPORTING.md`](harness/LOCAL-CI-REPORTING.md).
> M3 is *defined but not activated*: no real
> branch-protection rule has been enabled. M4 remains blocked on governance,
> a witnessed Phase 6 result, a versioned current-chain package, and
> generation-level DDC. `Current-chain verdict: NOT_EVALUATED`.

## Design premise

The harness has four independent verification surfaces, and they fail for different reasons:

| Surface | What it proves | Failure mode | Tool |
|---|---|---|---|
| **Kani proofs** | Functional correctness under bounded model checking | A harness that "passes" because it tests the wrong thing | `cargo kani` + `model-checking/kani-github-action` |
| **Criterion benchmarks** | Performance is within threshold | A gate that fires on runner noise, not real regressions | Criterion + 95% CI lower bound on median change |
| **Differential replay** | Rust and Prism agree on the verdict space | A replay that samples instead of exhausts | Generator + replay harness (existing Phase 6/7 pattern) |
| **Documentation** | Docs reflect the code that will merge | Docs that lag the code by one commit | Docs-as-code drift gate with generated-copy parity |

The plan orders them **verification → performance → agreement → documentation**, because each depends on the previous: benchmarks need a correct build, replay needs a sealed artifact, docs need the final behavior. **Documentation gates the merge, not the build.** That is the key inversion: a PR that compiles and passes benchmarks but does not update the docs does not merge.

---

## Phase 0 — Harness architecture (before CI)

**Goal:** put the harness where it can be tested locally, before it is wired into CI.

**Structure:**

```
crates/phase6-audit/src/proofs.rs          # Kani harnesses (existing pattern)
crates/phase6-audit/benches/               # Criterion benches
crates/phase7-federation/src/proofs.rs     # Kani harnesses
crates/phase7-federation/benches/          # Criterion benches
benches/scripts/check_regression.py        # Statistical gate (95% CI)
scripts/generate-docs.sh                   # Doc generation
scripts/check-doc-drift.sh                 # Drift gate
```

**Kani harness placement** follows the `zerocopy` pattern: proofs live in a `mod proofs` in the source file they exercise, gated behind `#[cfg(kani)]`, with `#[kani::proof]` on each harness, `kani::any()` for inputs, `kani::assume(...)` for preconditions, and `assert!(...)` for properties. The harness is a unit of the crate, not a separate test crate.

**Acceptance criteria:**
- **AC0.1** — Every public function with an `assert!` or `unwrap()` has a Kani harness proving no-panic.
- **AC0.2** — Every verdict constructor (the seven `VerdictKind`s in Phase 6, the seven in Phase 7) has a Kani harness proving the constructor produces the expected variant for its input class.
- **AC0.3** — Every benchmark has a `benches/<name>.rs` with a Criterion group and a named baseline.
- **AC0.4** — The regression gate script exits 0 (no regression), 1 (regression), or 2 (config error), and CI surfaces all three meaningfully.

**Gate:** `cargo kani --workspace` and `cargo bench --no-run` both pass locally.

---

## Phase 1 — Kani in CI

**Goal:** Kani proofs run on every PR that touches a crate with a proofs module.

**Procedure:**

1. **Install Kani with a pinned version.** `cargo install --locked kani-verifier && cargo kani setup`. Pin the version (e.g., `0.68.0`) so a Kani upgrade is a deliberate change, not a silent one.
2. **Run Kani with `--workspace` and the repository's selected feature flags.** The `zerocopy` guidance is explicit: inspect the current CI configuration rather than copying feature flags. The workflow file is the source of truth for which features Kani sees.
3. **Use `model-checking/kani-github-action`** rather than a hand-rolled job, unless the repository needs a custom runner. The action installs Kani and runs `cargo kani` with the configured arguments.
4. **Gate on Kani's exit code.** A failing harness is a failing PR. Kani's output includes the harness name and the failed property; the CI job should surface both.

**Acceptance criteria:**
- **AC1.1** — Kani runs on every PR touching `crates/**`.
- **AC1.2** — The Kani version is pinned in the workflow, and an upgrade requires a separate PR.
- **AC1.3** — The workflow uses the same feature flags as the local pre-push hook (no "CI-only" flags).
- **AC1.4** — A planted defect (e.g., an `assert!` that is false for some input) is caught by Kani, and the job fails with the harness name in the log.

**Failure:** Kani is installed but not run on PRs — the "commented-out Kani job" pattern from the search results. A commented-out gate is worse than no gate: it looks like coverage without being coverage.

---

## Phase 2 — Criterion benchmarks with statistical gating

**Goal:** benchmarks run on PRs and gate on regression, without false positives from runner noise.

**The threshold problem.** The `a2a-rust` project documents the core issue precisely: on GitHub-hosted runners, tight-CI regressions of ~25–30% can appear on benchmarks whose production-code path did not change, because runner heterogeneity (CPU frequencies, cache sizes, thermal budgets) swings the point estimate freely. Gating on the point estimate produces false positives on every PR.

**The fix is two-part:**

- **Gate on the 95% CI lower bound of the median change**, not the point estimate. A benchmark is flagged only when the CI lower bound exceeds the threshold — i.e., we are 95% confident the regression is at least `threshold` slower.
- **Set the threshold to 50% on shared runners**, not the typical 10–20%, because the noise envelope is wider than the typical threshold. The `a2a-rust` project documents this explicitly to prevent it from being mistaken for carelessness.

**PR gating vs. full suite.** Do not run the full Criterion suite twice on every PR — the `a2a-rust` project runs only two of ~15 modules in the PR gate (the hot path and the serde hot loop), and runs the full suite on `main` and manual dispatch. The full suite's results feed a dashboard, not a PR gate.

**PR comment reporting.** The `hotpath-cloud` pattern is the reference: the benchmark job uploads a report, the service compares it to the base branch, and posts the result as a PR comment with a verdict. If the project does not want an external service, the same pattern can be implemented with `actions/github-script` and a checked-in baseline.

**Acceptance criteria:**
- **AC2.1** — The PR gate runs a focused subset (hot path + one other), not the full suite.
- **AC2.2** — The gate uses the 95% CI lower bound on the median change, with a documented threshold (50% on shared runners, 10–20% on dedicated runners if available).
- **AC2.3** — The gate exits 0/1/2 and CI distinguishes all three.
- **AC2.4** — Every PR touching `benches/**`, `crates/**`, `Cargo.toml`, or `Cargo.lock` runs the gate.
- **AC2.5** — A PR comment is posted with the comparison: each benchmark, the baseline, the PR result, the 95% CI, and the verdict (pass/regress/noise).

**Failure:** the gate fires on noise (threshold too low, point estimate instead of CI bound) and the team disables it. A disabled gate is worse than no gate: it teaches contributors that the signal is unreliable, which is true only because the gate was misconfigured.

---

## Phase 3 — Differential replay as a third verification surface

**Goal:** the Rust judge and the Prism model agree on every generated case, and the agreement is replayed on every PR.

The Phase 6/7 work already has this: 89–90 cases, all seven verdicts, `divergenceCount: 0`. The CI integration is to **run the replay as a job**, not as a local script.

**Acceptance criteria:**
- **AC3.1** — The generator produces all seven verdict codes, with coverage asserted（not sampled）.
- **AC3.2** — The replay compares Rust and Prism on every generated case, with `divergenceCount: 0` required.
- **AC3.3** — The replay digest is recorded（`recording SHA-256`, `history sha256`, `holo blake3`）and compared to the sealed artifact.
- **AC3.4** — The replay is **sample** vs. **exhaustive** is declared in the job output: "90 sampled cases, all seven codes covered" vs. "exhaustive over 3^35." The distinction the Phase 7 supplement made must survive into CI.

**Failure:** the replay runs but the digest is not compared to the sealed artifact — the replay proves agreement on *a* run, not agreement with *the* artifact that will be consumed.

---

## Phase 4 — Documentation gate (the pre-merge inversion)

**Goal:** a PR that changes code but does not update docs does not merge.

The docs-as-code pattern from the search results is the template: a **CI doc-drift gate** that fails when public API / CLI / config changes are not reflected in the docs, and that is **self-tested** — proven to fail on a planted undocumented symbol and pass once documented.

**Procedure:**

1. **Doc generation is deterministic.** `scripts/generate-docs.sh` regenerates docs from source（API reference, CLI help, config schema）. The output is committed, so the diff is visible in the PR.
2. **Drift check compares generated to committed.** `scripts/check-doc-drift.sh` regenerates and diffs. A non-empty diff fails the job with the drifted files named.
3. **Sample execution.** Fenced code samples are executed; a failing sample fails the job.
4. **Link check.** Internal and external links are crawled; a broken link fails the job.
5. **The gate runs as a required check**, not an advisory job. A PR cannot merge with a red docs gate.

**Acceptance criteria:**
- **AC4.1** — `generate-docs.sh` is deterministic: running it twice produces byte-identical output.
- **AC4.2** — `check-doc-drift.sh` fails on a planted undocumented symbol, and passes once the symbol is documented（the self-test from the pattern）.
- **AC4.3** — Code samples in docs are executed; a sample that references a removed function fails.
- **AC4.4** — The docs gate is a required status check in the branch protection rule.
- **AC4.5** — The docs gate runs on every PR, not just PRs touching `docs/**`, because a code-only PR can drift the docs.

**Failure:** the docs gate is advisory, and the team merges with red docs. The gate's purpose is the inversion: docs are not "updated after merge"; they are updated **before** merge, and the gate is what makes "before" enforceable.

---

## Phase 5 — Human-readable reporting (the artifact)

**Goal:** every PR gets a single comment that summarizes all four surfaces, so a reviewer does not have to read four job logs.

**The comment has four sections:**

| Section | Content | Source |
|---|---|---|
| **Verification** | `cargo kani --workspace`: N harnesses, all proved | Kani job exit code + harness count |
| **Performance** | Focused benchmarks: baseline vs. PR, 95% CI, verdict per benchmark | Criterion `change/estimates.json` |
| **Agreement** | Rust↔Prism replay: N cases, divergence count, digest match | Replay job output |
| **Documentation** | Drift check: clean / drifted (files listed); samples: pass/fail; links: pass/fail | Docs job output |

The comment is **sticky**（updated on each push, not a new comment per push）, so the PR thread does not accumulate stale reports. The `hotpath-cloud` pattern posts a comment per PR; the `a2a-rust` pattern uses a sticky comment; the sticky form is preferable for a multi-surface report.

**Acceptance criteria:**
- **AC5.1** — The comment is generated by a script (`scripts/pr-report.sh` or a `actions/github-script` block), not hand-written by the contributor.
- **AC5.2** — The comment is updated on each push, not duplicated.
- **AC5.3** — Each section has a one-line verdict (pass/fail/noise) and, on failure, the failing item.
- **AC5.4** — The comment is posted by a bot account or `github-actions[bot]`, not by a personal token.

**Failure:** the comment is posted but not updated; the reviewer reads the first push's report and misses the second push's regression. Sticky comments are the fix.

---

## Phase 6 — CI/CD pipeline topology

**The job graph:**

```
PR opened / synchronize
  │
  ├─ cargo check + clippy (fast, required)
  ├─ cargo test (unit + integration, required)
  ├─ cargo kani --workspace (required, gated on crates/**)
  ├─ cargo bench (focused subset, required, gated on benches/** + Cargo.*)
  ├─ differential replay (required, gated on src/**)
  └─ docs drift + samples + links (required, gated on src/** + docs/**)
        │
        └─ pr-report (needs: all of the above; posts/updates sticky comment)
```

**All six are required status checks.** The branch protection rule enforces them; a PR with any red check cannot merge.

**Parallelism:** `cargo check`, `clippy`, and `test` run in parallel. Kani and bench run in parallel with each other but after `check`. Replay and docs run in parallel with each other. The report waits for all five.

**Caching:** `Swatinem/rust-cache@v2` for the Cargo build; Kani's `target/kani` cached separately (Kani's artifacts are large and slow to rebuild).

**Acceptance criteria:**
- **AC6.1** — All six jobs are required status checks.
- **AC6.2** — The job graph is documented in `.github/workflows/ci.yml` with a comment block explaining the ordering.
- **AC6.3** — A PR that fails any one job cannot merge（branch protection）.
- **AC6.4** — The report job is the only job that writes to the PR; the others write to the job summary.

---

## Phase 7 — The documentation-before-PR-land invariant

This is the property that distinguishes the plan from a standard CI harness: **the docs gate is not a post-merge chore; it is a pre-merge condition.**

**How it is enforced:**

1. **The docs gate is a required check**, so a red docs job blocks merge.
2. **The docs gate is self-tested** — a planted undocumented symbol fails the gate, and the fix（documenting the symbol）passes it. Without the self-test, the gate could be `exit 0` and no one would know.
3. **The PR report names the drifted files** when the docs gate fails, so the contributor knows exactly what to update.
4. **The generator is deterministic**, so the contributor can run `scripts/generate-docs.sh` locally and commit the output; the CI gate is the same script, so "passes locally" and "passes CI" are the same condition.

**The failure mode this prevents:** the docs lag the code by one commit, and the published site is always describing the previous release. The gate makes "docs updated" a condition of merge, not a follow-up ticket.

---

## What this plan does not solve

- **Kani coverage completeness.** Kani proves the properties in the harnesses. A function with no harness is not proved, and the harness count does not measure the fraction of code that is covered. The plan checks that every public function has a harness（AC0.1）, but "has a harness" is not "the harness proves the right property." That is a review question, not a CI question.
- **Benchmark statistical power on small changes.** The 95% CI bound with a 50% threshold catches large regressions and ignores small ones. A 5% regression that matters for a hot path is invisible on a shared runner. The fix（dedicated runners, or `instruction-count` gating instead of timing, as `hotpath` does with Callgrind）is a hardware decision, not a harness decision.
- **Docs that are *wrong* rather than *stale*.** The drift gate catches "docs don't match the generated output." It does not catch "the generated output is generated from the wrong source." That is a generator-correctness question, and the generator's own tests are the place to catch it.
- **The "verdict" of the chain itself.** The harness verifies the *harness's* four surfaces. It does not produce a Phase 7 verdict on the chain. That remains `NOT_EVALUATED` until the governance party, witnessed Phase 6, and package supply exist — and the harness is the instrument that *will* produce that verdict when the preconditions are met, not a substitute for them.

---

## The one-line summary

**Four surfaces（Kani, Criterion, replay, docs）, all required, all reported in one sticky PR comment, with the docs gate blocking merge — and a self-test for every gate so a gate that passes for the wrong reason is caught before it matters.**
