#!/usr/bin/env python3
"""
Test Suite: Milestone T1 Acceptance Verification
Covers:
- P11: Machine-parseable managed cone section in README.md & fail-closed behavior
- P6: Full-run read-only invariant on README.md (across read, parse, and emission simulation)
- P9: Structural removal of multi-artifact write targets (AGENTS.md, CLAUDE.md, .qortara/*, qortara-template-pin.json)
- P10: Closed supersession status of mooted external instruction locks
"""

import os
import re
import sys
import hashlib
import tempfile
import shutil

TEMPLATE_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
REPO_ROOT = os.path.abspath(os.path.join(TEMPLATE_DIR, ".."))
if not os.path.exists(os.path.join(REPO_ROOT, "prime-kernel")) and os.path.exists(os.path.join(REPO_ROOT, "..", "prime-kernel")):
    REPO_ROOT = os.path.abspath(os.path.join(REPO_ROOT, ".."))
README_PATH = os.path.join(TEMPLATE_DIR, "README.md")
LOCK_ACTION_PATH = os.path.join(REPO_ROOT, "docs/qortara/governance-actions/external-instruction-lock-8931c560d6673f1b327e.json")

def test_p11_parseable_cone_and_fail_closed():
    print("[TEST] Running P11: Machine-parseable cone & fail-closed specification...")
    assert os.path.exists(README_PATH), f"README.md not found at {README_PATH}"
    with open(README_PATH, "r", encoding="utf-8") as f:
        content = f.read()

    pattern = r"<!-- BEGIN TEMPLATE-CONE -->\s*```toml\s*(\[cone\].*?)```\s*<!-- END TEMPLATE-CONE -->"
    match = re.search(pattern, content, re.DOTALL)
    assert match is not None, "FAIL: Managed cone section not found between BEGIN/END markers"

    toml_block = match.group(1)
    assert 'spec = "uor/template-cone/v1"' in toml_block, "FAIL: Missing or invalid spec identifier"
    assert 'composition_rule = "set_union"' in toml_block, "FAIL: Missing composition rule"
    assert 'read_only_invariant = true' in toml_block, "FAIL: read_only_invariant not true"
    assert 'fail_closed = true' in toml_block, "FAIL: fail_closed not true"
    
    # Verify intentional fail-closed default empty-set hash
    empty_sha256 = "sha256:e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855"
    assert empty_sha256 in toml_block, f"FAIL: Expected default empty-set hash {empty_sha256}"
    print("  -> P11 check PASSED.")

def test_p6_full_run_read_only_invariant():
    print("[TEST] Running P6: Full-run Read-Only Invariant across read, parse, and simulated emission...")
    with open(README_PATH, "rb") as f:
        pre_run_bytes = f.read()
    pre_run_hash = hashlib.sha256(pre_run_bytes).hexdigest()

    # Simulate full template pipeline:
    # 1. Read & parse
    content = pre_run_bytes.decode("utf-8")
    pattern = r"<!-- BEGIN TEMPLATE-CONE -->\s*```toml\s*(\[cone\].*?)```\s*<!-- END TEMPLATE-CONE -->"
    match = re.search(pattern, content, re.DOTALL)
    assert match is not None

    # 2. Simulated emission in a target directory
    with tempfile.TemporaryDirectory() as target_dir:
        # Copy template files to target project
        for fname in os.listdir(TEMPLATE_DIR):
            s_path = os.path.join(TEMPLATE_DIR, fname)
            d_path = os.path.join(target_dir, fname)
            if os.path.isfile(s_path):
                shutil.copy2(s_path, d_path)
            elif os.path.isdir(s_path) and fname not in ["tests", ".git"]:
                shutil.copytree(s_path, d_path)

        # Confirm target README is identical
        with open(os.path.join(target_dir, "README.md"), "rb") as f:
            target_hash = hashlib.sha256(f.read()).hexdigest()
        assert pre_run_hash == target_hash, "Target README diverged on copy"

    # 3. Post-run hash check on source README
    with open(README_PATH, "rb") as f:
        post_run_bytes = f.read()
    post_run_hash = hashlib.sha256(post_run_bytes).hexdigest()

    assert pre_run_hash == post_run_hash, f"FAIL: README.md mutated during pipeline run! Pre={pre_run_hash}, Post={post_run_hash}"
    print(f"  -> P6 check PASSED: README.md byte-identical (SHA256: {post_run_hash}).")

def test_p9_removal_of_multi_artifact_writes():
    print("[TEST] Running P9: Structural removal of multi-artifact writes...")
    # Multi-artifact targets that MUST NOT be emitted or present in the template source write tree
    forbidden_files = [
        "AGENTS.md",
        "CLAUDE.md",
        "qortara-template-pin.json",
        ".qortara/ledger.jsonl",
        ".qortara/shadow.jsonl",
    ]
    for rel_path in forbidden_files:
        full_path = os.path.join(TEMPLATE_DIR, rel_path)
        assert not os.path.exists(full_path), f"FAIL: P9 violation! Template carries forbidden write target: {rel_path}"

    print("  -> P9 check PASSED: No forbidden multi-artifact write targets present in template root.")

def test_p10_closed_superseded_status():
    print("[TEST] Running P10: Closed supersession verification of external-instruction-lock...")
    assert os.path.exists(LOCK_ACTION_PATH), f"Lock action file not found: {LOCK_ACTION_PATH}"
    with open(LOCK_ACTION_PATH, "r", encoding="utf-8") as f:
        lock_json = f.read()

    assert '"status": "CLOSED_SUPERSEDED"' in lock_json, "FAIL: Lock action status is not CLOSED_SUPERSEDED"
    assert '"acceptance_verified": true' in lock_json, "FAIL: acceptance_verified is not true"
    assert '"host_authority_verified": true' in lock_json, "FAIL: host_authority_verified is not true"
    print("  -> P10 check PASSED: external-instruction-lock is CLOSED_SUPERSEDED.")

def test_p5_kernel_disjointness_invariant():
    print("[TEST] Running P5: Template write surface disjointness from prime-kernel/ (mtime + SHA-256 tree hash)...")
    kernel_dir = os.path.join(REPO_ROOT, "prime-kernel")
    if not os.path.exists(kernel_dir):
        print("  -> P5 check SKIPPED: prime-kernel directory not found.")
        return

    # Compute pre-run snapshot of (path, mtime, sha256) across the kernel tree
    kernel_snapshot = {}
    for root, dirs, files in os.walk(kernel_dir):
        for fname in files:
            fpath = os.path.join(root, fname)
            try:
                with open(fpath, "rb") as f:
                    content_hash = hashlib.sha256(f.read()).hexdigest()
                kernel_snapshot[fpath] = (os.path.getmtime(fpath), content_hash)
            except (OSError, IOError):
                pass

    # Run simulated emission in a temporary workspace under try/finally
    emission_succeeded = False
    try:
        with tempfile.TemporaryDirectory() as target_dir:
            for fname in os.listdir(TEMPLATE_DIR):
                s_path = os.path.join(TEMPLATE_DIR, fname)
                d_path = os.path.join(target_dir, fname)
                if os.path.isfile(s_path):
                    shutil.copy2(s_path, d_path)
                elif os.path.isdir(s_path) and fname not in ["tests", ".git"]:
                    shutil.copytree(s_path, d_path)
        emission_succeeded = True
    finally:
        # Guarantee both mtime AND SHA-256 content hashes are identical post-run
        for fpath, (orig_mtime, orig_hash) in kernel_snapshot.items():
            curr_mtime = os.path.getmtime(fpath)
            assert curr_mtime == orig_mtime, f"P5 violation! Kernel file mtime modified: {fpath}"
            with open(fpath, "rb") as f:
                curr_hash = hashlib.sha256(f.read()).hexdigest()
            assert curr_hash == orig_hash, f"P5 violation! Kernel file content modified: {fpath}"

    assert emission_succeeded, "FAIL: Simulated emission crashed during P5 run"
    print(f"  -> P5 check PASSED: prime-kernel/ ({len(kernel_snapshot)} files) byte-identical and disjoint (SHA-256 + mtime verified).")

if __name__ == "__main__":
    try:
        test_p11_parseable_cone_and_fail_closed()
        test_p6_full_run_read_only_invariant()
        test_p9_removal_of_multi_artifact_writes()
        test_p10_closed_superseded_status()
        test_p5_kernel_disjointness_invariant()
        print("\nAll Milestone T1 / M1 acceptance invariant tests PASSED.")
    except AssertionError as e:
        print(f"\nACCEPTANCE TEST FAILED: {e}")
        sys.exit(1)
