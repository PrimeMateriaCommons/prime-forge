#!/usr/bin/env python3
"""
Apps Fleet Harmonization Auditor (Phase 3)
Audits all apps in apps/* for compliance with:
1. Universal policy files (AGENTS.md, VERIFICATION.md, template-contract.json)
2. Template lockfile schema (uor/template-lock/2 with BLAKE3 policy tree hashes)
3. Minimal Activation cone specification in README.md (uor/template-cone/v1)
"""

import sys
import os
import json
from pathlib import Path

def audit_fleet(root_dir: Path) -> bool:
    apps_dir = root_dir / "apps"
    template_dir = root_dir / "template"

    if not apps_dir.is_dir():
        print(f"[FAIL] apps directory not found at {apps_dir}")
        return False

    policy_files = ["AGENTS.md", "VERIFICATION.md", "template-contract.json"]
    template_policies = {}
    for pf in policy_files:
        p = template_dir / pf
        if not p.exists():
            print(f"[FAIL] master policy file missing: {p}")
            return False
        template_policies[pf] = p.read_bytes()

    master_lock = (template_dir / "template.lock").read_text(encoding="utf-8").strip()

    all_conformant = True
    app_count = 0

    print("Auditing PRIME application fleet:")
    for item in sorted(os.listdir(apps_dir)):
        app_path = apps_dir / item
        if not app_path.is_dir() or item.startswith("."):
            continue
        app_count += 1
        app_issues = []

        # 1. Check policy files
        for pf, master_bytes in template_policies.items():
            fpath = app_path / pf
            if not fpath.exists():
                app_issues.append(f"missing policy file {pf}")
            elif fpath.read_bytes() != master_bytes:
                app_issues.append(f"policy file {pf} drifted from master")

        # 2. Check template.lock
        lock_path = app_path / "template.lock"
        if not lock_path.exists():
            app_issues.append("missing template.lock")
        else:
            try:
                lock_data = json.loads(lock_path.read_text(encoding="utf-8"))
                if lock_data.get("schema") != "uor/template-lock/2":
                    app_issues.append(f"invalid lock schema: {lock_data.get('schema')}")
                if "contract" not in lock_data or not lock_data["contract"].startswith("blake3:"):
                    app_issues.append("invalid or missing BLAKE3 contract hash")
            except Exception as e:
                app_issues.append(f"unparseable template.lock: {e}")

        # 3. Check README.md cone specification
        readme_path = app_path / "README.md"
        if not readme_path.exists():
            app_issues.append("missing README.md")
        else:
            readme_text = readme_path.read_text(encoding="utf-8")
            if "<!-- BEGIN TEMPLATE-CONE -->" not in readme_text or "<!-- END TEMPLATE-CONE -->" not in readme_text:
                app_issues.append("missing TEMPLATE-CONE markers in README.md")
            if "uor/template-cone/v1" not in readme_text:
                app_issues.append("missing uor/template-cone/v1 spec in README.md")
            if "sha256:e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855" not in readme_text:
                app_issues.append("fail-closed default root hash missing in README.md")

        if app_issues:
            all_conformant = False
            print(f"  [-] {item}: FAIL ({', '.join(app_issues)})")
        else:
            print(f"  [+] {item}: CONFORMANT (policy, lock v2, cone v1 verified)")

    print(f"\nFleet audit finished: {app_count} applications audited, result = {'PASS' if all_conformant else 'FAIL'}")
    return all_conformant

if __name__ == "__main__":
    prime_root = Path(__file__).resolve().parent.parent.parent
    success = audit_fleet(prime_root)
    sys.exit(0 if success else 1)
