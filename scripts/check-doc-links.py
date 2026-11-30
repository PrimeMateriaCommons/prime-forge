#!/usr/bin/env python3
"""Check relative Markdown links in the gated documentation surface."""

from __future__ import annotations

import argparse
import re
import sys
from pathlib import Path

LINK = re.compile(r"\[[^\]]*\]\((?P<target>[^)]+)\)")
SKIP_PREFIXES = ("http://", "https://", "mailto:", "#")


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, default=Path(__file__).resolve().parent.parent)
    parser.add_argument(
        "--doc",
        type=Path,
        action="append",
        help="override documents to scan (self-tests)",
    )
    args = parser.parse_args()
    root = args.root.resolve()
    docs = args.doc or sorted(
        (root / "docs" / "harness").glob("*.md")
    ) + sorted((root / "docs" / "generated").glob("*.md"))
    failures: list[str] = []
    checked = 0
    for doc in docs:
        path = doc if doc.is_absolute() else root / doc
        if not path.is_file():
            failures.append(f"{path}: missing document")
            continue
        for match in LINK.finditer(path.read_text(encoding="utf-8")):
            target = match.group("target").split("#", 1)[0].strip()
            if not target or target.startswith(SKIP_PREFIXES):
                continue
            checked += 1
            resolved = (path.parent / target).resolve()
            if not resolved.exists():
                failures.append(f"{path}: broken link {target}")
    if failures:
        for failure in failures:
            print(f"link FAIL: {failure}", file=sys.stderr)
        return 1
    print(f"doc links: {checked} relative links checked, 0 broken")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
