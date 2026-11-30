#!/usr/bin/env python3
"""Replay-identity gate for the frozen Phase 7 exchange evidence (ADR-TH-0007).

This compares *identity and declared scope* only: case count, verdict-code
histogram, divergence count, statement digests, and the sampled/exhaustive
label. It does not re-run judge semantics, attest a boundary crossing, or turn
90 sampled cases into exhaustive coverage of 3^35 selectors.
"""

from __future__ import annotations

import argparse
import collections
import json
import subprocess
import sys
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[2]
IDENTITY = ROOT / "benches" / "replay-identity.json"
STATEMENT = ROOT / "apps" / "phase7-federation" / "docs" / "phase7-replay-statement.json"
HOLO = ROOT / "apps" / "phase7-federation" / "app" / ".prism" / "build" / "phase-7-federation-boundary.holo"


class IdentityError(Exception):
    """A structural or semantic mismatch in the replay identity record."""


def _load_json(path: Path) -> dict[str, Any]:
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as exc:
        raise IdentityError(f"{path}: cannot read JSON: {exc}") from exc
    if not isinstance(data, dict):
        raise IdentityError(f"{path}: top-level JSON must be an object")
    return data


def _require(condition: bool, message: str) -> None:
    if not condition:
        raise IdentityError(message)


def load_identity(path: Path = IDENTITY) -> dict[str, Any]:
    data = _load_json(path)
    _require(data.get("schema") == "prime/replay-identity/1", f"{path}: wrong schema")
    expected = data.get("expected")
    _require(isinstance(expected, dict), f"{path}: expected must be an object")
    fields = (
        "cases",
        "histogram",
        "divergence_count",
        "recording_sha256",
        "history_sha256",
        "holo_blake3",
        "scope",
    )
    for field in fields:
        _require(field in expected, f"{path}: expected.{field} is missing")
    _require(isinstance(expected["cases"], int) and expected["cases"] > 0, f"{path}: invalid cases")
    _require(isinstance(expected["histogram"], dict), f"{path}: invalid histogram")
    _require(
        all(isinstance(key, str) and isinstance(value, int) for key, value in expected["histogram"].items()),
        f"{path}: histogram must map string verdict codes to integer counts",
    )
    _require(expected["divergence_count"] == 0, f"{path}: frozen divergence count must be zero")
    _require(
        expected["scope"] == "90 sampled cases, all seven codes covered",
        f"{path}: scope must remain the sampled, seven-code claim",
    )
    probes = expected.get("selector_probes")
    _require(isinstance(probes, list) and len(probes) >= 3, f"{path}: selector_probes must have at least three probes")
    for probe in probes:
        _require(isinstance(probe, dict), f"{path}: invalid selector probe")
        _require(isinstance(probe.get("name"), str), f"{path}: probe name missing")
        _require(isinstance(probe.get("vector"), str), f"{path}: probe vector missing")
        _require(isinstance(probe.get("code"), int), f"{path}: probe code missing")
        _require(isinstance(probe.get("expected_text"), str), f"{path}: probe expected_text missing")
    return expected


def load_statement(path: Path = STATEMENT) -> dict[str, Any]:
    data = _load_json(path)
    _require(
        data.get("predicateType") == "https://uor.foundation/prism/replay/v1",
        f"{path}: wrong replay predicate type",
    )
    predicate = data.get("predicate")
    _require(isinstance(predicate, dict), f"{path}: predicate must be an object")
    _require(predicate.get("divergenceCount") == 0, f"{path}: divergenceCount must be zero")
    histories = predicate.get("histories")
    _require(isinstance(histories, list) and len(histories) == 1, f"{path}: expected one history entry")
    history = histories[0]
    digest = history.get("digest") if isinstance(history, dict) else None
    _require(isinstance(digest, dict), f"{path}: history digest is missing")
    _require(history.get("divergences") == 0, f"{path}: history divergences must be zero")
    return {
        "history_sha256": digest.get("sha256"),
        "events": history.get("events"),
        "model_sha256": predicate.get("model", {}).get("sha256"),
        "guest_sha256": data.get("subject", [{}])[0].get("digest", {}).get("sha256"),
    }


def load_holo_digest(path: Path = HOLO) -> str:
    """Ask prism-code inspect for the artifact's BLAKE3 label.

    This is an artifact-identity comparison only. It does not establish that the
    guest or its proof record is sound, nor a generation-level DDC.
    """
    if not path.is_file():
        raise IdentityError(f"holo artifact missing: {path}")
    try:
        result = subprocess.run(
            ["prism-code", "inspect", str(path), "--json"],
            capture_output=True,
            text=True,
            timeout=60,
            check=False,
        )
    except (OSError, subprocess.SubprocessError) as exc:
        raise IdentityError(f"prism-code inspect failed: {exc}") from exc
    if result.returncode != 0:
        raise IdentityError(f"prism-code inspect exit {result.returncode}: {result.stderr.strip()}")
    try:
        data = json.loads(result.stdout)
        digest = data["digest"]["blake3"]
    except (json.JSONDecodeError, KeyError, TypeError) as exc:
        raise IdentityError("prism-code inspect did not report digest.blake3") from exc
    if not isinstance(digest, str) or len(digest) != 64:
        raise IdentityError(f"invalid holo BLAKE3 label: {digest!r}")
    return digest


def check_cases_file(path: Path, expected: dict[str, Any]) -> dict[str, Any]:
    rows = []
    try:
        for line_number, line in enumerate(path.read_text(encoding="utf-8").splitlines(), 1):
            if not line.strip():
                continue
            try:
                rows.append(json.loads(line))
            except json.JSONDecodeError as exc:
                raise IdentityError(f"{path}:{line_number}: invalid JSON line: {exc}") from exc
    except OSError as exc:
        raise IdentityError(f"{path}: cannot read cases: {exc}") from exc
    _require(bool(rows), f"{path}: no cases")
    histogram = collections.Counter(row.get("code") for row in rows if isinstance(row, dict))
    observed = {str(key): int(value) for key, value in sorted(histogram.items(), key=lambda item: str(item[0]))}
    probes: dict[str, Any] = {}
    for probe in expected["selector_probes"]:
        matches = [
            row for row in rows
            if isinstance(row, dict) and row.get("vector") == probe["vector"]
        ]
        if matches:
            probes[probe["name"]] = {
                "code": matches[0].get("code"),
                "expected_text": matches[0].get("expected_text"),
            }
        else:
            probes[probe["name"]] = {"code": None, "expected_text": None, "missing": True}
    report = {
        "source": str(path),
        "cases": len(rows),
        "histogram": observed,
        "divergence_count": expected["divergence_count"],
        "selector_probes": probes,
    }
    return report


def evaluate(
    expected: dict[str, Any],
    statement: dict[str, Any],
    cases: dict[str, Any],
    holo_blake3: str,
) -> list[str]:
    errors: list[str] = []
    if cases["cases"] != expected["cases"]:
        errors.append(f"case count: expected {expected['cases']}, observed {cases['cases']}")
    if cases["histogram"] != expected["histogram"]:
        errors.append(
            f"verdict histogram: expected {expected['histogram']}, observed {cases['histogram']}"
        )
    missing = sorted(set("0123456") - set(expected["histogram"]))
    if missing:
        errors.append(f"frozen record does not cover all seven verdict codes; missing {missing}")
    if statement["history_sha256"] != expected["history_sha256"]:
        errors.append(
            f"history digest: expected {expected['history_sha256']}, observed {statement['history_sha256']}"
        )
    if statement["events"] != expected["cases"]:
        errors.append(f"statement events: expected {expected['cases']}, observed {statement['events']}")
    if holo_blake3 != expected["holo_blake3"]:
        errors.append(f"holo blake3: expected {expected['holo_blake3']}, observed {holo_blake3}")
    for probe in expected["selector_probes"]:
        observed = cases.get("selector_probes", {}).get(probe["name"], {})
        if observed.get("code") != probe["code"] or observed.get("expected_text") != probe["expected_text"]:
            errors.append(
                f"selector probe {probe['name']}: expected code {probe['code']} / "
                f"{probe['expected_text']!r}, observed {observed.get('code')} / {observed.get('expected_text')!r}"
            )
    return errors


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--identity", type=Path, default=IDENTITY)
    parser.add_argument("--statement", type=Path, default=STATEMENT)
    parser.add_argument("--cases", type=Path, help="optional JSONL output of phase7-differential")
    parser.add_argument("--holo", type=Path, default=HOLO, help="phase 7 holo artifact to identify")
    parser.add_argument("--report", type=Path, help="write a JSON report")
    args = parser.parse_args()
    try:
        expected = load_identity(args.identity)
        statement = load_statement(args.statement)
        observed_holo = load_holo_digest(args.holo)
        cases_report = check_cases_file(args.cases, expected) if args.cases else None
        errors = evaluate(expected, statement, cases_report, observed_holo) if cases_report else []
    except IdentityError as exc:
        report = {
            "schema": "prime/replay-identity-check/1",
            "verdict": "fail",
            "errors": [str(exc)],
        }
        if args.report:
            args.report.parent.mkdir(parents=True, exist_ok=True)
            args.report.write_text(json.dumps(report, indent=2, sort_keys=True) + "\n", encoding="utf-8")
        print(f"replay identity FAIL: {exc}", file=sys.stderr)
        return 1

    report_body = {
        "schema": "prime/replay-identity-check/1",
        "verdict": "pass" if not errors else "fail",
        "scope": expected["scope"],
        "expected": expected,
        "statement": statement,
        "observed_holo_blake3": observed_holo,
        "cases": cases_report,
        "errors": errors,
        "not_established": [
            "exhaustive coverage of 3^35 selectors",
            "generation-level DDC",
            "receipt soundness",
            "boundary crossing",
            "current-chain evaluation",
        ],
    }
    if args.report:
        args.report.parent.mkdir(parents=True, exist_ok=True)
        args.report.write_text(json.dumps(report_body, indent=2, sort_keys=True) + "\n", encoding="utf-8")
    if errors:
        for error in errors:
            print(f"replay identity FAIL: {error}", file=sys.stderr)
        return 1
    print(
        f"replay identity: pass — {expected['cases']} sampled cases, all seven codes, "
        f"divergenceCount=0, history {expected['history_sha256'][:12]}…"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
