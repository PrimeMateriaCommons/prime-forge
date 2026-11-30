#!/usr/bin/env python3
"""Generate PRIME's human-readable local harness report from gate evidence.

This is the local counterpart of the sticky PR report. It consumes the same
four evidence files and a small run-data object, then writes JSON and Markdown
reports with explicit PASS / FAIL / NOISE states. A skipped surface is never
rendered as a pass.
"""

from __future__ import annotations

import argparse
import importlib.util
import json
import sys
from datetime import datetime
from pathlib import Path
from typing import Any

SCRIPT_DIR = Path(__file__).resolve().parent


def _load_pr_report_module() -> Any:
    path = SCRIPT_DIR / "generate-pr-report.py"
    spec = importlib.util.spec_from_file_location("prime_generate_pr_report", path)
    if spec is None or spec.loader is None:
        raise ReportError(f"cannot load {path}")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


class ReportError(Exception):
    """Local report input error."""


_PR_REPORT = _load_pr_report_module()
ReportError = _PR_REPORT.ReportError
SECTIONS = _PR_REPORT.SECTIONS
load_evidence = _PR_REPORT.load_evidence
render_sticky = _PR_REPORT.render

SCHEMA = "prime/local-harness-report/1"
BOUNDARY = {
    "current_chain_verdict": "NOT_EVALUATED",
    "machine_usability": "NOT_ESTABLISHED",
    "holo_regenerated": "no",
}
NOT_ESTABLISHED = [
    "generation-level diverse double-compilation",
    "receipt soundness",
    "consumer verifier correctness",
    "license legality",
    "governance approval",
    "a real boundary crossing",
    "an eighth VerdictKind",
]


def read_json(path: Path | None, label: str) -> dict[str, Any]:
    if path is None:
        return {}
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as exc:
        raise ReportError(f"{label}: cannot read JSON: {exc}") from exc
    if not isinstance(data, dict):
        raise ReportError(f"{label}: expected a JSON object")
    return data


def md_cell(value: Any) -> str:
    return str(value).replace("|", "\\|").replace("\n", " ").strip()


def status_from_verdict(verdict: str) -> str:
    return {"pass": "PASS", "noise": "NOISE"}.get(verdict, "FAIL")


def status_badge(status: str) -> str:
    return {"PASS": "PASS", "FAIL": "FAIL", "PASS_WITH_SKIPS": "PASS WITH SKIPS"}[status]


def collect_surfaces(evidence_dir: Path, allow_missing: bool) -> list[dict[str, Any]]:
    rows: list[dict[str, Any]] = []
    for section, filename in SECTIONS:
        try:
            evidence = load_evidence(evidence_dir, filename)
        except ReportError as exc:
            if not allow_missing:
                raise
            evidence = {
                "verdict": "noise",
                "detail": f"{filename} not supplied to local report; not executed in this run",
                "failing": [],
            }
        rows.append(
            {
                "section": section,
                "evidence_file": filename,
                "verdict": evidence["verdict"],
                "detail": evidence["detail"],
                "failing": evidence["failing"],
                "status": status_from_verdict(evidence["verdict"]),
            }
        )
    return rows


def synthesize_suites(surfaces: list[dict[str, Any]]) -> list[dict[str, Any]]:
    return [
        {
            "id": f"HG-0{index + 3}",
            "name": f"{row['section']} surface evidence",
            "target": row["evidence_file"],
            "status": row["status"],
            "duration": 0.0,
            "detail": row["detail"],
        }
        for index, row in enumerate(surfaces)
    ]


def normalize_suites(run_data: dict[str, Any], surfaces: list[dict[str, Any]]) -> list[dict[str, Any]]:
    suites = run_data.get("suites")
    if not isinstance(suites, list) or not suites:
        return synthesize_suites(surfaces)
    normalized: list[dict[str, Any]] = []
    for index, raw in enumerate(suites):
        if not isinstance(raw, dict):
            raise ReportError(f"suites[{index}]: expected an object")
        status = str(raw.get("status", "FAIL")).upper()
        if status not in {"PASS", "FAIL", "NOISE"}:
            raise ReportError(f"suites[{index}]: invalid status {status!r}")
        normalized.append(
            {
                "id": str(raw.get("id", f"HG-{index + 1:02d}")),
                "name": str(raw.get("name", "unnamed suite")),
                "target": str(raw.get("target", "not supplied")),
                "status": status,
                "duration": float(raw.get("duration", 0.0) or 0.0),
                "detail": str(raw.get("detail", "")),
            }
        )
    return normalized


def build_report(
    run_data: dict[str, Any],
    surfaces: list[dict[str, Any]],
    evidence_dir: Path,
) -> dict[str, Any]:
    suites = normalize_suites(run_data, surfaces)
    passed = sum(1 for suite in suites if suite["status"] == "PASS")
    failed = sum(1 for suite in suites if suite["status"] == "FAIL")
    skipped = sum(1 for suite in suites if suite["status"] == "NOISE")
    if failed:
        overall = "FAIL"
    elif skipped:
        overall = "PASS_WITH_SKIPS"
    else:
        overall = "PASS"
    now = datetime.now().astimezone()
    return {
        "schema": SCHEMA,
        "timestamp": str(run_data.get("timestamp") or now.strftime("%Y%m%dT%H%M%S")),
        "iso_time": str(run_data.get("iso_time") or now.isoformat(timespec="seconds")),
        "target_directory": str(run_data.get("target_directory") or evidence_dir.parent.parent),
        "profile": str(run_data.get("profile") or "report-only"),
        "git": run_data.get("git") if isinstance(run_data.get("git"), dict) else {},
        "toolchain": run_data.get("toolchain") if isinstance(run_data.get("toolchain"), dict) else {},
        "evidence_dir": str(evidence_dir),
        "suites": suites,
        "surfaces": surfaces,
        "summary": {
            "total": len(suites),
            "passed": passed,
            "failed": failed,
            "skipped": skipped,
            "status": overall,
        },
        "boundary": BOUNDARY,
        "not_established": NOT_ESTABLISHED,
    }


def render_markdown(report: dict[str, Any]) -> str:
    summary = report["summary"]
    badge = "OK" if summary["status"] == "PASS" else ("FAIL" if summary["status"] == "FAIL" else "SKIPPED")
    lines = [
        "# PRIME Local Harness Verification Report",
        "",
        f"**Status**: {badge} — {status_badge(summary['status'])}  ",
        f"**Execution Timestamp**: `{report['iso_time']}`  ",
        f"**Runner Profile**: `{report['profile']}`  ",
        f"**Target Directory**: `{report['target_directory']}`  ",
        f"**Evidence Directory**: `{report['evidence_dir']}`",
        "",
        "This is local engineering evidence from the harness gates. It is not a chain verdict,",
        "governance approval, or generation-level DDC.",
        "",
        "---",
        "",
        "## 1. Executive Summary",
        "",
        "| Metric | Value | Status |",
        "| :--- | :--- | :--- |",
        f"| Gate suites | {summary['total']} | {status_badge(summary['status'])} |",
        f"| Suites passed | {summary['passed']} / {summary['total']} | {'PASS' if summary['failed'] == 0 else 'FAIL'} |",
        f"| Suites failed | {summary['failed']} | {'FAIL' if summary['failed'] else 'PASS'} |",
        f"| Suites skipped / noise | {summary['skipped']} | {'NOISE' if summary['skipped'] else 'PASS'} |",
        f"| Current-chain verdict | `{report['boundary']['current_chain_verdict']}` | pre-judge reporting state |",
        "",
        "---",
        "",
        "## 2. Gate Suite Matrix",
        "",
        "| Suite ID | Name | Target / Command | Result | Duration | Detail |",
        "| :--- | :--- | :--- | :--- | ---: | :--- |",
    ]
    for suite in report["suites"]:
        lines.append(
            f"| `{md_cell(suite['id'])}` | {md_cell(suite['name'])} | `{md_cell(suite['target'])}` | "
            f"{md_cell(suite['status'])} | {suite['duration']:.3f}s | {md_cell(suite['detail'])} |"
        )
    lines.extend(
        [
            "",
            "---",
            "",
            "## 3. Four-Surface Evidence",
            "",
            "| Section | Evidence File | Verdict | Detail | Failing Items |",
            "| :--- | :--- | :--- | :--- | :--- |",
        ]
    )
    for row in report["surfaces"]:
        failing = ", ".join(f"`{md_cell(item)}`" for item in row["failing"]) or "none"
        lines.append(
            f"| {md_cell(row['section'])} | `{md_cell(row['evidence_file'])}` | "
            f"`{md_cell(row['verdict'])}` | {md_cell(row['detail'])} | {failing} |"
        )
    lines.extend(
        [
            "",
            "---",
            "",
            "## 4. Local Git and Toolchain Context",
            "",
        ]
    )
    git = report["git"] or {"note": "git context not supplied"}
    for key in ("branch", "head", "remotes", "hooks_path"):
        if key in git:
            lines.append(f"- **git.{key}**: `{md_cell(git[key])}`")
    toolchain = report["toolchain"] or {"note": "toolchain context not supplied"}
    for key, value in toolchain.items():
        lines.append(f"- **toolchain.{key}**: `{md_cell(value)}`")
    lines.extend(
        [
            "",
            "A remote-free local repository is valid for this harness. No remote, merge, or",
            "governance action is implied by this report.",
            "",
            "---",
            "",
            "## 5. Boundary Statement",
            "",
            "```text",
            f"Current-chain verdict: {report['boundary']['current_chain_verdict']}",
            f"machine_usability: {report['boundary']['machine_usability']}",
            f"holo_regenerated: {report['boundary']['holo_regenerated']}",
            "```",
            "",
            "`NOT_EVALUATED` remains a pre-judge reporting state, not an eighth `VerdictKind`.",
            "Nothing in this report establishes:",
            "",
        ]
    )
    lines.extend(f"- {item}" for item in report["not_established"])
    return "\n".join(lines) + "\n"


def write_text(path: Path, text: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(text, encoding="utf-8", newline="\n")


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--evidence-dir", type=Path, required=True)
    parser.add_argument("--run-data", type=Path, help="JSON object with suites and context")
    parser.add_argument("--output-json", type=Path, required=True)
    parser.add_argument("--output-md", type=Path, required=True)
    parser.add_argument("--sticky-output", type=Path, help="also write the four-section sticky body")
    parser.add_argument("--allow-missing", action="store_true", help="render absent surfaces as NOISE")
    args = parser.parse_args()

    try:
        run_data = read_json(args.run_data, "run data")
        surfaces = collect_surfaces(args.evidence_dir, args.allow_missing)
        report = build_report(run_data, surfaces, args.evidence_dir)
    except (ReportError, ValueError) as exc:
        print(f"local report FAIL: {exc}", file=sys.stderr)
        return 1

    write_text(args.output_json, json.dumps(report, indent=2, sort_keys=True) + "\n")
    write_text(args.output_md, render_markdown(report))

    if args.sticky_output:
        try:
            write_text(args.sticky_output, render_sticky(args.evidence_dir))
        except ReportError as exc:
            print(f"sticky report FAIL: {exc}", file=sys.stderr)
            return 1

    summary = report["summary"]
    print(
        f"local report: {summary['status']} — {summary['passed']}/{summary['total']} suites passed, "
        f"{summary['failed']} failed, {summary['skipped']} skipped"
    )
    print(f"  JSON: {args.output_json}")
    print(f"  Markdown: {args.output_md}")
    return 1 if summary["status"] == "FAIL" else 0


if __name__ == "__main__":
    raise SystemExit(main())
