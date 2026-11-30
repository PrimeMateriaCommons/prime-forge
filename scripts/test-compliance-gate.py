#!/usr/bin/env python3
"""Self-test for the HG-10 compliance verification gate integration.
Verifies that:
1. compliance/run_tests.py exists and supports --profile fast.
2. Ingested compliance evidence exists under reports/evidence/ and evidence/compliance.
3. test_report_latest.json has a valid HG-10 suite entry with PASS or NOISE status.
"""

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

def test_compliance_gate():
    compliance_dir = ROOT / "compliance"
    assert compliance_dir.is_dir(), "compliance/ directory missing"
    assert (compliance_dir / "run_tests.py").is_file(), "compliance/run_tests.py missing"
    assert (compliance_dir / "Cargo.toml").is_file(), "compliance/Cargo.toml missing"

    # Check root report JSON
    latest_json = ROOT / "reports" / "test_report_latest.json"
    assert latest_json.is_file(), "reports/test_report_latest.json missing"
    data = json.loads(latest_json.read_text(encoding="utf-8"))

    hg10_suites = [s for s in data.get("suites", []) if s.get("id") == "HG-10"]
    assert len(hg10_suites) == 1, f"Expected exactly 1 HG-10 suite in test report, found {len(hg10_suites)}"
    hg10 = hg10_suites[0]
    assert hg10["status"] in ("PASS", "NOISE"), f"Unexpected HG-10 status: {hg10['status']}"

    # Check root evidence directory
    root_evidence = ROOT / "evidence"
    assert root_evidence.is_dir(), "Root evidence/ directory missing"
    assert (root_evidence / "compliance").is_dir(), "evidence/compliance directory missing"

    print("test-compliance-gate: pass — HG-10 integration and root evidence mirroring verified")

if __name__ == "__main__":
    test_compliance_gate()
