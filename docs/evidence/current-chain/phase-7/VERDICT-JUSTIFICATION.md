# Chain Verdict Justification (2026-12-02)

The verdict is no longer a hardcoded literal. `run_tests.py:chain_verdict()`
invokes the real `phase7-verify` judge and returns its verdict, or
`NOT_EVALUATED` when no package is supplied or the judge cannot run.

## Q1: Are Kani and Criterion in scope for `Witnessed`?
**Yes, both are in scope.** The `fast` profile records them as NOISE purely as a
runtime shortcut; `full` executes them.
- Kani (full profile): **PASS** — 34 harnesses proved, 0 failed (57.8s).
- Criterion (full profile): **FLAKY on the shared runner** — three runs gave
  regress / pass / regress on `phase7-selector/verdict_from_digits-35`, with the
  95% CI swinging between [22.07%, 72.89%] and [104.74%, 110.73%]. There is no
  code delta (history is a single squashed commit). `benchmark-config.toml`
  declares `runner_class = "shared"`. Classification: shared-runner measurement
  instability, not a code regression. Recorded as a finding, not a defect.

## Q2: Is Gap 1's baseline-missing a blocker for `Witnessed`?
**No.** Gap 1 is Phase G (modified-kernel) scope. The Phase 7 judge consumes
exactly the nine canonical evidence keys and does not read
`drift/modified-kernel/*` (verified: no reference in
`crates/phase7-federation/src/`). Gap 1's baseline-missing is declared in
`drift/modified-kernel/accept-path-equivalence.json`.

## Q3: Has a versioned, content-addressed Phase 7 package been supplied and evaluated?
**Yes, evaluated with the real judge this turn.**
- Package: `second_party_witnessed_package.json`, `format=phase7/package/1`,
  `body_digest=af81b2ac381c2c0dae9844daa9ce0f21e14a35bbe38d75a050e9495b69bdc001`
- G1: Ed25519 verified against the trusted key;
  `package_sha256=d033e6a6dd3e7b21a677f1752ef5bb4491e58aca2afdc1e7298bb740b1bb0334`
- Judge: `kind=Witnessed`, `findings=[]`, all nine evidence keys `witnessed`
- G2: Phase 6 witnessed + `ddc_witnessed_phase6_package.json` present
- G4: 17 phase7 Kani harnesses verified, 0 failures

## Pre-existing findings (not introduced by this work)
- `compliance/app/lexlean.toml` declares `lexlean/project/2` while the lockfile
  pins lexlean 0.4.3 / prismpm 0.5.0 (project/1 only). TS-05 fails on this
  schema mismatch. The file is unmodified by this work (`git diff` empty).
- `generate_reports` skips refreshing `test_report_latest.json` when the report
  status is FAIL, which can leave a stale latest report.
