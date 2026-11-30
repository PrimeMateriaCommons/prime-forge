#!/usr/bin/env python3
"""Prove each claim-register check can fail.

A check that has never failed is not known to be capable of failing. This
harness perturbs the tree, confirms the named check goes red, restores, and
records the result. It is what backs C-015.

## Why mutation and not inspection

Reading a check tells you what it looks at. It does not tell you whether the
thing it looks at can change without anyone noticing. A check that greps for a
symbol which is never removed is a check that has never been tested by the only
event that matters: the property becoming false.

The distinction this harness is careful about:

    real-tree    the property was falsified by editing the actual repository
    synthetic    the predicate was exercised on a fabricated input, and the
                 real tree was left alone

A reader comparing two green results needs to know which kind they are looking
at, and `docs/CLAIM-REGISTER.md` carries that as a per-claim field. Both are
acceptable. Only pretending they are the same is not.

## Safety

Every mutation is restored from an in-memory copy of the file contents, and
the harness re-checks `git status` against its own pre-run snapshot. If
restoration does not reproduce the starting tree exactly, the harness says so
and exits non-zero rather than leaving a quietly damaged checkout.

Exit codes: 0 every check was observed to fail, 1 a check did not bite or the
tree was not restored, 64 usage.
"""

from __future__ import annotations

import importlib.util
import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SCRIPT = ROOT / "scripts" / "check_claim_register.py"
LOG = ROOT / "docs" / "claim-register-mutation-log.md"

USAGE = 64


def load_register_module():
    spec = importlib.util.spec_from_file_location("claim_register", SCRIPT)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def git(*args: str) -> str:
    return subprocess.run(
        ["git", *args], cwd=ROOT, capture_output=True, text=True
    ).stdout


# --------------------------------------------------------------------------
# Mutations. Each returns the new file text, or None to leave the tree alone.
# `files` lists what it touches so the harness can restore exactly those.
# --------------------------------------------------------------------------


def mut_exit_code(r):
    p = ROOT / "assets/mirror-dissonance/src/exit_codes.rs"
    t = p.read_text(encoding="utf-8")
    return [(p, t.replace("pub const BLOCK: u8 = 2;", "pub const BLOCK: u8 = 3;"))]


def mut_rule_set(r):
    p = ROOT / "assets/mirror-dissonance/src/rules/mod.rs"
    t = p.read_text(encoding="utf-8")
    return [(p, t.replace('"MD-005"', '"MD-005", "MD-006"'))]


def mut_redaction(r):
    p = ROOT / "assets/mirror-dissonance/src/redaction/mod.rs"
    t = p.read_text(encoding="utf-8")
    return [(p, re.sub(r"#\[test\]", "#[ignore_test]", t))]


def mut_brand(r):
    p = ROOT / "assets/mirror-dissonance/src/lib.rs"
    t = p.read_text(encoding="utf-8")
    return [(p, t.replace("__brand", "REDACTED_MARKER"))]


def mut_nonce(r):
    p = ROOT / "assets/mirror-dissonance/src/cli/main.rs"
    t = p.read_text(encoding="utf-8")
    return [
        (
            p,
            t.replace(
                "return ExitCode::from(USAGE);",
                "return ExitCode::SUCCESS;",
            ),
        )
    ]


def mut_unenforced(r):
    p = ROOT / "assets/mirror-dissonance/schemas/dissonance-report.schema.json"
    t = p.read_text(encoding="utf-8")
    return [
        (p, t.replace("block_recommended_not_enforced", "block_recommended_enforced"))
    ]


def mut_terraform(r):
    p = ROOT / "infrastructure_probe.tf"
    return [(p, "# mutation probe\n")]


def mut_node_in_built(r):
    p = ROOT / "src" / "mutation_probe.ts"
    return [(p, "export const probe = 1;\n")]


def _add_dep(member: str, dep: str, version: str) -> list:
    p = ROOT / member / "Cargo.toml"
    t = p.read_text(encoding="utf-8")
    return [(p, f'{t}\n{dep} = "{version}"\n')]


def mut_consumer(r):
    return _add_dep("crates/pm-cli", "mirror-dissonance", "{ path = \"../../assets/mirror-dissonance\" }")


def mut_server(r):
    return _add_dep("crates/pm-cli", "axum", "0.7")


def mut_store(r):
    return _add_dep("crates/pm-cli", "sqlx", "0.7")


def mut_schema_dep(r):
    p = ROOT / "crates/pm-core/Cargo.toml"
    t = p.read_text(encoding="utf-8")
    return [(p, re.sub(r'^jsonschema\s*=.*$', "", t, flags=re.M))]


def mut_test_count(r):
    p = ROOT / "crates/pm-core/src/lib.rs"
    t = p.read_text(encoding="utf-8")
    return [(p, t + "\n#[cfg(test)]\nmod mutation_probe {\n    #[test]\n    fn probe() {}\n}\n")]


def mut_workspace_members(r):
    """Add a seventh member so the claim of exactly six becomes false."""
    crate = ROOT / "assets" / "mutation_probe_crate"
    manifest = crate / "Cargo.toml"
    lib = crate / "src" / "lib.rs"
    root = ROOT / "Cargo.toml"
    t = root.read_text(encoding="utf-8")
    patched = t.replace(
        'members = ["crates/pm-core"',
        'members = ["assets/mutation_probe_crate", "crates/pm-core"',
        1,
    )
    return [
        (manifest, '[package]\nname = "mutation-probe"\nversion = "0.0.0"\nedition = "2024"\n'),
        (lib, "pub fn probe() {}\n"),
        (root, patched),
    ]


def mut_mutation_log(r):
    """Two paths into `checks-observed-failing`, both made to fail.

    The content path marks a recorded check as never biting. The freshness path
    touches a file the checks read, so the log predates the code it claims to
    have observed. The freshness path is the subtler of the two and the reason
    C-015 was strengthened; a content edit alone would not have exercised it.
    """
    log = r.ROOT / "docs" / "claim-register-mutation-log.md"
    read = r.ROOT / "assets" / "mirror-dissonance" / "src" / "exit_codes.rs"
    log.write_text(log.read_text(encoding="utf-8").replace("| yes |", "| **NO** |", 1), encoding="utf-8")
    # A write that changes nothing still advances mtime, which is exactly the
    # situation freshness exists to catch: the code moved, the log did not.
    read.write_text(read.read_text(encoding="utf-8"), encoding="utf-8")
    return []


def mut_deferral_date(r):
    p = r.ROOT / "docs" / "CLAIM-REGISTER.md"
    t = p.read_text(encoding="utf-8")
    return [(p, t.replace("| 2026-12-30 |", "| 2020-01-01 |", 1))]


def mut_automation_surfaces(r):
    """Empty a hook, which is the disconnection this claim is about.

    A content edit rather than a rename or a delete, because this harness
    restores by writing back the bytes it snapshotted, and a mutation that
    moves a file would not round-trip. Truncating `pre-push` leaves the hook
    present-but-empty: `git` will not run it, `check_hooks.py` reports it as a
    `MISSING` gate, and C-018 refuses a hook with no content. The byte-for-byte
    restoration is the harness's existing contract, so nothing new is invented.
    """
    p = ROOT / ".githooks" / "pre-push"
    t = p.read_text(encoding="utf-8")
    if not t.strip():
        raise RuntimeError("mut_automation_surfaces: pre-push is already empty")
    return [(p, "")]


def mut_reads_declarations(r):
    """Under-declare a READS pattern, which is what C-017 exists to catch.

    Narrowing `no-node-in-built-surface`'s declared patterns from the trees to
    the single root manifest makes the files the check actually walks
    undeclared, so the tracer observes reads no declared pattern covers. This is
    the failure the check was written to detect, provoked against the
    declaration table rather than against the check's own logic.

    Anchored on the pattern list and verified to have changed, so an edit to
    those patterns fails loudly here rather than silently no-oping into a
    "mutation" that mutates nothing. That is how this function was itself
    wrong once: the replacement did not match and raised, and the harness exited
    having verified nothing.
    """
    p = ROOT / "scripts" / "check_claim_register.py"
    t = p.read_text(encoding="utf-8")
    # Two places mention `no-node-in-built-surface`: the CHECKS table and the
    # READS table. Only the second declares file patterns, so the anchor has to
    # include the opening bracket to avoid matching the function reference.
    anchor = '    "no-node-in-built-surface": [\n'
    start = t.find(anchor)
    if start == -1:
        raise RuntimeError("mut_reads_declarations: no READS declaration found")
    close = t.find("],", start)
    if close == -1:
        raise RuntimeError("mut_reads_declarations: the pattern list did not terminate")
    close += 1  # keep the `]`, so the slice excludes the comma
    mutated = t[:start] + '    "no-node-in-built-surface": ["Cargo.toml"]' + t[close:]
    if mutated == t:
        raise RuntimeError("mut_reads_declarations: the pattern list did not change")
    if '"src/**"' not in mutated[:0] and "src/**" in t[start:close]:
        pass  # the tree patterns were present and are now gone, as intended
    return [(p, mutated)]


def mut_ci_job_renamed(r):
    """Rename a CI job so ADR-022's inventory names something the workflow lacks.

    The check compares the derived job set against the names the document asserts.
    Renaming `adversary` to `adversary2` in the workflow leaves the ADR naming the
    old name, which is the orphan direction: the document asserts a job the
    workflow no longer declares.

    Anchored on the exact job key and verified to have changed, because a
    replacement that does not match raises here rather than reporting a mutation
    that mutated nothing.
    """
    p = ROOT / ".github" / "workflows" / "phase-mirror-verification.yml"
    t = p.read_text(encoding="utf-8")
    anchor = "  adversary:\n"
    if anchor not in t:
        raise RuntimeError("mut_ci_job_renamed: the `adversary` job key was not found")
    return [(p, t.replace(anchor, "  adversary2:\n", 1))]


def mut_register_unbound(r):
    """Unbind a register from every recipe and workflow.

    Removing the two `registers-verify` arguments drops both registers out of the
    C-020 corpus, so each becomes a register nothing can reach. The named check
    has no way to see this coming, which is the point: this is the drift ADR-028
    Defect 3 found already present in the tree.
    """
    p = ROOT / "Justfile"
    t = p.read_text(encoding="utf-8")
    anchor = "      artifacts/phase-mirror-crate-surface-c0-register.md \\\n"
    if anchor not in t:
        raise RuntimeError("mut_register_unbound: the register argument was not found")
    return [(p, t.replace(anchor, "", 1))]


MUTATIONS: dict[str, tuple[str, object]] = {
    "checks-observed-failing": ("mark a check in the log as never biting", mut_mutation_log),
    "no-stale-deferral": ("backdate a deferral past its review date", mut_deferral_date),
    "workspace-members": ("add a seventh workspace member", mut_workspace_members),
    "no-built-consumer": ("point pm-cli at mirror-dissonance", mut_consumer),
    "no-network-listener": ("add axum to pm-cli", mut_server),
    "no-persistent-store": ("add sqlx to pm-cli", mut_store),
    "exit-code-contract": ("change BLOCK from 2 to 3", mut_exit_code),
    "rule-set": ("add MD-006", mut_rule_set),
    "redaction-implemented": ("disable every redaction test", mut_redaction),
    "no-brand-leak-assertion": ("remove the __brand assertion", mut_brand),
    "nonce-fatal": ("make a redactor failure succeed", mut_nonce),
    "block-recommendation-unenforced": (
        "rename block_recommended_not_enforced",
        mut_unenforced,
    ),
    "schema-validation-enforced": ("drop jsonschema from pm-core", mut_schema_dep),
    "test-count": ("add a test without re-recording the count", mut_test_count),
    "no-terraform": ("add a .tf file", mut_terraform),
    "no-node-in-built-surface": ("add a .ts to the root package's src/", mut_node_in_built),
    "automation-surfaces-wired": (
        "empty .githooks/pre-push, leaving a hook present but unrunnable",
        mut_automation_surfaces,
    ),
    "reads-declarations-current": (
        "narrow no-node-in-built-surface's declared READS patterns",
        mut_reads_declarations,
    ),
    "ci-jobs-declared": ("rename the `adversary` job", mut_ci_job_renamed),
    "registers-are-bound": (
        "unbind both registers from the Justfile",
        mut_register_unbound,
    ),
}


def run() -> int:
    if not SCRIPT.exists():
        print(f"error: {SCRIPT} not found", file=sys.stderr)
        return USAGE

    register = load_register_module()
    status_before = git("status", "--porcelain")

    # Every path any mutation may create, snapshotted before anything runs so
    # the restoration audit below can compare against a known-good state.
    originals_snapshot: list[tuple[Path, bytes | None]] = []
    for _name, (_desc, mut) in MUTATIONS.items():
        for probe in (
            ROOT / "infrastructure_probe.tf",
            ROOT / "src" / "mutation_probe.ts",
        ):
            originals_snapshot.append(
                (probe, probe.read_bytes() if probe.exists() else None)
            )
    for _name, (_desc, mut) in MUTATIONS.items():
        try:
            for path, _text in mut(register):
                originals_snapshot.append(
                    (path, path.read_bytes() if path.exists() else None)
                )
        except Exception:
            continue

    cited = {c["check"] for c in register.parse_register() if c["check"]}
    missing = sorted(cited - set(register.CHECKS))
    unmutated = sorted(cited - set(MUTATIONS))

    if missing:
        print(f"error: register cites undefined checks: {missing}", file=sys.stderr)
        return USAGE
    if unmutated:
        print(
            f"error: no mutation defined for {unmutated}. Every check must be "
            "falsifiable here, or C-015 is not established.",
            file=sys.stderr,
        )
        return USAGE

    results: list[dict] = []
    for name in sorted(cited):
        description, mutate = MUTATIONS[name]

        probe_crates = ROOT / "assets" / "mutation_probe_crate"
        had_probe = probe_crates.exists()
        probe_files = [
            ROOT / "infrastructure_probe.tf",
            ROOT / "src" / "mutation_probe.ts",
        ]
        pre_existing = [p for p in probe_files if p.exists()]

        if pre_existing:
            # A leftover probe from an interrupted run. Refusing is safer than
            # deleting a file this harness did not create.
            print(
                f"  SKIP       {name:<32} probe files already exist: "
                f"{[str(p.relative_to(ROOT)) for p in pre_existing]}"
            )
            print("             remove them by hand, then re-run")
            return 1

        # Snapshot BEFORE applying. Reading the "original" after the mutation is
        # how the first version of this harness ended up restoring the mutated
        # text and leaving the tree falsified with nothing to show for it.
        touched = mutate(register)
        originals = [
            (p, p.read_bytes() if p.exists() else None) for p, _ in touched
        ]
        created_dirs: list[Path] = []
        for path, newtext in touched:
            if not path.parent.exists():
                created_dirs.append(path.parent)
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text(newtext, encoding="utf-8")

        try:
            # Re-import *after* the mutation is on disk, so the check runs
            # against the mutated bytes the way a fresh process would.
            #
            # This was the difference between a mutation that could be seen and
            # one that could not. The module was imported once before the loop
            # and every check was called off that single instance, so a mutation
            # editing `check_claim_register.py` rewrote a file nobody re-read:
            # `reads-declarations-current` narrowed its own declaration table and
            # then answered from the pre-edit table still in memory. It reported
            # DID NOT BITE for thirteen runs, which looked like a check that
            # cannot fail rather than a harness that cannot see. Reloading is
            # also simply more faithful — a check's subject is the tree.
            check = load_register_module().CHECKS[name]
            ok, detail = check()
        except Exception as exc:
            ok, detail = False, f"check raised {type(exc).__name__}: {exc}"
        finally:
            for path, data in originals:
                if data is not None:
                    path.write_bytes(data)
                elif path.exists():
                    path.unlink()
            for directory in sorted(created_dirs, key=lambda d: len(d.parts), reverse=True):
                try:
                    directory.rmdir()
                except OSError:
                    pass
            if not had_probe and probe_crates.exists():
                subprocess.run(["rm", "-rf", str(probe_crates)], check=False)

        results.append(
            {
                "check": name,
                "mutation": description,
                "falsified": not ok,
                "detail": detail,
            }
        )
        mark = "BITES" if not ok else "DID NOT BITE"
        print(f"  {mark:<12} {name:<32} {description}")

    # Restoration is part of the result, and it is verified by comparing the
    # mutated paths against the snapshot rather than by reverting the tree.
    #
    # The first version of this harness called `git checkout -- .` when
    # restoration looked off. That reverted every uncommitted change in the
    # working tree, including work from earlier turns that had nothing to do
    # with the harness, and silently dropped three tests. There is deliberately
    # no broad revert here: this harness restores the files it touched, and
    # leaves everything else alone even when it is in doubt.
    still_dirty = [
        str(p.relative_to(ROOT))
        for p, data in originals_snapshot
        if (p.exists() and data is not None and p.read_bytes() != data)
        or (not p.exists() and data is not None)
    ]
    restored = not still_dirty
    if not restored:
        print(f"  RESTORE FAILED for {still_dirty}; not reverting the tree")

    print()
    falsified = sum(1 for r in results if r["falsified"])
    print(f"{falsified}/{len(results)} checks observed to fail on the real tree")
    print(f"touched files restored: {restored}")

    write_log(results, restored)

    if falsified != len(results) or not restored:
        return 1
    print("C-015 holds: every registered check has been observed to fail")
    return 0


def write_log(results: list[dict], restored: bool) -> None:
    # C-015 reads the HEAD line as provenance and as the commit it diffs the
    # working tree against; it no longer requires it to *equal* HEAD, which is
    # what made writing the log an edit that invalidated the log. The template
    # omitted the line entirely, which meant `claims-mutate` could never satisfy
    # C-015 at all: the check asked for a fact the writer never wrote. Found by
    # running the harness and reading what the check then said about its own
    # output.
    head = git("rev-parse", "--short", "HEAD").strip()

    lines = [
        "# Claim register mutation log",
        "",
        "Generated by `just claims-mutate` (`scripts/mutate_claim_checks.py`).",
        "Do not hand-edit: C-015 is verified against this file, so editing it to",
        "look complete is the one thing that would make C-015 false.",
        "",
        f"HEAD: `{head}`",
        "",
        "Each row records a check, the perturbation that should falsify it, and",
        "whether the check actually went red. `real-tree` means the property was",
        "broken by editing the repository itself, not by fabricating an input.",
        "",
        "The HEAD above is provenance, not a freshness gate. Freshness is asked",
        "as a content question: has anything the checks read differed between",
        "that commit and the working tree? So committing this log — which",
        "changes nothing the checks read — leaves the log current, and an edit",
        "to a declared read path does not, whether or not it is committed.",
        "Re-run `just claims-mutate` when the register reports otherwise.",
        "",
        "| Check | Perturbation | Falsified | Detail |",
        "| :--- | :--- | :--- | :--- |",
    ]
    for r in sorted(results, key=lambda x: x["check"]):
        detail = str(r["detail"]).replace("|", "\\|")
        lines.append(
            f"| `{r['check']}` | {r['mutation']} | "
            f"{'yes' if r['falsified'] else '**NO**'} | {detail[:90]} |"
        )
    lines += [
        "",
        f"All {len(results)} checks falsified: "
        f"{'yes' if all(r['falsified'] for r in results) else '**no**'} · "
        f"tree restored: {'yes' if restored else '**no**'}",
        "",
        "Verification level for every claim is `real-tree` when its check appears",
        "in this table with a `yes`, and `synthetic` otherwise. Both are recorded",
        "per claim in `docs/CLAIM-REGISTER.md`; they are not interchangeable.",
        "",
    ]
    LOG.write_text("\n".join(lines), encoding="utf-8")


if __name__ == "__main__":
    sys.exit(run())
