# ADR-0013: Production-Grade CI/CD Gates

**Status:** Accepted
**Date:** 2026-11-30
**Supersedes:** None
**Related:** ADR-0005, ADR-0009, ADR-0011, ADR-0012, Phase 6 CI/CD Integration, rustc harness plan

## Context

Phase 6 requires that every phase's completion criteria are enforced as required CI checks. A PR that fails any check cannot merge. Docs are updated before merge, not after. The rustc harness plan establishes patterns for Kani integration, Criterion benchmarks with 95% CI lower bound gating, and PR comment reports with four-section summaries.

## Decision

We define a **required CI gate pipeline** where all phase completion criteria are enforced as blocking checks, with documentation drift prevention, time budgets, and comprehensive PR reporting.

### Required CI Jobs (All Blocking)

| Job | Purpose | Timeout | Phase Criteria Covered |
|-----|---------|---------|------------------------|
| `cargo-check` | `cargo check` + `cargo clippy -D warnings` | 10 min | All (baseline) |
| `cargo-test` | Unit + integration tests | 30 min | P1.1–P1.6, P2.1–P2.7, P3.1–P3.7, P4.1–P4.6 |
| `cargo-kani` | Kani formal verification | 60 min | P3 (cone verification), P4 (attestation) |
| `cargo-bench` | Criterion benchmarks (95% CI lower bound) | 45 min | P5.6 |
| `schema-validation` | Negative corpus for all schemas | 15 min | P0.2a, P0.3a, P5.1 |
| `golden-tests` | Golden file tests for all formats | 20 min | P5.1, P5.4 |
| `property-tests` | Property-based tests (100 cases/parser) | 25 min | P5.2 |
| `fuzzing` | cargo-fuzz (10 min minimum/PR) | 15 min | P5.3 |
| `cross-platform` | Build on Linux + macOS (Windows optional) | 30 min | P5.7 |
| `lockfile-check` | `pirtm lock --check` | 5 min | P2.5, P6.4 |
| `verify-artifact` | `pirtm verify` on emitted artifact | 10 min | P4.3–P4.6, P6.4 |
| `doc-gate` | Doc drift check + code sample execution | 10 min | P6.3 |
| `invariant-audit` | Cross-phase invariant checks | 10 min | ADR-0011 |
| `chain-verdict` | Verify `chain-verdict.txt` = `NOT_EVALUATED` | 1 min | ADR-0012 |

### Branch Protection Rules

All required jobs are **branch protection rules** on `main` and `release/*`:

```yaml
# .github/branch-protection.yml
protected_branches:
  - main
  - release/*

required_status_checks:
  - cargo-check
  - cargo-test
  - cargo-kani
  - cargo-bench
  - schema-validation
  - golden-tests
  - property-tests
  - fuzzing
  - cross-platform
  - lockfile-check
  - verify-artifact
  - doc-gate
  - invariant-audit
  - chain-verdict

dismiss_stale_reviews: true
require_code_owner_reviews: true
required_approving_review_count: 2
```

### Documentation Gate (Docs-as-Code)

The doc gate prevents drift by enforcing:

1. **Schema regeneration**: `pirtm schema generate` runs; diff against checked-in schemas → fail if non-empty
2. **README regeneration**: `pirtm doc readme` runs; diff against checked-in README → fail if non-empty
3. **Code sample execution**: All code blocks in `*.md` executed; fail on non-zero exit
4. **Reference example validation**: All reference examples in docs validated against schemas

```bash
# Doc gate script (runs in CI)
pirtm schema generate --output schemas/generated/
diff -u schemas/ schemas/generated/ || exit 1
pirtm doc readme --output README.generated.md
diff -u README.md README.generated.md || exit 1
cargo test --doc  # executes code samples in docs
```

### PR Comment Report (Sticky Comment)

One sticky comment per PR, updated on each push (not new comment per push), with four sections:

```markdown
## PR #123 — PIRTM CI Report

### 🔍 Verification
- cargo-check: ✅
- cargo-test: ✅ (247 passed)
- cargo-kani: ✅ (12 proofs)
- schema-validation: ✅ (corpus: 2,847 tests)
- verify-artifact: ✅ (verified)

### ⚡ Performance
- cargo-bench: ✅ (95% CI lower bound met)
  - parse: 2.3ms ± 0.1ms (baseline: 2.5ms)
  - build: 1.2s ± 0.05s (baseline: 1.3s)
  - verify: 89ms ± 2ms (baseline: 95ms)

### 🤝 Agreement
- golden-tests: ✅ (all 4 formats)
- property-tests: ✅ (100 cases/parser)
- fuzzing: ✅ (10 min, 0 crashes)
- cross-platform: ✅ (Linux, macOS)
- lockfile-check: ✅

### 📚 Documentation
- doc-gate: ✅ (no drift)
- invariant-audit: ✅ (7 invariants)
- chain-verdict: ✅ (NOT_EVALUATED)
```

### Time Budget

Total CI pipeline budget: **180 minutes** (3 hours) per PR.
- Individual job timeouts as above
- Pipeline fails if budget exceeded
- Budget measured and reported in PR comment

### Deliberate Failure Verification (P6.2, P6.3, P6.4)

CI includes **adversarial test branches** that must fail:

| Test Branch | Expected Failure | Verifies |
|-------------|------------------|----------|
| `test/failing-test` | `cargo-test` fails | P6.2: failing test blocks merge |
| `test/schema-drift` | `doc-gate` fails | P6.3: schema change without doc regen blocks |
| `test/stale-lockfile` | `lockfile-check` fails | P6.4: manifest change without lockfile regen blocks |

These branches are created once and protected; CI runs them periodically to verify gate integrity.

## Consequences

### Positive
- All phase criteria are enforced, not optional
- Documentation drift is impossible (gate fails on drift)
- PR reporting gives complete visibility in one place
- Adversarial verification ensures gates actually work
- Time budget prevents CI bloat

### Negative
- CI pipeline is slow (3 hours) — requires good caching
- Kani verification adds significant runtime
- Cross-platform builds require multiple runners
- Fuzzing minimum time adds latency

### Neutral
- Jobs run in parallel where possible (max concurrency configured)
- Caching: `cargo` cache, `kani` cache, schema corpus cache
- Windows cross-platform optional (Linux + macOS required)
- PR comment uses GitHub API (sticky comment pattern)

## Compliance with Phase 6 Criteria

| Criterion | Satisfaction |
|-----------|--------------|
| P6.1 | All required checks are branch protection rules |
| P6.2 | Deliberate-failure branch `test/failing-test` cannot merge |
| P6.3 | Deliberate-drift branch `test/schema-drift` fails doc gate |
| P6.4 | Deliberate-stale branch `test/stale-lockfile` fails lockfile check |
| P6.5 | Sticky comment updated on each push (GitHub API) |
| P6.6 | Time budget 180 min declared and measured |

## Does Not Establish

- That CI infrastructure is available in all environments (documented requirement)
- That tests catch all regressions (coverage is residual)
- That branch protection cannot be bypassed by administrators (governance question)

## References

- Phase 6 CI/CD Integration plan
- rustc harness plan (Kani/Criterion/Docs gates)
- ADR-0005: Negative corpus in CI
- ADR-0009: Verify artifact in CI
- ADR-0011: Invariant audit in CI
- ADR-0012: Chain verdict check in CI