#!/usr/bin/env python3
"""Write Lean evidence metadata after the pinned Lake build has succeeded."""

import argparse
import json
import re
import subprocess
from pathlib import Path


THEOREMS = {
    "pirtm_witness_bijection": "PIRTM.Invariants.WitnessBijection",
    "pirtm_envelope_integrity": "PIRTM.Invariants.EnvelopeIntegrity",
    "pirtm_signature_validity": "PIRTM.Invariants.SignatureValidity",
    "pirtm_contractivity_bound": "PIRTM.Invariants.ContractivityBound",
}


def lean_source(path: Path) -> str:
    source = path.read_text(encoding="utf-8")
    source = re.sub(r"/-.*?-/", "", source, flags=re.DOTALL)
    return re.sub(r"--.*$", "", source, flags=re.MULTILINE)


def version(command: str, working_directory: Path) -> str:
    return subprocess.check_output(
        [command, "--version"],
        text=True,
        cwd=working_directory,
    ).strip()


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--workspace-root", type=Path, required=True)
    parser.add_argument("--build-time-ms", type=int, required=True)
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()

    root = args.workspace_root.resolve()
    lean_root = root / "crates/pirtm/lean"
    files = sorted((lean_root / "PIRTM").rglob("*.lean"))
    files.append(lean_root / "PIRTM.lean")
    sources = {path: lean_source(path) for path in files}
    sorry_count = sum(len(re.findall(r"\bsorry\b", source)) for source in sources.values())

    modules = []
    module_names = {}
    for path, source in sources.items():
        relative = path.relative_to(lean_root).with_suffix("")
        module_name = ".".join(relative.parts)
        module_names[module_name] = path
        modules.append(
            {
                "name": module_name,
                "path": path.relative_to(root).as_posix(),
                "theorem_count": len(re.findall(r"(?m)^\s*theorem\s+", source)),
                "sorry_count": len(re.findall(r"\bsorry\b", source)),
            }
        )

    theorems = []
    for name, module_name in THEOREMS.items():
        path = module_names.get(module_name)
        if path is None:
            raise SystemExit(f"required Lean module is missing: {module_name}")
        source = sources[path]
        if not re.search(rf"(?m)^\s*theorem\s+{re.escape(name)}\b", source):
            raise SystemExit(f"required Lean theorem is missing: {name}")
        theorems.append(
            {
                "name": name,
                "module": module_name,
                "proof_sorry_free": sorry_count == 0,
            }
        )

    if sorry_count != 0:
        raise SystemExit(f"Lean source contains {sorry_count} sorry declarations")

    output = {
        "version": "1.0.0",
        "lean_version": version("lean", lean_root),
        "lake_version": version("lake", lean_root),
        "modules": modules,
        "theorems": theorems,
        "sorry_count": sorry_count,
        "build_time_ms": args.build_time_ms,
        "success": True,
    }
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(output, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
