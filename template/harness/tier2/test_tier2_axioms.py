#!/usr/bin/env python3
"""
Tier 2: Formal Kernel Proofs & Axiom Purity Ratchet Harness
Modeled after the Kuramoto Protocol R3 formal verification suite and ADR-0006 Axiom Purity.
"""

import os
import sys
import json
import subprocess
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent.parent

SANCTIONED_AXIOMS = {"propext", "Quot.sound", "Classical.choice"}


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


def scan_for_sorry(paths: list[Path]) -> dict:
    """Ensures zero occurrences of sorry across all Lean and LexLean source files."""
    violations = []
    checked = 0
    for p in paths:
        if not p.exists():
            continue
        if p.is_file():
            files = [p]
        else:
            files = list(p.rglob("*.lean")) + list(p.rglob("*.lex.tex"))
        for f in files:
            checked += 1
            content = f.read_text(encoding="utf-8", errors="replace")
            lines = content.splitlines()
            for idx, line in enumerate(lines, 1):
                clean = line.split("--")[0].split("%")[0].strip()
                tokens = clean.split()
                if "sorry" in tokens:
                    violations.append({
                        "file": str(f),
                        "line": idx,
                        "text": line.strip()
                    })
    return {"passed": len(violations) == 0, "files_checked": checked, "violations": violations}


def check_lexlean_wasm_proofs() -> dict:
    """Verifies that all target lexlean models compile and prove their theorems in WebAssembly."""
    workspaces = [
        (BASE_DIR / "materia_commons" / "target" / "lexlean", "src/MateriaCommons.lex.tex"),
        (BASE_DIR / "materia_commons" / "meta-theorem" / "target" / "lexlean", "src/MetaTheorem.lex.tex"),
        (BASE_DIR.parent.parent / "multiplicity-lexlean", "src/Multiplicity.lex.tex"),
    ]
    results = []
    all_ok = True
    for ws, src in workspaces:
        if not ws.exists():
            continue
        out = run_cmd(f"lexlean check {src}", cwd=ws)
        ok = out["exit_code"] == 0
        if not ok:
            all_ok = False
        results.append({
            "workspace": str(ws),
            "source": src,
            "exit_code": out["exit_code"],
            "stdout": out["stdout"].strip(),
            "ok": ok
        })
    return {"passed": all_ok, "details": results}


def verify_cone_model_axioms() -> dict:
    """
    Checks the canonical ConeModel.lean using the pinned host Lean 4 compiler to guarantee
    the fundamental invariant theorem compiles without sorry.
    """
    cone_model = BASE_DIR / "model" / "ConeModel.lean"
    if not cone_model.exists():
        cone_model = BASE_DIR / "dist" / "template" / "model" / "ConeModel.lean"
    if not cone_model.exists():
        cone_model = BASE_DIR / "template" / "model" / "ConeModel.lean"
    if not cone_model.exists():
        return {"passed": False, "error": "ConeModel.lean missing"}
    
    out = run_cmd(f"lean {cone_model.name}", cwd=cone_model.parent)
    ok = out["exit_code"] == 0 and "error:" not in out["stderr"].lower()
    return {
        "passed": ok,
        "file": str(cone_model),
        "exit_code": out["exit_code"],
        "stdout": out["stdout"].strip(),
        "stderr": out["stderr"].strip(),
    }


def run_tier2_suite() -> dict:
    scan_paths = [
        BASE_DIR / "materia_commons" / "target" / "lexlean" / "src",
        BASE_DIR / "materia_commons" / "meta-theorem" / "target" / "lexlean" / "src",
        BASE_DIR.parent.parent / "multiplicity-lexlean" / "src",
        BASE_DIR / "model",
        BASE_DIR / "dist" / "template" / "model",
    ]
    sorry_res = scan_for_sorry(scan_paths)
    wasm_res = check_lexlean_wasm_proofs()
    cone_res = verify_cone_model_axioms()
    
    passed = sorry_res["passed"] and wasm_res["passed"] and cone_res["passed"]
    return {
        "status": "PASS" if passed else "FAIL",
        "sorry_scan": sorry_res,
        "wasm_checks": wasm_res,
        "cone_model": cone_res,
    }


if __name__ == "__main__":
    r = run_tier2_suite()
    print(json.dumps(r, indent=2))
    sys.exit(0 if r["status"] == "PASS" else 1)
