#!/usr/bin/env python3
"""Fail-then-pass self-tests for the CI topology gate (ADR-TH-0009)."""

from __future__ import annotations

import copy
import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parent.parent
CHECKER = ROOT / "scripts" / "check_ci_topology.py"
WORKFLOW = ROOT / ".github" / "workflows" / "prime-harness.yml"


class TopologyTests(unittest.TestCase):
    def setUp(self) -> None:
        self.temp = tempfile.TemporaryDirectory(prefix="prime-ci-self-test-", dir="/tmp/opencode")
        self.root = Path(self.temp.name)
        self.workflow_text = WORKFLOW.read_text(encoding="utf-8")
        self.protection = self.root / "protection.json"
        self.protection.write_text(
            json.dumps({"required_status_checks": ["check", "test", "kani", "bench", "replay", "docs"]}),
            encoding="utf-8",
        )

    def tearDown(self) -> None:
        self.temp.cleanup()

    def with_graph_comment(self, text: str) -> str:
        header = "\n".join(
            line for line in self.workflow_text.splitlines() if line.startswith("#")
        )
        return header + "\n" + text

    def run_check(self, text: str | None = None, protection: Path | None = None):
        workflow = self.root / "prime-harness.yml"
        workflow.write_text(text or self.workflow_text, encoding="utf-8")
        command = [sys.executable, str(CHECKER), "--workflow", str(workflow)]
        if protection:
            command += ["--protection", str(protection)]
        return subprocess.run(command, capture_output=True, text=True, check=False)

    def test_committed_topology_with_full_protection_passes(self) -> None:
        result = self.run_check(protection=self.protection)
        self.assertEqual(result.returncode, 0, result.stderr)

    def test_missing_required_check_simulation_fails_and_names_it(self) -> None:
        partial = self.root / "partial-protection.json"
        partial.write_text(
            json.dumps({"required_status_checks": ["check", "test", "bench", "replay", "docs"]}),
            encoding="utf-8",
        )
        result = self.run_check(protection=partial)
        self.assertEqual(result.returncode, 1)
        self.assertIn("missing required checks: kani", result.stderr)
        self.assertIn("ALLOW merge", result.stderr)

    def test_removing_docs_from_graph_fails(self) -> None:
        data = yaml.safe_load(self.workflow_text)
        mutated = copy.deepcopy(data)
        del mutated["jobs"]["docs"]
        result = self.run_check(text=self.with_graph_comment(yaml.safe_dump(mutated, sort_keys=False)))
        self.assertEqual(result.returncode, 1)
        self.assertIn("job set", result.stderr)

    def test_writing_pr_from_fast_job_fails(self) -> None:
        data = yaml.safe_load(self.workflow_text)
        mutated = copy.deepcopy(data)
        mutated["jobs"]["test"]["permissions"] = {"contents": "read", "pull-requests": "write"}
        result = self.run_check(text=self.with_graph_comment(yaml.safe_dump(mutated, sort_keys=False)))
        self.assertEqual(result.returncode, 1)
        self.assertIn("only pr-report may write", result.stderr)


if __name__ == "__main__":
    unittest.main()
