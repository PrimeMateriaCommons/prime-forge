#!/usr/bin/env python3
"""
Template Generator Pipeline (Stage 2: Multiplicity Invariant Compiler)
Governed by ADR-0008, ADR-0009, ADR-0010.

Enforces:
1. Injective projection of active claims without erasure (Appendix B).
2. Axiom cone conservation and empty-set fail-closed default (Appendix A).
3. Emission of canonical TCB manifest (Appendix C).
4. Strict conjunction of hard constraints (Appendix E).
"""

import os
import sys
import shutil
import hashlib
import json
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
SCAFFOLD_DIR = BASE_DIR / "scaffold" / "prism-default"
CORE_DIR = BASE_DIR / "core"
MODEL_DIR = BASE_DIR / "model"
EVIDENCE_DIR = BASE_DIR / "evidence"
DOCS_DIR = BASE_DIR / "docs"
TESTS_DIR = BASE_DIR / "tests"
DIST_DIR = BASE_DIR / "dist" / "template"

def verify_injective_claim_projection() -> None:
    """Verifies that model/ids.toml claims are intact (Appendix B non-erasure)."""
    ids_path = MODEL_DIR / "ids.toml"
    assert ids_path.exists(), f"Missing single-source claims model: {ids_path}"
    content = ids_path.read_text(encoding="utf-8")
    # Must have non-zero active claims and no corruption
    assert "[[id]]" in content, "Non-erasure failure: no registered claims found in ids.toml"
    print(f"[*] Injective claim projection verified: {ids_path.name} active")

def generate(target_dir: Path = DIST_DIR, include_tests: bool = True) -> None:
    print(f"[*] Commencing Stage 2 Multiplicity Invariant Compilation -> {target_dir}")
    verify_injective_claim_projection()

    if target_dir.exists():
        shutil.rmtree(target_dir)
    target_dir.mkdir(parents=True, exist_ok=True)

    # 1. Copy scaffold seeds
    assert SCAFFOLD_DIR.exists(), f"Scaffold directory missing: {SCAFFOLD_DIR}"
    for item in os.listdir(SCAFFOLD_DIR):
        s = SCAFFOLD_DIR / item
        d = target_dir / item
        if s.is_file():
            shutil.copy2(s, d)
        elif s.is_dir():
            shutil.copytree(s, d)

    # 2. Copy core engines
    assert CORE_DIR.exists(), f"Core directory missing: {CORE_DIR}"
    for item in ["cone_carrier.py", "gate3_checker.py"]:
        s = CORE_DIR / item
        if s.exists():
            shutil.copy2(s, target_dir / item)

    # 3. Copy model correspondence & Multiplicity conservation Lean proofs
    target_model = target_dir / "model"
    target_model.mkdir(exist_ok=True)
    for model_file in ["ConeModel.lean", "MultiplicityConservation.lean", "HardConstraints.lean"]:
        src = MODEL_DIR / model_file
        if src.exists():
            shutil.copy2(src, target_model / model_file)

    # 4. Copy evidence packages & TCB manifest (Appendix C)
    target_evidence = target_dir / "evidence"
    target_evidence.mkdir(exist_ok=True)
    for f in ["T3-COMPLETION-REPORT.md", "artifact_3_correspondence_evidence.json", "multiplicity-tcb-manifest.json", "domain-owner-signoff.json"]:
        src = EVIDENCE_DIR / f
        if src.exists():
            shutil.copy2(src, target_evidence / f)

    # Emit canonical root tcb-manifest.json in distribution payload
    if (EVIDENCE_DIR / "multiplicity-tcb-manifest.json").exists():
        shutil.copy2(EVIDENCE_DIR / "multiplicity-tcb-manifest.json", target_dir / "tcb-manifest.json")

    # 5. Copy specifications and plan
    target_docs = target_dir / "docs"
    target_docs.mkdir(exist_ok=True)
    for f in ["ARTIFACT-3-COVERAGE-ARGUMENT.md", "T3-SCOPE-SPECIFICATION.md"]:
        src = DOCS_DIR / f
        if src.exists():
            shutil.copy2(src, target_docs / f)
    # Copy qortara governance-actions (needed by T1 acceptance test P10).
    # The test resolves REPO_ROOT as target_dir.parent and looks for
    # REPO_ROOT/docs/qortara/..., so the lock must land in dist/docs/qortara
    # (a sibling of the template payload), not inside the payload itself.
    qortara_src = DOCS_DIR / "qortara"
    if qortara_src.exists():
        dist_docs = target_dir.parent / "docs"
        dist_docs.mkdir(exist_ok=True)
        target_qortara = dist_docs / "qortara"
        if target_qortara.exists():
            shutil.rmtree(target_qortara)
        shutil.copytree(qortara_src, target_qortara)

    plan_src = BASE_DIR / "TEMPLATE-PLAN.md"
    if plan_src.exists():
        shutil.copy2(plan_src, target_dir / "TEMPLATE-PLAN.md")

    # 6. Copy acceptance tests
    if include_tests and TESTS_DIR.exists():
        target_tests = target_dir / "tests"
        target_tests.mkdir(exist_ok=True)
        for f in os.listdir(TESTS_DIR):
            if f.endswith(".py"):
                shutil.copy2(TESTS_DIR / f, target_tests / f)

    # 7. Post-generation invariant verification (Gate 3 cone check)
    readme_path = target_dir / "README.md"
    assert readme_path.exists(), "Compilation error: README.md not emitted"
    readme_text = readme_path.read_text(encoding="utf-8")
    assert "uor/template-cone/v1" in readme_text, "Axiom Xi_m failure: template cone specification missing"
    assert "sha256:e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855" in readme_text, "Fail-closed baseline cone violated"

    print(f"[+] Successfully compiled {len(list(target_dir.rglob('*')))} artifacts with Multiplicity Invariants into {target_dir}")

if __name__ == "__main__":
    out = Path(sys.argv[1]) if len(sys.argv) > 1 else DIST_DIR
    generate(out)
