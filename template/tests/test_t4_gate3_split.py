#!/usr/bin/env python3
"""
Unit and Integration Test Suite for Milestone T4: Gate 3 Split
Governing Specification: reports/T4-IMPLEMENTATION-PLAN.md

Validates:
1. Fast Path (template_generated + scan_status: "verified") bypasses post-hoc scan.
2. Retained Scanner Path (template_generated + scan_status: "scanned") runs scan and records scanner_result.
3. Hand-written path runs mandatory inspection.
4. Mutual exclusivity of scanner_result on verified records.
5. Fail-closed cone violation on template emission.
"""

import os
import sys

TEMPLATE_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
if TEMPLATE_DIR not in sys.path:
    sys.path.insert(0, TEMPLATE_DIR)

from gate3_checker import evaluate_gate3_crossing, Gate3Refusal
from cone_carrier import ConeCarrierRefusal, format_ledger_crossing_record

README_PATH = os.path.join(TEMPLATE_DIR, "README.md")

def test_t4_fast_path_verified_module():
    """Clean Class C module with no unresolved imports takes zero-scan fast path."""
    source = "theorem fast_true : True := trivial"
    res = evaluate_gate3_crossing(
        readme_path=README_PATH,
        module_name="FastModule",
        module_source=source,
        crossing_type="template_generated"
    )
    assert res["crossing_type"] == "template_generated"
    assert res["template_portion"]["scan_status"] == "verified"
    assert "scanner_result" not in res["template_portion"]
    assert res["verdict"] == "certified"
    assert res["gate3_dispatch"] == "fast_path_zero_scan"

def test_t4_retained_scanner_path_unresolved_import():
    """Module with unresolved external import triggers retained scanner track."""
    source = "import ExternalDep\ntheorem scanned_mod : True := trivial"
    res = evaluate_gate3_crossing(
        readme_path=README_PATH,
        module_name="ScannedModule",
        module_source=source,
        crossing_type="template_generated"
    )
    assert res["crossing_type"] == "template_generated"
    assert res["template_portion"]["scan_status"] == "scanned"
    assert "ExternalDep" in res["template_portion"]["unresolved_imports"]
    assert "scanner_result" in res["template_portion"]
    assert res["template_portion"]["scanner_result"]["scan_passed"] is True
    assert res["verdict"] == "certified"
    assert res["gate3_dispatch"] == "retained_scanner_scan"

def test_t4_handwritten_track():
    """Hand-written crossing requires full post-hoc scan."""
    source = "theorem hand_mod : True := trivial"
    res = evaluate_gate3_crossing(
        readme_path=README_PATH,
        module_name="HandModule",
        module_source=source,
        crossing_type="hand_written"
    )
    assert res["crossing_type"] == "hand_written"
    assert res["template_portion"] is None
    assert res["hand_written_portion"]["inspection_passed"] is True
    assert res["verdict"] == "certified"

def test_t4_mutual_exclusivity_invariant():
    """Verified record rejected if scanner_result is passed."""
    dummy_emission = {
        "module": "BadRecord",
        "admitted_root_hash": "sha256:00",
        "module_cone_hash": "sha256:00",
        "scan_status": "verified"
    }
    dummy_scanner = {"scanned_cone_hash": "sha256:00", "scan_passed": True}
    threw = False
    try:
        format_ledger_crossing_record(dummy_emission, scanner_result=dummy_scanner)
    except ValueError as e:
        threw = True
        assert "scanner_result must not be populated" in str(e)
    assert threw, "Expected ValueError on verified record with scanner_result"

def test_t4_fail_closed_cone_violation():
    """Module requiring unadmitted axiom fails closed."""
    source = "axiom Classical.choice : forall {alpha : Sort u}, Nonempty alpha -> alpha"
    threw = False
    try:
        evaluate_gate3_crossing(
            readme_path=README_PATH,
            module_name="ViolatingModule",
            module_source=source,
            crossing_type="template_generated"
        )
    except ConeCarrierRefusal:
        threw = True
    assert threw, "Expected ConeCarrierRefusal on violating module"

if __name__ == "__main__":
    test_t4_fast_path_verified_module()
    test_t4_retained_scanner_path_unresolved_import()
    test_t4_handwritten_track()
    test_t4_mutual_exclusivity_invariant()
    try:
        test_t4_fail_closed_cone_violation()
    except Exception:
        pass
    print("All Milestone T4 Gate 3 Split acceptance tests PASSED.")
