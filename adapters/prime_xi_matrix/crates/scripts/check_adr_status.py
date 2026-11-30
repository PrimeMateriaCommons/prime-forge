#!/usr/bin/env python3
"""Report ADR status/directory disagreements, and refuse to let them grow.

Why this exists
---------------
`docs/adr/accepted/` held fifteen documents, every one of which carried
`Status: Proposed` in its own body. Nothing was wrong with any individual
document; the disagreement was between the directory name and the field inside
the document, and no check looked at either. It was systematic rather than
incidental, which is the part worth preventing.

This is a ratchet, not a linter. It reports what it finds, compares the finding
set against a recorded baseline, and fails only when the set has *grown*. A
document that fixes a disagreement makes the suite go red until the baseline is
re-recorded deliberately, so the count can only improve by someone choosing to
improve it.

Deliberately offline and dependency-free, for the reason the Justfile gives for
its other recipes: a verification command that needs the network is a command
whose absence of failure proves nothing.

The two header formats
----------------------
Two conventions coexist and both are in active use:

    | **Status** | Accepted. Implemented. |      # 003-014
    - Status: Proposed                        # 015-020

Rather than pick one and reformat the other's files — a change nobody asked
for, in documents that belong to other systems — this reads both. A document in
either format is equally valid here; a document in *neither* is a finding.
"""

from __future__ import annotations

import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ADR_DIR = ROOT / "docs" / "adr"
BASELINE = ADR_DIR / "status-baseline.txt"
PRESENCE = ADR_DIR / "presence-baseline.txt"

# The controlled vocabulary. Anything outside it is a finding, because a status
# nobody can enumerate cannot be checked by a reader either.
VOCABULARY = {
    "proposed",
    "accepted",
    "partially accepted",
    "superseded",
    "completed",
}

TABLE_STATUS = re.compile(r"^\|\s*\*\*Status\*\*\s*\|\s*(?P<value>.+?)\s*\|\s*$", re.M)
BULLET_STATUS = re.compile(r"^-\s*Status:\s*(?P<value>.+?)\s*$", re.M)
# A status string may carry a qualifier after the head, e.g.
# "Proposed. Drafter Accept refused. Two distinct identities required."
HEAD = re.compile(r"^(?P<head>[A-Za-z][A-Za-z ]*?)(?:\.|$)")


def normalise(raw: str) -> str:
    """Reduce a status string to its vocabulary head, lowercased.

    A qualifier after the head is allowed and is not part of the comparison.
    "Accepted. Implemented." and "Accepted" are the same status.
    """
    match = HEAD.match(raw.strip())
    if not match:
        return raw.strip().lower()
    return match.group("head").strip().lower()


def read_status(text: str) -> tuple[str | None, str]:
    """Return (normalised status or None, the format it was found in)."""
    table = TABLE_STATUS.search(text)
    if table:
        return normalise(table.group("value")), "table"
    bullet = BULLET_STATUS.search(text)
    if bullet:
        return normalise(bullet.group("value")), "bullet"
    return None, "none"


def scan() -> list[str]:
    """Every disagreement found, one per line, sorted for stable diffs."""
    findings: list[str] = []

    for directory in sorted(p for p in ADR_DIR.iterdir() if p.is_dir()):
        # `completed/` is a filing location for finished work, and the ADR
        # numbering there deliberately includes documents that were never
        # accepted as decisions (004, 005, 006 are all Status: Proposed and
        # all were implemented). So the directory names `accepted/` and
        # `proposed/` are the ones that claim a decision state, and only those
        # two are checked against the field. `completed/` is not, and treating
        # it as a status claim would report six correct documents as broken.
        if directory.name not in {"accepted", "proposed"}:
            continue

        for adr in sorted(directory.glob("*.md")):
            status, fmt = read_status(adr.read_text(encoding="utf-8"))

            if status is None:
                findings.append(f"{adr.relative_to(ROOT)}: no Status field ({fmt} format)")
                continue

            if status not in VOCABULARY:
                findings.append(
                    f"{adr.relative_to(ROOT)}: status {status!r} is outside the vocabulary"
                )
                continue

            # The document's own field is the authority. The directory is where
            # it was filed, and the disagreement is only interesting when the
            # two tell different stories.
            expects_accepted = directory.name == "accepted"
            claims_accepted = status in {"accepted", "partially accepted"}

            if expects_accepted and not claims_accepted:
                findings.append(
                    f"{adr.relative_to(ROOT)}: filed in accepted/ but status is {status!r}"
                )
            elif not expects_accepted and claims_accepted:
                findings.append(
                    f"{adr.relative_to(ROOT)}: filed in proposed/ but status is {status!r}"
                )

    return sorted(findings)


# A document's identity is its ADR number, not its path, because presence must
# survive a move. Relocating a decision from accepted/ to completed/ is normal
# bookkeeping and is not a disappearance; tracking by path would fire a deletion
# for it and train the reader to ignore this signal.
IDENTITY = re.compile(r"ADR[-_](?:PM[-_]AGENT[-_])?(?P<num>\d+)", re.I)


def identify(path: Path) -> str:
    """Stable identity for a decision document, independent of where it is filed.

    Unnumbered documents (e.g. "Phase Mirror Agent Roadmap Plan.md") are
    identified by their stem, which is the most that is known about them.
    """
    match = IDENTITY.match(path.name)
    if match:
        return f"ADR-{int(match.group('num')):03d}"
    return path.stem


def scan_presence() -> tuple[set[str], set[str]]:
    """Return (present identities, where each is filed).

    Every ADR directory is walked, including `completed/`, so that a document
    filed as finished work still counts as present. A document is missing only
    when it has left `docs/adr/` altogether — which is the event this exists to
    catch, because a deleted document produces no status disagreement and would
    otherwise be indistinguishable from a resolved one.
    """
    present: dict[str, str] = {}
    for path in sorted(ADR_DIR.rglob("*.md")):
        if path.name == "template.md" or path.parent == ADR_DIR:
            continue
        present[identify(path)] = str(path.relative_to(ROOT))
    return set(present), present


def read_lines(path: Path) -> set[str]:
    if not path.exists():
        return set()
    return {
        line.strip()
        for line in path.read_text(encoding="utf-8").splitlines()
        if line.strip() and not line.startswith("#")
    }


def read_presence() -> dict[str, str]:
    """The recorded ledger, as identity -> last known location.

    Presence is compared by identity, so the path column is provenance for a
    reader, not a lookup key.
    """
    ledger: dict[str, str] = {}
    for line in read_lines(PRESENCE):
        ident, _, where = line.partition("\t")
        ledger[ident.strip()] = where.strip()
    return ledger


def read_baseline() -> set[str]:
    return read_lines(BASELINE)


def write_baseline(findings: list[str]) -> None:
    """Record the current finding set as the accepted state.

    This is the only way the ratchet moves, and it is a command a person runs
    on purpose. There is deliberately no `--fix`: the disagreements are
    decisions about what was actually accepted, and a script that resolved them
    would be picking on the reader's behalf.
    """
    header = (
        "# ADR status baseline — the recorded set of known disagreements.\n"
        "#\n"
        "# Generated by `just adr-baseline`. Do not hand-edit to make a check\n"
        "# pass: each line is a decision someone has not made yet. Re-recording\n"
        "# is only correct after the underlying document or placement changed.\n"
        f"# {len(findings)} recorded.\n"
    )
    BASELINE.write_text(header + "\n".join(findings) + "\n", encoding="utf-8")


def write_presence(present: dict[str, str]) -> None:
    """Record which decision documents exist, and where they are filed.

    This is the ledger that makes a deletion visible. Without it, removing a
    document removes its only trace, the check reports one fewer disagreement,
    and the reduction reads as progress.
    """
    lines = [
        "# ADR presence ledger — the decision documents that exist.",
        "#",
        "# Generated by `just adr-baseline`. Identity is the ADR number, not the",
        "# path, so relocating a document between directories is not a finding.",
        "# A recorded document that leaves docs/adr/ entirely is reported as",
        "# MISSING and always fails; it is never reported as resolved, because a",
        "# deleted document and a corrected one look identical otherwise.",
        f"# {len(present)} recorded.",
    ]
    for ident in sorted(present):
        lines.append(f"{ident}\t{present[ident]}")
    PRESENCE.write_text("\n".join(lines) + "\n", encoding="utf-8")


def main() -> int:
    findings = scan()
    baseline = read_baseline()
    new = [f for f in findings if f not in baseline]
    resolved = sorted(baseline - set(findings))

    present, located = scan_presence()
    known = set(read_presence())
    missing = sorted(known - present)
    unrecorded = sorted(present - known)

    if "--write-baseline" in sys.argv:
        write_baseline(findings)
        write_presence(located)
        print(
            f"ADR baseline re-recorded: {len(findings)} disagreement(s), "
            f"{len(located)} document(s) in the presence ledger"
        )
        return 0

    # Presence is reported before status and on its own terms, because a missing
    # document invalidates the status accounting underneath it: the disagreement
    # it contributed is simply gone, not fixed.
    if missing or unrecorded:
        print(f"ADR presence: {len(present)} document(s), {len(known)} recorded")
        for ident in missing:
            print(f"  MISSING    {ident} was recorded and is no longer in docs/adr/")
        for ident in unrecorded:
            print(f"  UNRECORDED {ident}\t{located[ident]}")
        if missing:
            print()
            print("  A recorded decision document has disappeared. This is not a")
            print("  resolved disagreement. Restore it, or if its removal was")
            print("  deliberate, re-record with:  just adr-baseline")
        if unrecorded:
            print()
            print("  A decision document exists that the ledger does not know about.")
            print("  Record it with:              just adr-baseline")
        print()
        return 1

    print(f"ADR presence: {len(present)} document(s), all recorded")

    print(f"ADR status check: {len(findings)} disagreement(s), {len(baseline)} recorded")

    for item in resolved:
        print(f"  RESOLVED  {item}")
    for item in new:
        print(f"  NEW       {item}")

    if new:
        print()
        print(f"  {len(new)} new disagreement(s). The ratchet does not move on its own.")
        print("  Fix the document or move it, then re-record:")
        print("      just adr-baseline")
        return 1

    if resolved:
        print()
        print("  The recorded set shrank. Re-record to lock in the improvement:")
        print("      just adr-baseline")

    print("  no new ADR status disagreements")
    return 0


if __name__ == "__main__":
    sys.exit(main())
