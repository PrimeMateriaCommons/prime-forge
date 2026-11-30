#!/usr/bin/env python3
"""Fail-closed tests for the current-chain §3 freeze helper."""

from __future__ import annotations

import importlib.util
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

SCRIPTS = Path(__file__).resolve().parent
ROOT = SCRIPTS.parent
SCRIPT = SCRIPTS / "current-chain-freeze.py"


def load_module() -> object:
    spec = importlib.util.spec_from_file_location("prime_current_chain_freeze", SCRIPT)
    if spec is None or spec.loader is None:
        raise AssertionError("cannot load freeze module")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def make_root(base: Path) -> Path:
    root = base / "PRIME"
    (root / "crates").mkdir(parents=True)
    (root / "apps" / "phase7-federation").mkdir(parents=True)
    (root / "crates" / "Cargo.toml").write_text("[workspace]\n", encoding="utf-8")
    (root / "apps" / "phase7-federation" / "PHASE7-SUPPLEMENT.md").write_text("marker\n", encoding="utf-8")
    return root


def write_gate_refs(root: Path) -> dict[str, Path]:
    paths = {}
    for name in ("g1.md", "g2.md", "g2-ddc.md"):
        path = root / name
        path.write_text(f"{name} reference\n", encoding="utf-8")
        paths[name] = path
    return paths


def invoke(root: Path, package: Path, refs: dict[str, Path]) -> subprocess.CompletedProcess[str]:
    return subprocess.run(
        [
            sys.executable,
            str(SCRIPT),
            "--root", str(root),
            "--package", str(package),
            "--g1-record", str(refs["g1.md"]),
            "--g2-record", str(refs["g2.md"]),
            "--g2-ddc-record", str(refs["g2-ddc.md"]),
        ],
        cwd=ROOT,
        text=True,
        capture_output=True,
        check=False,
    )


class FreezeTests(unittest.TestCase):
    def test_missing_root_marker_stops_before_evidence_write(self) -> None:
        with tempfile.TemporaryDirectory() as temp:
            base = Path(temp)
            root = base / "PRIME"
            root.mkdir()
            package = root / "package.json"
            package.write_text("{}\n", encoding="utf-8")
            refs = write_gate_refs(root)
            result = invoke(root, package, refs)
            self.assertEqual(result.returncode, 1)
            self.assertIn("missing crates/Cargo.toml", result.stderr)
            self.assertFalse((root / "docs" / "evidence").exists())

    def test_package_outside_prime_stops(self) -> None:
        with tempfile.TemporaryDirectory() as temp:
            base = Path(temp)
            root = make_root(base)
            outside = base / "outside.json"
            outside.write_text("{}\n", encoding="utf-8")
            refs = write_gate_refs(root)
            result = invoke(root, outside, refs)
            self.assertEqual(result.returncode, 1)
            self.assertIn("package is outside PRIME", result.stderr)
            self.assertFalse((root / "docs" / "evidence").exists())

    def test_gate_reference_outside_prime_stops(self) -> None:
        with tempfile.TemporaryDirectory() as temp:
            base = Path(temp)
            root = make_root(base)
            package = root / "package.json"
            package.write_text("{}\n", encoding="utf-8")
            refs = write_gate_refs(root)
            refs["g2-ddc.md"] = base / "outside-ddc.md"
            refs["g2-ddc.md"].write_text("outside\n", encoding="utf-8")
            result = invoke(root, package, refs)
            self.assertEqual(result.returncode, 1)
            self.assertIn("G2_generation_level_ddc is outside PRIME", result.stderr)
            self.assertFalse((root / "docs" / "evidence").exists())

    def test_missing_gate_reference_stops(self) -> None:
        with tempfile.TemporaryDirectory() as temp:
            base = Path(temp)
            root = make_root(base)
            package = root / "package.json"
            package.write_text("{}\n", encoding="utf-8")
            refs = write_gate_refs(root)
            refs["g1.md"] = root / "absent.md"
            result = invoke(root, package, refs)
            self.assertEqual(result.returncode, 1)
            self.assertIn("G1_governance is not a file", result.stderr)
            self.assertFalse((root / "docs" / "evidence").exists())

    def test_template_rendering_fills_observed_fields_only(self) -> None:
        with tempfile.TemporaryDirectory() as temp:
            base = Path(temp)
            root = make_root(base)
            module = load_module()
            evidence_dir = root / "docs" / "evidence" / "current-chain" / ("a" * 64)
            config = evidence_dir / "config.json"
            text = module.render_preconditions(
                package_rel="package.json",
                package_sha="a" * 64,
                g1=root / "g1.md",
                g2=root / "g2.md",
                g2_ddc=root / "g2-ddc.md",
                root=root,
                evidence_dir=evidence_dir,
                config_path=config,
                config_sha="b" * 64,
                source_sha="c" * 64,
                source_object="d" * 40,
            )
            self.assertIn("G4_verified: pending", text)
            self.assertIn("G5_verified: pending", text)
            self.assertIn("exactly_nine_verified", text)
            self.assertIn("b" * 64, text)
            self.assertIn("c" * 64, text)
            self.assertIn("d" * 40, text)
            self.assertIn("operator-supplied; authenticity not validated", text)
            self.assertNotIn("<from config.sha256>", text)


if __name__ == "__main__":
    unittest.main(verbosity=2)
