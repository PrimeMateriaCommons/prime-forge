#!/usr/bin/env python3
"""Fail-then-pass self-tests for the sticky PR report (ADR-TH-0009)."""

from __future__ import annotations

import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
GENERATOR = ROOT / "scripts" / "generate-pr-report.py"
STICKY = ROOT / "scripts" / "sticky-comment.mjs"


class ReportTests(unittest.TestCase):
    def setUp(self) -> None:
        self.temp = tempfile.TemporaryDirectory(prefix="prime-report-self-test-", dir="/tmp/opencode")
        self.root = Path(self.temp.name)
        self.evidence = self.root / "evidence"
        self.evidence.mkdir()
        self.good = {
            "kani.json": {"verdict": "pass", "detail": "19 harnesses proved, 0 failed"},
            "performance.json": {"verdict": "pass", "detail": "focused CI lower bounds within 50%"},
            "replay.json": {"verdict": "pass", "detail": "90 sampled cases, divergenceCount=0"},
            "docs.json": {"verdict": "pass", "detail": "drift clean, 3 samples, 0 broken links"},
        }
        self.write_evidence(self.good)

    def tearDown(self) -> None:
        self.temp.cleanup()

    def write_evidence(self, values: dict[str, object]) -> None:
        for name, body in values.items():
            (self.evidence / name).write_text(json.dumps(body), encoding="utf-8")

    def generate(self) -> subprocess.CompletedProcess[str]:
        output = self.root / "report.md"
        result = subprocess.run(
            [sys.executable, str(GENERATOR), "--evidence-dir", str(self.evidence), "--output", str(output)],
            capture_output=True,
            text=True,
            check=False,
        )
        return result

    def test_all_pass_has_exactly_four_sections(self) -> None:
        result = self.generate()
        self.assertEqual(result.returncode, 0, result.stderr)
        body = (self.root / "report.md").read_text(encoding="utf-8")
        headings = [line for line in body.splitlines() if line.startswith("## ")]
        self.assertEqual(
            headings,
            ["## PRIME harness report", "## Verification", "## Performance", "## Agreement", "## Documentation"],
        )
        self.assertIn("not a chain verdict", body)

    def test_missing_failing_item_fails_generation(self) -> None:
        bad = dict(self.good)
        bad["performance.json"] = {"verdict": "regress", "detail": "slow", "failing": []}
        self.write_evidence(bad)
        result = self.generate()
        self.assertEqual(result.returncode, 1)
        self.assertIn("performance.json: regress must name at least one failing item", result.stderr)

    def test_later_push_updates_existing_comment_and_names_failure(self) -> None:
        self.assertEqual(self.generate().returncode, 0)
        body = (self.root / "report.md").read_text(encoding="utf-8")
        later = dict(self.good)
        later["performance.json"] = {
            "verdict": "regress",
            "detail": "95% CI lower bound 62% above baseline",
            "failing": ["phase7-selector/verdict_from_digits-35"],
        }
        self.write_evidence(later)
        self.assertEqual(self.generate().returncode, 0)
        later_body = (self.root / "report.md").read_text(encoding="utf-8")
        state = {
            "body": later_body,
            "comments": [
                {"id": 101, "body": "unrelated reviewer comment"},
                {"id": 202, "body": body},
            ],
        }
        state_path = self.root / "state.json"
        state_path.write_text(json.dumps(state), encoding="utf-8")
        result = subprocess.run(
            ["node", str(STICKY), "--plan", str(state_path)],
            capture_output=True,
            text=True,
            check=False,
        )
        self.assertEqual(result.returncode, 0, result.stderr)
        plan = json.loads(result.stdout)
        self.assertEqual(plan["action"], "update")
        self.assertEqual(plan["id"], 202)
        self.assertEqual(plan["sections"], ["Verification", "Performance", "Agreement", "Documentation"])
        self.assertIn("phase7-selector/verdict_from_digits-35", plan["body"])
        self.assertIn("`regress`", plan["body"].split("## Performance")[1].split("## Agreement")[0])

    def test_first_push_plans_create(self) -> None:
        self.assertEqual(self.generate().returncode, 0)
        state = {
            "body": (self.root / "report.md").read_text(encoding="utf-8"),
            "comments": [{"id": 1, "body": "no marker here"}],
        }
        state_path = self.root / "state.json"
        state_path.write_text(json.dumps(state), encoding="utf-8")
        result = subprocess.run(
            ["node", str(STICKY), "--plan", str(state_path)],
            capture_output=True,
            text=True,
            check=False,
        )
        self.assertEqual(json.loads(result.stdout)["action"], "create")


if __name__ == "__main__":
    unittest.main()
