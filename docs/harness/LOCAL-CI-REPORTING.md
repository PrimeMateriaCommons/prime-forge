# Local CI/CD reporting

PRIME runs its harness entirely locally. The local runner executes the same
gate scripts used by `.github/workflows/prime-harness.yml`, writes the same
four surface evidence files consumed by the sticky PR report, and produces a
human-readable Markdown report that mirrors the reporting pattern in
`SUBSYSTEMS/kuramoto-protocol-r3`.

No remote, merge, governance action, or chain evaluation is part of this
pipeline. A local repository with no remotes is sufficient.

## Install the local hook

The PRIME mount is already a git repository on `main`. The installer does not
reinitialize an existing repository; it only configures the hook.

```sh
cd PRIME
bash install-hooks.sh
```

The hook is installed at `.githooks/pre-commit` and also copied to
`.git/hooks/pre-commit`. It runs the `fast` profile by default. To make every
commit run Kani and Criterion too:

```sh
PRIME_HOOK_PROFILE=full git commit -m "..."
```

The hook regenerates and stages:

```text
reports/TEST_REPORT_LATEST.md
reports/test_report_latest.json
reports/PRIME_HARNESS_REPORT_LATEST.md
```

Timestamped reports and per-run evidence are kept under `reports/` but ignored
by git. This keeps the human-readable latest result in the commit while
avoiding a growing evidence archive.

## Run the pipeline directly

```sh
python3 run_tests.py --profile full     # all gates
python3 run_tests.py --profile ci       # same gates; used by CI report job
python3 run_tests.py --profile fast     # skips Kani and Criterion as NOISE
python3 run_tests.py --profile report-only --evidence-dir reports/evidence/latest
```

Profiles:

| Profile | Kani | Criterion | Replay | Docs | Self-tests | Topology |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `full` | run | run | run | run | run | run |
| `ci` | run | run | run | run | run | run |
| `fast` | NOISE | NOISE | run | run | run | run |
| `report-only` | consume evidence | consume evidence | consume evidence | consume evidence | not run | not run |

A skipped surface is recorded as `NOISE`, never as `PASS`. The first full local
run saves a Criterion baseline if none exists; later runs compare against it
with the documented 95% CI lower-bound gate.

## Generated reports

Each run writes both a timestamped copy and a `LATEST` copy:

```text
reports/TEST_REPORT_<timestamp>.md
reports/TEST_REPORT_LATEST.md
reports/test_report_<timestamp>.json
reports/test_report_latest.json
reports/PRIME_HARNESS_REPORT_LATEST.md
reports/evidence/<timestamp>/
reports/evidence/latest/
```

The Markdown report has five sections:

1. Executive summary with `PASS`, `FAIL`, or `PASS WITH SKIPS`.
2. Gate suite matrix with command, duration, and detail.
3. Four-surface evidence table using the same JSON as the sticky report.
4. Local git and toolchain context, including the absence of remotes.
5. Boundary statement and the list of what the harness does not establish.

The sticky report remains exactly four sections: Verification, Performance,
Agreement, and Documentation.

## CI wiring

`.github/workflows/prime-harness.yml` keeps the six required checks unchanged.
The `pr-report` job now also:

1. records path-filtered surfaces as `noise`,
2. generates the four-section sticky body,
3. runs `python3 run_tests.py --profile report-only` from downloaded evidence,
4. uploads `reports/` as the `prime-local-reports` artifact, and
5. publishes `reports/TEST_REPORT_LATEST.md` to the GitHub step summary.

`pr-report` remains the only job with `pull-requests: write`. No branch
protection rule is activated by this file.

## Boundary statement

```text
Current-chain verdict: NOT_EVALUATED
machine_usability: NOT_ESTABLISHED
holo_regenerated: no
```

`NOT_EVALUATED` is a pre-judge reporting state, not an eighth `VerdictKind`.
The local pipeline does not establish generation-level DDC, receipt soundness,
consumer verifier correctness, license legality, governance approval, a real
boundary crossing, or chain usability.
