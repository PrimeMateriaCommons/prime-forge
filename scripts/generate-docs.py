#!/usr/bin/env python3
"""Deterministic documentation generator for the PRIME harness gate.

Reads only files inside the supplied PRIME root. Output is sorted and contains
no timestamps, host paths, git state, or environment values. A new public Rust
item changes the generated inventory, so the drift gate can be falsified by a
planted undocumented symbol (ADR-TH-0006, AC4.2).
"""

from __future__ import annotations

import argparse
import re
from pathlib import Path

CRATES = ("phase6-audit", "phase7-federation")
PUBLIC_ITEM = re.compile(
    r"^\s*pub\s+(?:(?:const|fn|struct|enum|trait|type|mod|use)\s+)?([A-Za-z_][A-Za-z0-9_]*)",
    re.MULTILINE,
)
COMMAND_DOC = re.compile(
    r"(?P<docs>(?:^\s*///.*\n)+)\s*(?P<attrs>(?:^\s*#\[(?:derive|command|arg).*\n)+)\s*"
    r"(?P<decl>pub\s+struct\s+[A-Za-z_][A-Za-z0-9_]*)",
    re.MULTILINE,
)


def rust_inventory(root: Path) -> list[tuple[str, str, str]]:
    rows: list[tuple[str, str, str]] = []
    for crate in CRATES:
        src = root / "crates" / crate / "src"
        if not src.is_dir():
            continue
        for path in sorted(src.rglob("*.rs")):
            relative = path.relative_to(src)
            module = "::".join(relative.with_suffix("").parts)
            if module.endswith("::mod"):
                module = module[:-5]
            if module == "lib":
                module = "crate"
            text = path.read_text(encoding="utf-8")
            for name in PUBLIC_ITEM.findall(text):
                rows.append((crate, module, name))
    return sorted(set(rows))


def cli_synopsis(root: Path) -> list[tuple[str, str, str]]:
    rows: list[tuple[str, str, str]] = []
    for crate in CRATES:
        bin_dir = root / "crates" / crate / "bin"
        if not bin_dir.is_dir():
            continue
        for path in sorted(bin_dir.glob("*.rs")):
            text = path.read_text(encoding="utf-8")
            declared = re.search(r"pub\s+struct\s+[A-Za-z_][A-Za-z0-9_]*", text)
            command = re.search(r"#\[command\((?P<body>[^\]]*)\)\]", text)
            docs = " ".join(
                line.strip().removeprefix("///").strip()
                for line in text.splitlines()
                if line.strip().startswith("///")
            )
            rows.append(
                (
                    crate,
                    path.stem,
                    docs or (command.group("body").strip() if command else ""),
                    declared.group(0) if declared else "(no public CLI struct)",
                )[:3]
            )
    return sorted(set(rows))


def render_api(root: Path) -> str:
    lines = [
        "# Generated Rust API inventory",
        "",
        "Generated from `crates/phase6-audit/src` and `crates/phase7-federation/src`.",
        "This inventory is a drift surface, not a proof that each item is correct.",
        "",
        "| Crate | Module | Public item |",
        "|---|---|---|",
    ]
    for crate, module, name in rust_inventory(root):
        lines.append(f"| `{crate}` | `{module}` | `{name}` |")
    lines.append("")
    return "\n".join(lines)


def render_cli(root: Path) -> str:
    lines = [
        "# Generated CLI synopsis",
        "",
        "Generated from clap source declarations in the two harness crates.",
        "The synopsis is deterministic; full `cargo run -- --help` output is a command check, not a generated copy.",
        "",
        "| Crate | Binary | Purpose |",
        "|---|---|---|",
    ]
    for crate, binary, purpose in cli_synopsis(root):
        lines.append(f"| `{crate}` | `{binary}` | {purpose} |")
    lines.append("")
    return "\n".join(lines)


def render_benchmark_config(root: Path) -> str:
    source = (root / "benches" / "benchmark-config.toml").read_text(encoding="utf-8")
    return "\n".join(
        [
            "# Generated benchmark gate configuration copy",
            "",
            "Source: `benches/benchmark-config.toml`.",
            "",
            "```toml",
            source.rstrip("\n"),
            "```",
            "",
        ]
    )


def render_samples(root: Path) -> str:
    source = (root / "docs" / "harness" / "EXECUTABLE-SAMPLES.md").read_text(encoding="utf-8")
    # The generated copy lives one directory deeper; rewrite local harness
    # links so the link checker can resolve them from both locations.
    source = re.sub(
        r"\]\(\./([A-Za-z0-9_.-]+\.md)\)", r"](../harness/\1)", source
    )
    return "\n".join(
        [
            "# Generated executable-sample index",
            "",
            "Source: `docs/harness/EXECUTABLE-SAMPLES.md`.",
            "Blocks tagged `bash-run` are executed by `scripts/check-doc-samples.sh`.",
            "",
            "```text",
            source.rstrip("\n"),
            "```",
            "",
        ]
    )


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, default=Path(__file__).resolve().parent.parent)
    parser.add_argument("--out-dir", type=Path, help="override output directory (self-tests)")
    args = parser.parse_args()
    root = args.root.resolve()
    out = (args.out_dir or root / "docs" / "generated").resolve()
    out.mkdir(parents=True, exist_ok=True)
    documents = {
        "crate-api.md": render_api(root),
        "cli-synopsis.md": render_cli(root),
        "benchmark-config.md": render_benchmark_config(root),
        "executable-samples.md": render_samples(root),
    }
    for name, body in documents.items():
        (out / name).write_text(body, encoding="utf-8", newline="\n")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
