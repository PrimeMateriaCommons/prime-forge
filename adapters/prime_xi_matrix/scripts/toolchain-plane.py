#!/usr/bin/env python3
# toolchain-plane.py — ADR-PML-057 toolchain-plane job and gate.
#
# One monorepo toolchain authority (the repository-root `lean-toolchain`),
# per-package recorded deltas, a PATH-shadowing skeleton guard, and a
# cross-pin re-elaboration of the LexLean example plane.
#
# Modes:
#   --refresh   Full job: inventory + skeleton guard + cross-pin elaboration,
#               writes state/toolchain-plane.json.
#   --check     Light gate: recompute resolution fields, compare digest against
#               the committed state/toolchain-plane.json, exit non-zero on drift.
#   --inventory Print the per-package toolchain inventory (no elaboration).
#
# The cross-pin block is evidence ABOUT the LexLean 4.32.1 plane gathered from
# the root 4.34.0-rc2 plane; it never claims a LexLean verdict. Per-declaration
# axiom payloads are recorded as digests so the committed document stays small;
# pass --full to embed the raw payloads in the refresh output.

import argparse
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
from datetime import datetime, timezone

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
STATE_FILE = os.path.join(ROOT, "state", "toolchain-plane.json")
ROOT_PIN_FILE = os.path.join(ROOT, "lean-toolchain")

# Registered packages, in plane order. `gate_subtree` controls whether every
# lean-toolchain in the package subtree must equal the declared pin (LexLean
# and PrismPM: yes). The Foundry subtree holds many legacy frozen project pins
# from snapshots; those are inventoried, not gated (see /TOOLCHAIN.md).
PACKAGES = [
    {
        "name": "Foundry",
        "rel": "packages/Foundry",
        "declared_pin": "leanprover/lean4:v4.34.0-rc2",
        "delta": "0",
        "gate_subtree": False,
        "note": "formal core authored and CI-gated under the root pin",
    },
    {
        "name": "LexLean",
        "rel": "packages/Foundry/packages/LexLean",
        "declared_pin": "leanprover/lean4:v4.32.1",
        "delta": "-2",
        "gate_subtree": True,
        "note": "SPEC.md 8.2 / CF-14 require exactly 4.32.1",
    },
    {
        "name": "PrismPM",
        "rel": "packages/Foundry/packages/PrismPM",
        "declared_pin": "leanprover/lean4:v4.32.1",
        "delta": "-2",
        "gate_subtree": True,
        "note": "verification harness pinned to the LexLean plane",
    },
]

SKIP_DIRS = {".lake", ".git", "node_modules", "target"}

MOD_DECL_RE = re.compile(
    r"^\s*(?:(?:public|private|protected|noncomputable|partial|unsafe)\s+)*"
    r"(?:theorem|lemma|def|abbrev|instance|opaque)\s+([A-Za-z0-9_]+)")
IMPORT_RE = re.compile(r"^\s*(?:public\s+)?import\s+([A-Za-z0-9_.]+)")


def sh(cmd, **kw):
    return subprocess.run(cmd, capture_output=True, text=True, **kw)


def run(cmd, env=None, timeout=1800, cwd=None):
    p = subprocess.run(cmd, capture_output=True, text=True, env=env,
                       timeout=timeout, cwd=cwd)
    return p.returncode, p.stdout, p.stderr


def read_pin(path):
    try:
        with open(path, "r", encoding="utf-8") as f:
            return f.read().strip()
    except OSError as e:
        return f"<unreadable: {e}>"


def resolve_binaries():
    out = {}
    for name in ("lake", "lean"):
        r = sh(["bash", "-lc", f"command -v {name}"])
        out[name] = {"path": r.stdout.strip() or r.stderr.strip() or None}
        if out[name]["path"]:
            _, so, se = run([out[name]["path"], "--version"])
            out[name]["version_output"] = (so or se).strip()
    _, so, se = run(["bash", "-lc", "lean --version"])
    out["resolved_lean"] = (so or se).strip()
    return out


def parse_lean_version(output):
    m = re.search(r"version\s+([0-9][^ ,]*)", output)
    return m.group(1) if m else "<unparseable>"


def toolchain_files_under(rel):
    base = os.path.join(ROOT, rel)
    files = []
    for dirpath, dirnames, filenames in os.walk(base):
        dirnames[:] = [d for d in dirnames if d not in SKIP_DIRS
                       and not d.endswith(".lake") and not d.endswith(".git")]
        if "lean-toolchain" in filenames:
            p = os.path.join(dirpath, "lean-toolchain")
            files.append({"path": os.path.relpath(p, ROOT),
                          "pin": read_pin(p)})
    files.sort(key=lambda f: f["path"])
    return files


def inventory():
    item = {
        "schema": "toolchain-plane/1",
        "generated_utc": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "root_pin": read_pin(ROOT_PIN_FILE),
        "binaries": resolve_binaries(),
        "packages": [],
    }
    for pkg in PACKAGES:
        files = toolchain_files_under(pkg["rel"])
        pins = set(f["pin"] for f in files)
        pin = read_pin(os.path.join(ROOT, pkg["rel"], "lean-toolchain"))
        rec = {
            "name": pkg["name"],
            "rel": pkg["rel"],
            "declared_pin": pkg["declared_pin"],
            "package_pin": pin,
            "delta": pkg["delta"],
            "note": pkg["note"],
            "gate_subtree": pkg["gate_subtree"],
            "toolchain_files": len(files),
            "distinct_pins": sorted(pins),
            "files": files,
        }
        item["packages"].append(rec)
    return item


def skeleton_guard(item):
    problems = []
    root_pin = item["root_pin"]
    root_ver = root_pin.split(":")[-1].lstrip("v")
    resolved = parse_lean_version(item["binaries"]["resolved_lean"])
    item["skeleton"] = {
        "root_pin_expected_version": root_ver,
        "resolved_lean_version": resolved,
        "resolved_lean_path": item["binaries"]["lean"]["path"],
        "match": resolved == root_ver,
    }
    if resolved != root_ver:
        problems.append(
            f"PATH-shadowing: resolved lean answered '{resolved}', "
            f"root pin expects '{root_ver}'")
    for pkg in item["packages"]:
        if pkg["package_pin"] != pkg["declared_pin"]:
            problems.append(
                f"{pkg['name']}: package lean-toolchain is {pkg['package_pin']!r}, "
                f"declared pin is {pkg['declared_pin']!r}")
        if not pkg["gate_subtree"]:
            continue
        bad = [f for f in pkg["files"] if f["pin"] != pkg["declared_pin"]]
        if bad:
            problems.append(
                f"{pkg['name']}: {len(bad)} subtree pins outside '{pkg['declared_pin']}' "
                f"(first: {bad[0]['path']})")
    item["skeleton"]["ok"] = not problems
    item["skeleton"]["problems"] = problems
    return problems


def _decl_names(module_path):
    names = []
    with open(module_path, "r", encoding="utf-8") as f:
        for line in f:
            m = MOD_DECL_RE.match(line)
            if m:
                names.append(m.group(1))
    return names


def _modules_of(example_modules_base):
    out = []
    for dirpath, dirnames, filenames in os.walk(example_modules_base):
        dirnames.sort()
        for fn in sorted(filenames):
            if fn.endswith(".lean"):
                out.append(os.path.join(dirpath, fn))
    return out


def _module_toposort(modules):
    order_names = {}
    imports_of = {}
    # Shared *directory* of the module set, even when it has a single element.
    common = os.path.commonpath([os.path.dirname(p) for p in modules])
    for p in modules:
        rel = os.path.relpath(p, common)
        name = rel.replace(os.sep, ".")[:-5]
        order_names[name] = p
        deps = []
        with open(p, "r", encoding="utf-8") as f:
            for line in f:
                im = IMPORT_RE.match(line)
                if im:
                    deps.append(im.group(1))
        imports_of[p] = deps
    ordered = []
    seen = set()

    def visit(p):
        if p in seen:
            return
        seen.add(p)
        for d in imports_of[p]:
            dp = order_names.get(d)
            if dp and dp not in seen:
                visit(dp)
        ordered.append(p)

    for p in modules:
        visit(p)
    return [p for p in ordered if p in order_names]


def _lean_bin():
    b = os.path.join(os.path.expanduser("~"), ".elan", "bin", "lean")
    return b if os.path.exists(b) else shutil.which("lean")


def _stage_copy(example, td):
    """Copy an example into a staging dir; return the staged modules root."""
    stage = os.path.join(td, "stage")
    shutil.copytree(example, stage,
                    ignore=shutil.ignore_patterns(".lake", "*.olean", ".git"))
    work = os.path.join(stage, "expected", "build", "modules")
    if not os.path.isdir(work):
        work = stage
    return stage, work


def _plane_run(work, modules, pin):
    """Compile modules in topo order, then probe axioms per module, under `pin`.

    Returns a list of per-module records. Axiom payloads are stored as digests
    unless FULL is requested."""
    global FULL
    env = dict(os.environ)
    env["LEAN_PATH"] = work
    lean = _lean_bin()
    records = []
    # Compile (module name == path relative to work).
    compiled = set()
    for p in modules:
        rel = os.path.relpath(p, work)
        mname = rel.replace(os.sep, ".")[:-5]
        olean = os.path.join(work, rel[:-5] + ".olean")
        os.makedirs(os.path.dirname(olean), exist_ok=True)
        code, so, se = run([lean, "-R", work, "-o", olean, p], env=env, cwd=work)
        rec = {"module": mname, "elaborate": "OK" if code == 0 else "FAIL"}
        if code != 0:
            rec["first_error"] = (se or so)[:1500]
        else:
            compiled.add(mname)
        records.append(rec)
    if compiled:
        lean = _lean_bin()
        for i, p in enumerate(modules):
            rel = os.path.relpath(p, work)
            mname = rel.replace(os.sep, ".")[:-5]
            if records[i]["elaborate"] != "OK":
                continue
            names = _decl_names(p)
            if not names:
                records[i]["axioms"] = {"payload_sha256": "empty"}
                continue
            probe = os.path.join(work, "_plane_probe", "a.lean")
            os.makedirs(os.path.dirname(probe), exist_ok=True)
            with open(probe, "w", encoding="utf-8") as f:
                f.write(f"import {mname}\n")
                for n in names:
                    f.write(f"#print axioms {mname}.{n}\n")
            code, so, se = run([lean, "-R", work, probe], env=env, cwd=work)
            payload = (so or se)
            payload = f"exit={code}\n{payload}"
            records[i]["axioms"] = {
                "decls": len(names),
                "probe_exit": code,
                "payload_sha256": hashlib.sha256(payload.encode("utf-8")).hexdigest(),
            }
            if FULL:
                records[i]["axioms"]["payload"] = payload
    return records


def crosspin(full=False):
    global FULL
    FULL = full
    root_pin = read_pin(ROOT_PIN_FILE)
    lex_pin = next(p["declared_pin"] for p in PACKAGES if p["name"] == "LexLean")
    block = {
        "engine_pin": root_pin,
        "lexlean_pin": lex_pin,
        "examples": [],
        "note": ("elaboration evidence about the LexLean 4.32.1 plane gathered "
                 "from the root plane; does not re-verify LexLean acceptance"),
    }
    examples_dir = os.path.join(ROOT, "packages", "Foundry", "packages",
                                "LexLean", "examples")
    if not os.path.isdir(examples_dir):
        block["error"] = "examples dir missing"
        return block
    for example in sorted(os.listdir(examples_dir)):
        ex = os.path.join(examples_dir, example)
        if not os.path.isdir(ex):
            continue
        record = {"example": example}
        with tempfile.TemporaryDirectory(prefix="toolchain-plane-") as td:
            stage, work = _stage_copy(ex, td)
            with open(os.path.join(stage, "lean-toolchain"), "w",
                      encoding="utf-8") as f:
                f.write(root_pin + "\n")
            modules = _module_toposort(_modules_of(work))
            if not modules:
                continue
            record["modules"] = len(modules)
            r34 = _plane_run(work, modules, root_pin)
            # Re-stage for the LexLean plane so LC elan resolves the 4.32.1 toolchain.
            with tempfile.TemporaryDirectory(prefix="toolchain-plane-lex-") as td2:
                stage2, work2 = _stage_copy(ex, td2)
                with open(os.path.join(stage2, "lean-toolchain"), "w",
                          encoding="utf-8") as f:
                    f.write(lex_pin + "\n")
                modules2 = _module_toposort(_modules_of(work2))
                r32 = _plane_run(work2, modules2, lex_pin)
        for m34, m32 in zip(r34, r32):
            a34 = m34.get("axioms", {}) or {}
            a32 = m32.get("axioms", {}) or {}
            if a34 and a32:
                if a34.get("payload_sha256") != a32.get("payload_sha256"):
                    m34["axiom_diff_vs_lexlean"] = {
                        "root_payload_sha256": a34.get("payload_sha256"),
                        "lexlean_payload_sha256": a32.get("payload_sha256"),
                    }
                else:
                    m34["axiom_diff_vs_lexlean"] = "identical"
            elif a34 or a32:
                m34["axiom_diff_vs_lexlean"] = "one-plane-unavailable"
        record["runs"] = [
            {"pin": root_pin, "modules": r34},
            {"pin": lex_pin, "modules": r32},
        ]
        block["examples"].append(record)
    return block


def doc_digest(record):
    data = dict(record)
    data.pop("digest", None)
    serialized = json.dumps(data, sort_keys=True, separators=(",", ":"),
                            ensure_ascii=True)
    return hashlib.sha256(serialized.encode("utf-8")).hexdigest()


def compute_full():
    rec = inventory()
    problems = skeleton_guard(rec)
    return rec, problems


def heavy_refresh(full):
    rec, problems = compute_full()
    rec["crosspin"] = crosspin(full=full)
    rec["digest"] = doc_digest(rec)
    return rec, problems


def check():
    if not os.path.exists(STATE_FILE):
        print(f"toolchain-plane: no committed {STATE_FILE} — run --refresh first",
              file=sys.stderr)
        return 1
    rec, problems = compute_full()
    committed = json.load(open(STATE_FILE, "r", encoding="utf-8"))
    if rec["digest"] != committed.get("digest"):
        print("toolchain-plane: CHECK FAIL — resolution drift from recorded plane")
        print("  recorded digest :", committed.get("digest"))
        print("  actual digest   :", rec["digest"])
    if problems:
        for p in problems:
            print("toolchain-plane: CHECK FAIL —", p)
        return 1
    if rec["digest"] != committed.get("digest"):
        return 1
    print("toolchain-plane: OK — resolution matches recorded plane digest "
          f"{rec['digest'][:12]}...")
    return 0


def refresh(full=False):
    os.makedirs(os.path.dirname(STATE_FILE), exist_ok=True)
    rec, problems = heavy_refresh(full)
    with open(STATE_FILE, "w", encoding="utf-8") as f:
        json.dump(rec, f, indent=2, sort_keys=True)
        f.write("\n")
    print(f"toolchain-plane: wrote {STATE_FILE} ({rec['digest'][:12]}...)")
    for p in problems:
        print("  -", p)
    return 0 if not problems else 1


def main():
    global FULL
    FULL = False
    ap = argparse.ArgumentParser(description="ADR-PML-057 toolchain plane")
    ap.add_argument("--full", action="store_true",
                    help="embed raw axiom payloads in refresh output")
    g = ap.add_mutually_exclusive_group()
    g.add_argument("--check", action="store_true", help="gate: compare digest")
    g.add_argument("--refresh", action="store_true", help="full job; write state")
    g.add_argument("--inventory", action="store_true", help="print inventory")
    args = ap.parse_args()
    if args.refresh:
        return refresh(full=args.full)
    if args.check:
        return check()
    rec, _ = compute_full()
    print(json.dumps(rec["packages"], indent=1, default=str))
    return 0


if __name__ == "__main__":
    sys.exit(main())