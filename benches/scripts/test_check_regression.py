#!/usr/bin/env python3
"""Self-tests for the statistical gate (ADR-TH-0009)."""

from __future__ import annotations

import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

SCRIPT = Path(__file__).with_name("check_regression.py")

CONFIG = """
runner_class = "shared"
threshold_pct = 50
baseline_name = "prime-harness-baseline"
scope = "focused PR subset; full suite is dashboard-only on main"
focused_benchmarks = ["phase6-selector/verdict_from_digits-22"]
"""


class GateTests(unittest.TestCase):
    def setUp(self) -> None:
        self.temp = tempfile.TemporaryDirectory()
        self.root = Path(self.temp.name)
        self.config = self.root / "benchmark-config.toml"
        self.config.write_text(CONFIG, encoding="utf-8")

    def tearDown(self) -> None:
        self.temp.cleanup()

    def run_gate(self, rows: object, *, config: Path | None = None) -> tuple[int, Path]:
        input_path = self.root / "input.json"
        report = self.root / "performance.json"
        input_path.write_text(json.dumps({"benchmarks": rows}), encoding="utf-8")
        result = subprocess.run(
            [
                sys.executable,
                str(SCRIPT),
                "--config",
                str(config or self.config),
                "--input",
                str(input_path),
                "--report",
                str(report),
            ],
            capture_output=True,
            text=True,
            check=False,
        )
        return result.returncode, report

    @staticmethod
    def row(name: str, lower: float, upper: float = 0.25) -> dict[str, object]:
        return {
            "name": name,
            "baseline": "100 ns",
            "pr": "115 ns",
            "ci_lower_bound": lower,
            "ci_upper_bound": upper,
        }

    def test_no_regression_exits_zero_and_names_ci(self) -> None:
        code, report = self.run_gate([self.row("phase6-selector/verdict_from_digits-22", 0.20)])
        self.assertEqual(code, 0)
        data = json.loads(report.read_text(encoding="utf-8"))
        self.assertEqual(data["verdict"], "pass")
        self.assertIn("ci_lower_bound_text", data["benchmarks"][0])

    def test_slowdown_beyond_threshold_exits_one_and_names_benchmark(self) -> None:
        code, report = self.run_gate(
            [self.row("phase6-selector/verdict_from_digits-22", 0.60, 0.70)]
        )
        self.assertEqual(code, 1)
        data = json.loads(report.read_text(encoding="utf-8"))
        self.assertEqual(data["verdict"], "regress")
        self.assertEqual(data["failing"], ["phase6-selector/verdict_from_digits-22"])

    def test_missing_lower_bound_is_configuration_error_not_pass(self) -> None:
        code, report = self.run_gate([{"name": "phase6-selector/verdict_from_digits-22"}])
        self.assertEqual(code, 2)
        data = json.loads(report.read_text(encoding="utf-8"))
        self.assertEqual(data["verdict"], "noise/config")

    def test_inverted_confidence_interval_is_configuration_error(self) -> None:
        code, _ = self.run_gate(
            [self.row("phase6-selector/verdict_from_digits-22", 0.70, 0.20)]
        )
        self.assertEqual(code, 2)

    def test_shared_runner_threshold_change_is_configuration_error(self) -> None:
        bad = self.root / "bad.toml"
        bad.write_text(CONFIG.replace("threshold_pct = 50", "threshold_pct = 10"), encoding="utf-8")
        code, _ = self.run_gate(
            [self.row("phase6-selector/verdict_from_digits-22", 0.20)], config=bad
        )
        self.assertEqual(code, 2)


if __name__ == "__main__":
    unittest.main()
