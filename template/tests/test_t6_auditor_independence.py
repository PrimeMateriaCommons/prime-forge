#!/usr/bin/env python3
"""
Acceptance Test Suite for Milestone T6: Auditor-Independence Review (P6, A1–A4)
Governing Specifications:
- ADR-NNNN Rev 2 §2.6 (Auditor-Independence Review A1–A4)
- docs/T6-AUDITOR-INDEPENDENCE-CRITERIA.md
- reports/EXTERNAL-AUDITOR-EXECUTION-LOG.md

Validates:
1. A1 (Template Boundary): Template emission never mutates README.md.
2. A2 (Project Developer Boundary): Direct unadmitted axiom declarations fail closed and are caught by Lean kernel.
3. A3 (Kernel Disjointness): Template operations cause zero mutation to upstream prime-kernel (1,637 files).
4. A4 (Standalone Verification): Canonical empty set and classical cone hashes match coreutils POSIX derivations.
5. Cross-Party Non-Modification (T6 extension of P5):
   Verifies that full template execution leaves external trees byte-identical:
   - LEXLEAN_SOURCE_PATH (/run/media/multiplic/AGI/prismagi/mount/c-pirtm-lexlean)
   - PRISMPM_SOURCE_PATH (/run/media/multiplic/AGI/prismagi/mount/PIRTM)
   - PRIME_KERNEL_PATH (/run/media/multiplic/AGI/prismagi/mount/ΞNFORCEMENT/prime-kernel)
"""

import os
import sys
import hashlib
import tempfile
import subprocess
from pathlib import Path

TEMPLATE_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
BASE_DIR = os.path.abspath(os.path.join(TEMPLATE_DIR, ".."))
if not os.path.exists(os.path.join(BASE_DIR, "prime-kernel")) and os.path.exists(os.path.join(BASE_DIR, "..", "prime-kernel")):
    BASE_DIR = os.path.abspath(os.path.join(BASE_DIR, ".."))
if TEMPLATE_DIR not in sys.path:
    sys.path.insert(0, TEMPLATE_DIR)

from cone_carrier import (
    evaluate_and_emit,
    compute_cone_root_hash,
    compose_module_cones,
    ConeCarrierRefusal,
    EMPTY_SET_HASH
)

README_PATH = os.path.join(TEMPLATE_DIR, "README.md")
LEXLEAN_SOURCE_PATH = os.environ.get(
    "LEXLEAN_SOURCE_PATH",
    "/run/media/multiplic/AGI/prismagi/mount/c-pirtm-lexlean"
)
PRISMPM_SOURCE_PATH = os.environ.get(
    "PRISMPM_SOURCE_PATH",
    "/run/media/multiplic/AGI/prismagi/mount/PIRTM"
)
PRIME_KERNEL_PATH = os.environ.get(
    "PRIME_KERNEL_PATH",
    os.path.join(BASE_DIR, "prime-kernel")
)

def compute_tree_sha256(root_dir: str) -> dict[str, str]:
    """Computes recursive SHA-256 digest of all files in a directory."""
    hashes = {}
    root = Path(root_dir)
    if not root.exists():
        return hashes
    for p in sorted(root.rglob("*")):
        if p.is_file():
            try:
                rel = str(p.relative_to(root))
                hashes[rel] = hashlib.sha256(p.read_bytes()).hexdigest()
            except OSError:
                continue
    return hashes

def test_t6_a1_readme_read_only_invariant():
    """A1: Template operations never mutate README.md."""
    initial_bytes = Path(README_PATH).read_bytes()
    initial_hash = hashlib.sha256(initial_bytes).hexdigest()

    # Perform multiple emission and parsing passes
    evaluate_and_emit(README_PATH, "A1Test1", "theorem t1 : True := trivial")
    try:
        evaluate_and_emit(README_PATH, "A1Test2", "axiom Classical.choice : True")
    except ConeCarrierRefusal:
        pass

    post_bytes = Path(README_PATH).read_bytes()
    post_hash = hashlib.sha256(post_bytes).hexdigest()
    assert initial_hash == post_hash, "A1 Violation: README.md mutated during emission!"
    assert initial_bytes == post_bytes
    print("  [A1] Template maintainer boundary (README read-only) verified.")

def test_t6_a2_kernel_grounded_refusal():
    """A2: Project developer cannot bypass cone enforcement without refusal."""
    unadmitted_src = "axiom Classical.choice : forall {alpha : Sort u}, Nonempty alpha -> alpha"
    threw = False
    try:
        evaluate_and_emit(README_PATH, "A2Violation", unadmitted_src)
    except ConeCarrierRefusal as r:
        threw = True
        assert r.code == "T1-REFUSAL-CONE-VIOLATION"
        assert "Classical.choice" in r.details.get("violating_axioms", [])
    assert threw, "A2 Violation: Undeclared axiom bypassed template cone enforcement!"
    print("  [A2] Project developer non-bypass verified.")

def test_t6_a3_kernel_disjointness():
    """A3: Template operations never touch or mutate upstream prime-kernel."""
    pre_hashes = compute_tree_sha256(PRIME_KERNEL_PATH)
    assert len(pre_hashes) > 0, f"prime-kernel not found at {PRIME_KERNEL_PATH}"

    # Execute composition and emission
    m1 = {"module": "M1", "axioms": []}
    compose_module_cones([m1], EMPTY_SET_HASH)

    post_hashes = compute_tree_sha256(PRIME_KERNEL_PATH)
    assert pre_hashes == post_hashes, "A3 Violation: prime-kernel modified by template execution!"
    print(f"  [A3] Kernel maintainer disjointness verified ({len(pre_hashes)} kernel files byte-identical).")

def test_t6_a4_standalone_posix_hash_equivalence():
    """A4: Template cone hashing matches independent coreutils derivation."""
    empty_res = compute_cone_root_hash(set())
    assert empty_res == EMPTY_SET_HASH
    assert empty_res == "sha256:e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855"

    classical_res = compute_cone_root_hash({"Classical.choice", "propext"})
    assert classical_res == "sha256:5829b1f986ff02defea3d1025b471f2b56052b4bb0f77b21c79e3ed0837697ec"

    full_res = compute_cone_root_hash({"Classical.choice", "Quot.sound", "propext"})
    assert full_res == "sha256:118dbe3070706ccab3cf3c2b619838c8b87613556f4cb9e0b80a8c874e29f1d8"
    print("  [A4] Standalone POSIX hash equivalence verified.")

def test_t6_cross_party_non_modification():
    """P6 extension: Template execution causes zero mutation across LexLean, PrismPM, and Kernel."""
    targets = {
        "LexLean": LEXLEAN_SOURCE_PATH,
        "PrismPM": PRISMPM_SOURCE_PATH,
        "Kernel": PRIME_KERNEL_PATH
    }
    pre_digests = {}
    for name, path in targets.items():
        if os.path.exists(path):
            pre_digests[name] = compute_tree_sha256(path)

    # Perform full template operations
    evaluate_and_emit(README_PATH, "CrossCheck", "theorem cross_ok : True := trivial")
    compose_module_cones([{"module": "CrossCheck", "axioms": []}], EMPTY_SET_HASH)

    for name, path in targets.items():
        if name in pre_digests:
            post_digest = compute_tree_sha256(path)
            assert pre_digests[name] == post_digest, f"Cross-Party Violation: Tree '{name}' mutated at {path}!"
            print(f"  [Cross-Party] Tree '{name}' non-modification verified ({len(pre_digests[name])} files checked).")

if __name__ == "__main__":
    print("=== Milestone T6: Auditor-Independence Verification ===")
    test_t6_a1_readme_read_only_invariant()
    test_t6_a2_kernel_grounded_refusal()
    test_t6_a3_kernel_disjointness()
    test_t6_a4_standalone_posix_hash_equivalence()
    test_t6_cross_party_non_modification()
    print("All Milestone T6 Auditor-Independence acceptance tests PASSED.")
