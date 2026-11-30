#!/usr/bin/env python3
"""Verify that every bound register's provenance anchor resolves.

Bound by `just registers-verify`, which C-020 requires a register to be named by.
The binding is only worth having if something is checked, so this checks the one
fact a register cannot be self-consistent about: whether the commit it says it was
written at is a commit in this repository.

A register that records a HEAD is making a provenance claim, and the cheap way to
make that claim is to copy whatever `git rev-parse` said at the time. This asks git
whether the object is real. It does not ask whether the register is still
*accurate* — only whether its anchor is a commit this repository has, which is the
part that can be settled mechanically and the part a reader cannot settle by
reading.

Exit codes: 0 all bound registers anchor to a real commit, 1 one or more do not,
64 usage.
"""

from __future__ import annotations

import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ARTIFACTS = ROOT / "artifacts"

USAGE = 64

# Named here and in the Justfile, never implicitly. A register added later is
# reported as unbound rather than quietly ignored.
EXEMPT = {
    # Reports on gates; bound to a gate would couple a gate to a report about
    # gates. Recorded in C-020 with the same reason.
    "phase-mirror-adr-022-a2-register.md",
}


def git(*args: str) -> tuple[int, str]:
    result = subprocess.run(
        ["git", *args], cwd=ROOT, capture_output=True, text=True
    )
    return result.returncode, result.stdout.strip()


def commit_exists(sha: str) -> bool:
    code, _out = git("cat-file", "-e", f"{sha}^{{commit}}")
    return code == 0


def main(argv: list[str]) -> int:
    """`argv` names the registers to verify. Named, not globbed.

    A glob would enumerate whatever is on disk and bind nothing in particular: a
    register nobody asked about would pass because it happened to exist. The
    caller names what it claims to have bound, so a register that is dropped from
    the Justfile stops being verified rather than silently ceasing to matter.
    """
    if not ARTIFACTS.is_dir():
        print(f"error: {ARTIFACTS} not found", file=sys.stderr)
        return USAGE

    if not argv:
        print(
            "error: no registers named. Pass them as arguments; a glob would bind "
            "nothing in particular.",
            file=sys.stderr,
        )
        return USAGE

    registers = []
    missing = []
    for name in argv:
        if name in EXEMPT:
            continue
        path = ROOT / name
        if path.exists():
            registers.append(path)
        else:
            missing.append(name)
    if missing:
        print(f"error: named register(s) do not exist: {missing}", file=sys.stderr)
        return 1
    if not registers:
        print("registers: none bound, nothing to anchor")
        return 0

    unanchored: list[str] = []
    checked = 0
    for register in registers:
        text = register.read_text(encoding="utf-8")
        # The provenance row, or the `HEAD:` line the A2 register uses. Both forms
        # are accepted because a register is prose first and a table second, and a
        # checker that insists on one layout is a checker that fails on the next
        # author rather than on the next drift.
        sha = ""
        for line in text.splitlines():
            if line.startswith("HEAD:"):
                sha = line.split("`", 2)[1] if "`" in line else line[5:].strip()
                break
            if line.startswith("| HEAD |"):
                parts = [c.strip() for c in line.split("|")]
                if len(parts) > 2 and parts[2] and parts[2] not in {"---", ""}:
                    sha = parts[2].strip("`")
                    break
        if not sha:
            unanchored.append(f"{register.name} (records no HEAD)")
            continue
        checked += 1
        if not commit_exists(sha):
            unanchored.append(f"{register.name} (HEAD {sha} is not a commit here)")

    for name in sorted(EXEMPT):
        if (ARTIFACTS / name).exists():
            print(f"  exempt    {name}")
    for register in registers:
        mark = "unanchored" if any(register.name in u for u in unanchored) else "ok       "
        print(f"  {mark}  {register.name}")

    if unanchored:
        print()
        for item in unanchored:
            print(f"unanchored register: {item}")
        print()
        print(
            "A register that records a HEAD is making a provenance claim. If the\n"
            "commit is not in this repository the claim cannot be checked by a\n"
            "reader, which is the state C-020 exists to end."
        )
        return 1

    print()
    print(f"registers: {checked} anchored to a commit in this repository")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
