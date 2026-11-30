#!/usr/bin/env python3
"""Fail-closed §3 workspace freeze for a supplied phase7/package/1 artifact.

This tool prepares canonical preconditions only. It does not verify the
instrument, invoke the judge, or write RESULT.md. Gate references are
operator-supplied paths; their authenticity is not validated by this script.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path
from typing import Any

ROOT_DEFAULT = Path(__file__).resolve().parent.parent
TEMPLATE = ROOT_DEFAULT / "docs" / "evidence" / "current-chain" / "_TEMPLATE" / "preconditions.md"
CONFIG_JSON = """{
  "source": "phase7_federation::VerifyConfig::default()",
  "supported_formats": ["phase7/package/1"],
  "supported_pin_shas": [
    "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
    "bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb",
    "cccccccccccccccccccccccccccccccccccccccc",
    "dddddddddddddddddddddddddddddddddddddddd",
    "eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee"
  ]
}
"""
NOT_ESTABLISHED = [
    "a verdict",
    "G4 instrument verification",
    "G5 jurisdiction verification beyond PRIME confinement",
    "governance approval authenticity beyond the operator-supplied reference",
    "a crossing",
]


class FreezeStop(Exception):
    """A deliberate fail-closed stop before any canonical evidence is written."""


def inside(path: Path, root: Path) -> bool:
    try:
        path.resolve().relative_to(root.resolve())
        return True
    except ValueError:
        return False


def sha256_file(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def require_file(path: Path, root: Path, label: str) -> None:
    if not path.is_file():
        raise FreezeStop(f"{label} is not a file: {path}")
    if not inside(path, root):
        raise FreezeStop(f"{label} is outside PRIME: {path}")


def run(cmd: list[str], cwd: Path) -> subprocess.CompletedProcess[str]:
    return subprocess.run(
        cmd,
        cwd=str(cwd),
        text=True,
        capture_output=True,
        check=False,
    )


def check_package(root: Path, package: Path) -> dict[str, Any]:
    result = run(
        [
            "cargo",
            "run",
            "-q",
            "--manifest-path",
            str(root / "crates" / "Cargo.toml"),
            "-p",
            "phase7-federation",
            "--bin",
            "phase7-package-check",
            "--",
            "--package",
            str(package),
        ],
        cwd=root,
    )
    try:
        report = json.loads(result.stdout)
    except json.JSONDecodeError as exc:
        raise FreezeStop(f"package checker returned non-JSON output: {exc}") from exc
    if result.returncode != 0 or report.get("verdict") != "pass":
        errors = report.get("errors", ["checker exit " + str(result.returncode)])
        raise FreezeStop(f"package structure check failed: {errors}")
    return report


def render_preconditions(
    package_rel: str,
    package_sha: str,
    g1: Path,
    g2: Path,
    g2_ddc: Path,
    root: Path,
    evidence_dir: Path,
    config_path: Path,
    config_sha: str,
    source_sha: str,
    source_object: str,
) -> str:
    if not TEMPLATE.is_file():
        raise FreezeStop(f"preconditions template missing: {TEMPLATE}")
    text = TEMPLATE.read_text(encoding="utf-8")
    replacements = {
        "<approval reference>": f"{g1.relative_to(root)} (operator-supplied; authenticity not validated by script)",
        "<witnessed Phase 6 reference>": f"{g2.relative_to(root)} (operator-supplied; authenticity not validated by script)",
        "<reference>": f"{g2_ddc.relative_to(root)} (operator-supplied; authenticity not validated by script)",
        "<package path and SHA-256>": f"{package_rel}; sha256:{package_sha}",
        "<exactly_nine_verified after check>": "exactly_nine_verified",
        "<from config.sha256>": config_sha,
        "<from config-source.sha256>": source_sha,
        "<from config-source.gitsha>": source_object,
        "<none unless recorded>": "none",
        "docs/evidence/current-chain/<package-sha256>/config.json": str(
            config_path.relative_to(root)
        ),
    }
    for token, value in replacements.items():
        text = text.replace(token, value)
    return text


def freeze(args: argparse.Namespace) -> int:
    root = args.root.resolve()
    for marker in ("crates/Cargo.toml", "apps/phase7-federation/PHASE7-SUPPLEMENT.md"):
        if not (root / marker).is_file():
            raise FreezeStop(f"not at PRIME root; missing {marker}")

    package = args.package.resolve()
    gate_refs = {
        "G1_governance": args.g1_record.resolve(),
        "G2_phase6": args.g2_record.resolve(),
        "G2_generation_level_ddc": args.g2_ddc_record.resolve(),
    }
    require_file(package, root, "package")
    for label, path in gate_refs.items():
        require_file(path, root, label)

    print("Gate references are recorded only; their authenticity is not established by this tool.", file=sys.stderr)

    report = check_package(root, package)
    package_sha = str(report["package_sha256"])
    if sha256_file(package) != package_sha:
        raise FreezeStop("package SHA-256 disagrees with checker report")

    evidence_root = (args.evidence_root or root / "docs" / "evidence" / "current-chain").resolve()
    if not inside(evidence_root, root):
        raise FreezeStop(f"evidence root is outside PRIME: {evidence_root}")
    evidence_dir = evidence_root / package_sha
    if evidence_dir.exists():
        raise FreezeStop(f"evidence directory already exists; inspect before retrying: {evidence_dir}")

    # Stage inside PRIME, then publish only after every freeze record exists.
    # A failure at any point removes the staging directory, so no partial
    # canonical evidence directory is left behind.
    evidence_root.mkdir(parents=True, exist_ok=True)
    staging: Path | None = Path(
        tempfile.mkdtemp(prefix=f".staging-{package_sha[:12]}-", dir=evidence_root)
    )
    try:
        assert staging is not None
        (staging / "replay").mkdir()

        (staging / "package.json").write_bytes(package.read_bytes())
        copied_sha = sha256_file(staging / "package.json")
        if copied_sha != package_sha:
            raise FreezeStop(f"copied package digest mismatch: {copied_sha} != {package_sha}")

        git_head = run(["git", "-C", str(root), "rev-parse", "HEAD"], root)
        if git_head.returncode != 0:
            raise FreezeStop("cannot record git HEAD")
        (staging / "git-head.txt").write_text(git_head.stdout, encoding="utf-8", newline="\n")
        (staging / "package.sha256").write_text(
            f"{package_sha}  package.json\n", encoding="utf-8", newline="\n"
        )

        config_path = staging / "config.json"
        canonical_config_path = evidence_dir / "config.json"
        config_path.write_text(CONFIG_JSON, encoding="utf-8", newline="\n")
        config_sha = sha256_file(config_path)
        (staging / "config.sha256").write_text(
            f"{config_sha}  config.json\n", encoding="utf-8", newline="\n"
        )

        source = root / "crates" / "phase7-federation" / "src" / "verdict.rs"
        require_file(source, root, "config source")
        source_sha = sha256_file(source)
        (staging / "config-source.sha256").write_text(
            f"{source_sha}  crates/phase7-federation/src/verdict.rs\n", encoding="utf-8", newline="\n"
        )
        git_object = run(["git", "-C", str(root), "hash-object", str(source)], root)
        if git_object.returncode != 0:
            raise FreezeStop("cannot record config source git object")
        source_object = git_object.stdout.strip()
        (staging / "config-source.gitsha").write_text(
            source_object + "\n", encoding="utf-8", newline="\n"
        )

        preconditions = render_preconditions(
            package_rel=str(package.relative_to(root)),
            package_sha=package_sha,
            g1=gate_refs["G1_governance"],
            g2=gate_refs["G2_phase6"],
            g2_ddc=gate_refs["G2_generation_level_ddc"],
            root=root,
            evidence_dir=evidence_dir,
            config_path=canonical_config_path,
            config_sha=config_sha,
            source_sha=source_sha,
            source_object=source_object,
        )
        (staging / "preconditions.md").write_text(preconditions, encoding="utf-8", newline="\n")

        freeze_report = {
            "schema": "prime/current-chain-freeze/1",
            "status": "frozen_preconditions_only",
            "package_sha256": package_sha,
            "evidence_dir": str(evidence_dir),
            "package_check": report,
            "gate_references": {label: str(path) for label, path in gate_refs.items()},
            "not_established": NOT_ESTABLISHED,
            "current_chain_verdict": "NOT_EVALUATED",
            "crossing_verdict": "NOT_ESTABLISHED",
            "machine_usability": "NOT_ESTABLISHED",
            "result_md_written": False,
        }
        (staging / "freeze-report.json").write_text(
            json.dumps(freeze_report, indent=2, sort_keys=True) + "\n", encoding="utf-8", newline="\n"
        )

        required = (
            "package.json",
            "replay",
            "git-head.txt",
            "package.sha256",
            "config.json",
            "config.sha256",
            "config-source.sha256",
            "config-source.gitsha",
            "preconditions.md",
            "freeze-report.json",
        )
        for name in required:
            if not (staging / name).exists():
                raise FreezeStop(f"incomplete freeze record; missing {name}")

        staging.rename(evidence_dir)
        staging = None
    finally:
        if staging is not None:
            shutil.rmtree(staging, ignore_errors=True)

    print(f"current-chain freeze: PASS — {evidence_dir}")
    print("preconditions only; no instrument verification, judge invocation, or RESULT.md")
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--package", type=Path, required=True)
    parser.add_argument("--g1-record", type=Path, required=True)
    parser.add_argument("--g2-record", type=Path, required=True)
    parser.add_argument("--g2-ddc-record", type=Path, required=True)
    parser.add_argument("--root", type=Path, default=ROOT_DEFAULT)
    parser.add_argument("--evidence-root", type=Path)
    args = parser.parse_args()
    try:
        return freeze(args)
    except FreezeStop as exc:
        print(f"current-chain freeze STOP: {exc}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
