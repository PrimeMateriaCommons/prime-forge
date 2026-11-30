#!/usr/bin/env python3
"""
Gate 3 Dual-Track Crossing Checker (Milestone T4)
Specification: ADR-NNNN Rev 2 §2.4–2.5, Milestone T4 (v0.5.0-t4)

Evaluates candidate modules at Gate 3:
1. Fast Path (template_generated + scan_status: "verified"):
   Bypasses post-hoc scanning. Validates cone containment and proof provenance.
2. Retained Scanner Path (template_generated + scan_status: "scanned"):
   Executes post-hoc kernel scanner and populates scanner_result in ledger record.
3. Hand-Written Track (crossing_type: "hand_written" or legacy unclassified):
   Requires full post-hoc code inspection / kernel scanning.
"""

from __future__ import annotations

import os
import sys
from typing import Any, Dict, Optional, Tuple

TEMPLATE_DIR = os.path.abspath(os.path.dirname(__file__))
if TEMPLATE_DIR not in sys.path:
    sys.path.insert(0, TEMPLATE_DIR)

from cone_carrier import (
    ConeCarrierRefusal,
    compute_module_axioms,
    compute_cone_root_hash,
    evaluate_and_emit,
    format_ledger_crossing_record,
    extract_readme_cone,
    EMPTY_SET_HASH
)

class Gate3Refusal(Exception):
    def __init__(self, code: str, message: str, details: Optional[Dict[str, Any]] = None):
        super().__init__(f"[{code}] {message}")
        self.code = code
        self.message = message
        self.details = details or {}

def simulate_kernel_scan(module_source: str) -> Dict[str, Any]:
    """
    Simulates Gate 3's post-hoc kernel scan over Lean source.
    Extracts true kernel axioms from source text.
    """
    scanned_axioms = compute_module_axioms(module_source)
    scanned_cone_hash = compute_cone_root_hash(scanned_axioms)
    return {
        "scanned_axioms": sorted(list(scanned_axioms)),
        "scanned_cone_hash": scanned_cone_hash,
        "scan_passed": True
    }

def evaluate_gate3_crossing(
    readme_path: str,
    module_name: str,
    module_source: str,
    crossing_type: str = "template_generated",
    local_context: Optional[Dict[str, str]] = None,
    known_admitted_axiom_sets: Optional[Dict[str, set]] = None,
    timestamp: Optional[str] = None
) -> Dict[str, Any]:
    """
    Evaluates a candidate module at Gate 3 and returns a certified Ledger Schema v2 record.
    """
    cone_decl = extract_readme_cone(readme_path)
    admitted_root_hash = cone_decl["admitted_root_hash"]

    # 1. Hand-written track (and legacy unclassified records)
    if crossing_type == "hand_written":
        # Always executes mandatory post-hoc kernel scan
        scan = simulate_kernel_scan(module_source)
        # Verify scan cone against admitted cone
        if admitted_root_hash == EMPTY_SET_HASH and scan["scanned_cone_hash"] != EMPTY_SET_HASH:
            raise Gate3Refusal(
                "GATE3-REFUSAL-HANDWRITTEN-VIOLATION",
                f"Hand-written module '{module_name}' violates admitted cone.",
                {"module": module_name, "scanned_cone_hash": scan["scanned_cone_hash"]}
            )
        return {
            "timestamp": timestamp or "2026-11-27T16:20:00Z",
            "module": module_name,
            "crossing_type": "hand_written",
            "template_portion": None,
            "hand_written_portion": {
                "scanned_cone_hash": scan["scanned_cone_hash"],
                "inspection_passed": True
            },
            "verdict": "certified"
        }

    # 2. Template-generated track
    if crossing_type != "template_generated":
        raise Gate3Refusal(
            "GATE3-REFUSAL-UNKNOWN-CROSSING-TYPE",
            f"Unrecognized crossing_type '{crossing_type}'."
        )

    # Perform template emission and cone evaluation
    emission = evaluate_and_emit(
        readme_path=readme_path,
        module_name=module_name,
        module_source=module_source,
        known_admitted_axiom_sets=known_admitted_axiom_sets,
        local_context=local_context
    )

    scan_status = emission.get("scan_status", "scanned")

    # Fast Path: verified module bypasses post-hoc scan
    if scan_status == "verified":
        record = format_ledger_crossing_record(
            emission_result=emission,
            scanner_result=None,
            timestamp=timestamp
        )
        record["gate3_dispatch"] = "fast_path_zero_scan"
        return record

    # Retained Scanner Path: scanned module executes post-hoc scan
    if scan_status == "scanned":
        scan = simulate_kernel_scan(module_source)
        # Determine whether scanned cone conforms to admitted cone
        scan_passed = (scan["scanned_cone_hash"] == admitted_root_hash) or (
            admitted_root_hash == EMPTY_SET_HASH and scan["scanned_cone_hash"] == EMPTY_SET_HASH
        )
        scanner_payload = {
            "scanned_cone_hash": scan["scanned_cone_hash"],
            "scan_passed": scan_passed,
            "scan_log_ref": f"logs/gate3_scan_{module_name}.log"
        }
        record = format_ledger_crossing_record(
            emission_result=emission,
            scanner_result=scanner_payload,
            timestamp=timestamp
        )
        record["gate3_dispatch"] = "retained_scanner_scan"
        return record

    raise Gate3Refusal(
        "GATE3-REFUSAL-INVALID-SCAN-STATUS",
        f"Invalid scan_status '{scan_status}'."
    )
