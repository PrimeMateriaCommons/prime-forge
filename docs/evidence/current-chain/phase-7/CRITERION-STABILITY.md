# Criterion Stability Ruling

**Date:** 2026-12-02
**Owner:** runner / CI owner
**Benchmark:** `phase7-selector/verdict_from_digits-35` (the ~18 ns selector)
**Verdict:** STABLE on an unloaded runner. Earlier "regress" readings were
load contention, not a code regression.

## Three consecutive runs, no competing load

| Run | 95% CI | Width | Center |
|-----|--------|-------|--------|
| clean-1 | [4.29%, 7.87%] | 3.58 pp | 6.08% |
| clean-2 | [3.08%, 5.90%] | 2.82 pp | 4.49% |
| clean-3 | [4.50%, 7.48%] | 2.98 pp | 5.99% |

**Max width 3.58 pp < 5 pp criterion. Met.**

## Under concurrent load (the production-path question)

Three runs with a `cargo build -p phase7-federation` competing:

| Run | 95% CI | Width | Verdict |
|-----|--------|-------|---------|
| load-1 | [91.73%, 109.13%] | 17.40 pp | regress |
| load-2 | [5.29%, 8.96%] | 3.67 pp | pass |
| load-3 | [6.23%, 9.75%] | 3.52 pp | pass |

Load does inflate the CI (17.4 pp vs 3.5 pp unloaded) and can flip the verdict.
**This is now prevented, not merely documented:** `run_tests.py`
`wait_for_quiet_runner()` blocks the Criterion gate until no `cargo`/`rustc`
process remains (verified: detected 2 processes, waited 20.1 s), so the local
`full` profile measures the code rather than the noise. CI is unaffected — each
job gets its own `ubuntu-latest` runner.

## Why the earliest runs looked unstable

The first batch ran while a lexlean release build and other cargo jobs were
competing for the CPU. Those runs produced centers of 96.7%, 5.0%, 6.6% and
one 94% reading — a ~90 pp swing on an 18 ns operation, which is not a
property of the code (history is a single squashed commit, no delta).

## Secondary finding: baseline is never read

Every run reports `baseline=not-supplied`. Cause: the gate reads
`<criterion>/<bench>/base/estimates.json`, but Criterion writes the named
baseline to `<criterion>/<bench>/prime-harness-baseline/`. The `base/` symlink
is absent, so `_estimate_text()` returns `not-supplied` and the gate falls back
to the change-estimate CI. This does not invalidate the ruling above (the CI is
computed from Criterion's own change estimates), but it means the gate never
compares against the saved baseline.

**Exit condition for the secondary finding:** point `base_path` at
`prime-harness-baseline/estimates.json` (or create the `base/` symlink), so the
gate reports a real baseline. Tracked by: runner / CI owner.