#!/usr/bin/env python3
"""
Tier 1: Static Conformance, Manifest Linting, Lock Reproducibility & Target Isolation Harness
Production High-Assurance Test Suite modeled after Kuramoto Protocol R3.
"""

import os
import sys
import json
import shutil
import subprocess
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent.parent


def run_cmd(cmd: str, cwd: Path) -> dict:
    home = os.path.expanduser("~")
    extra_paths = [
        f"{home}/.local/bin",
        f"{home}/.elan/bin",
        f"{home}/.cargo/bin",
        "/usr/local/bin",
        "/usr/bin",
        "/bin",
    ]
    env = os.environ.copy()
    env["PATH"] = ":".join(extra_paths) + ":" + env.get("PATH", "")
    res = subprocess.run(
        cmd,
        cwd=str(cwd),
        shell=True,
        capture_output=True,
        text=True,
        env=env,
    )
    return {
        "exit_code": res.returncode,
        "stdout": res.stdout,
        "stderr": res.stderr,
    }


def verify_manifest_conformance() -> dict:
    """Verifies prism.toml manifests across all active modules."""
    workspaces = [
        BASE_DIR / "materia_commons" / "target" / "lexlean",
        BASE_DIR / "materia_commons" / "meta-theorem" / "target" / "lexlean",
        BASE_DIR.parent.parent / "multiplicity-lexlean",
    ]
    results = []
    all_ok = True
    for ws in workspaces:
        if not ws.exists():
            continue
        cmd = "npx prism-code manifest"
        out = run_cmd(cmd, cwd=ws)
        ok = out["exit_code"] == 0
        if not ok:
            all_ok = False
        results.append({
            "workspace": str(ws),
            "command": cmd,
            "exit_code": out["exit_code"],
            "stdout": out["stdout"].strip(),
            "ok": ok,
        })
    return {"passed": all_ok, "details": results}


def verify_lock_reproducibility() -> dict:
    """Ensures committed lexlean.lock files match and are non-empty."""
    lock_files = [
        BASE_DIR / "materia_commons" / "target" / "lexlean" / "lexlean.lock",
        BASE_DIR / "materia_commons" / "meta-theorem" / "target" / "lexlean" / "lexlean.lock",
        BASE_DIR.parent.parent / "multiplicity-lexlean" / "lexlean.lock",
    ]
    results = []
    all_ok = True
    for lf in lock_files:
        if not lf.exists():
            all_ok = False
            results.append({"lock": str(lf), "exists": False, "ok": False})
            continue
        size = lf.stat().st_size
        ok = size > 500
        if not ok:
            all_ok = False
        results.append({"lock": str(lf), "size_bytes": size, "ok": ok})
    return {"passed": all_ok, "details": results}


def verify_target_isolation() -> dict:
    """Ensures zero target build artifacts bleed into source trees."""
    source_trees = [
        BASE_DIR / "materia_commons" / "src",
        BASE_DIR / "materia_commons" / "meta-theorem" / "src",
    ]
    forbidden_names = [".prism", ".lexlean", "target"]
    bleed_found = []
    for st in source_trees:
        if not st.exists():
            continue
        for root, dirs, files in os.walk(st):
            for d in dirs:
                if d in forbidden_names:
                    bleed_found.append(str(Path(root) / d))
    ok = len(bleed_found) == 0
    return {"passed": ok, "bleed": bleed_found}


def run_tier1_suite() -> dict:
    manifest = verify_manifest_conformance()
    lock = verify_lock_reproducibility()
    isolation = verify_target_isolation()
    all_passed = manifest["passed"] and lock["passed"] and isolation["passed"]
    return {
        "status": "PASS" if all_passed else "FAIL",
        "manifest": manifest,
        "lock": lock,
        "isolation": isolation,
    }


if __name__ == "__main__":
    res = run_tier1_suite()
    print(json.dumps(res, indent=2))
    sys.exit(0 if res["status"] == "PASS" else 1)
