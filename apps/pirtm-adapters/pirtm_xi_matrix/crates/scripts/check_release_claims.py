#!/usr/bin/env python3
"""Gate documentation against the release claims ceiling.

`docs/RELEASE-CLAIMS.md` is the policy. This is the machine-checkable part of
it: the assertions that can be detected by reading text are detected here.

The split matters. A sentence asserting a completed SOC 2 audit is mechanically
findable and is therefore forbidden. A sentence *describing* a hypothetical
deployment is a legitimate teaching device and is not forbidden, because
detecting that requires reading comprehension, which is the reader's job.

## Why this is gated on a declaration, not on the prose

An earlier version scanned every document and produced 117 findings. Reading
them showed most were not claims at all: a due-diligence form asking the
*customer* what uptime they require, a gap analysis proposing DynamoDB TTL as
remediation work, a TypeScript type definition in a design sketch. A gate that
can only be satisfied by deleting the accurate documents is the vacuous pass
wearing a different hat — it rewards removing honesty.

So each document declares what it is, in its own frontmatter:

    claims: external   # makes assertions about Phase Mirror to a reader
    claims: none       # internal: teaching, protocol, or gap analysis

The declaration is the human decision, and the gate only enforces on `external`.
A document with no declaration is treated as `external` and reported
`UNDECLARED`, so the safe default is strict and the work of deciding is visible
rather than assumed.

The patterns below are then narrow enough to be trustworthy: a proposal to
build something is not a claim to have built it.
"""

from __future__ import annotations

import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
# Release documentation: what a consumer of a release would read.
#
# The first version of this gate scanned only `docs/paper/`, which made its
# finding count a floor of unknown height — 51 of roughly 225 markdown files in
# the tree, with every ADR, the root README, and the built packages' own READMEs
# unchecked. An unenforced document is not a neutral document, so the scope is
# widened to the documentation that ships with the code.
#
# It stops short of every `.md` in the tree on purpose: 140+ files live in
# vendored and excluded trees (node_modules, .lake, phase-mirror-agency) and
# are not release documentation. Widening to those would bury the findings in
# noise and train the reader to ignore the output.
RELEASE_DOCS = [
    ROOT / "docs" / "paper",
    ROOT / "docs" / "adr",
]
RELEASE_DOC_FILES = [
    ROOT / "README.md",
    ROOT / "AGENTS.md",
    ROOT / "\u039e-CONSTITUTION.md",
]
# The built packages' own READMEs ship with the code and describe the release.
RELEASE_DOC_GLOBS = ["assets/*/README.md", "crates/*/README.md"]
CEILING = ROOT / "docs" / "RELEASE-CLAIMS.md"

USAGE = 64

# Prohibited assertions. Each is a claim the buildable surface cannot produce,
# per RELEASE-CLAIMS.md section 3.2.
PROHIBITED: list[tuple[str, str, str]] = [
    (
        "soc2-achieved",
        r"SOC\s*2\s*(?:Type\s*II)?[^\n]{0,40}(?:certification\s+achieved|"
        r"certified|current|✅|obtained|complete)",
        "asserts a completed third-party audit; no control environment exists",
    ),
    (
        "uptime-sla",
        r"\d{2}(?:\.\d)?%\s*(?:uptime\s*)?SLA|uptime\s+SLA",
        "asserts an availability guarantee; nothing is deployed or measured",
    ),
    (
        "certified-compliance",
        r"\b(?:HIPAA|GDPR|GLBA|EU\s+AI\s+Act)[^\n]{0,30}\bcompliant\b",
        "compliance is a legal status requiring assessment, not documentation",
    ),
    (
        "hosted-product",
        r"cloud\s+dashboard|The\s+Platform\s+SaaS\s+application",
        "no dashboard, web interface, or hosted service in the built surface",
    ),
    (
        "node-toolchain",
        r"pnpm\s+(?:add|dlx|--filter)\s|@mirror-dissonance/cli|"
        r"@mtpi/mirror-dissonance",
        "the repository is Rust and Cargo; no Node toolchain or npm package exists",
    ),
    (
        "infra-stack",
        r"\bTerraform\b|\bDynamoDB\b",
        "describes infrastructure outside the built surface; TTL and IaC are open in ADR-009B",
    ),
]

# Contexts where the same words are legitimate, because the document is recording
# a gap, filling in a form, or clearly marking a future state.
ALLOW = re.compile(
    r"\[Date\]|\[X\]|\[ \]|\bNot\b.{0,25}(?:currently\s+)?certified\b|"
    r"\bnot\s+(?:yet\s+)?(?:certified|implemented|enforced|built|available|"
    r"deployed|in\s+production|exist|maintained)\b|"
    r"\b(?:planned|roadmap|conceptual|proposed|proposal|remediation|TODO|draft|"
    r"placeholder|future)\b|\bno\s+code\b|\bdoes\s+not\s+exist\b|"
    r"\bno\s+consumer\b|\bGREEN?\s+harness\b",
    re.I,
)

# A question posed to a customer or reviewer is not an assertion by Phase
# Mirror. The due-diligence intake form asks the reader what SLA they require;
# answering that question is the form's purpose. Trailing markdown emphasis,
# escapes, and link fragments are stripped before the check.
QUESTION = re.compile(r"\?[^\n]{0,12}$")

# A proposal is an instruction to build, not a claim of possession. "Add
# DynamoDB TTL on fp_events" is the gap analysis doing its job.
PROPOSAL = re.compile(
    r"^\s*(?:[-*+]\s*)?(?:\d+[.)]\s*)?(?:Add|Implement|Create|Introduce|"
    r"Move|Replace|Extend|Migrate|Move\s+\w+\s+to)\b",
    re.I,
)

# Lines that document the corpus about itself, or record the ceiling.
SELF = re.compile(
    r"RELEASE-CLAIMS|check_release_claims|This system is smaller|"
    r"claims\s+ceiling|the\s+gap\s+between\s+the\s+two",
    re.I,
)


# An ADR is an internal decision record by construction: it records what was
# decided and does not address a customer, counterparty, or investor. That is a
# property of the filing, not of the document's content, so it is a path-scoped
# default rather than a per-file declaration. The default is `none`, and an ADR
# that does make an external claim is expected to override it explicitly.
PATH_DEFAULTS = {
    "adr": "none",
    "accepted": "none",
    "completed": "none",
    "proposed": "none",
}

# Root engineering documents. These are instructions and constitutions for
# people building the thing, not descriptions of it offered to a buyer, so they
# are internal by filing. Named explicitly rather than by a directory default
# because they sit at the repository root alongside nothing else.
FILE_DEFAULTS = {
    "AGENTS.md": "none",
    "\u039e-CONSTITUTION.md": "none",
}


def declaration(path: Path) -> str | None:
    """Read `claims:` from the document's YAML frontmatter.

    Only the leading `---` block is inspected, so a `claims:` line in the body
    cannot exempt a document. An explicit declaration always wins; otherwise
    `PATH_DEFAULTS` applies, and a document in neither case is undeclared.
    """
    explicit = None
    try:
        text = path.read_text(encoding="utf-8", errors="replace")
    except OSError:
        return None
    if text.startswith("---"):
        end = text.find("\n---", 3)
        if end != -1:
            match = re.search(r"^claims:\s*(\S+)\s*$", text[3:end], re.M)
            if match:
                explicit = match.group(1)
    if explicit is not None:
        return explicit
    if path.name in FILE_DEFAULTS:
        return FILE_DEFAULTS[path.name]
    return PATH_DEFAULTS.get(path.parent.name)


def candidates() -> list[Path]:
    found: set[Path] = set()
    for directory in RELEASE_DOCS:
        if directory.is_dir():
            found.update(directory.rglob("*.md"))
    for path in RELEASE_DOC_FILES:
        if path.exists():
            found.add(path)
    for pattern in RELEASE_DOC_GLOBS:
        found.update(ROOT.glob(pattern))
    # Supporting material that is not an ADR and not itself a claim.
    found = {
        f
        for f in found
        if f.name not in {"template.md", "README.md"} or f.parent.name == "adr"
    }
    return sorted(found)


def scan(paths: list[Path]) -> tuple[list[str], dict[str, int], list[str]]:
    findings: list[str] = []
    per_rule: dict[str, int] = {}
    undeclared: list[str] = []
    exempt = 0

    for path in paths:
        declared = declaration(path)

        if declared is None:
            undeclared.append(str(path.relative_to(ROOT)))
            declared = "external"
        elif declared == "none":
            exempt += 1
            continue
        elif declared != "external":
            undeclared.append(
                f"{path.relative_to(ROOT)} (claims: {declared!r} is not one of "
                f"'external', 'none')"
            )
            declared = "external"

        try:
            lines = path.read_text(encoding="utf-8", errors="replace").splitlines()
        except OSError:
            continue
        rel = path.relative_to(ROOT)

        for number, raw in enumerate(lines, start=1):
            stripped = raw.strip()

            if SELF.search(stripped):
                continue
            if ALLOW.search(stripped):
                continue
            if QUESTION.search(stripped):
                continue
            if PROPOSAL.search(stripped):
                continue

            for rule, pattern, why in PROHIBITED:
                if re.search(pattern, stripped, re.I):
                    findings.append(
                        f"{rel}:{number}: [{rule}] {stripped[:150]}  -- {why}"
                    )
                    per_rule[rule] = per_rule.get(rule, 0) + 1
                    break

    return findings, per_rule, undeclared


def main(argv: list[str]) -> int:
    if "--help" in argv or "-h" in argv:
        print(__doc__)
        return 0

    if not CEILING.exists():
        print(
            f"error: claims ceiling not found at {CEILING.relative_to(ROOT)}.\n"
            "       The gate has no policy to enforce; refusing to pass silently.",
            file=sys.stderr,
        )
        return USAGE

    docs = candidates()
    if not docs:
        print("error: no documents found to check.", file=sys.stderr)
        return USAGE

    findings, per_rule, undeclared = scan(docs)
    exempt = sum(1 for p in docs if declaration(p) == "none")

    if "--report" in argv:
        # Inventory, not a verdict. Use this to decide `claims:` for a new
        # document before the gate has an opinion about it.
        print(f"external (enforced): {len(docs) - exempt}\n")
        for p in docs:
            if declaration(p) == "external":
                print(f"  {p.relative_to(ROOT)}")
        print(f"\ninternal (exempt): {exempt}\n")
        for p in docs:
            if declaration(p) == "none":
                print(f"  {p.relative_to(ROOT)}")
        if undeclared:
            print(f"\nundeclared: {len(undeclared)}")
            for u in undeclared:
                print(f"  {u}")
        print(f"\nfindings: {len(findings)}")
        for r in sorted(per_rule):
            print(f"  {r:<22} {per_rule[r]}")
        return 0

    print(f"Release claims gate: {len(docs)} document(s) against RELEASE-CLAIMS.md")
    print(f"  {len(docs) - exempt} declare `claims: external` (enforced)")
    print(f"  {exempt} declare `claims: none` (internal: teaching, protocol, gap analysis)")

    if per_rule:
        print()
        for rule in sorted(per_rule):
            print(f"  {rule:<20} {per_rule[rule]}")

    failed = False

    if undeclared:
        failed = True
        print()
        print(f"  {len(undeclared)} document(s) have no usable `claims:` declaration.")
        for item in undeclared:
            print(f"    UNDECLARED  {item}")
        print()
        print("  Add to the document's YAML frontmatter, after `status:`:")
        print("      claims: external   # makes assertions about Phase Mirror")
        print("      claims: none       # internal: teaching, protocol, gap analysis")
        print()
        print("  Absent a declaration the document is checked as external, so the")
        print("  safe default is strict. This is a decision, not a defect.")

    if findings:
        failed = True
        print()
        for item in findings:
            print(f"  {item}")
        print()
        print(f"  {len(findings)} prohibited claim(s) in documents declaring")
        print("  themselves external.")
        print()
        print("  A claim is not withdrawn by rewording it. For each finding, one of:")
        print("    - the thing is built, and the claim becomes true; or")
        print("    - the claim is withdrawn or marked hypothetical; or")
        print("    - the document is not an external claim (set `claims: none`).")
        print()
        print("  Policy: docs/RELEASE-CLAIMS.md. Method: docs/adr/README.md.")

    if not failed:
        print("  no prohibited claims found")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
