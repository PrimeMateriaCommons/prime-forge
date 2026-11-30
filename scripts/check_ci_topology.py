#!/usr/bin/env python3
"""Check the PRIME harness CI graph and a simulated branch-protection rule.

This does not configure branch protection. A supplied protection JSON is a
simulation input so a missing required check can be shown to allow merge and
fail the test locally.
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path
from typing import Any

try:
    import yaml
except ImportError:  # pragma: no cover - environment diagnostic
    print("ci topology: PyYAML is required", file=sys.stderr)
    raise SystemExit(2)

ROOT = Path(__file__).resolve().parent.parent
WORKFLOW = ROOT / ".github" / "workflows" / "prime-harness.yml"
REQUIRED = ("check", "test", "kani", "bench", "replay", "docs")
GATED = ("kani", "bench", "replay")
ALL_JOBS = ("changes",) + REQUIRED + ("pr-report",)


class TopologyError(Exception):
    """A structural violation of ADR-TH-0008."""


def require(condition: bool, message: str) -> None:
    if not condition:
        raise TopologyError(message)


def load_workflow(path: Path) -> tuple[str, dict[str, Any]]:
    try:
        text = path.read_text(encoding="utf-8")
        data = yaml.safe_load(text)
    except (OSError, yaml.YAMLError) as exc:
        raise TopologyError(f"{path}: cannot read workflow: {exc}") from exc
    require(isinstance(data, dict), f"{path}: workflow must be a mapping")
    require("jobs" in data and isinstance(data["jobs"], dict), f"{path}: jobs mapping missing")
    return text, data


def step_uses(job: dict[str, Any], prefix: str) -> bool:
    return any(
        isinstance(step, dict) and str(step.get("uses", "")).startswith(prefix)
        for step in job.get("steps", [])
    )


def check_topology(text: str, data: dict[str, Any]) -> list[str]:
    errors: list[str] = []
    jobs = data["jobs"]
    actual = set(jobs)
    if actual != set(ALL_JOBS):
        errors.append(f"job set: expected {sorted(ALL_JOBS)}, got {sorted(actual)}")

    for line in text.splitlines():
        if line.lstrip().startswith("#"):
            continue
        if line.strip() == "true" and "|| true" in line:
            errors.append("prohibited pattern: unconditional `|| true` gate bypass")

    for name in REQUIRED:
        if name not in jobs:
            continue
        job = jobs[name]
        require(isinstance(job, dict), f"job {name}: must be a mapping")
        if job.get("continue-on-error") is True:
            errors.append(f"job {name}: continue-on-error would make it advisory")
        if name not in GATED:
            require("needs" not in job, f"job {name}: must not need changes gating")
        else:
            needs = job.get("needs")
            require(needs == "changes" or needs == ["changes"], f"job {name}: needs changes classification")
            condition = str(job.get("if", ""))
            require(f"needs.changes.outputs.{name}" in condition, f"job {name}: missing path-gate condition")

    changes = jobs.get("changes", {})
    if isinstance(changes, dict):
        filters = ""
        for step in changes.get("steps", []):
            if isinstance(step, dict) and str(step.get("uses", "")).startswith("dorny/paths-filter"):
                filters = str(step.get("with", {}).get("filters", ""))
        for name in GATED:
            require(f"{name}:" in filters, f"changes job: missing {name} path filter")
        require("'crates/**'" in filters, "changes job: crates/** filter missing")
        require("'benches/**'" in filters, "changes job: benches/** filter missing")

    for name in ("check", "test", "kani", "bench", "replay"):
        job = jobs.get(name)
        if not isinstance(job, dict):
            continue
        if name == "kani":
            if not step_uses(job, "Swatinem/rust-cache@"):
                errors.append("job kani: Swatinem/rust-cache missing")
            if not step_uses(job, "actions/cache@"):
                errors.append("job kani: separate Kani cache missing")
            if "target/kani" not in json.dumps(job):
                errors.append("job kani: cache path target/kani missing")
        elif not step_uses(job, "Swatinem/rust-cache@"):
            errors.append(f"job {name}: Swatinem/rust-cache missing")

    docs = jobs.get("docs")
    if isinstance(docs, dict):
        require("needs" not in docs, "job docs: must be unconditional")
        require("if" not in docs, "job docs: must not be path-gated")
        for step in docs.get("steps", []):
            if isinstance(step, dict) and step.get("name") == "Documentation gate":
                require(
                    "run-docs-gate.sh" in str(step.get("run", "")),
                    "job docs: drift, samples, and links must all be checked",
                )

    report = jobs.get("pr-report")
    if isinstance(report, dict):
        needs = report.get("needs")
        require(isinstance(needs, list), "job pr-report: needs list missing")
        for name in REQUIRED:
            if name not in needs:
                errors.append(f"job pr-report: missing required dependency {name}")
        if "always()" not in str(report.get("if", "")):
            errors.append("job pr-report: must run after failed/skipped dependencies via always()")
        permissions = report.get("permissions", {})
        require(isinstance(permissions, dict), "job pr-report: permissions must be a mapping")
        if permissions.get("pull-requests") != "write":
            errors.append("job pr-report: pull-requests:write missing")

    for name, job in jobs.items():
        if not isinstance(job, dict) or name == "pr-report":
            continue
        permissions = job.get("permissions", {})
        if isinstance(permissions, dict) and permissions.get("pull-requests") == "write":
            errors.append(f"job {name}: only pr-report may write to the PR")

    graph_markers = ("PR opened / synchronize", "-- check", "+-- pr-report")
    for marker in graph_markers:
        require(marker in text, f"workflow graph comment: missing {marker!r}")
    return errors


def check_protection(protection: dict[str, Any]) -> list[str]:
    required = protection.get("required_status_checks")
    require(isinstance(required, list), "protection simulation: required_status_checks must be a list")
    missing = [name for name in REQUIRED if name not in required]
    if missing:
        return [f"branch protection simulation would ALLOW merge; missing required checks: {', '.join(missing)}"]
    return []


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--workflow", type=Path, default=WORKFLOW)
    parser.add_argument("--protection", type=Path, help="simulated branch-protection JSON")
    parser.add_argument("--report", type=Path, help="write a JSON result")
    args = parser.parse_args()
    errors: list[str] = []
    try:
        text, data = load_workflow(args.workflow)
        errors.extend(check_topology(text, data))
        if args.protection:
            protection = json.loads(args.protection.read_text(encoding="utf-8"))
            if not isinstance(protection, dict):
                raise TopologyError("protection simulation must be a JSON object")
            errors.extend(check_protection(protection))
    except (TopologyError, json.JSONDecodeError, OSError) as exc:
        errors.append(str(exc))

    result = {
        "schema": "prime/ci-topology-check/1",
        "verdict": "pass" if not errors else "fail",
        "workflow": str(args.workflow),
        "required_checks": list(REQUIRED),
        "not_established": ["branch protection rule is active", "governance approval", "chain verdict"],
        "errors": errors,
    }
    if args.report:
        args.report.parent.mkdir(parents=True, exist_ok=True)
        args.report.write_text(json.dumps(result, indent=2, sort_keys=True) + "\n", encoding="utf-8")
    if errors:
        for error in errors:
            print(f"ci topology FAIL: {error}", file=sys.stderr)
        return 1
    print(f"ci topology: pass — {len(REQUIRED)} required checks, report is sole PR writer")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
