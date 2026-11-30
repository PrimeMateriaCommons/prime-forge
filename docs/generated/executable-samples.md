# Generated executable-sample index

Source: `docs/harness/EXECUTABLE-SAMPLES.md`.
Blocks tagged `bash-run` are executed by `scripts/check-doc-samples.sh`.

```text
# Executable harness samples

These `bash-run` blocks are executed from the PRIME root by
`scripts/check-doc-samples.sh`. They are intentionally small and deterministic.
Blocks tagged only `sh` or `bash` are documentation and are not executed.
See [SELF-TEST-RECORDS.md](../harness/SELF-TEST-RECORDS.md) for fail-then-pass evidence,
[LOCAL-CI-REPORTING.md](../harness/LOCAL-CI-REPORTING.md) for the local pipeline, and
[CURRENT-CHAIN-TOOLING.md](../harness/CURRENT-CHAIN-TOOLING.md) for package-gated tooling.

## Benchmark configuration exists

```bash-run
python3 -c 'from pathlib import Path; assert Path("benches/benchmark-config.toml").is_file()'
```

## Statistical gate accepts a controlled non-regression

```bash-run
python3 benches/scripts/check_regression.py \
  --config benches/benchmark-config.toml \
  --input docs/harness/regression-pass-fixture.json
```

## Replay statement is present

```bash-run
python3 -c 'import json; json.load(open("apps/phase7-federation/docs/phase7-replay-statement.json"))'
```
```
