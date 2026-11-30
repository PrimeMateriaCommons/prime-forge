#!/usr/bin/env python3
"""Report which Phase Mirror git hooks are installed, and whether they match.

Why this exists
---------------
`.githooks/` is shell. It is not covered by `cargo test`, and a hook that is
missing, not executable, or edited locally but not committed fails silently, on
one machine, and nowhere else. A gate whose behaviour varies by machine is a
gate nobody can reason about, so the variation is made visible instead.

This reports. It does not install, uninstall, repair, or chmod. The three verbs
that would change anything are `just hooks-install`, `just hooks-uninstall`, and
the developer's editor, and they stay separate so that reading this file cannot
change the state of a repository.

Four states, deliberately distinguished because they have different remedies:

| State | Meaning | Exit |
| :---- | :---- | :---- |
| `ok` | present, executable, identical to the committed copy | 0 |
| `MISSING` | the file is not in `.githooks/` at all | 1 |
| `NOTEXEC` | present but not executable, so git will not run it | 1 |
| `DIVERGED` | modified in the working tree, so behaviour differs by machine | 1 |

`UNINSTALLED` is reported about `core.hooksPath` and is not itself a failure. A
repository with hooks present and not enabled is a normal state; a repository
with them enabled is a state somebody chose.

Deliberately offline and dependency-free, for the reason the Justfile gives for
its other recipes.
"""

from __future__ import annotations

import stat
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
HOOKS = ROOT / ".githooks"

# Every hook git looks for in a hooksPath. `prepare-commit-msg` does nothing and
# is present so `--no-verify` behaves uniformly; it is listed because its
# absence is the kind of thing nobody notices until it matters.
HOOKS_EXPECTED = (
    "pre-commit",
    "commit-msg",
    "pre-push",
    "prepare-commit-msg",
)


def git_config(key: str) -> str | None:
    """Read a git config value, or None when unset.

    `git config --get` exits 1 when the key is absent, which is an expected
    state rather than a failure, so the return code is inspected instead of
    treating non-zero as an error.
    """
    result = subprocess.run(
        ["git", "config", "--get", key],
        cwd=ROOT,
        capture_output=True,
        text=True,
    )
    if result.returncode != 0:
        return None
    return result.stdout.strip() or None


def is_executable(path: Path) -> bool:
    return bool(path.stat().st_mode & stat.S_IXUSR)


def diverged(path: Path) -> bool:
    """True when the working-tree copy differs from the committed one.

    `git diff --quiet` rather than `git status --porcelain`, so an untracked
    hook is not silently treated as clean: `git diff` exits non-zero for an
    untracked path in some configurations, and an untracked hook is a hook that
    exists on exactly one machine, which is the condition most worth reporting.
    """
    tracked = subprocess.run(
        ["git", "ls-files", "--error-unmatch", str(path.relative_to(ROOT))],
        cwd=ROOT,
        capture_output=True,
        text=True,
    )
    if tracked.returncode != 0:
        # Not tracked. That is a divergence of the most consequential kind:
        # the hook exists here and nowhere else.
        return True
    result = subprocess.run(
        ["git", "diff", "--quiet", "--", str(path.relative_to(ROOT))],
        cwd=ROOT,
    )
    return result.returncode != 0


def main() -> int:
    configured = git_config("core.hooksPath")

    if configured is None:
        print("hooks: NOT INSTALLED (core.hooksPath unset)")
        print("       install with: just hooks-install")
    else:
        print(f"hooks: core.hooksPath = {configured}")
        if configured != ".githooks":
            # Not a failure. A developer may point this at their own directory
            # and that is their call, but the Phase Mirror hooks are then not
            # the ones running and a reader should not assume otherwise.
            print("       note: this does not point at .githooks/")

    if not HOOKS.is_dir():
        print(f"hooks: .githooks/ is absent at {HOOKS}")
        return 1

    failures = 0
    for name in HOOKS_EXPECTED:
        path = HOOKS / name
        if not path.is_file():
            print(f"  MISSING  {name}")
            failures += 1
            continue
        if not is_executable(path):
            print(f"  NOTEXEC  {name}  (not executable)")
            failures += 1
            continue
        if diverged(path):
            print(f"  DIVERGED {name}  (not the committed copy)")
            failures += 1
            continue
        print(f"  ok       {name}")

    readme = HOOKS / "README.md"
    if readme.is_file():
        print("  ok       README.md")
    else:
        print("  MISSING  README.md  (what each hook does, and why)")
        failures += 1

    if failures:
        print()
        print(f"{failures} hook(s) missing, not executable, or diverged.")
        print("A gate that behaves differently per machine is a gate nobody can")
        print("reason about. Commit the change, or reinstall with just hooks-install.")
        return 1

    print()
    print("hooks: all present, executable, and identical to the committed copy")
    return 0


if __name__ == "__main__":
    sys.exit(main())