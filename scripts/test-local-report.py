#!/usr/bin/env python3
"""Self-tests for the local human-readable report generator."""

from __future__ import annotations

import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

SCRIPTS = Path(__file__).resolve().parent
ROOT = SCRIPTS.parent


EVIDENCE = {
    "kani.json": {"verdict": "pass", "detail": "34 harnesses proved, 0 failed", "failing": []},
    "performance.json": {"verdict": "pass", "detail": "runner=shared threshold=50%", "failing": []},
    "replay.json": {"verdict": "pass", "detail": "scope=90 sampled cases", "failing": []},
    "docs.json": {"verdict": "pass", "detail": "drift clean", "failing": []},
}


def write_evidence(directory: Path, overrides: dict[str, dict] | None = None) -> None:
    directory.mkdir(parents=True, exist_ok=True)
    payload = dict(EVIDENCE)
    if overrides:
        payload.update(overrides)
    for name, data in payload.items():
        (directory / name).write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8")


def write_run_data(path: Path, statuses: tuple[str, ...]) -> None:
    suites = [
        {
            "id": f"HG-0{index + 1}",
            "name": f"suite {index + 1}",
            "target": "test command",
            "status": status,
            "duration": 0.01,
            "detail": f"detail {index + 1}",
        }
        for index, status in enumerate(statuses)
    ]
    path.write_text(json.dumps({"timestamp": "TESTTIME", "profile": "full", "suites": suites}) + "\n", encoding="utf-8")


def invoke(*args: str) -> subprocess.CompletedProcess[str]:
    return subprocess.run(
        [sys.executable, str(SCRIPTS / "generate-local-report.py"), *args],
        cwd=ROOT,
        text=True,
        capture_output=True,
        check=False,
    )


class LocalReportTests(unittest.TestCase):
    def test_passing_run_generates_markdown_json_and_sticky_report(self) -> None:
        with tempfile.TemporaryDirectory() as temp:
            base = Path(temp)
            evidence = base / "evidence"
            write_evidence(evidence)
            run_data = base / "run-data.json"
            write_run_data(run_data, ("PASS", "PASS"))
            out_json = base / "report.json"
            out_md = base / "report.md"
            sticky = base / "sticky.md"
            result = invoke(
                "--evidence-dir", str(evidence),
                "--run-data", str(run_data),
                "--output-json", str(out_json),
                "--output-md", str(out_md),
                "--sticky-output", str(sticky),
            )
            self.assertEqual(result.returncode, 0, result.stderr)
            report = json.loads(out_json.read_text(encoding="utf-8"))
            self.assertEqual(report["summary"]["status"], "PASS")
            self.assertIn("# PRIME Local Harness Verification Report", out_md.read_text(encoding="utf-8"))
            body = sticky.read_text(encoding="utf-8")
            for section in ("## Verification", "## Performance", "## Agreement", "## Documentation"):
                self.assertIn(section, body)

    def test_planted_failure_is_not_reported_as_pass(self) -> None:
        with tempfile.TemporaryDirectory() as temp:
            base = Path(temp)
            evidence = base / "evidence"
            write_evidence(
                evidence,
                {
                    "performance.json": {
                        "verdict": "regress",
                        "detail": "runner=shared threshold=50%",
                        "failing": ["phase7-selector/verdict_from_digits-35"],
                    }
                },
            )
            run_data = base / "run-data.json"
            write_run_data(run_data, ("PASS", "FAIL"))
            out_json = base / "report.json"
            out_md = base / "report.md"
            result = invoke(
                "--evidence-dir", str(evidence),
                "--run-data", str(run_data),
                "--output-json", str(out_json),
                "--output-md", str(out_md),
            )
            self.assertEqual(result.returncode, 1)
            report = json.loads(out_json.read_text(encoding="utf-8"))
            self.assertEqual(report["summary"]["status"], "FAIL")
            text = out_md.read_text(encoding="utf-8")
            self.assertIn("phase7-selector/verdict_from_digits-35", text)
            self.assertIn("Status**: FAIL", text)

    def test_noise_surface_is_not_counted_as_a_pass(self) -> None:
        with tempfile.TemporaryDirectory() as temp:
            base = Path(temp)
            evidence = base / "evidence"
            write_evidence(
                evidence,
                {
                    "kani.json": {
                        "verdict": "noise",
                        "detail": "kani skipped by runner profile fast",
                        "failing": [],
                    }
                },
            )
            run_data = base / "run-data.json"
            write_run_data(run_data, ("PASS", "NOISE"))
            out_json = base / "report.json"
            out_md = base / "report.md"
            result = invoke(
                "--evidence-dir", str(evidence),
                "--run-data", str(run_data),
                "--output-json", str(out_json),
                "--output-md", str(out_md),
            )
            self.assertEqual(result.returncode, 0, result.stderr)
            report = json.loads(out_json.read_text(encoding="utf-8"))
            self.assertEqual(report["summary"]["status"], "PASS_WITH_SKIPS")
            self.assertEqual(report["summary"]["skipped"], 1)
            self.assertIn("kani skipped by runner profile fast", out_md.read_text(encoding="utf-8"))

    def test_missing_evidence_fails_loudly_unless_explicitly_allowed(self) -> None:
        with tempfile.TemporaryDirectory() as temp:
            base = Path(temp)
            evidence = base / "evidence"
            write_evidence(evidence)
            (evidence / "kani.json").unlink()
            out_json = base / "report.json"
            out_md = base / "report.md"
            result = invoke(
                "--evidence-dir", str(evidence),
                "--output-json", str(out_json),
                "--output-md", str(out_md),
            )
            self.assertEqual(result.returncode, 1)
            self.assertIn("kani.json", result.stderr)

            allowed = invoke(
                "--evidence-dir", str(evidence),
                "--output-json", str(out_json),
                "--output-md", str(out_md),
                "--allow-missing",
            )
            self.assertEqual(allowed.returncode, 0, allowed.stderr)
            report = json.loads(out_json.read_text(encoding="utf-8"))
            self.assertEqual(report["summary"]["status"], "PASS_WITH_SKIPS")
            self.assertTrue(report["surfaces"][0]["verdict"] == "noise")


if __name__ == "__main__":
    unittest.main(verbosity=2)
