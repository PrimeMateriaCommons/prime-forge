#!/usr/bin/env python3
"""Generate the four-section sticky PR report (ADR-TH-0007)."""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path
from typing import Any

MARKER = "<!-- prime-harness-report -->"
SECTIONS = (
    ("Verification", "kani.json"),
    ("Performance", "performance.json"),
    ("Agreement", "replay.json"),
    ("Documentation", "docs.json"),
)
VERDICTS = {"pass", "fail", "regress", "noise"}


class ReportError(Exception):
    """Invalid evidence for one of the four report sections."""


def load_evidence(directory: Path, filename: str) -> dict[str, Any]:
    path = directory / filename
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as exc:
        raise ReportError(f"{filename}: cannot read evidence: {exc}") from exc
    if not isinstance(data, dict):
        raise ReportError(f"{filename}: evidence must be an object")
    verdict = data.get("verdict")
    if verdict not in VERDICTS:
        raise ReportError(f"{filename}: invalid verdict {verdict!r}")
    detail = data.get("detail")
    if not isinstance(detail, str) or not detail.strip():
        raise ReportError(f"{filename}: detail must be a non-empty string")
    failing = data.get("failing", [])
    if not isinstance(failing, list) or any(not isinstance(item, str) for item in failing):
        raise ReportError(f"{filename}: failing must be a list of strings")
    if verdict in {"fail", "regress"} and not failing:
        raise ReportError(f"{filename}: {verdict} must name at least one failing item")
    return {"verdict": verdict, "detail": detail.strip(), "failing": failing}


def render(directory: Path) -> str:
    lines = [
        MARKER,
        "## PRIME harness report",
        "",
        "Engineering evidence only. This report is not a chain verdict, governance approval, or generation-level DDC.",
        "",
    ]
    for section, filename in SECTIONS:
        evidence = load_evidence(directory, filename)
        lines.extend(
            [
                f"## {section}",
                "",
                f"- Verdict: `{evidence['verdict']}`",
                f"- Detail: {evidence['detail']}",
            ]
        )
        if evidence["failing"]:
            lines.append("- Failing: " + ", ".join(f"`{item}`" for item in evidence["failing"]))
        lines.append("")
    return "\n".join(lines)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--evidence-dir", type=Path, required=True)
    parser.add_argument("--output", type=Path, help="write report to file instead of stdout")
    args = parser.parse_args()
    try:
        body = render(args.evidence_dir)
    except ReportError as exc:
        print(f"report generation FAIL: {exc}", file=sys.stderr)
        return 1
    if args.output:
        args.output.parent.mkdir(parents=True, exist_ok=True)
        args.output.write_text(body, encoding="utf-8", newline="\n")
    else:
        print(body, end="")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
