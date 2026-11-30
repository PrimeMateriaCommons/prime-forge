#!/usr/bin/env python3
"""Execute fenced `bash-run` samples from selected PRIME documentation."""

from __future__ import annotations

import argparse
import re
import subprocess
import sys
import tempfile
from pathlib import Path

BLOCK = re.compile(r"```bash-run\n(?P<body>.*?)```", re.DOTALL)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, default=Path(__file__).resolve().parent.parent)
    parser.add_argument(
        "--doc",
        type=Path,
        action="append",
        help="override documentation files to scan (self-tests)",
    )
    args = parser.parse_args()
    root = args.root.resolve()
    docs = args.doc or [root / "docs" / "harness" / "EXECUTABLE-SAMPLES.md"]
    total = 0
    failures: list[str] = []

    with tempfile.TemporaryDirectory(prefix="prime-doc-samples-", dir="/tmp/opencode") as tmp:
        tmp_root = Path(tmp)
        for doc in docs:
            path = doc if doc.is_absolute() else root / doc
            if not path.is_file():
                failures.append(f"{path}: missing sample document")
                continue
            for index, match in enumerate(BLOCK.finditer(path.read_text(encoding="utf-8"))):
                total += 1
                label = f"{path.relative_to(root) if path.is_relative_to(root) else path}#block-{index + 1}"
                script = tmp_root / f"sample-{total}.sh"
                script.write_text(match.group("body"), encoding="utf-8")
                result = subprocess.run(
                    ["bash", "-eu", str(script)],
                    cwd=root,
                    capture_output=True,
                    text=True,
                    check=False,
                )
                if result.returncode != 0:
                    failures.append(f"{label}: exit {result.returncode}\n{result.stderr.strip()}")
                else:
                    print(f"sample pass: {label}")

    if failures:
        for failure in failures:
            print(f"sample FAIL: {failure}", file=sys.stderr)
        return 1
    print(f"doc samples: {total} executed, 0 failed")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
