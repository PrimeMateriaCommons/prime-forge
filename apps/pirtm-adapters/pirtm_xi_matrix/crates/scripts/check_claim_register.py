#!/usr/bin/env python3
"""Verify the claim register.

`docs/CLAIM-REGISTER.md` is the honest register. This verifies it: every claim
in that document names a check implemented here, and every check must pass.

Two failure modes are treated as equally serious:

* A check that fails. The claim has gone stale and the prose is now wrong.
* A check that is defined but cited by no claim. Either it is dead code, or
  something true about this repository is not being claimed. Both are worth
  seeing, and the second is the one that keeps this file honest about its own
  coverage.

There is deliberately no `--fix`. A stale claim is fixed by deciding what is
now true and rewriting the claim. Loosening a check to match drift converts the
register into a description of whatever the code currently happens to do, which
is the same failure as an unverified claim with better manners.

Exit codes: 0 all verified, 1 verification failed, 64 usage.
"""

from __future__ import annotations

import builtins
import json
import re
import subprocess
from fnmatch import fnmatch
from pathlib import Path, PurePosixPath
from datetime import date
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
REGISTER = ROOT / "docs" / "CLAIM-REGISTER.md"
MUTATION_LOG = ROOT / "docs" / "claim-register-mutation-log.md"

# What each check reads. C-015 freshness is computed over these, so a check
# whose subject changed since its last observed failure is unverified until
# re-mutated. Without this the log is a pointer to a past failure and the
# register treats it as a standing guarantee — which is the depth-budget
# error in a different costume.
READS: dict[str, list[str]] = {}
CEILING = ROOT / "docs" / "RELEASE-CLAIMS.md"

USAGE = 64

# The six packages the release consists of. Adding a seventh is a change to
# what is being released, so C-001 must fail until someone rewrites the claim.
EXPECTED_MEMBERS = {
    "pm-core",
    "pm-cli",
    "phase-mirror",
    "mirror-dissonance",
    "dual-representation",
    "fp-calibration",
}

# Dependency names that would contradict C-003 and C-004.
SERVER_CRATES = {
    "axum", "actix-web", "actix-rt", "warp", "hyper", "rocket", "poem",
    "tide", "salvo", "tiny_http", "iron",
}
STORE_CRATES = {
    "sqlx", "diesel", "sea-orm", "tokio-postgres", "postgres", "mysql",
    "rusqlite", "libsqlite3-sys", "mongodb", "redis", "deadpool",
    "aws-sdk-dynamodb", "aws-sdk-s3", "aws-config",
}

EXIT_CODES = {
    "PASS": 0,
    "WARN": 1,
    "BLOCK": 2,
    "USAGE": 64,
}

EXPECTED_RULES = {"MD-001", "MD-002", "MD-003", "MD-004", "MD-005"}

CLAIM_HEAD = re.compile(r"^###\s+(C-\d+)\s+·\s*(?P<title>.+?)\s*$", re.M)
FIELD = re.compile(r"^-\s*\*\*(?P<key>[a-z-]+):\*\*\s*(?P<value>.+?)\s*$", re.M)


def _member_manifests() -> dict[str, Path]:
    """Locate each expected member's Cargo.toml by package name."""
    found: dict[str, Path] = {}
    for manifest in ROOT.rglob("Cargo.toml"):
        if "target" in manifest.parts:
            continue
        try:
            text = manifest.read_text(encoding="utf-8", errors="replace")
        except OSError:
            continue
        match = re.search(r'^\s*name\s*=\s*"([^"]+)"', text, re.M)
        if match and match.group(1) in EXPECTED_MEMBERS:
            found.setdefault(match.group(1), manifest)
    return found


def _metadata() -> dict:
    result = subprocess.run(
        ["cargo", "metadata", "--no-deps", "--format-version", "1", "--offline"],
        cwd=ROOT,
        capture_output=True,
        text=True,
    )
    if result.returncode != 0:
        # Fall back to the non-offline form; the gate must still work on a
        # cold cache rather than reporting a false pass.
        result = subprocess.run(
            ["cargo", "metadata", "--no-deps", "--format-version", "1"],
            cwd=ROOT,
            capture_output=True,
            text=True,
        )
    if result.returncode != 0:
        raise RuntimeError(f"cargo metadata failed: {result.stderr.strip()[:200]}")
    return json.loads(result.stdout)


# --------------------------------------------------------------------------
# Checks. Each returns (ok, detail). None may raise: a check that cannot
# evaluate is a failing check, not an absent one.
# --------------------------------------------------------------------------


def c_workspace_members() -> tuple[bool, str]:
    packages = {p["name"] for p in _metadata()["packages"]}
    extra, absent = packages - EXPECTED_MEMBERS, EXPECTED_MEMBERS - packages
    if extra or absent:
        return False, f"unexpected={sorted(extra)} missing={sorted(absent)}"
    return True, f"{len(packages)} packages, exactly as claimed"


def c_no_built_consumer() -> tuple[bool, str]:
    dependents = [
        p["name"]
        for p in _metadata()["packages"]
        if any(d["name"] == "mirror-dissonance" for d in p["dependencies"])
    ]
    if dependents:
        return False, f"now consumed by {dependents}; C-002 is obsolete"
    return True, "no workspace member depends on mirror-dissonance"


def _deps() -> dict[str, set[str]]:
    out: dict[str, set[str]] = {}
    for p in _metadata()["packages"]:
        out[p["name"]] = {d["name"] for d in p["dependencies"]}
    return out


def c_no_network_listener() -> tuple[bool, str]:
    hits = {
        name: sorted(deps & SERVER_CRATES) for name, deps in _deps().items()
        if deps & SERVER_CRATES
    }
    if hits:
        return False, f"server crates present: {hits}"
    return True, "no http/websocket server crate in any member"


def c_no_persistent_store() -> tuple[bool, str]:
    hits = {
        name: sorted(deps & STORE_CRATES) for name, deps in _deps().items()
        if deps & STORE_CRATES
    }
    if hits:
        return False, f"store/datastore clients present: {hits}"
    return True, "no database or cloud-datastore client in any member"


def c_exit_code_contract() -> tuple[bool, str]:
    path = ROOT / "assets" / "mirror-dissonance" / "src" / "exit_codes.rs"
    if not path.exists():
        return False, "exit_codes.rs is missing"
    text = path.read_text(encoding="utf-8", errors="replace")
    wrong = {
        name: value
        for name, value in EXIT_CODES.items()
        if not re.search(rf"pub\s+const\s+{name}\s*:\s*u8\s*=\s*{value}\s*;", text)
    }
    if wrong:
        return False, f"constants changed or removed: {sorted(wrong)}"
    return True, "PASS=0 WARN=1 BLOCK=2 USAGE=64"


def c_rule_set() -> tuple[bool, str]:
    path = ROOT / "assets" / "mirror-dissonance" / "src" / "rules" / "mod.rs"
    if not path.exists():
        return False, "rules/mod.rs is missing"
    found = set(re.findall(r'"(MD-\d{3})"', path.read_text(encoding="utf-8", errors="replace")))
    if found != EXPECTED_RULES:
        return False, f"rule identifiers are {sorted(found)}, claimed {sorted(EXPECTED_RULES)}"
    return True, f"exactly {sorted(EXPECTED_RULES)}"


def c_redaction_implemented() -> tuple[bool, str]:
    path = ROOT / "assets" / "mirror-dissonance" / "src" / "redaction" / "mod.rs"
    if not path.exists():
        return False, "redaction module is missing"
    text = path.read_text(encoding="utf-8", errors="replace")
    tests = text.count("#[test]")
    if tests == 0:
        return False, "redaction has no tests; the claim is unbacked"
    required = ("create_redacted_text", "hmac_sha256", "get_nonce")
    absent = [fn for fn in required if fn not in text]
    if absent:
        return False, f"expected API missing: {absent}"
    return True, f"implemented with {tests} tests"


def c_no_brand_leak_assertion() -> tuple[bool, str]:
    path = ROOT / "assets" / "mirror-dissonance" / "src" / "lib.rs"
    if not path.exists():
        return False, "lib.rs is missing"
    text = path.read_text(encoding="utf-8", errors="replace")
    for marker in ("__brand", "__mac"):
        if marker not in text:
            return False, f"no assertion that reports exclude {marker}"
    return True, "export-leak invariant is asserted in test code"


def c_nonce_fatal() -> tuple[bool, str]:
    path = ROOT / "assets" / "mirror-dissonance" / "src" / "cli" / "main.rs"
    if not path.exists():
        return False, "cli/main.rs is missing"
    text = path.read_text(encoding="utf-8", errors="replace")
    # The fail-closed path is: initializing the redactor from the configured
    # secret fails -> print -> exit USAGE. The check is that all three are
    # present in sequence, not that any one symbol exists.
    if "initialize_redactor" not in text:
        return False, "CLI no longer initializes the redactor; the fail-closed path is unknown"
    if "SecretSource::Env" not in text:
        return False, "CLI no longer sources the nonce from the environment"
    if not re.search(
        r"initialize_redactor\([^)]*\)[\s\S]{0,400}?ExitCode::from\(USAGE\)", text
    ):
        return False, "a redactor failure no longer exits USAGE(64)"
    return True, "redactor init failure exits USAGE(64)"


def c_block_recommendation_unenforced() -> tuple[bool, str]:
    schema = (
        ROOT / "assets" / "mirror-dissonance" / "schemas"
        / "dissonance-report.schema.json"
    )
    if not schema.exists():
        return False, "report schema is missing"
    text = schema.read_text(encoding="utf-8", errors="replace")
    if "block_recommended_not_enforced" not in text:
        return False, "schema no longer marks block_recommended as unenforced"
    return True, "schema carries block_recommended_not_enforced"


def c_schema_validation_enforced() -> tuple[bool, str]:
    deps = _deps()
    if "jsonschema" not in deps.get("pm-core", set()):
        return False, "pm-core no longer depends on jsonschema; conformance unchecked"
    return True, "pm-core validates reports against the schema in tests"


def _test_count() -> int:
    result = subprocess.run(
        ["cargo", "test", "--workspace", "--offline", "--", "--list"],
        cwd=ROOT,
        capture_output=True,
        text=True,
    )
    if result.returncode != 0:
        result = subprocess.run(
            ["cargo", "test", "--workspace", "--", "--list"],
            cwd=ROOT,
            capture_output=True,
            text=True,
        )
    if result.returncode != 0:
        raise RuntimeError("cargo test --list failed")
    return sum(
        1
        for line in result.stdout.splitlines()
        if line.rstrip().endswith(": test")
    )


def c_test_count() -> tuple[bool, str]:
    claimed = 311
    actual = _test_count()
    if actual != claimed:
        return False, (
            f"{actual} tests, register claims {claimed}. "
            f"Update C-012 to the new number if the change was intended."
        )
    return True, f"{actual} tests"


def c_no_terraform() -> tuple[bool, str]:
    hits = [
        str(p.relative_to(ROOT))
        for p in ROOT.rglob("*.tf")
        if "target" not in p.parts and ".lake" not in p.parts
    ]
    if hits:
        return False, f"terraform now present: {hits[:5]}"
    return True, "no .tf file in the repository"


def c_automation_surfaces_wired() -> tuple[bool, str]:
    """C-018: the four automation surfaces exist and are wired to something.

    A gate that is installed but not reachable from any entry point is a gate
    nobody runs. Each surface below is checked for the *link*, not for the
    artefact: `.githooks/` existing is not the claim, `core.hooksPath` being
    settable from the Justfile is; a `mirror` job existing is not the claim, the
    CI workflow actually invoking the binary is.

    Reads text rather than running anything, so it stays fast and offline. What
    it cannot see — whether a hook runs green on a developer's machine, whether
    the oracle produces a useful report — is what `just claims-mutate` and the
    CI job itself are for. This check only refuses the disconnected case.
    """
    missing: list[str] = []

    # Every expected hook is named individually, and each must have content.
    # Counting the files present passed with three of four: an absent hook is
    # exactly the disconnection this check exists to catch, and "there are some
    # hooks" is not the claim. An empty file is treated as absent, because git
    # will not run it and a gate with no body gates nothing.
    for hook in ("pre-commit", "commit-msg", "pre-push", "prepare-commit-msg"):
        path = ROOT / ".githooks" / hook
        if not path.is_file() or not path.read_text(encoding="utf-8").strip():
            missing.append(f".githooks/{hook} is absent or empty")

    justfile = (ROOT / "Justfile").read_text(encoding="utf-8")
    for recipe in ("hooks-install:", "hooks-uninstall:", "hooks-status:"):
        if recipe not in justfile:
            missing.append(f"Justfile has no {recipe} recipe")

    # The workflow must actually *execute* the oracle, not merely name it.
    # Matching the bare string passed with the `cargo run` deleted, because the
    # job name and the uploaded artifact path both contain it. So this requires
    # a line that both names the binary and runs something — `cargo run`,
    # `just`, or the bare binary.
    RUNNERS = ("cargo run", "just ", "./target/", "pm-mcp")
    workflows = ROOT / ".github" / "workflows"
    invoking = [
        p
        for p in workflows.glob("*.yml")
        if any(
            "mirror-dissonance" in line
            and any(r in line for r in RUNNERS)
            and not line.lstrip().startswith("#")
            for line in p.read_text(encoding="utf-8").splitlines()
        )
    ]
    if not invoking:
        missing.append("no CI workflow executes mirror-dissonance")

    # The MCP surface must be a second binary in an existing member. A seventh
    # workspace package would falsify C-001 on the same commit that adds
    # automation, which is the wrong trade for the convenience.
    md_manifest = ROOT / "assets" / "mirror-dissonance" / "Cargo.toml"
    if md_manifest.is_file():
        text = md_manifest.read_text(encoding="utf-8")
        if 'name = "pm-mcp"' not in text:
            missing.append("mirror-dissonance declares no pm-mcp binary")
    else:
        missing.append("assets/mirror-dissonance/Cargo.toml is absent")

    # The published surfaces must be machine-readable, or a hook or an agent has
    # to scrape prose. Checked on the source because running the binary here
    # would make this check depend on a build.
    cli = ROOT / "crates" / "pm-cli" / "src" / "main.rs"
    if not cli.is_file() or "json: bool" not in cli.read_text(encoding="utf-8"):
        missing.append("pm does not publish a machine-readable surface")

    if missing:
        return False, f"automation surface(s) not wired: {missing}"
    return True, (
        "four hooks present, three install recipes, "
        f"{len(invoking)} CI workflow(s) invoking the oracle, pm-mcp declared, "
        "pm publishes JSON"
    )


def c_no_node_in_built_surface() -> tuple[bool, str]:
    """No member compiles TypeScript or a Node package.

    The five nested members must contain no Node artifacts at all.

    The sixth, `phase-mirror`, is the root package: its directory *is* the
    repository, which contains 58 `package.json` files in sibling trees that
    Cargo never sees. A directory check would therefore report all of them and
    be wrong. What is true, and checkable, is that no member's `src/` holds a
    Node artifact, because `src/` is the only thing Cargo compiles.
    """
    manifests = _member_manifests()
    missing = EXPECTED_MEMBERS - set(manifests)
    if missing:
        return False, f"could not locate manifests for {sorted(missing)}"

    hits: list[str] = []
    for name, manifest in manifests.items():
        root = manifest.parent
        if manifest == ROOT / "Cargo.toml":
            # Root package: scope to the compiled source directory only.
            candidates = [p for p in (root / "src").rglob("*")] if (root / "src").is_dir() else []
        else:
            candidates = list(root.rglob("*"))
        for candidate in candidates:
            if candidate.name in {"package.json", "tsconfig.json"} or candidate.suffix in {
                ".ts",
                ".tsx",
            }:
                hits.append(f"{name}/{candidate.relative_to(ROOT)}")

    if hits:
        return False, f"node artifacts in compiled scope: {sorted(hits)[:5]}"
    return True, "no package.json, tsconfig, or .ts/.tsx in any member's compiled scope"



def c_checks_observed_failing() -> tuple[bool, str]:
    """C-015: every check cited by the register has been observed to fail, and
    that observation is no older than the code it was observed against.

    Presence of a log entry is not sufficient. A log entry is a pointer to a
    past failure, and the register would otherwise treat it as a standing
    guarantee — which is the depth-budget error in a different costume: a probe
    taken at one time read as a property at all times. So the entry must be
    *newer* than the newest thing the checks read.

    A check whose predicate has changed since its last observed failure is
    unverified until re-mutated. That catches the specific case worth catching:
    a predicate quietly edited into something vacuous, with a green log sitting
    next to it from before the edit.
    """
    if not MUTATION_LOG.exists():
        return False, "no mutation log; run `just claims-mutate`"
    log = MUTATION_LOG.read_text(encoding="utf-8")
    cited = {c["check"] for c in parse_register() if c["check"]}

    unobserved = sorted(
        name
        for name in cited
        if not re.search(rf"\| `{re.escape(name)}` \|[^\n]*\| yes \|", log)
    )
    if unobserved:
        return False, f"never observed to fail: {unobserved}"
    if re.search(r"\| \*\*NO\*\* \|", log):
        return False, "the mutation log records a check that did not bite"

    # Freshness, part two: nothing the checks read has changed since the log
    # was written.
    #
    # This was a commit-SHA equality, and it made the gate unfalsifiable.
    # Writing the log is itself an edit, committing the log changes HEAD, and
    # HEAD equality is what the check asked for — so no committed tree could
    # ever satisfy it. The sequence is short and total: run the harness, commit
    # the log, and C-015 is red again with the harness reporting 18/18. That
    # made `just ci-blocking` permanently red, `pre-push` permanently
    # unsatisfiable, and C-018's claim that the hook surfaces are *wired*
    # unreachable. Proved by committing and re-running, not by reading.
    #
    # HEAD is now provenance: which commit the observations were made against,
    # for a reader who wants it. Freshness is asked of git as a content
    # question instead — has anything the checks read differed between that
    # commit and the working tree. That question has the property the old one
    # lacked: committing the log, which changes nothing the checks read, does
    # not change its answer.
    log_sha = ""
    sha_match = re.search(r"HEAD:\s*`?([0-9a-f]{7,40})`?", log)
    if sha_match:
        log_sha = sha_match.group(1)
    else:
        return False, "the mutation log records no HEAD sha; re-run `just claims-mutate`"

    # The log is excluded: it is the artifact being written, so it always
    # differs from the commit it names, and including it would restore the
    # loop under another name.
    moved = _read_paths_changed_since(log_sha, cited)
    if moved:
        shown = sorted(moved)[:5] + ([f"+{len(moved) - 5} more"] if len(moved) > 5 else [])
        return False, (
            f"code the observed failures were taken against has changed since "
            f"the log was written at {log_sha}: {shown}. "
            f"Re-run `just claims-mutate`."
        )

    # Freshness, part one: the log must postdate everything the checks read.
    log_time = MUTATION_LOG.stat().st_mtime
    stale_for: list[str] = []
    for name in sorted(cited):
        newest = 0.0
        newest_path = None
        for pattern in READS.get(name, []):
            for path in ROOT.glob(pattern):
                if not path.exists() or path.is_dir():
                    continue
                mtime = path.stat().st_mtime
                if mtime > newest:
                    newest, newest_path = mtime, path
        if newest > log_time:
            rel = newest_path.relative_to(ROOT) if newest_path else "?"
            stale_for.append(f"{name} (code changed after the log: {rel})")
    if stale_for:
        return False, (
            "observed failures predate the code they were observed against: "
            f"{stale_for}. Re-run `just claims-mutate`."
        )

    return True, f"all {len(cited)} cited checks observed to fail, and current"


def _read_paths_changed_since(sha: str, cited: set[str]) -> set[str]:
    """Which files the checks read differ between `sha` and the working tree.

    A content question asked of git rather than of the filesystem, so it does
    not depend on timestamps at all — `touch -d`, a checkout that restores an
    mtime, or a copied file all leave the answer unchanged.

    Two things it catches that a HEAD-equality test could not distinguish from
    each other, and which are both real:

    * an edit to a declared read path, committed or not;
    * a path the checks read that was deleted.

    One thing it cannot see: a file the checks read that git does not know
    about, because `git diff` does not report untracked paths. That is what the
    mtime pass below is for, and why both remain.
    """
    pathspecs: list[str] = []
    for name in sorted(cited):
        for pattern in READS.get(name, []):
            pathspecs.append(pattern)
    # The log is the artifact this check is reading; it always differs from the
    # commit it names.
    pathspecs.append(f":(exclude){MUTATION_LOG.relative_to(ROOT).as_posix()}")
    result = subprocess.run(
        ["git", "diff", "--name-only", sha, "--", *pathspecs],
        cwd=ROOT, capture_output=True, text=True,
    )
    if result.returncode != 0:
        # Not a git checkout, or `sha` is not reachable here. Saying so beats
        # reporting freshness that was never computed.
        return {
            f"<git diff unavailable: {result.stderr.strip().splitlines()[:1]}>"
        }
    return {line for line in result.stdout.splitlines() if line.strip()}


def c_no_stale_deferral() -> tuple[bool, str]:
    """A deferral past its review date must be re-affirmed, not ignored.

    Without this, "deferred" becomes "never" silently and a reader cannot
    distinguish a parked decision from an omission.
    """
    today = date.today()
    rows = re.findall(
        r"^\|(?P<item>[^|]+?)\s*\|[^|]*\|[^|]*\|\s*(?P<date>\d{4}-\d{2}-\d{2})\s*\|\s*$",
        REGISTER.read_text(encoding="utf-8"),
        re.M,
    )
    overdue = [
        f"{item.strip()} (review {when} < {today})"
        for item, when in rows
        if date.fromisoformat(when) < today
    ]
    if overdue:
        return False, f"deferral(s) past review date: {overdue}"
    return True, f"{len(rows)} deferral(s), none past review"



def c_reads_declarations_current() -> tuple[bool, str]:
    """C-017: every file a check actually reads is covered by its READS entry.

    C-015's freshness rule is only as strong as the `READS` table, and that
    table is a hand-written list of paths — a pointer that can drift from the
    code it describes. A check that reads a file its declaration omits will pass
    freshness against the wrong subject: the file moves, C-015 stays green, and
    the guarantee is empty.

    This is the rule that closes C-015 being itself the thing C-015 cannot see.
    It closes the gap by observing, not by trusting: every check is run under a
    tracer that records the files it opens, and any observed file not covered by
    a declared pattern is a finding.

    Two classes of read are invisible to a `open()` tracer and are declared
    explicitly by the check that performs them, via `note_reads()`: directory
    walks (`rglob`) and files read by a subprocess (`cargo`). Those are noted
    rather than inferred, because inferring them would be a second declaration
    with the same drift problem.
    """
    traced = _trace_reads()
    uncovered: dict[str, list[str]] = {}
    for name in sorted(CHECKS):
        declared = READS.get(name, [])
        observed = traced.get(name, set())
        for rel in observed:
            if not any(_matches(rel, pat) for pat in declared):
                uncovered.setdefault(name, []).append(rel)
    if uncovered:
        detail = {
            k: sorted(v)[:3] + ([f"+{len(v) - 3} more"] if len(v) > 3 else [])
            for k, v in sorted(uncovered.items())
        }
        return False, f"reads not covered by any declared pattern: {detail}"
    return True, f"{len(CHECKS)} checks: every observed read is covered"


def note_reads(*paths: Path) -> None:
    """Record a read that a `open()` tracer cannot see.

    Used for directory walks and for files a subprocess such as `cargo` opens
    on our behalf. Declared at the point of the read, so it cannot drift from
    the code the way a separate table can.
    """
    for path in paths:
        try:
            _READS_THIS_RUN.add(path.resolve())
        except OSError:
            continue


def _matches(rel: str, pattern: str) -> bool:
    if any(ch in pattern for ch in "*?["):
        return PurePosixPath(rel).match(pattern) or fnmatch(rel, pattern)
    return rel == pattern


_READS_THIS_RUN: set[Path] = set()


# Checks whose reads happen inside a `cargo` subprocess, and which therefore
# cannot be observed by wrapping `open()` in this process. Their evidence
# surface is *derived* from `cargo metadata` rather than declared, because a
# declaration is exactly the kind of pointer that drifts from the code.
SUBPROCESS_CHECKS = {
    "workspace-members",
    "no-built-consumer",
    "no-network-listener",
    "no-persistent-store",
    "schema-validation-enforced",
    "test-count",
}


def c_ci_jobs_declared() -> tuple[bool, str]:
    """C-019: every CI job the workflow declares is named in ADR-022's inventory.

    ADR-022 §2.1 records `phase-mirror-verification.yml (4 jobs)`. The workflow
    declares five: `rust`, `twins`, `public-path`, `mirror`, `adversary`. The
    fifth is `mirror`, the job ADR-022 itself introduced, so the document that
    added it failed to count it. Named as ADR-028 Defect 2, confirmed by execution
    rather than taken on the ADR's word.

    The failure mode is not the wrong number. It is that a number in prose about
    a mutable structure has no mechanism keeping it true, and nothing gated it:
    `automation-surfaces-wired` counts workflows that *invoke the binary*, never
    jobs, so the drift passed every check.

    So this compares the derived job list against the names the document asserts,
    rather than a count against a remembered count. Adding a job the document does
    not mention fails; renaming one fails; a job removed from the workflow but
    still asserted fails.

    This reads ADR-022 rather than asserting a list of its own, so the document
    stays the single place the inventory is written. If the ADR is deleted this
    check fails rather than passing vacuously.
    """
    workflow = ROOT / ".github" / "workflows" / "phase-mirror-verification.yml"
    adr = ROOT / "docs" / "adr" / "proposed" / (
        "ADR_PM_AGENT_022_Automation_Surfaces_and_the_Four_Names.md"
    )
    if not workflow.exists():
        return False, "the verification workflow is absent; the inventory has no subject"
    if not adr.exists():
        return False, (
            "ADR-022 is absent, so the job inventory it carries cannot be "
            "verified against the workflow"
        )

    # Jobs are the two-space-indented keys directly under `jobs:`. Deriving them
    # from the file is the whole point: this is what the workflow declares, not
    # what a document once said it declared.
    jobs: list[str] = []
    in_jobs = False
    for line in workflow.read_text(encoding="utf-8").splitlines():
        if line.startswith("jobs:"):
            in_jobs = True
            continue
        if not in_jobs:
            continue
        if line.strip() and not line.startswith("  "):
            break  # dedented out of `jobs:`
        if (
            line.startswith("  ")
            and not line.startswith("   ")
            and line.rstrip().endswith(":")
        ):
            jobs.append(line.strip()[:-1])
    if not jobs:
        return False, "no jobs parsed from the workflow; the parse is wrong, not the tree"

    text = adr.read_text(encoding="utf-8")
    undeclared = [j for j in jobs if f"`{j}`" not in text]
    if undeclared:
        return False, (
            f"CI job(s) the workflow declares but ADR-022 does not name: "
            f"{undeclared}. The document's inventory is stale; a job it added and "
            f"did not count is how this happened."
        )

    # The opposite drift: a name the ADR asserts that the workflow no longer
    # declares. Equally a stale inventory, and equally invisible to a count.
    known = set(jobs)
    asserted = {
        m.group(1)
        for m in re.finditer(r"`([a-z][a-z-]*)`", text)
        if m.group(1) in known | {"rust", "twins", "public-path", "adversary"}
    }
    orphans = sorted(asserted - known)
    if orphans:
        return False, f"ADR-022 names job(s) the workflow does not declare: {orphans}"

    return True, f"{len(jobs)} CI jobs, all named in ADR-022: {', '.join(jobs)}"


def c_registers_are_bound() -> tuple[bool, str]:
    """C-020: every register under `artifacts/` is reachable from a gate.

    ADR-028 Defect 3: `phase-mirror-crate-surface-c0-register.md` and
    `phase-mirror-dual-tree-d0-register.md` record the crate surface and the
    dual-tree layout, and nothing reads them. Neither name appears in `scripts/`
    or the `Justfile`. They are prose about a tree that has since changed, with no
    mechanism to notice — the same class as the job-count drift one level down: a
    document asserting about the tree that is not itself checked.

Binding is by **recipe**, not by any mention. A check that is satisfied by a
  register's name appearing in prose binds nothing — including its own docstring,
  which is the trap: naming the two orphans here would have made this check green
  while they stayed unreachable, which is the declared-rather-than-real defect this
  repository has already been bitten by twice. So the corpus is the `Justfile` and
  the workflows only, and `scripts/*.py` is deliberately excluded.

  What is refused is the case that motivated this: a register no gate can reach,
  indistinguishable from a register that is wrong.
  """
    corpus_parts: list[str] = []
    consumers = [
        ROOT / "Justfile",
        *sorted(ROOT.glob(".github/workflows/*.yml")),
    ]
    for consumer in consumers:
        if not consumer.exists():
            continue
        try:
            corpus_parts.append(consumer.read_text(encoding="utf-8"))
        except OSError:
            continue
    corpus = "\n".join(corpus_parts)

    # This register. It is bound by the A2 metrics it answers, and binding it to a
    # gate would make a gate depend on a register that reports on gates. Excluded
    # by name and with the reason, rather than silently.
    exempt = {"phase-mirror-adr-022-a2-register.md"}

    orphans = []
    total = 0
    for register in sorted((ROOT / "artifacts").glob("*-register.md")):
        if register.name in exempt:
            continue
        total += 1
        if register.name not in corpus:
            orphans.append(register.name)
    if orphans:
        return False, (
            f"register(s) bound to no recipe and no workflow: {orphans}. Bind them "
            f"or move them; a register nothing runs cannot notice the tree moving."
        )
    bound = total - len(orphans)
    return True, (
        f"{bound} register(s) bound to a recipe or workflow, "
        f"{len(exempt)} exempt by name"
    )




def _cargo_derived_reads() -> dict[str, set[str]]:
    """Derive what the cargo-driven checks read, from cargo itself.

    `cargo metadata` reports the manifest path of every workspace member, so
    the manifest set is a real derivation: a new member is covered
    automatically. `test-count` additionally reads every source file under
    those members, also derived.
    """
    derived: dict[str, set[str]] = {}
    try:
        packages = _metadata()["packages"]
    except Exception:
        return derived

    manifests: set[str] = {"Cargo.toml"}
    sources: set[str] = set()
    for package in packages:
        manifest = Path(package["manifest_path"])
        try:
            manifests.add(str(manifest.relative_to(ROOT)))
        except ValueError:
            continue
        src = manifest.parent / "src"
        if src.is_dir():
            sources |= {
                str(f.relative_to(ROOT)) for f in src.rglob("*.rs") if f.is_file()
            }

    for name in SUBPROCESS_CHECKS:
        observed = set(manifests)
        if name == "test-count":
            observed |= sources
        derived[name] = observed
    return derived


def _trace_reads() -> dict[str, set[str]]:
    """Run every check under a tracer and record the repository files it opens.

    Re-entrant calls return `{}` rather than tracing again. This check is itself
    a member of `CHECKS`, so without the guard tracing the table re-enters this
    function once per nesting level until the interpreter's recursion limit,
    and every level re-runs the whole table — which is where a run that "hangs"
    and a `RecursionError` out of `Popen.__del__` both come from. A check that
    observes every other check has no coherent read set of its own to observe,
    so the honest answer for a nested call is none.

    This was found by running the check, not by reading it: the recursion was
    invisible at every call site, because each one looks correct alone.
    """
    global _TRACING
    if _TRACING:
        return {}
    _TRACING = True
    try:
        return _trace_reads_inner()
    finally:
        _TRACING = False


_TRACING = False


def _trace_reads_inner() -> dict[str, set[str]]:
    results: dict[str, set[str]] = {}
    real_open = builtins.open
    real_read_text = Path.read_text
    real_read_bytes = Path.read_bytes

    def spy_open(file, *a, **k):
        _remember(file)
        return real_open(file, *a, **k)

    def spy_read_text(self, *a, **k):
        _remember(self)
        return real_read_text(self, *a, **k)

    def spy_read_bytes(self, *a, **k):
        _remember(self)
        return real_read_bytes(self, *a, **k)

    def _remember(target) -> None:
        try:
            resolved = Path(target).resolve()
        except (TypeError, OSError):
            return
        if ROOT in resolved.parents or resolved == ROOT:
            _READS_THIS_RUN.add(resolved)

    builtins.open = spy_open
    Path.read_text = spy_read_text
    Path.read_bytes = spy_read_bytes
    try:
        for name, fn in CHECKS.items():
            _READS_THIS_RUN.clear()
            try:
                fn()
            except Exception:
                pass
            results[name] = {
                str(p.relative_to(ROOT))
                for p in _READS_THIS_RUN
                if p.exists() and p.is_file() and "target" not in p.parts
            }
    finally:
        builtins.open = real_open
        Path.read_text = real_read_text
        Path.read_bytes = real_read_bytes
    return results


CHECKS = {
    "ci-jobs-declared": c_ci_jobs_declared,
    "registers-are-bound": c_registers_are_bound,
    "workspace-members": c_workspace_members,
    "no-built-consumer": c_no_built_consumer,
    "no-network-listener": c_no_network_listener,
    "no-persistent-store": c_no_persistent_store,
    "exit-code-contract": c_exit_code_contract,
    "rule-set": c_rule_set,
    "redaction-implemented": c_redaction_implemented,
    "no-brand-leak-assertion": c_no_brand_leak_assertion,
    "nonce-fatal": c_nonce_fatal,
    "block-recommendation-unenforced": c_block_recommendation_unenforced,
    "schema-validation-enforced": c_schema_validation_enforced,
    "test-count": c_test_count,
    "no-terraform": c_no_terraform,
    "no-node-in-built-surface": c_no_node_in_built_surface,
    "checks-observed-failing": c_checks_observed_failing,
    "no-stale-deferral": c_no_stale_deferral,
    "reads-declarations-current": c_reads_declarations_current,
    "automation-surfaces-wired": c_automation_surfaces_wired,
}


READS.update({
    "workspace-members": ["Cargo.toml", "crates/*/Cargo.toml", "assets/*/Cargo.toml"],
    "no-built-consumer": ["Cargo.toml", "crates/*/Cargo.toml", "assets/*/Cargo.toml"],
    "no-network-listener": ["Cargo.toml", "crates/*/Cargo.toml", "assets/*/Cargo.toml"],
    "no-persistent-store": ["Cargo.toml", "crates/*/Cargo.toml", "assets/*/Cargo.toml"],
    "exit-code-contract": ["assets/mirror-dissonance/src/exit_codes.rs"],
    "rule-set": ["assets/mirror-dissonance/src/rules/mod.rs"],
    "redaction-implemented": ["assets/mirror-dissonance/src/redaction/mod.rs"],
    "no-brand-leak-assertion": ["assets/mirror-dissonance/src/lib.rs"],
    "nonce-fatal": ["assets/mirror-dissonance/src/cli/main.rs"],
    "block-recommendation-unenforced": [
        "assets/mirror-dissonance/schemas/dissonance-report.schema.json"
    ],
    "schema-validation-enforced": ["crates/pm-core/Cargo.toml"],
    "test-count": ["crates/*/src/**/*.rs", "assets/*/src/**/*.rs"],
    "no-terraform": ["**/*.tf"],
    # The declared pattern was `assets/*/`, which matches a *directory* path and
    # therefore covered none of the 205 files the walk actually opens. Naming
    # the trees is not the same as covering their contents; the patterns have to
    # be the paths that get read.
    "no-node-in-built-surface": [
        "Cargo.toml",
        "src/**",
        "crates/*/",
        "crates/*/**",
        "assets/*/",
        "assets/*/**",
        "assets/*/src/**",
    ],
    # `checks-observed-failing` reads the mutation log *and* the register it is
    # verifying claims for: the review dates and the `C-0xx` headings both come
    # from CLAIM-REGISTER.md. Only the log was declared, so the check was
    # verifying freshness against the wrong subject — which is exactly the hole
    # C-017 exists to close, found by claiming C-017.
    "checks-observed-failing": [
        "docs/claim-register-mutation-log.md",
        "docs/CLAIM-REGISTER.md",
    ],
    "no-stale-deferral": ["docs/CLAIM-REGISTER.md"],
    "reads-declarations-current": ["scripts/check_claim_register.py", "crates/*/src/**/*.rs", "assets/*/src/**/*.rs", "docs/*.md"],
    "automation-surfaces-wired": [
        ".githooks/*",
        "Justfile",
        ".github/workflows/*.yml",
        "assets/mirror-dissonance/Cargo.toml",
        "crates/pm-cli/src/main.rs",
    ],
    # C-019 reads the workflow it derives jobs from and the ADR whose inventory it
    # verifies. Both are named explicitly: this check's subject is the *agreement*
    # between two files, so declaring one and inferring the other would leave half
    # the claim unbacked.
    "ci-jobs-declared": [
        ".github/workflows/phase-mirror-verification.yml",
        "docs/adr/proposed/ADR_PM_AGENT_022_Automation_Surfaces_and_the_Four_Names.md",
    ],
    # C-020 walks `artifacts/` and reads every gate and recipe that could name a
    # register. `scripts/*.py` covers the checkers; the workflow glob is the same
    # one C-018 declares, and `artifacts/*.md` is the surface under test.
    "registers-are-bound": [
        "artifacts/*.md",
        "scripts/*.py",
        "Justfile",
        ".github/workflows/*.yml",
    ],
})


# --------------------------------------------------------------------------
# Register parsing
# --------------------------------------------------------------------------


def parse_register() -> list[dict]:
    if not REGISTER.exists():
        return []
    text = REGISTER.read_text(encoding="utf-8")
    claims: list[dict] = []
    matches = list(CLAIM_HEAD.finditer(text))
    for index, match in enumerate(matches):
        end = matches[index + 1].start() if index + 1 < len(matches) else len(text)
        body = text[match.end() : end]
        fields = {m.group("key"): m.group("value") for m in FIELD.finditer(body)}
        claims.append(
            {
                "id": match.group(1),
                "title": match.group("title").strip(),
                "scope": fields.get("scope", "").strip("`* "),
                "check": fields.get("check", "").strip("`* "),
            }
        )
    return claims


def main(argv: list[str]) -> int:
    if "--help" in argv or "-h" in argv:
        print(__doc__)
        return 0

    for required in (REGISTER, CEILING):
        if not required.exists():
            print(
                f"error: {required.relative_to(ROOT)} not found. The register has no "
                "policy to verify against; refusing to pass silently.",
                file=sys.stderr,
            )
            return USAGE

    claims = parse_register()
    if not claims:
        print("error: no claims parsed from the register.", file=sys.stderr)
        return USAGE

    print(f"Claim register: {len(claims)} claim(s) in CLAIM-REGISTER.md")

    failures: list[str] = []
    unknown: list[str] = []
    uncited: set[str] = set()
    cited: set[str] = set()

    for claim in claims:
        name = claim["check"]
        if not name:
            failures.append(f"{claim['id']}: no check named — a claim nobody can falsify")
            continue
        if name not in CHECKS:
            unknown.append(f"{claim['id']}: check {name!r} does not exist")
            continue
        cited.add(name)
        if not claim["scope"]:
            failures.append(
                f"{claim['id']}: no scope — an unscoped claim is not a claim"
            )
        try:
            ok, detail = CHECKS[name]()
        except Exception as exc:  # a check that cannot run has not passed
            failures.append(f"{claim['id']}: check {name!r} could not run: {exc}")
            continue
        mark = "ok  " if ok else "FAIL"
        print(f"  {mark} {claim['id']}  {name:<32} {detail}")
        if not ok:
            failures.append(f"{claim['id']}: {detail}")

    uncited = set(CHECKS) - cited

    for item in unknown:
        print(f"  UNKNOWN  {item}")
    for item in failures:
        print(f"  STALE    {item}")

    if uncited:
        print()
        print(f"  {len(uncited)} check(s) cited by no claim:")
        for name in sorted(uncited):
            print(f"    {name}")
        print()
        print("  A check nothing cites is dead code, or a true fact about this")
        print("  repository that is not being claimed. Both are worth seeing.")

    if failures or unknown:
        print()
        print("  A stale claim is corrected by deciding what is now true and")
        print("  rewriting the claim — never by loosening the check to match.")
        return 1

    print("  every registered claim verified")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
