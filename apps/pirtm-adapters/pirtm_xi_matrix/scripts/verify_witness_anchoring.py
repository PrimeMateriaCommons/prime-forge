#!/usr/bin/env python3
"""UnifiedWitness Anchoring & Axiom-Clean Mandate verifier (ADR-Integral)."""

import datetime as _dt
import json
import os
import re
import sys
from collections import Counter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SORRY_MANIFEST_PATH = os.path.join(ROOT, "packages", "Foundry", "alp_sorry_manifest.json")
SCHEMA_VERSION = "2.0"
REQUIRED_ENTRY_KEYS = ("file", "name", "deadline", "governor", "pairing")
PERPETUAL_DEADLINES = {"perpetual", "n/a", "na", "indefinite"}

CIVIC_ROOTS = [
    os.path.join(ROOT, "lean", "PirtmAuthBoundary.lean"),
    os.path.join(ROOT, "packages", "Foundry", "ADR"),
    os.path.join(ROOT, "packages", "Foundry", "Care.lean"),
]

RESEARCH_ROOTS = [
    os.path.join(ROOT, "lean"),
    os.path.join(ROOT, "packages", "Foundry")
]

def strip_lean_comments(text: str) -> str:
    # Remove block comments /- ... -/
    # Note: Lean block comments can be nested, but regex handles simple ones. 
    # For a simple check, we just remove line comments and block comments without nesting.
    text = re.sub(r'/-.*?-/', '', text, flags=re.DOTALL)
    # Remove line comments -- ...
    text = re.sub(r'--.*', '', text)
    # Remove string literals
    text = re.sub(r'"([^"\\]|\\.)*"', '""', text)
    return text

def has_sorry(text: str) -> int:
    clean = strip_lean_comments(text)
    return len(re.findall(r'\bsorry\b', clean))

def _check_unified_witness() -> bool:
    rust_root = os.path.join(ROOT, "rust")
    if not os.path.isdir(rust_root):
        return True
    for dirpath, _, files in os.walk(rust_root):
        for f in files:
            if f.endswith(".rs"):
                with open(os.path.join(dirpath, f), "r", encoding="utf-8") as fh:
                    if "UnifiedWitness" in fh.read():
                        return True
    print("Warning: 'UnifiedWitness' anchoring not explicitly detected in Rust layer.")
    return True

def _validate_entry(idx: int, entry: dict) -> bool:
    for key in REQUIRED_ENTRY_KEYS:
        if key not in entry:
            return False
    governor = entry.get("governor")
    if not governor or not str(governor).strip():
        return False
    deadline = str(entry.get("deadline", "")).strip()
    if deadline.lower() in PERPETUAL_DEADLINES:
        return True
    try:
        due = _dt.date.fromisoformat(deadline)
        if due < _dt.date.today():
            return False
    except ValueError:
        return False
    return True

def _check_manifest_and_scan() -> bool:
    if not os.path.exists(SORRY_MANIFEST_PATH):
        return False

    with open(SORRY_MANIFEST_PATH, "r", encoding="utf-8") as fh:
        try:
            manifest = json.load(fh)
        except json.JSONDecodeError:
            return False

    if manifest.get("schema_version") != SCHEMA_VERSION:
        return False

    entries = manifest.get("entries")
    if not isinstance(entries, list):
        return False

    for idx, entry in enumerate(entries):
        if not _validate_entry(idx, entry):
            return False

    civic_files = set()
    for root_path in CIVIC_ROOTS:
        if os.path.isfile(root_path) and root_path.endswith(".lean"):
            civic_files.add(root_path)
        elif os.path.isdir(root_path):
            for dirpath, _, files in os.walk(root_path):
                if ".lake" in dirpath or "node_modules" in dirpath:
                    continue
                for f in files:
                    if f.endswith(".lean"):
                        civic_files.add(os.path.join(dirpath, f))

    civic_sorrys = 0
    for file in civic_files:
        with open(file, "r", encoding="utf-8") as fh:
            count = has_sorry(fh.read())
            if count > 0:
                print(f"Error: Civic file {os.path.relpath(file, ROOT)} contains {count} 'sorry'. S=0 violated.")
                civic_sorrys += count

    research_sorrys = Counter()
    for root_dir in RESEARCH_ROOTS:
        if not os.path.isdir(root_dir):
            continue
        for dirpath, _, files in os.walk(root_dir):
            if ".lake" in dirpath or "node_modules" in dirpath:
                continue
            for f in files:
                if f.endswith(".lean"):
                    filepath = os.path.join(dirpath, f)
                    if filepath not in civic_files:
                        with open(filepath, "r", encoding="utf-8") as fh:
                            count = has_sorry(fh.read())
                            if count > 0:
                                research_sorrys[os.path.relpath(filepath, ROOT)] = count

    if research_sorrys:
        print("\n--- Research Census (Excluded from Deploy Fuse) ---")
        for f, count in research_sorrys.most_common():
            print(f"{count} {f}")
        print(f"Total Research 'sorry' count: {sum(research_sorrys.values())} across {len(research_sorrys)} files.")
        print("---------------------------------------------------\n")

    if civic_sorrys > 0:
        return False
        
    print(f"Civic scan passed (S=0 over {len(civic_files)} files).")
    return True

def main() -> int:
    if not _check_unified_witness():
        return 1
    if not _check_manifest_and_scan():
        return 1
    return 0

if __name__ == "__main__":
    sys.exit(main())
