#!/usr/bin/env python3
"""Fail-then-pass self-tests for the replay identity gate (ADR-TH-0009)."""

from __future__ import annotations

import json
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

SCRIPT = Path(__file__).with_name("check_replay_identity.py")
ROOT = Path(__file__).resolve().parents[2]


class ReplayIdentityTests(unittest.TestCase):
    def setUp(self) -> None:
        self.temp = tempfile.TemporaryDirectory(prefix="prime-replay-self-test-", dir="/tmp/opencode")
        self.root = Path(self.temp.name)
        shutil.copy(ROOT / "benches" / "replay-identity.json", self.root / "identity.json")
        shutil.copy(ROOT / "apps/phase7-federation/docs/phase7-replay-statement.json", self.root / "statement.json")
        self.holo = self.root / "boundary.holo"
        shutil.copy(
            ROOT / "apps/phase7-federation/app/.prism/build/phase-7-federation-boundary.holo",
            self.holo,
        )
        self.cases = self.root / "cases.jsonl"
        identity = json.loads((self.root / "identity.json").read_text(encoding="utf-8"))
        rows = []
        for code, count in {"0": 18, "1": 18, "2": 1, "3": 1, "4": 2, "5": 49, "6": 1}.items():
            rows.extend({"code": int(code), "name": f"case-{code}-{index}"} for index in range(count))
        for probe in identity["expected"]["selector_probes"]:
            for row in rows:
                if row["code"] == probe["code"]:
                    row["vector"] = probe["vector"]
                    row["expected_text"] = probe["expected_text"]
                    break
        self.cases.write_text("\n".join(json.dumps(row) for row in rows) + "\n", encoding="utf-8")

    def tearDown(self) -> None:
        self.temp.cleanup()

    def run_gate(self) -> subprocess.CompletedProcess[str]:
        import os
        env = {**os.environ, "PATH": f"{ROOT / 'scripts'}:{os.environ.get('PATH', '')}"}
        return subprocess.run(
            [
                sys.executable,
                str(SCRIPT),
                "--identity", str(self.root / "identity.json"),
                "--statement", str(self.root / "statement.json"),
                "--cases", str(self.cases),
                "--holo", str(self.holo),
            ],
            capture_output=True,
            text=True,
            check=False,
            env=env,
        )

    def test_frozen_case_stream_passes(self) -> None:
        result = self.run_gate()
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn("all seven codes", result.stdout)

    def test_selector_precedence_corruption_is_named_and_fails(self) -> None:
        rows = [json.loads(line) for line in self.cases.read_text(encoding="utf-8").splitlines()]
        for row in rows:
            if row.get("name") == "case-3-0":  # crossing-witnessed probe
                row["code"] = 6  # planted: impassable moved ahead of witnessed
                row["name"] = "planted-selector-precedence-change"
        self.cases.write_text("\n".join(json.dumps(row) for row in rows) + "\n", encoding="utf-8")
        result = self.run_gate()
        self.assertEqual(result.returncode, 1)
        self.assertIn("selector probe crossing-witnessed", result.stderr)
        self.assertIn("expected code 3", result.stderr)
        self.assertIn("observed 6", result.stderr)

    def test_wrong_holo_digest_fails_and_names_both_values(self) -> None:
        identity = json.loads((self.root / "identity.json").read_text(encoding="utf-8"))
        identity["expected"]["holo_blake3"] = "0" * 64
        (self.root / "identity.json").write_text(json.dumps(identity), encoding="utf-8")
        result = self.run_gate()
        self.assertEqual(result.returncode, 1)
        self.assertIn("holo blake3: expected " + "0" * 64, result.stderr)
        self.assertIn("f51a12e15db25857eda36453d5f87a51fea1e3128ade5e00ad8795c68bdaae41", result.stderr)
        report = json.loads((self.root / "report.json").read_text(encoding="utf-8")) if (self.root / "report.json").is_file() else {}
        # Identity comparison is not a claim about soundness or DDC.
        self.assertTrue(not report or "generation-level DDC" in report["not_established"])

    def test_history_digest_change_fails(self) -> None:
        statement = json.loads((self.root / "statement.json").read_text(encoding="utf-8"))
        statement["predicate"]["histories"][0]["digest"]["sha256"] = "0" * 64
        (self.root / "statement.json").write_text(json.dumps(statement), encoding="utf-8")
        result = self.run_gate()
        self.assertEqual(result.returncode, 1)
        self.assertIn("history digest", result.stderr)


if __name__ == "__main__":
    unittest.main()
