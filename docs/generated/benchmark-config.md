# Generated benchmark gate configuration copy

Source: `benches/benchmark-config.toml`.

```toml
# PR benchmark gate configuration (ADR-TH-0004).
# This file is the single source of truth for the statistical threshold and the
# focused benchmark subset. Changing it is a reviewable engineering change.

runner_class = "shared"
threshold_pct = 50
baseline_name = "prime-harness-baseline"
scope = "focused PR subset; full suite is dashboard-only on main"

focused_benchmarks = [
  "phase6-selector/verdict_from_digits-22",
  "phase7-selector/verdict_from_digits-35",
]
```
