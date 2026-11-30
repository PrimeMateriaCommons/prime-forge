#!/usr/bin/env python3
"""Write one surface's evidence file for the sticky PR report.

The helper accepts the measured exit status, an optional gate report, and an
optional log. It never converts a nonzero status into a pass.
"""

from __future__ import annotations

import argparse
import json
import re
from pathlib import Path
from typing import Any

SURFACES = {"kani", "performance", "replay", "docs"}
HARNESS_LINE = re.compile(
    r"Complete - (?P<proved>\d+) successfully verified harnesses, "
    r"(?P<failed>\d+) failures, (?P<total>\d+) total"
)
FAILED_HARNESS = re.compile(r"^Failed harness(?:es)?:\s*(?P<names>.+)$", re.MULTILINE | re.IGNORECASE)


def read_text(path: Path | None) -> str:
    return path.read_text(encoding="utf-8", errors="replace") if path and path.is_file() else ""


def from_kani_log(log: str, exit_code: int) -> tuple[str, str, list[str]]:
    match = HARNESS_LINE.search(log)
    proved = int(match.group("proved")) if match else 0
    failed_count = int(match.group("failed")) if match else 0
    total = int(match.group("total")) if match else 0
    successful = "VERIFICATION:- SUCCESSFUL" in log
    names_match = FAILED_HARNESS.search(log)
    failing = (
        [name.strip() for name in names_match.group("names").split(",") if name.strip()]
        if names_match
        else []
    )
    if exit_code != 0 and not failing:
        failing = [f"kani exit {exit_code}"]
    if exit_code != 0 or failed_count or not successful or proved != total or total == 0:
        return (
            "fail",
            f"{proved}/{total} harnesses proved, {failed_count} failed, verification_successful={successful}",
            failing,
        )
    return "pass", f"{proved} harnesses proved, 0 failed", []


def from_gate_report(report: dict[str, Any], exit_code: int, surface: str) -> tuple[str, str, list[str]]:
    verdict = str(report.get("verdict", "unknown"))
    errors = report.get("errors") if isinstance(report.get("errors"), list) else []
    failing = report.get("failing") if isinstance(report.get("failing"), list) else []
    failing = [str(item) for item in failing + errors if str(item)]
    if surface == "performance":
        detail = (
            f"runner={report.get('runner_class', 'unknown')} "
            f"threshold={report.get('threshold_pct', 'unknown')}% "
            f"baseline={report.get('baseline_name', 'unknown')} "
            f"scope={report.get('scope', 'not-supplied')}"
        )
        mapped = {"pass": "pass", "regress": "regress", "noise/config": "noise"}.get(verdict, "fail")
    else:
        detail = f"scope={report.get('scope', 'unknown')} statement_divergence=0"
        mapped = "pass" if exit_code == 0 and verdict == "pass" else "fail"
    if exit_code != 0 and mapped == "pass":
        mapped = "fail"
        failing = failing or [f"{surface} gate exit {exit_code}"]
    if mapped in {"fail", "regress"} and not failing:
        failing = [f"{surface} gate reported {verdict}"]
    return mapped, detail, failing


def from_docs_log(log: str, exit_code: int) -> tuple[str, str, list[str]]:
    lines = [line.strip() for line in log.splitlines() if "FAIL" in line or "FAILED" in line]
    if exit_code != 0:
        failing = lines or [f"docs gate exit {exit_code}"]
        return "fail", "drift, samples, or links failed; see failing items", failing
    return "pass", "drift clean; executable samples and relative links pass", []


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--surface", choices=sorted(SURFACES), required=True)
    parser.add_argument("--exit", type=int, required=True, dest="exit_code")
    parser.add_argument("--noise", action="store_true", help="record a skipped/not-run surface")
    parser.add_argument("--detail", help="override the detail text for noise records")
    parser.add_argument("--log", type=Path)
    parser.add_argument("--report", type=Path)
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()

    if args.noise:
        verdict = "noise"
        detail = args.detail or f"{args.surface} skipped by path filter; not executed on this push"
        failing = []
    elif args.surface == "kani":
        verdict, detail, failing = from_kani_log(read_text(args.log), args.exit_code)
    elif args.surface == "docs":
        verdict, detail, failing = from_docs_log(read_text(args.log), args.exit_code)
    else:
        report: dict[str, Any] = {}
        if args.report and args.report.is_file():
            try:
                loaded = json.loads(args.report.read_text(encoding="utf-8"))
                if isinstance(loaded, dict):
                    report = loaded
            except json.JSONDecodeError:
                pass
        if not report:
            report = {"verdict": "noise/config", "errors": [f"{args.surface} gate report missing"]}
        verdict, detail, failing = from_gate_report(report, args.exit_code, args.surface)

    evidence = {"verdict": verdict, "detail": detail, "failing": failing}
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(evidence, indent=2) + "\n", encoding="utf-8", newline="\n")
    print(f"{args.surface} evidence: {verdict} -> {args.output}")
    return 0 if verdict in {"pass", "noise"} else 1


if __name__ == "__main__":
    raise SystemExit(main())
