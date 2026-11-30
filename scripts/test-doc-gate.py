#!/usr/bin/env python3
"""Fail-then-pass self-tests for the documentation gate (ADR-TH-0009)."""

from __future__ import annotations

import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
GENERATOR = ROOT / "scripts" / "generate-docs.py"
SAMPLES = ROOT / "scripts" / "check-doc-samples.py"
LINKS = ROOT / "scripts" / "check-doc-links.py"


class DocGateTests(unittest.TestCase):
    def setUp(self) -> None:
        self.temp = tempfile.TemporaryDirectory(prefix="prime-doc-self-test-", dir="/tmp/opencode")
        self.root = Path(self.temp.name)
        (self.root / "benches").mkdir()
        (self.root / "docs" / "harness").mkdir(parents=True)
        (self.root / "crates" / "phase6-audit" / "src").mkdir(parents=True)
        (self.root / "crates" / "phase7-federation" / "src").mkdir(parents=True)
        shutil.copy(ROOT / "benches" / "benchmark-config.toml", self.root / "benches")
        shutil.copy(
            ROOT / "docs" / "harness" / "EXECUTABLE-SAMPLES.md",
            self.root / "docs" / "harness",
        )

    def tearDown(self) -> None:
        self.temp.cleanup()

    def generate(self, out: Path) -> subprocess.CompletedProcess[str]:
        return subprocess.run(
            [sys.executable, str(GENERATOR), "--root", str(self.root), "--out-dir", str(out)],
            capture_output=True,
            text=True,
            check=False,
        )

    def test_planted_undocumented_symbol_fails_drift_and_is_named(self) -> None:
        committed = self.root / "docs" / "generated"
        self.assertEqual(self.generate(committed).returncode, 0)
        planted = "planted_undocumented_symbol"
        (self.root / "crates" / "phase6-audit" / "src" / "planted.rs").write_text(
            f"pub fn {planted}() {{}}\n", encoding="utf-8"
        )
        regenerated = self.root / "regenerated"
        self.assertEqual(self.generate(regenerated).returncode, 0)
        committed_api = (committed / "crate-api.md").read_text(encoding="utf-8")
        regenerated_api = (regenerated / "crate-api.md").read_text(encoding="utf-8")
        self.assertNotIn(planted, committed_api)
        self.assertIn(planted, regenerated_api)
        self.assertNotEqual(committed_api, regenerated_api)
        # Removing the planted symbol restores parity for the same gate.
        (self.root / "crates" / "phase6-audit" / "src" / "planted.rs").unlink()
        fixed = self.root / "fixed"
        self.assertEqual(self.generate(fixed).returncode, 0)
        self.assertEqual(
            (committed / "crate-api.md").read_text(encoding="utf-8"),
            (fixed / "crate-api.md").read_text(encoding="utf-8"),
        )

    def test_removed_function_sample_fails_and_names_block(self) -> None:
        doc = self.root / "docs" / "harness" / "bad-sample.md"
        doc.write_text(
            "```bash-run\npython3 -c 'import definitely_missing_prime_module'\n```\n",
            encoding="utf-8",
        )
        result = subprocess.run(
            [sys.executable, str(SAMPLES), "--root", str(self.root), "--doc", str(doc)],
            capture_output=True,
            text=True,
            check=False,
        )
        self.assertEqual(result.returncode, 1)
        self.assertIn("bad-sample.md#block-1", result.stderr)

    def test_broken_relative_link_fails_and_names_path(self) -> None:
        doc = self.root / "docs" / "harness" / "bad-link.md"
        doc.write_text("[missing](./does-not-exist.md)\n", encoding="utf-8")
        result = subprocess.run(
            [sys.executable, str(LINKS), "--root", str(self.root), "--doc", str(doc)],
            capture_output=True,
            text=True,
            check=False,
        )
        self.assertEqual(result.returncode, 1)
        self.assertIn("does-not-exist.md", result.stderr)


if __name__ == "__main__":
    unittest.main()
