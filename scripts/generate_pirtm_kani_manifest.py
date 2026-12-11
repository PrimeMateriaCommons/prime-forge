#!/usr/bin/env python3
"""Normalize successful Kani export data for the PIRTM evidence generator."""

import argparse
import json
import re
from pathlib import Path


def contains_failed_status(value: object) -> bool:
    failed = {"fail", "failed", "failure", "unreachable", "error"}
    if isinstance(value, dict):
        for key, child in value.items():
            if (
                key.lower() in {"status", "result", "outcome"}
                and isinstance(child, str)
                and child.lower() in failed
            ):
                return True
            if contains_failed_status(child):
                return True
    elif isinstance(value, list):
        return any(contains_failed_status(child) for child in value)
    return False


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--harness-list", type=Path, required=True)
    parser.add_argument("--harness-source", type=Path, required=True)
    parser.add_argument("--verification-results", type=Path, required=True)
    parser.add_argument("--verification-time-ms", type=int, required=True)
    parser.add_argument("--version", required=True)
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()

    source = args.harness_source.read_text(encoding="utf-8")
    source_harnesses = re.findall(
        r"(?s)#\[kani::proof\]\s*(?:#\[kani::unwind\((\d+)\)\]\s*)?fn\s+([A-Za-z_]\w*)",
        source,
    )
    bounds = {name: int(bound) for bound, name in source_harnesses if bound}

    harness_list = json.loads(args.harness_list.read_text(encoding="utf-8"))
    listed_harnesses = sorted(
        name
        for names in harness_list.get("standard-harnesses", {}).values()
        for name in names
    )
    expected_total = harness_list.get("totals", {}).get("standard-harnesses")
    if not listed_harnesses or expected_total != len(listed_harnesses):
        raise SystemExit("Kani harness inventory is empty or inconsistent")
    if "verify_witness_construction" not in listed_harnesses:
        raise SystemExit("Kani harness inventory is missing verify_witness_construction")
    if any(name not in bounds for name in listed_harnesses):
        raise SystemExit("Kani harness inventory does not match the unwind annotations")

    results = json.loads(args.verification_results.read_text(encoding="utf-8"))
    if contains_failed_status(results):
        raise SystemExit("Kani JSON export contains a failed or unreachable result")
    serialized_results = json.dumps(results, sort_keys=True)
    missing = [name for name in listed_harnesses if name not in serialized_results]
    if missing:
        raise SystemExit(
            "Kani JSON export did not include harnesses: " + ", ".join(missing)
        )

    harness_results = [
        {
            "name": name,
            "status": "PASS",
            "verification_time_ms": None,
            "coverage": None,
            "error": None,
        }
        for name in listed_harnesses
    ]
    output = {
        "version": args.version,
        "harnesses": harness_results,
        "total_harnesses": len(harness_results),
        "passed_harnesses": len(harness_results),
        "failed_harnesses": 0,
        "verification_time_ms": args.verification_time_ms,
        "bound": max(bounds[name] for name in listed_harnesses),
    }
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(output, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
