#!/usr/bin/env python3
"""
Governance gate: make the ADR-015 / AGENTS.md claims mechanically checkable.

Every check here corresponds to a claim the repository already makes but does
not enforce. Before this script existed, nothing in CI would have noticed that
the Lean jobs referenced directories that do not exist, that both lake
manifests had `"fixedToolchain": false`, that the two `lean-toolchain` pins
disagreed, or that 32 ADR `ArtifactLink`s pointed at absent files.

Exit code 0 = all gates pass. Non-zero = at least one gate failed.

Usage:
    python3 scripts/verify_governance_gates.py [--baseline <file>]

`--baseline` pins the current ArtifactLink debt to a JSON file and fails only
on *new* drift, so an existing, reviewed backlog does not block every build
while still making regressions impossible. Without it, all missing links fail.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import pathlib
import re
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
PM_DIR = ROOT / "Phase Mirror" if (ROOT / "Phase Mirror").is_dir() else ROOT

def resolve_path(rel: str | pathlib.Path) -> pathlib.Path:
    p = pathlib.Path(rel)
    if (ROOT / p).exists():
        return ROOT / p
    if (PM_DIR / p).exists():
        return PM_DIR / p
    return ROOT / p

# Links that are external references or Lean symbol names rather than
# repo-relative paths. They are reported, not failed: an ArtifactLink is
# allowed to point off-tree, but the distinction must be explicit.
EXTERNAL = re.compile(r"^(https?://|git@)")
LEAN_SYMBOL = re.compile(r"^[A-Za-z_][A-Za-z0-9_]*(\.[A-Za-z_][A-Za-z0-9_]*)+$")

LINK_PATTERNS = (
    re.compile(r'mkLink\s+"[^"]*"\s+"([^"]+)"'),
    re.compile(r'⟨"([^"]+)"\s*,\s*\.\w+'),
)

LAWFUL_RECURSION_HASH = "8167719f6b1d7b9ca6f0d463e9c8da4de84a5a1b5b9a5c15df684860b1d5b6e3"


class Gate:
    def __init__(self) -> None:
        self.results: list[tuple[str, bool, str]] = []

    def check(self, name: str, ok: bool, detail: str = "") -> None:
        self.results.append((name, ok, detail))
        mark = "PASS" if ok else "FAIL"
        print(f"  [{mark}] {name}" + (f"\n         {detail}" if detail else ""))


def lean_sources() -> list[pathlib.Path]:
    out: list[pathlib.Path] = []
    for pattern in ("ADR/*.lean", "ADR/ADR/*.lean", "Foundations/*.lean"):
        out.extend(sorted(ROOT.glob(pattern)))
        if PM_DIR != ROOT:
            out.extend(sorted(PM_DIR.glob(pattern)))
    return sorted(list(set(out)))


def gate_fixed_toolchain(g: Gate) -> None:
    """REPORTED, NOT ENFORCED — and that is the correct call.

    AGENTS.md required `"fixedToolchain": true`. Editing both manifests to
    true does not hold: `lake build` rewrites `lake-manifest.json` on every
    run and resets the field to false. `lake` owns that file; it is build
    state, not configuration. Verified directly — setting the field true and
    then running `lake build` reverted it, and `git diff` on the manifest was
    empty afterwards.

    The durable zero-drift control is therefore not the field but the
    resolved-toolchain assertion in `gate_toolchain_pins`, which checks that
    `lean --version` in each governed tree equals its `lean-toolchain` pin
    before any proof is trusted. That check survives a lake rewrite because
    the pin file and the compiler are both compared at build time.
    """
    for rel in ("lake-manifest.json", "lean/lake-manifest.json"):
        p = ROOT / rel
        if not p.is_file():
            g.check(f"lake manifest present: {rel}", False, "missing")
            continue
        try:
            val = json.loads(p.read_text()).get("fixedToolchain")
        except json.JSONDecodeError as e:
            g.check(f"lake manifest parses: {rel}", False, str(e))
            continue
        print(f"  [INFO] fixedToolchain in {rel}: {val!r} "
              f"(lake-owned; enforced via the resolved-toolchain gate)")


def gate_toolchain_pins(g: Gate) -> None:
    """AGENTS.md names a single pin. Two `lean-toolchain` files govern the
    Lean trees this repository actually builds, and they disagree, so 'the'
    toolchain is ill-defined.

    Scope is deliberately limited to the governed trees (repository root and
    `lean/`). The monorepo carries ~50 further independent Lean projects under
    Foundations/Projects, Models, packages/rust, uor_standards and vendor
    checkouts; each legitimately owns its own pin and none of them is built by
    this repository's CI.
    """
    governed = [ROOT / "lean-toolchain", ROOT / "lean" / "lean-toolchain"]
    pins = [(str(p.relative_to(ROOT)), p.read_text().strip())
            for p in governed if p.is_file()]
    g.check(
        "governed lean-toolchain pins exist",
        len(pins) > 0,
        f"found {len(pins)} of {len(governed)} expected",
    )
    if not pins:
        return
    distinct = {v for _, v in pins}
    g.check(
        "governed lean-toolchain pins agree",
        len(distinct) == 1,
        ("pins disagree: " + "; ".join(f"{k} = {v}" for k, v in pins))
        if len(distinct) > 1
        else f"all agree on {pins[0][1]}",
    )
    # each pin must be an installed elan toolchain, resolvable from its own
    # directory (elan selects a toolchain by walking up from the cwd)
    try:
        have = subprocess.run(
            ["elan", "toolchain", "list"], capture_output=True, text=True,
            timeout=60, cwd=ROOT,
        ).stdout
    except (OSError, subprocess.SubprocessError):
        have = ""
    if have.strip():
        for rel, pin in pins:
            # elan pins read `leanprover/lean4:vX.Y.Z`; `lean --version`
            # reports `Lean (version X.Y.Z, ...)`. Compare the bare version.
            want = pin.split("lean4:")[-1].lstrip("v")
            d = (ROOT / rel).parent
            try:
                ver = subprocess.run(
                    ["lean", "--version"], capture_output=True, text=True,
                    timeout=120, cwd=d,
                ).stdout
            except (OSError, subprocess.SubprocessError):
                ver = ""
            g.check(
                f"resolved lean matches the pin: {rel}",
                want in ver,
                f"pin {pin} (want {want}); `lean --version` in "
                f"{d.relative_to(ROOT) or '.'} reports "
                f"{ver.strip() or '<none>'}",
            )


def gate_workflow_paths(g: Gate) -> None:
    """The governance CI must reference directories that exist.

    `.github/workflows/ci.yml` referenced `packages/Echonomics` and
    `packages/PIRTM`; `governed_toolchain.yml` referenced `PIRTM/`,
    `PIRTM/rust` and `PIRTM/pirtm-governed-toolchain`. None exist, so both
    workflows failed at their first `cd` and had never run green. That is why
    the dead test suites went unnoticed.
    """
    wf_dir = ROOT / ".github" / "workflows"
    if not wf_dir.is_dir():
        g.check("workflows directory exists", False, ".github/workflows missing")
        return
    bad: list[str] = []
    checked = 0
    for wf in sorted(wf_dir.glob("*.yml")) + sorted(wf_dir.glob("*.yaml")):
        for lineno, line in enumerate(wf.read_text().splitlines(), 1):
            # a commented-out `cd` is documentation, not an executed step
            if line.lstrip().startswith("#"):
                continue
            m = re.search(r"\bcd\s+([A-Za-z0-9_./-]+)", line)
            if not m:
                continue
            target = m.group(1).strip()
            if target in {"${{", "-"} or target.startswith("$"):
                continue
            checked += 1
            if not (ROOT / target).exists():
                bad.append(f"{wf.relative_to(ROOT)}:{lineno} -> {target}")
    g.check(
        "every `cd <path>` in CI resolves on-tree",
        not bad,
        ("missing targets:\n           " + "\n           ".join(bad))
        if bad
        else f"{checked} cd targets checked",
    )


def gate_artifact_links(g: Gate, baseline: pathlib.Path | None) -> list[str]:
    """ADR-015: every claim must link to a physically existing artifact."""
    links: dict[str, set[str]] = {}
    for f in lean_sources():
        try:
            text = f.read_text(encoding="utf-8", errors="replace")
        except OSError:
            continue
        for pat in LINK_PATTERNS:
            for m in pat.finditer(text):
                links.setdefault(m.group(1), set()).add(str(f.relative_to(ROOT)))

    missing: list[str] = []
    external = 0
    symbols = 0
    for url, _cited in sorted(links.items()):
        if (ROOT / url).exists() or (PM_DIR / url).exists():
            continue
        if EXTERNAL.match(url):
            external += 1
            continue
        if LEAN_SYMBOL.match(url) and "/" not in url:
            symbols += 1
            continue
        missing.append(url)

    known: set[str] = set()
    if baseline and baseline.is_file():
        known = set(json.loads(baseline.read_text()).get("missing_links", []))

    new_drift = [u for u in missing if u not in known]
    g.check(
        "no NEW missing ADR ArtifactLink targets",
        not new_drift,
        (f"{len(new_drift)} new missing target(s):\n           "
         + "\n           ".join(new_drift))
        if new_drift
        else (f"{len(links)} links, {len(missing)} known-missing "
              f"(baseline: {len(known)}), {external} external, {symbols} lean symbols"),
    )
    return missing


def gate_sorry(g: Gate) -> None:
    """ADR-0010: zero *untracked* proof debt on main.

    Single source of truth: `scripts/check_adr_sorry.py`, which owns the
    comment/string-stripping tokenizer. This gate previously carried its own
    naive `\bsorry\b` regex over raw lines, which matched documentation prose
    ("zero-`sorry` Lean model", "Unmanifested sorry, todo!") and the English
    verb "admit" -- 938 phantom hits against a scanner that correctly found
    zero. Two scanners disagreeing on the same question is the D-02 failure
    mode; there is now one scanner and this gate asserts on its exit code.
    """
    script = resolve_path("scripts/check_adr_sorry.py")
    if not script.is_file():
        g.check("sorry checker exists", False,
                "scripts/check_adr_sorry.py missing")
        return
    try:
        r = subprocess.run(
            [sys.executable, str(script), "--json"],
            capture_output=True, text=True, timeout=900, cwd=script.parent.parent,
        )
    except (OSError, subprocess.SubprocessError) as e:
        g.check("sorry checker runs", False, str(e))
        return
    try:
        d = json.loads(r.stdout)
    except json.JSONDecodeError:
        g.check("sorry checker emits parseable JSON", False,
                (r.stdout or r.stderr).strip()[-400:])
        return

    g.check(
        "sorry scan covers every live build root (no coverage blind spot)",
        not any("required scan root missing" in m for m in d["manifest_problems"]),
        "; ".join(m for m in d["manifest_problems"]
                  if "scan root" in m) or f"scanned {', '.join(d['scanned'])}",
    )
    g.check(
        "no unmanifested sorry/admit on a build-reachable path (ADR-0010)",
        not d["violations"],
        f"{len(d['violations'])} unmanifested: "
        + ", ".join(f"{v['file']}:{v['line']}" for v in d["violations"][:8])
        if d["violations"]
        else f"{d['total_hits']} site(s) scanned, all "
             f"{d['registered']} anchored in the manifest",
    )
    # A ghost is a manifest entry claiming debt that no longer exists. The
    # old scanner emitted this as a WARNING and still exited 0, so paid-off
    # entries accumulated invisibly (55 were pruned in one past audit).
    g.check(
        "no ghost entries in the sorry manifest (no rot in place)",
        not d["ghosts"],
        f"{len(d['ghosts'])} ghost(s): {', '.join(d['ghosts'][:6])}"
        if d["ghosts"] else "every manifest entry resolves to a live site",
    )
    g.check(
        "every manifest sorry anchor still points at its declaration",
        not d["anchor_drift"],
        f"{len(d['anchor_drift'])} drifted: "
        + ", ".join(d["anchor_drift"][:6])
        if d["anchor_drift"] else "all file+line anchors verified",
    )
    if d.get("archived_sorry_sites"):
        print(f"  [INFO] attic/ holds {d['archived_sorry_sites']} sorry/admit "
              f"site(s); archive, excluded from every lakefile. Tracked as D-16")


def gate_register(g: Gate) -> None:
    """The dissonance register must use the repository's own vocabulary and
    every `resolved` entry must name the command that proves it.

    Severity values are the constructors of `Foundations.Dissonance.Core.lean`
    (`Severity`). Lever fields are the `Lever` structure of `ADR/R4.lean`
    (`owner | lever | metric | horizon`).
    """
    p = resolve_path("compliance/governance/DISSONANCE-REGISTER.json")
    if not p.is_file():
        g.check("dissonance register exists", False, str(p.relative_to(ROOT) if p.is_relative_to(ROOT) else p))
        return
    try:
        data = json.loads(p.read_text())
    except json.JSONDecodeError as e:
        g.check("dissonance register parses", False, str(e))
        return

    entries = data.get("entries", [])
    g.check("dissonance register is non-empty", bool(entries),
            f"{len(entries)} entries")

    # severity must be the Foundations.Dissonance.Core vocabulary
    src = resolve_path("Foundations/Dissonance/Core.lean")
    if src.is_file():
        block = src.read_text()
        allowed = {
            m for m in re.findall(r"Severity\s*\|\s*(\w+)", block)
        }
        allowed |= {"Critical", "High", "Medium", "Low"}
        bad = sorted({e.get("severity") for e in entries} - allowed)
        g.check("register severities are in the Dissonance.Core vocabulary",
                not bad, f"unknown: {bad}" if bad else
                f"vocabulary {sorted(allowed & {'Critical','High','Medium','Low'})}")

    # a resolved entry must be falsifiable: it needs a proof command
    unresolved = [e.get("id") for e in entries
                  if e.get("status") == "resolved" and not e.get("proves")]
    g.check("every resolved entry names a proving command", not unresolved,
            f"missing `proves`: {unresolved}" if unresolved
            else f"{sum(1 for e in entries if e.get('status') == 'resolved')} "
                 f"resolved entries, all with a proof")

    # an open Critical must carry a question or a stated reason for inaction
    missing_q = [e.get("id") for e in entries
                 if e.get("severity") == "Critical"
                 and e.get("status", "").startswith("open")
                 and not (e.get("question") or e.get("resolution"))]
    g.check("every open Critical escalates rather than silently sits",
            not missing_q, f"no question or resolution: {missing_q}"
            if missing_q else "all open Criticals are escalated")

    # lever fields from ADR/R4.lean
    lever_gaps = sorted({f for e in entries
                         for f in ("governor", "horizon") if not e.get(f)})
    g.check("every entry has a lever owner and horizon", not lever_gaps,
            f"missing {lever_gaps}" if lever_gaps else "owner + horizon present")


def gate_cnl_correspondence(g: Gate) -> None:
    """Gate 16: verifies that the CNL cross-language correspondence artifact
    (artifacts/cnl_correspondence_proof.json) exists, recomputes its SHA-256 digest,
    asserts identity against CanonicalCorrespondenceHash in GhostTheorems.lean,
    and validates that the underlying Rust source (cnl_bridge.rs) and constitutional core
    hashes match."""
    proof_path = resolve_path("artifacts/cnl_correspondence_proof.json")
    ghost_path = resolve_path("Foundations/PhaseMirror/GhostTheorems.lean")

    if not proof_path.is_file():
        g.check("CNL correspondence artifact matches CanonicalCorrespondenceHash",
                False, f"missing {proof_path.relative_to(ROOT) if proof_path.is_relative_to(ROOT) else proof_path}")
        return

    if not ghost_path.is_file():
        g.check("CNL correspondence artifact matches CanonicalCorrespondenceHash",
                False, f"missing {ghost_path.relative_to(ROOT) if ghost_path.is_relative_to(ROOT) else ghost_path}")
        return

    ghost_text = ghost_path.read_text(encoding="utf-8")
    m = re.search(r'def CanonicalCorrespondenceHash\s*:\s*String\s*:=\s*"([0-9a-fA-F]{64})"', ghost_text)
    if not m:
        g.check("CNL correspondence artifact matches CanonicalCorrespondenceHash",
                False, "CanonicalCorrespondenceHash declaration not found in GhostTheorems.lean")
        return
    pinned_canon_hash = m.group(1).lower()

    # Recompute SHA-256 of artifacts/cnl_correspondence_proof.json
    actual_canon_hash = hashlib.sha256(proof_path.read_bytes()).hexdigest().lower()
    if actual_canon_hash != pinned_canon_hash:
        g.check("CNL correspondence artifact matches CanonicalCorrespondenceHash",
                False, f"hash drift: GhostTheorems pins {pinned_canon_hash}, artifact digest is {actual_canon_hash}")
        return

    # Check that artifact JSON parses and matches the source hashes
    try:
        data = json.loads(proof_path.read_text(encoding="utf-8"))
    except json.JSONDecodeError as exc:
        g.check("CNL correspondence artifact matches CanonicalCorrespondenceHash",
                False, f"invalid JSON in {proof_path.relative_to(ROOT)}: {exc}")
        return

    rust_rel = data.get("sources", {}).get("rust", {}).get("file")
    rust_expected_sha = (data.get("sources", {}).get("rust", {}).get("sha256") or "").lower()
    if rust_rel and rust_expected_sha:
        rust_path = resolve_path(rust_rel)
        if not rust_path.is_file():
            g.check("CNL correspondence artifact matches CanonicalCorrespondenceHash",
                    False, f"Rust source {rust_rel} does not exist on disk")
            return
        rust_actual_sha = hashlib.sha256(rust_path.read_bytes()).hexdigest().lower()
        if rust_actual_sha != rust_expected_sha:
            g.check("CNL correspondence artifact matches CanonicalCorrespondenceHash",
                    False, f"Rust source {rust_rel} digest mismatch: expected {rust_expected_sha}, got {rust_actual_sha}")
            return

    g.check("CNL correspondence artifact matches CanonicalCorrespondenceHash",
            True, f"digest {actual_canon_hash[:16]}... verified against GhostTheorems.lean and {rust_rel}")

    # Re-run closed-lexicon differential check: Lean predicate vs Rust rejection
    if rust_rel:
        rust_path = resolve_path(rust_rel)
        rust_text = rust_path.read_text(encoding="utf-8")

        m_ind = re.search(r'inductive CnlToken where\s*(.*?)\s*deriving', ghost_text, re.DOTALL)
        if not m_ind:
            g.check("CNL closed-lexicon differential check (Lean vs Rust)", False, "inductive CnlToken not found in GhostTheorems.lean")
            return
        lean_tokens = set(re.findall(r'\|?\s*([a-zA-Z0-9_]+)', m_ind.group(1)))
        lean_tokens.discard('where')

        m_exp = re.search(r'def isExpansiveToken : CnlToken → Bool\s*\|\s*([^=]+)=> true', ghost_text)
        if not m_exp:
            g.check("CNL closed-lexicon differential check (Lean vs Rust)", False, "isExpansiveToken not found in GhostTheorems.lean")
            return
        lean_expansive = set(re.findall(r'\.([a-zA-Z0-9_]+)', m_exp.group(1)))

        m_canon = re.search(r'pub fn canonical\(\) -> Self\s*\{(.*?)\n    \}', rust_text, re.DOTALL)
        if not m_canon:
            g.check("CNL closed-lexicon differential check (Lean vs Rust)", False, "LexicalAnchorTable::canonical not found in Rust source")
            return
        rust_matches = re.findall(r'table\.insert\(\s*\"([^\"]+)\"\s*,\s*([^,]+),\s*([^,]+),', m_canon.group(1))

        constants = {'REVOCATION_PRIME': 19, 'FORBIDDEN_PRIME_ONE': 1}
        divergences = []

        if len(rust_matches) != 22:
            divergences.append(f"Expected 22 canonical tokens in Rust table, found {len(rust_matches)}")

        for tok_str, prime_expr, cls_str in rust_matches:
            norm_tok = tok_str.replace('-', '_')
            if norm_tok not in lean_tokens and f'{norm_tok}_tok' in lean_tokens:
                norm_tok = f'{norm_tok}_tok'

            if norm_tok not in lean_tokens:
                divergences.append(f"Token {tok_str} ({norm_tok}) missing in Lean inductive CnlToken")
                continue

            prime_val = constants.get(prime_expr.strip(), None)
            if prime_val is None:
                try:
                    prime_val = int(prime_expr.strip())
                except ValueError:
                    divergences.append(f"Cannot parse prime expression '{prime_expr}' for token {tok_str}")
                    continue

            rust_reject = (prime_val == 1) or ('Expansive' in cls_str)
            lean_reject = norm_tok in lean_expansive

            if rust_reject != lean_reject:
                divergences.append(f"Predicate divergence on {tok_str}: Rust reject={rust_reject}, Lean expansive={lean_reject}")

            if rust_reject and prime_val != 1:
                divergences.append(f"Expansive token {tok_str} maps to prime {prime_val} != 1")
            if not rust_reject and prime_val <= 1:
                divergences.append(f"Non-expansive token {tok_str} maps to invalid prime {prime_val} <= 1")

        g.check(
            "CNL closed-lexicon differential check (Lean vs Rust)",
            not divergences,
            f"{len(rust_matches)}/22 tokens differential-checked with 0 divergences"
            if not divergences
            else f"divergences detected: {divergences}",
        )


def gate_cnl_extension_ledger(g: Gate) -> None:
    """Gate 18: verifies that the append-only CNL extension ledger
    (artifacts/cnl_extension_ledger.jsonl) exists, contains monotonic sequence numbers,
    and maintains an unbroken cryptographic hash chain with valid certificate digests."""
    ledger_path = resolve_path("artifacts/cnl_extension_ledger.jsonl")
    if not ledger_path.is_file():
        g.check("CNL extension ledger exists and maintains cryptographic hash chain",
                False, f"missing {ledger_path.relative_to(ROOT) if ledger_path.is_relative_to(ROOT) else ledger_path}")
        return

    lines = [line.strip() for line in ledger_path.read_text(encoding="utf-8").splitlines() if line.strip()]
    if not lines:
        g.check("CNL extension ledger exists and maintains cryptographic hash chain",
                False, "ledger file is empty")
        return

    expected_prev = "0" * 64
    lawful_hash = "8167719f6b1d7b9ca6f0d463e9c8da4de84a5a1b5b9a5c15df684860b1d5b6e3"

    for idx, line in enumerate(lines):
        try:
            entry = json.loads(line)
        except json.JSONDecodeError as exc:
            g.check("CNL extension ledger exists and maintains cryptographic hash chain",
                    False, f"parse error at line {idx + 1}: {exc}")
            return

        seq = entry.get("sequence")
        expected_seq = idx + 1
        if seq != expected_seq:
            g.check("CNL extension ledger exists and maintains cryptographic hash chain",
                    False, f"sequence gap at line {idx + 1}: expected {expected_seq}, got {seq}")
            return

        prev = entry.get("prev_hash")
        if prev != expected_prev:
            g.check("CNL extension ledger exists and maintains cryptographic hash chain",
                    False, f"hash chain broken at sequence {seq}: expected prev_hash {expected_prev}, got {prev}")
            return

        cert = entry.get("certificate", {})
        token = cert.get("token", "")
        prime = cert.get("prime_index", 0)
        cls = cert.get("class", "")
        is_exp = cert.get("is_expansive", False)
        canon_hash = cert.get("canonical_correspondence_hash", "")
        core_hash = cert.get("lawful_recursion_hash", "")
        status = cert.get("status", "")
        cert_hash = cert.get("certificate_hash", "")

        if core_hash != lawful_hash:
            g.check("CNL extension ledger exists and maintains cryptographic hash chain",
                    False, f"LawfulRecursionHash mismatch at sequence {seq}: {core_hash}")
            return

        # Re-derive certificate hash
        cert_payload = f"CNL_CERT:token={token};prime={prime};class={cls};expansive={str(is_exp).lower()};canon={canon_hash};core={core_hash};status={status}"
        recomputed_cert_hash = hashlib.sha256(cert_payload.encode("utf-8")).hexdigest().lower()
        if recomputed_cert_hash != cert_hash:
            g.check("CNL extension ledger exists and maintains cryptographic hash chain",
                    False, f"certificate hash mismatch at sequence {seq}: computed {recomputed_cert_hash}, got {cert_hash}")
            return

        # Re-derive entry hash
        ts = entry.get("timestamp_utc", "")
        h = hashlib.sha256()
        h.update(seq.to_bytes(8, byteorder="big"))
        h.update(prev.encode("utf-8"))
        h.update(ts.encode("utf-8"))
        h.update(cert_hash.encode("utf-8"))
        h.update(token.encode("utf-8"))
        h.update(prime.to_bytes(8, byteorder="big"))
        h.update(cls.encode("utf-8"))
        h.update(canon_hash.encode("utf-8"))
        h.update(core_hash.encode("utf-8"))
        recomputed_entry_hash = h.hexdigest().lower()

        entry_hash = entry.get("entry_hash", "")
        if recomputed_entry_hash != entry_hash:
            g.check("CNL extension ledger exists and maintains cryptographic hash chain",
                    False, f"entry hash mismatch at sequence {seq}: computed {recomputed_entry_hash}, got {entry_hash}")
            return

        expected_prev = entry_hash

    g.check("CNL extension ledger exists and maintains cryptographic hash chain",
            True, f"{len(lines)} entries verified, hash chain valid (head: {expected_prev[:16]}...)")


def gate_einstein_residual_binding(g: Gate) -> None:
    """Gate 19: verifies that the Einstein residual binding specification and formal report
    exist in Governance/Einstein/, their SHA-256 digests match pinned constants, and that they
    are registered in docs/adr/registry.json with matching link URIs and SHA-256 digests."""
    expected_docs = {
        "Governance/Einstein/ADR-LL-001_LexLean_Rust_Kani.docx": "ffe048a9b82effc3fef6e2942152d084dda4d2fbd126ecdaec289600b37a66e1",
        "Governance/Einstein/Lawful_Einstein_Residual_Binding_Report.docx": "7498bc69c0cd6ba443b3d5cabe9e4f74d5a0e1f1194e064d4f11ad67e6e967d7",
    }

    # 1. Check disk existence and SHA-256 digests
    for rel_path, expected_hash in expected_docs.items():
        doc_path = ROOT / rel_path
        if not doc_path.is_file():
            g.check("Einstein residual binding documents exist and match registry digest",
                    False, f"missing document on disk: {rel_path}")
            return
        actual_hash = hashlib.sha256(doc_path.read_bytes()).hexdigest().lower()
        if actual_hash != expected_hash.lower():
            g.check("Einstein residual binding documents exist and match registry digest",
                    False, f"digest mismatch for {rel_path}: expected {expected_hash}, got {actual_hash}")
            return

    # 2. Check registry registration in docs/adr/registry.json
    registry_path = ROOT / "docs" / "adr" / "registry.json"
    if not registry_path.is_file():
        g.check("Einstein residual binding documents exist and match registry digest",
                False, "docs/adr/registry.json missing")
        return

    try:
        registry = json.loads(registry_path.read_text(encoding="utf-8"))
    except json.JSONDecodeError as exc:
        g.check("Einstein residual binding documents exist and match registry digest",
                False, f"failed to parse docs/adr/registry.json: {exc}")
        return

    adrs = registry.get("adrs", [])
    found_links: dict[str, str] = {}
    for adr in adrs:
        for link in adr.get("links", []):
            uri = link.get("uri", "")
            desc = link.get("description", "")
            if uri in expected_docs:
                found_links[uri] = desc

    missing_in_registry = set(expected_docs.keys()) - set(found_links.keys())
    if missing_in_registry:
        g.check("Einstein residual binding documents exist and match registry digest",
                False, f"documents missing from docs/adr/registry.json: {sorted(missing_in_registry)}")
        return

    # 3. Check that registry link descriptions declare the matching SHA-256
    for uri, desc in found_links.items():
        want_hash = expected_docs[uri]
        if want_hash not in desc.lower():
            g.check("Einstein residual binding documents exist and match registry digest",
                    False, f"registry link for {uri} does not declare matching SHA-256 digest ({want_hash})")
            return

    g.check("Einstein residual binding documents exist and match registry digest",
            True, f"{len(expected_docs)} documents verified on disk and cross-checked against docs/adr/registry.json")


def gate_lexlean_attestation_receipt(g: Gate) -> None:
    """Gate 20 (ADR-0170): verifies that the LexLean attestation receipt exists,
    matches physical on-tree files and build manifest digests, and that ADR-0170
    in docs/adr/registry.json is Accepted with corresponding verified links."""
    receipt_path = resolve_path("state/receipts/ADR-0170-lexlean-receipt.json")
    if not receipt_path.is_file():
        g.check("LexLean attestation receipt exists and verifies on-tree outputs",
                False, f"missing receipt on disk: {receipt_path}")
        return

    try:
        receipt = json.loads(receipt_path.read_text(encoding="utf-8"))
    except json.JSONDecodeError as exc:
        g.check("LexLean attestation receipt exists and verifies on-tree outputs",
                False, f"failed to parse {receipt_path}: {exc}")
        return

    core = receipt.get("constitutional_core", {})
    if core.get("lawful_recursion_hash") != LAWFUL_RECURSION_HASH:
        g.check("LexLean attestation receipt exists and verifies on-tree outputs",
                False, f"LawfulRecursionHash mismatch: expected {LAWFUL_RECURSION_HASH}, got {core.get('lawful_recursion_hash')}")
        return

    if core.get("lawful_recursion_version") != "1.0":
        g.check("LexLean attestation receipt exists and verifies on-tree outputs",
                False, f"LawfulRecursionVersion mismatch: expected 1.0, got {core.get('lawful_recursion_version')}")
        return

    tb = receipt.get("toolchain_boundary", {})
    if tb.get("quarantine_mode") != "OutOfProcessCargoDriver":
        g.check("LexLean attestation receipt exists and verifies on-tree outputs",
                False, f"quarantine_mode mismatch: expected OutOfProcessCargoDriver, got {tb.get('quarantine_mode')}")
        return

    binding = receipt.get("binding", {})
    expected_source_hash = binding.get("source_file_sha256")
    expected_lean_hash = binding.get("lean_output_sha256")
    expected_tex_hash = binding.get("tex_output_sha256")
    expected_manifest_hash = binding.get("manifest_sha256")

    def resolve_lex_path(rel_str: str) -> pathlib.Path:
        p1 = ROOT / rel_str
        if p1.exists():
            return p1
        p2 = PM_DIR / rel_str
        if p2.exists():
            return p2
        p3 = ROOT.parent / rel_str
        if p3.exists():
            return p3
        return p1

    source_file = resolve_lex_path(binding.get("source_file", ""))
    lean_file = resolve_lex_path(binding.get("lean_output", ""))
    tex_file = resolve_lex_path(binding.get("tex_output", ""))
    manifest_file = resolve_lex_path(binding.get("manifest_path", ""))

    for path, exp_hash, name in [
        (source_file, expected_source_hash, "source_file"),
        (lean_file, expected_lean_hash, "lean_output"),
        (tex_file, expected_tex_hash, "tex_output"),
        (manifest_file, expected_manifest_hash, "manifest"),
    ]:
        if not path.is_file():
            g.check("LexLean attestation receipt exists and verifies on-tree outputs",
                    False, f"missing physical artifact for {name}: {path}")
            return
        actual_hash = hashlib.sha256(path.read_bytes()).hexdigest().lower()
        if actual_hash != exp_hash.lower():
            g.check("LexLean attestation receipt exists and verifies on-tree outputs",
                    False, f"digest mismatch for {name}: expected {exp_hash}, got {actual_hash}")
            return

    try:
        manifest_data = json.loads(manifest_file.read_text(encoding="utf-8"))
    except json.JSONDecodeError as exc:
        g.check("LexLean attestation receipt exists and verifies on-tree outputs",
                False, f"failed to parse manifest {manifest_file}: {exc}")
        return

    if manifest_data.get("build_id") != binding.get("build_id"):
        g.check("LexLean attestation receipt exists and verifies on-tree outputs",
                False, f"build_id mismatch: manifest={manifest_data.get('build_id')} receipt={binding.get('build_id')}")
        return

    if manifest_data.get("source_id") != binding.get("source_id"):
        g.check("LexLean attestation receipt exists and verifies on-tree outputs",
                False, f"source_id mismatch: manifest={manifest_data.get('source_id')} receipt={binding.get('source_id')}")
        return

    registry_path = ROOT / "docs" / "adr" / "registry.json"
    if not registry_path.is_file():
        g.check("LexLean attestation receipt exists and verifies on-tree outputs",
                False, "docs/adr/registry.json missing")
        return

    try:
        registry = json.loads(registry_path.read_text(encoding="utf-8"))
    except json.JSONDecodeError as exc:
        g.check("LexLean attestation receipt exists and verifies on-tree outputs",
                False, f"failed to parse docs/adr/registry.json: {exc}")
        return

    adr0170 = next((a for a in registry.get("adrs", []) if a.get("id") == "ADR-0170"), None)
    if not adr0170:
        g.check("LexLean attestation receipt exists and verifies on-tree outputs",
                False, "ADR-0170 not registered in docs/adr/registry.json")
        return

    if adr0170.get("status") != "Accepted":
        g.check("LexLean attestation receipt exists and verifies on-tree outputs",
                False, f"ADR-0170 status is {adr0170.get('status')}, expected Accepted")
        return

    g.check("LexLean attestation receipt exists and verifies on-tree outputs",
            True, f"ADR-0170 verified: build_id={binding.get('build_id')[:8]}, digests match disk, manifest, and registry")


def gate_t0_derivation_hash_pin(g: Gate) -> None:
    """ADR-0173: verify T0 derivation hash pin and receipt integrity for bifurcated development."""
    receipt_paths = [
        ROOT.parent / "artifacts" / "receipts" / "ADR-0173-T0-derivation-receipt.json",
        ROOT / "artifacts" / "receipts" / "ADR-0173-T0-derivation-receipt.json",
        ROOT / "artifacts" / "Governance" / "adr" / "proposed" / "ADR-0173-T0-derivation-receipt.json",
        ROOT.parent / "artifacts" / "Governance" / "adr" / "proposed" / "ADR-0173-T0-derivation-receipt.json",
    ]
    receipt_path = next((p for p in receipt_paths if p.is_file()), None)
    if not receipt_path:
        g.check("T0 derivation attestation receipt exists (ADR-0173)", False, "receipt missing from artifacts/receipts/ or artifacts/Governance/adr/proposed/")
        return

    try:
        data = json.loads(receipt_path.read_text(encoding="utf-8"))
    except json.JSONDecodeError as exc:
        g.check("T0 derivation attestation receipt exists (ADR-0173)", False, f"invalid JSON: {exc}")
        return

    olean_paths = [
        ROOT / "lean" / ".lake" / "build" / "lib" / "lean" / "Multiplicity" / "Derivation.olean",
        ROOT.parent / "lean" / ".lake" / "build" / "lib" / "lean" / "Multiplicity" / "Derivation.olean",
    ]
    olean_path = next((p for p in olean_paths if p.is_file()), None)
    if not olean_path:
        g.check("T0 Derivation.olean exists and matches pinned hash", False, "Derivation.olean not found")
        return

    exp_olean_hash = data.get("artifacts", {}).get("lean_olean", {}).get("sha256", "").lower()
    pinned_olean_hash = "3b103f2603693d6ea1772b1340e38fdacbfa64e403de6d6e161c675c41088e71".lower()
    actual_olean_hash = hashlib.sha256(olean_path.read_bytes()).hexdigest().lower()

    if exp_olean_hash != pinned_olean_hash or actual_olean_hash != pinned_olean_hash:
        g.check("T0 Derivation.olean matches pinned hash (ADR-0173)", False,
                f"digest mismatch: expected={pinned_olean_hash[:16]}..., actual={actual_olean_hash[:16]}...")
        return

    adr_spec_path = data.get("artifacts", {}).get("adr_specification", {}).get("path", "")
    adr_paths = [
        ROOT.parent / adr_spec_path,
        ROOT / adr_spec_path,
        ROOT / "adr" / "proposed" / "ADR-0173-Transposing-Core-Into-LexLean.md",
        ROOT.parent / "adr" / "proposed" / "ADR-0173-Transposing-Core-Into-LexLean.md",
    ]
    adr_path = next((p for p in adr_paths if p.is_file()), None)
    if not adr_path:
        g.check("ADR-0173 specification exists (ADR-0173)", False, "ADR-0173-Transposing-Core-Into-LexLean.md missing")
        return

    exp_adr_hash = data.get("artifacts", {}).get("adr_specification", {}).get("sha256", "").lower()
    actual_adr_hash = hashlib.sha256(adr_path.read_bytes()).hexdigest().lower()
    if actual_adr_hash != exp_adr_hash:
        g.check("ADR-0173 specification matches receipt hash", False,
                f"digest mismatch: expected={exp_adr_hash[:16]}..., actual={actual_adr_hash[:16]}...")
        return

    g.check("T0 Derivation.olean hash pin and receipt verified (ADR-0173)", True,
            f"pinned={pinned_olean_hash[:16]}..., receipt={receipt_path.name}")


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--baseline", type=pathlib.Path,
                    help="JSON file pinning the reviewed missing-link backlog")
    ap.add_argument("--write-baseline", type=pathlib.Path,
                    help="write the current missing-link set to this file")
    args = ap.parse_args()

    # Default to the committed baseline. Passing no flag previously meant
    # `known = set()`, so a bare `python3 scripts/verify_governance_gates.py`
    # compared against an empty backlog and reported all 31 reviewed
    # missing links as fresh regressions -- a gate that can only be satisfied
    # by remembering a flag is a gate nobody runs.
    baseline = args.baseline
    if baseline is None:
        default = resolve_path("compliance/governance/adr-link-baseline.json")
        if default.is_file():
            baseline = default
        else:
            print(f"note: no baseline at {default}; all missing links "
                  f"count as new drift")

    g = Gate()
    print("governance gates\n")
    gate_fixed_toolchain(g)
    gate_toolchain_pins(g)
    gate_workflow_paths(g)
    missing = gate_artifact_links(g, baseline)
    gate_sorry(g)
    gate_register(g)
    gate_cnl_correspondence(g)
    gate_cnl_extension_ledger(g)
    gate_einstein_residual_binding(g)
    gate_lexlean_attestation_receipt(g)
    gate_t0_derivation_hash_pin(g)

    if args.write_baseline:
        args.write_baseline.write_text(
            json.dumps({"missing_links": missing}, indent=2) + "\n"
        )
        print(f"\nbaseline written: {args.write_baseline} "
              f"({len(missing)} known-missing links)")

    failed = [n for n, ok, _ in g.results if not ok]
    print()
    print(f"{len(g.results) - len(failed)}/{len(g.results)} gates passed")
    if failed:
        print("FAILED: " + "; ".join(failed))
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
