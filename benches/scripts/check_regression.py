#!/usr/bin/env python3
"""Statistical performance gate for PRIME Criterion benches.

Exit codes (ADR-TH-0004):
  0 no regression
  1 measured regression
  2 configuration error

The gate compares the 95% CI lower bound of the median relative change against
the configured threshold. It never treats a missing baseline or malformed
estimate as a pass.
"""

from __future__ import annotations

import argparse
import json
import math
import sys
import tomllib
from pathlib import Path
from typing import Any

EXIT_PASS = 0
EXIT_REGRESS = 1
EXIT_CONFIG = 2


class ConfigError(Exception):
    """A missing or invalid gate input; never a measured regression."""


def load_config(path: Path) -> dict[str, Any]:
    try:
        with path.open("rb") as handle:
            raw = tomllib.load(handle)
    except (OSError, tomllib.TOMLDecodeError) as exc:
        raise ConfigError(f"configuration file {path}: {exc}") from exc

    runner = raw.get("runner_class")
    if runner not in ("shared", "dedicated"):
        raise ConfigError(f"configuration item runner_class is invalid: {runner!r}")
    threshold = raw.get("threshold_pct")
    if not isinstance(threshold, (int, float)) or not math.isfinite(float(threshold)):
        raise ConfigError(f"configuration item threshold_pct is invalid: {threshold!r}")
    threshold = float(threshold)
    if runner == "shared" and threshold != 50.0:
        raise ConfigError(
            f"shared runner threshold must be documented as 50%, got {threshold}%"
        )
    if runner == "dedicated" and not (10.0 <= threshold <= 20.0):
        raise ConfigError(
            f"dedicated pinned runner threshold must be 10-20%, got {threshold}%"
        )
    focused = raw.get("focused_benchmarks")
    if not isinstance(focused, list) or not focused:
        raise ConfigError("configuration item focused_benchmarks must be a non-empty list")
    if any(not isinstance(name, str) or not name.strip() for name in focused):
        raise ConfigError("focused_benchmarks contains an invalid benchmark name")
    baseline = raw.get("baseline_name")
    if not isinstance(baseline, str) or not baseline.strip():
        raise ConfigError("configuration item baseline_name is missing")
    return {
        "runner_class": runner,
        "threshold": threshold / 100.0,
        "threshold_pct": threshold,
        "focused_benchmarks": focused,
        "baseline_name": baseline,
        "scope": raw.get("scope", ""),
    }


def _finite_float(value: Any, label: str) -> float:
    if isinstance(value, bool) or not isinstance(value, (int, float, str)):
        raise ConfigError(f"{label} is invalid: {value!r}")
    try:
        number = float(value)
    except (TypeError, ValueError) as exc:
        raise ConfigError(f"{label} is invalid: {value!r}") from exc
    if not math.isfinite(number):
        raise ConfigError(f"{label} is not finite: {value!r}")
    return number


def load_synthetic_rows(path: Path) -> list[dict[str, Any]]:
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as exc:
        raise ConfigError(f"synthetic input {path}: {exc}") from exc
    rows = data.get("benchmarks") if isinstance(data, dict) else None
    if not isinstance(rows, list) or not rows:
        raise ConfigError(f"synthetic input {path}: benchmarks must be a non-empty list")
    result = []
    for row in rows:
        if not isinstance(row, dict) or not isinstance(row.get("name"), str):
            raise ConfigError(f"synthetic input {path}: invalid benchmark row")
        result.append(
            {
                "name": row["name"],
                "baseline": str(row.get("baseline", "not-supplied")),
                "pr": str(row.get("pr", "not-supplied")),
                "lower": _finite_float(row.get("ci_lower_bound"), f"{row['name']}.ci_lower_bound"),
                "upper": _finite_float(row.get("ci_upper_bound", row.get("ci_lower_bound")), f"{row['name']}.ci_upper_bound"),
            }
        )
    return result


def _extract_ci(data: dict[str, Any], benchmark: str) -> tuple[float, float]:
    try:
        median = data["median"]
        interval = median["confidence_interval"]
        lower = _finite_float(interval["lower_bound"], f"{benchmark}: median CI lower_bound")
        upper = _finite_float(interval["upper_bound"], f"{benchmark}: median CI upper_bound")
    except (KeyError, TypeError) as exc:
        raise ConfigError(f"benchmark {benchmark}: Criterion change estimate lacks median CI") from exc
    return lower, upper


def _estimate_text(path: Path, benchmark: str) -> str:
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
        estimate = data["median"]["estimate"]
    except (OSError, json.JSONDecodeError, KeyError, TypeError):
        return "not-supplied"
    return f"{_finite_float(estimate, f'{benchmark}: median estimate'):.6g} ns"


def load_criterion_rows(criterion_dir: Path, focused: list[str]) -> list[dict[str, Any]]:
    rows = []
    for name in focused:
        change_path = criterion_dir / name / "change" / "estimates.json"
        base_path = criterion_dir / name / "base" / "estimates.json"
        new_path = criterion_dir / name / "new" / "estimates.json"
        if not change_path.is_file():
            raise ConfigError(f"benchmark {name}: missing Criterion change file {change_path}")
        try:
            data = json.loads(change_path.read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError) as exc:
            raise ConfigError(f"benchmark {name}: unreadable change estimate: {exc}") from exc
        lower, upper = _extract_ci(data, name)
        rows.append(
            {
                "name": name,
                "baseline": _estimate_text(base_path, name),
                "pr": _estimate_text(new_path, name),
                "lower": lower,
                "upper": upper,
            }
        )
    return rows


def pct(value: float) -> str:
    return f"{value * 100.0:.2f}%"


def evaluate(config: dict[str, Any], rows: list[dict[str, Any]], source: str) -> tuple[int, dict[str, Any]]:
    report: dict[str, Any] = {
        "schema": "prime/benchmark-gate/1",
        "source": source,
        "runner_class": config["runner_class"],
        "threshold_pct": config["threshold_pct"],
        "baseline_name": config["baseline_name"],
        "scope": config["scope"],
        "verdict": "pass",
        "benchmarks": [],
    }
    regressions: list[str] = []
    for row in rows:
        lower, upper = row["lower"], row["upper"]
        if lower > upper:
            raise ConfigError(f"benchmark {row['name']}: CI lower bound exceeds upper bound")
        verdict = "regress" if lower > config["threshold"] else "pass"
        if verdict == "regress":
            regressions.append(row["name"])
        report["benchmarks"].append(
            {
                "name": row["name"],
                "baseline": row["baseline"],
                "pr": row["pr"],
                "ci_lower_bound": lower,
                "ci_upper_bound": upper,
                "ci_lower_bound_text": pct(lower),
                "ci_upper_bound_text": pct(upper),
                "verdict": verdict,
            }
        )
    if regressions:
        report["verdict"] = "regress"
        report["failing"] = regressions
        return EXIT_REGRESS, report
    return EXIT_PASS, report


def write_report(path: Path | None, report: dict[str, Any]) -> None:
    if path is None:
        return
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(report, indent=2, sort_keys=True) + "\n", encoding="utf-8")


def fail_config(path: Path | None, message: str) -> int:
    report = {
        "schema": "prime/benchmark-gate/1",
        "verdict": "noise/config",
        "configuration_error": message,
        "benchmarks": [],
    }
    write_report(path, report)
    print(f"config error: {message}", file=sys.stderr)
    return EXIT_CONFIG


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--config", type=Path, default=Path("benches/benchmark-config.toml"))
    parser.add_argument("--criterion-dir", type=Path, default=Path("target/criterion"))
    parser.add_argument("--input", type=Path, help="synthetic JSON input for self-tests")
    parser.add_argument("--report", type=Path, help="write a JSON report for the PR report job")
    args = parser.parse_args()

    try:
        config = load_config(args.config)
        if args.input is not None:
            rows = load_synthetic_rows(args.input)
            source = str(args.input)
        else:
            rows = load_criterion_rows(args.criterion_dir, config["focused_benchmarks"])
            source = str(args.criterion_dir)
        code, report = evaluate(config, rows, source)
    except ConfigError as exc:
        return fail_config(args.report, str(exc))

    write_report(args.report, report)
    print(
        f"runner={config['runner_class']} threshold={config['threshold_pct']}% "
        f"baseline={config['baseline_name']} source={source} verdict={report['verdict']}"
    )
    for row in report["benchmarks"]:
        print(
            f"  {row['name']}: baseline={row['baseline']} pr={row['pr']} "
            f"95% CI=[{row['ci_lower_bound_text']}, {row['ci_upper_bound_text']}] "
            f"verdict={row['verdict']}"
        )
    if report["verdict"] == "regress":
        print("regressed benchmarks: " + ", ".join(report["failing"]), file=sys.stderr)
    return code


if __name__ == "__main__":
    raise SystemExit(main())
