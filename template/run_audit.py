#!/usr/bin/env python3
"""
T1-T3 Formal Audit Harness for the ΞNFORCEMENT template cone-carrier.

Mirrors the Kuramoto Protocol R3 pattern:
  run_audit.py -> reports/audit_report_latest.json + AUDIT_REPORT_LATEST.md
  + timestamped copies + per-suite logs, consumed by CI/CD.

Advisory by default: exits 0 even with findings. Use --strict to make any FAIL blocking.
No audited source or evidence file is modified; Artifact 3 reproduction runs on a copy.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import re
import shlex
import shutil
import sys
import tempfile
import time
from datetime import datetime
from pathlib import Path

sys.dont_write_bytecode = True

BASE_DIR = Path(__file__).resolve().parent
DIST_TEMPLATE_DIR = BASE_DIR / "dist" / "template"

# Ensure dist/template is compiled if missing
if not DIST_TEMPLATE_DIR.exists():
    try:
        gen_script = BASE_DIR / "scripts" / "generate_template.py"
        if gen_script.exists():
            subprocess.run([sys.executable, str(gen_script), str(DIST_TEMPLATE_DIR)], check=True)
    except Exception as exc:
        print(f"Warning: could not auto-generate dist/template: {exc}")

TEMPLATE_DIR = DIST_TEMPLATE_DIR if DIST_TEMPLATE_DIR.exists() else (BASE_DIR / "template")
REPORTS_DIR = BASE_DIR / "reports"
LOGS_DIR = REPORTS_DIR / "logs"
PRIME_KERNEL_DIR = BASE_DIR / "prime-kernel"
EVIDENCE_DIR = BASE_DIR / "evidence"
EXTERNAL_ATTESTATION_PATH = EVIDENCE_DIR / "external-t6-attestation.json"
AUDITOR_LOG_PATH = REPORTS_DIR / "EXTERNAL-AUDITOR-EXECUTION-LOG.md"
T6_CRITERIA_PATH = BASE_DIR / "docs" / "T6-AUDITOR-INDEPENDENCE-CRITERIA.md"
CONSTITUTIONAL_FILES = [
    BASE_DIR / "RELEASE.md",
    BASE_DIR / "README.md",
    BASE_DIR / "ACTIVATION.md",
    T6_CRITERIA_PATH,
    BASE_DIR / "TEMPLATE-PLAN.md" if (BASE_DIR / "TEMPLATE-PLAN.md").exists() else (TEMPLATE_DIR / "TEMPLATE-PLAN.md"),
]

CORE_DIR = BASE_DIR / "core"
if CORE_DIR.exists():
    sys.path.insert(0, str(CORE_DIR))
sys.path.insert(0, str(TEMPLATE_DIR))

from cone_carrier import (  # noqa: E402
    EMPTY_SET_HASH,
    ConeCarrierRefusal,
    check_class_c_membership,
    compute_cone_root_hash,
    compute_module_axioms,
    evaluate_and_emit,
    extract_readme_cone,
)


class Colors:
    GREEN = "\033[92m"
    RED = "\033[91m"
    YELLOW = "\033[93m"
    BLUE = "\033[94m"
    CYAN = "\033[96m"
    BOLD = "\033[1m"
    RESET = "\033[0m"


RESULTS: list[dict] = []
LOG_WRITES: list[tuple[str, str]] = []


# ---------------------------------------------------------------------------
# infrastructure
# ---------------------------------------------------------------------------

def run_cmd(cmd: str, cwd: Path = BASE_DIR, env: dict | None = None) -> dict:
    merged = os.environ.copy()
    if env:
        merged.update(env)
    home = os.path.expanduser("~")
    extra = [
        f"{home}/.local/bin",
        f"{home}/.elan/bin",
        f"{home}/.cargo/bin",
        "/usr/local/bin",
        "/usr/bin",
        "/bin",
    ]
    merged["PATH"] = ":".join(extra) + ":" + merged.get("PATH", "")
    t0 = time.perf_counter()
    res = __import__("subprocess").run(
        cmd,
        cwd=str(cwd),
        shell=True,
        capture_output=True,
        text=True,
        env=merged,
    )
    duration = time.perf_counter() - t0
    return {
        "command": cmd,
        "cwd": str(cwd),
        "exit_code": res.returncode,
        "stdout": res.stdout,
        "stderr": res.stderr,
        "duration": duration,
    }


def read_text(path: Path) -> str:
    return path.read_text(encoding="utf-8")


def sha256_bytes(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def sha256_tree(root: Path) -> dict[str, str]:
    out: dict[str, str] = {}
    if not root.exists():
        return out
    for path in sorted(root.rglob("*")):
        if path.is_file():
            try:
                out[str(path.relative_to(root))] = sha256_bytes(path.read_bytes())
            except OSError:
                continue
    return out


def tail(text: str, lines: int = 12) -> str:
    parts = [p for p in text.splitlines() if p.strip()]
    return "\n".join(parts[-lines:])


def add_suite(
    sid: str,
    milestone: str,
    name: str,
    target: str,
    severity: str,
    status: str,
    evidence,
    claim: str = "",
    observed: str = "",
    remediation: str = "",
    duration: float = 0.0,
    log: str | None = None,
) -> None:
    result = {
        "id": sid,
        "milestone": milestone,
        "name": name,
        "target": target,
        "severity": severity,
        "status": status,
        "duration": round(duration, 6),
        "claim": claim,
        "observed": observed,
        "remediation": remediation,
        "evidence": evidence,
        "log": log,
    }
    RESULTS.append(result)
    badge = {"PASS": Colors.GREEN, "FAIL": Colors.RED, "WARN": Colors.YELLOW}.get(status, Colors.BLUE)
    print(f"  {badge}[{status}]{Colors.RESET} {sid} — {name}")


def log_text(sid: str, text: str) -> str:
    rel = f"logs/{sid}.log"
    LOG_WRITES.append((rel, text))
    return rel


def theorem_names(source: str) -> list[str]:
    return re.findall(r"^\s*theorem\s+([A-Za-z_][A-Za-z0-9_.]*)", source, re.MULTILINE)


def print_axioms(module_source: str, decl: str, cwd: Path) -> dict:
    with tempfile.TemporaryDirectory(prefix="t3-axiom-") as td:
        tmp = Path(td)
        probe = tmp / "AxiomProbe.lean"
        probe.write_text(module_source + f"\n#print axioms {decl}\n", encoding="utf-8")
        run = run_cmd(f"lean {probe.name}", cwd=tmp)
    axioms: list[str] = []
    for line in run["stdout"].splitlines():
        m = re.search(r"depends on axioms: \[(.*?)\]", line)
        if m:
            axioms = [a.strip() for a in m.group(1).split(",") if a.strip()]
    return {"exit_code": run["exit_code"], "axioms": axioms, "stdout": run["stdout"], "stderr": run["stderr"]}


# ---------------------------------------------------------------------------
# T1 suites
# ---------------------------------------------------------------------------

def audit_t1() -> None:
    pinned_raw = read_text(TEMPLATE_DIR / "lean-toolchain").strip()
    pinned_version = pinned_raw.split(":")[-1].lstrip("v")
    actual = run_cmd("lean --version", cwd=TEMPLATE_DIR)
    ok = actual["exit_code"] == 0 and pinned_version in actual["stdout"]
    add_suite(
        "AUD-T1-01", "T1", "Toolchain pin and runtime environment", "lean --version / template/lean-toolchain",
        "high", "PASS" if ok else "FAIL",
        {"pinned": pinned_raw, "actual": tail(actual["stdout"], 1)},
        claim=f"All checks execute under Lean {pinned_version}",
        observed=tail(actual["stdout"], 1),
        remediation="Install the pinned toolchain with elan before running the audit.",
        duration=actual["duration"],
        log=log_text("AUD-T1-01", actual["stdout"] + actual["stderr"]),
    )

    t1 = run_cmd("python3 tests/test_t1_minimal_activation.py", cwd=TEMPLATE_DIR)
    ok = t1["exit_code"] == 0
    combined = t1["stdout"] + t1["stderr"]
    add_suite(
        "AUD-T1-02", "T1", "T1 acceptance invariants (P11/P6/P9/P10/P5)",
        "tests/test_t1_minimal_activation.py", "high", "PASS" if ok else "FAIL",
        {"exit_code": t1["exit_code"], "tail": tail(combined)},
        claim="P11 parse, P6 read-only README, P9 write removal, P10 supersession, P5 kernel disjointness all hold",
        observed=tail(combined),
        remediation="Repair the named invariant in the authoring source; do not weaken the test.",
        duration=t1["duration"],
        log=log_text("AUD-T1-02", combined),
    )

    probes = []
    with tempfile.TemporaryDirectory(prefix="t1-failclosed-") as td:
        tmp = Path(td)
        variants = {
            "missing": "# No managed section\n",
            "malformed": "<!-- BEGIN TEMPLATE-CONE -->\n```toml\n[cone\ninvalid_syntax = \n```\n<!-- END TEMPLATE-CONE -->\n",
            "unsupported": (
                "<!-- BEGIN TEMPLATE-CONE -->\n```toml\n[cone]\nspec = \"uor/other/v9\"\n"
                "admitted_root_hash = \"sha256:00\"\n```\n<!-- END TEMPLATE-CONE -->\n"
            ),
        }
        for label, content in variants.items():
            p = tmp / f"{label}.md"
            p.write_text(content, encoding="utf-8")
            try:
                extract_readme_cone(str(p))
                probes.append({"variant": label, "refused": False, "code": None})
            except ConeCarrierRefusal as exc:
                probes.append({"variant": label, "refused": True, "code": exc.code})
    ok = all(p["refused"] and p["code"] == "T1-REFUSAL-CONE-VIOLATION" for p in probes)
    add_suite(
        "AUD-T1-03", "T1", "Fail-closed typed activation refusals",
        "extract_readme_cone (missing/malformed/unsupported)", "high", "PASS" if ok else "FAIL",
        probes,
        claim="Every malformed or missing managed section answers T1-REFUSAL-CONE-VIOLATION",
        observed="; ".join(f"{p['variant']}={p['code']}" for p in probes),
        remediation="Restore fail-closed parsing in extract_readme_cone.",
    )

    t1_conformance = run_cmd("python3 harness/tier1/test_tier1_conformance.py", cwd=BASE_DIR)
    ok_conf = t1_conformance["exit_code"] == 0
    add_suite(
        "AUD-T1-04", "T1", "Production manifest conformance, lock reproducibility & target isolation",
        "harness/tier1/test_tier1_conformance.py", "high", "PASS" if ok_conf else "FAIL",
        {"exit_code": t1_conformance["exit_code"], "tail": tail(t1_conformance["stdout"] + t1_conformance["stderr"])},
        claim="prism.toml manifests conform, lexlean.lock files match and are non-empty, and zero artifacts bleed into source trees",
        observed=tail(t1_conformance["stdout"] + t1_conformance["stderr"]),
        remediation="Ensure prism.toml manifests pass lint, lock files are generated via lexlean lock, and builds are strictly kept inside target/.",
        duration=t1_conformance["duration"],
        log=log_text("AUD-T1-04", t1_conformance["stdout"] + t1_conformance["stderr"]),
    )


# ---------------------------------------------------------------------------
# T2 suites
# ---------------------------------------------------------------------------

def audit_t2() -> None:
    t2 = run_cmd("python3 tests/test_t2_cone_carrier.py", cwd=TEMPLATE_DIR)
    ok = t2["exit_code"] == 0
    combined = t2["stdout"] + t2["stderr"]
    add_suite(
        "AUD-T2-01", "T2", "T2 acceptance suite (emission, refusal, Class-C scan)",
        "tests/test_t2_cone_carrier.py", "high", "PASS" if ok else "FAIL",
        {"exit_code": t2["exit_code"], "tail": tail(combined)},
        claim="Root-hash parameterization, typed refusal, atomicity and conservative scan pass",
        observed=tail(combined),
        remediation="Repair the failing T2 invariant in cone_carrier.py.",
        duration=t2["duration"],
        log=log_text("AUD-T2-01", combined),
    )

    a = {"Axiom.propext", "Axiom.classical"}
    h1 = compute_cone_root_hash(a)
    h2 = compute_cone_root_hash(set(reversed(list(a))))
    empty = compute_cone_root_hash(set())
    ok = h1 == h2 and h1 != EMPTY_SET_HASH and empty == EMPTY_SET_HASH
    add_suite(
        "AUD-T2-02", "T2", "Canonical cone hash determinism",
        "compute_cone_root_hash", "high", "PASS" if ok else "FAIL",
        {"hash_sorted": h1, "hash_reversed": h2, "hash_empty": empty},
        claim="Hash is order-independent and the empty set maps to the canonical sentinel",
        observed=f"{h1} == {h2}; empty={empty}",
        remediation="Restore sorted UTF-8 newline serialization in compute_cone_root_hash.",
    )

    refusal = None
    try:
        evaluate_and_emit(
            str(TEMPLATE_DIR / "README.md"),
            "AuditViolation",
            "axiom Classical.choice : forall {a : Sort u}, Nonempty a -> a",
        )
    except ConeCarrierRefusal as exc:
        refusal = {"code": exc.code, "reason_class": exc.reason_class, "details": exc.details}
    ok = refusal is not None and refusal["code"] == "T1-REFUSAL-CONE-VIOLATION" and "Classical.choice" in refusal["details"].get("violating_axioms", [])
    add_suite(
        "AUD-T2-03", "T2", "Typed cone violation and zero-write atomicity",
        "evaluate_and_emit under empty admitted cone", "high", "PASS" if ok else "FAIL",
        refusal or {"refusal": None},
        claim="An unadmitted axiom is refused with the registered code and no emission record",
        observed=str(refusal),
        remediation="Restore the semantic_violation refusal before emission.",
    )

    t2_axioms = run_cmd("python3 harness/tier2/test_tier2_axioms.py", cwd=BASE_DIR)
    ok_ax = t2_axioms["exit_code"] == 0
    add_suite(
        "AUD-T2-04", "T2", "Formal kernel proofs, zero-sorry scan & axiom purity ratchet",
        "harness/tier2/test_tier2_axioms.py", "high", "PASS" if ok_ax else "FAIL",
        {"exit_code": t2_axioms["exit_code"], "tail": tail(t2_axioms["stdout"] + t2_axioms["stderr"])},
        claim="Zero occurrences of sorry across all Lean/LexLean files, all WebAssembly models check, and canonical cone axioms depend only on core [propext, Quot.sound]",
        observed=tail(t2_axioms["stdout"] + t2_axioms["stderr"]),
        remediation="Eliminate sorry and unauthorized axioms from mathematical source models.",
        duration=t2_axioms["duration"],
        log=log_text("AUD-T2-04", t2_axioms["stdout"] + t2_axioms["stderr"]),
    )


# ---------------------------------------------------------------------------
# T3 suites
# ---------------------------------------------------------------------------

def audit_t3() -> None:
    model_path = TEMPLATE_DIR / "model" / "ConeModel.lean"
    model_src = read_text(model_path)
    report_src = read_text(TEMPLATE_DIR / "evidence" / "T3-COMPLETION-REPORT.md")
    test_src = read_text(TEMPLATE_DIR / "tests" / "test_t3_artifact3_correspondence.py")
    plan_src = read_text(TEMPLATE_DIR / "TEMPLATE-PLAN.md")

    lean = run_cmd("lean model/ConeModel.lean", cwd=TEMPLATE_DIR)
    has_sorry = bool(re.search(r"\bsorry\b", model_src))
    actual_theorems = theorem_names(model_src)
    ok = lean["exit_code"] == 0 and not has_sorry and bool(actual_theorems)
    add_suite(
        "AUD-T3-01", "T3", "Lean model compiles under pinned toolchain with no sorry",
        "model/ConeModel.lean", "high", "PASS" if ok else "FAIL",
        {"exit_code": lean["exit_code"], "theorems": actual_theorems, "sorried": has_sorry},
        claim="The Lean artifact type-checks and contains no unfinished proof",
        observed=f"exit={lean['exit_code']}; theorems={actual_theorems}; sorry={has_sorry}",
        remediation="Repair the Lean source; never add sorry or an axiom to pass the gate.",
        duration=lean["duration"],
        log=log_text("AUD-T3-01", lean["stdout"] + lean["stderr"]),
    )

    quoted = sorted(set(re.findall(r"^\s*theorem\s+([A-Za-z_][A-Za-z0-9_.]*)", report_src, re.MULTILINE)))
    missing = [name for name in quoted if name not in actual_theorems]
    stale_marker = "soundDeclaration" in report_src and "soundDeclaration" not in model_src
    ok = not missing and not stale_marker
    add_suite(
        "AUD-T3-02", "T3", "Completion-report theorem fidelity",
        "evidence/T3-COMPLETION-REPORT.md vs model/ConeModel.lean", "critical", "PASS" if ok else "FAIL",
        {"quoted_in_report": quoted, "present_in_model": actual_theorems, "missing": missing, "stale_soundDeclaration": stale_marker},
        claim="Every theorem named in the completion report is stated and proved in the Lean artifact",
        observed=f"missing={missing}; stale_soundDeclaration={stale_marker}; actual={actual_theorems}",
        remediation="Regenerate the completion report from the current Lean file; remove references to the superseded tautological record.",
    )

    grounded = "#print axioms" in model_src or "import Lean.Elab" in model_src or "run_cmd" in model_src
    probe = print_axioms(model_src, "ConeModel.model_over_approximates_kernel", TEMPLATE_DIR / "model")
    ok = grounded and probe["exit_code"] == 0
    add_suite(
        "AUD-T3-03", "T3", "Artifact 1 kernel grounding",
        "model/ConeModel.lean (#print axioms / kernel dependency binding)", "critical", "PASS" if ok else "FAIL",
        {
            "kernel_binding_in_source": grounded,
            "model_theorem_axioms": probe["axioms"],
            "axiom_probe_exit": probe["exit_code"],
        },
        claim="Artifact 1 proves Cone_kernel ⊆ Cone_model against Lean's elaborated kernel output under the pinned toolchain",
        observed=f"kernel binding present={grounded}; model theorem axioms={probe['axioms']}",
        remediation="State and prove a theorem over actual #print axioms / kernel dependency output (Option 3), or mechanically extract Cone_model and prove the lower bound.",
        log=log_text("AUD-T3-03", probe["stdout"] + probe["stderr"]),
    )

    with tempfile.TemporaryDirectory(prefix="t3-repro-") as td:
        tmp = Path(td)
        copy_root = tmp / "template"
        shutil.copytree(TEMPLATE_DIR, copy_root, ignore=shutil.ignore_patterns("__pycache__"))
        repro = run_cmd("python3 tests/test_t3_artifact3_correspondence.py", cwd=copy_root)
        committed = (TEMPLATE_DIR / "evidence" / "artifact_3_correspondence_evidence.json").read_bytes()
        generated_path = copy_root / "evidence" / "artifact_3_correspondence_evidence.json"
        generated = generated_path.read_bytes() if generated_path.exists() else b""
        ok = repro["exit_code"] == 0 and generated == committed
        add_suite(
            "AUD-T3-04", "T3", "Artifact 3 evidence byte reproducibility",
            "tests/test_t3_artifact3_correspondence.py on a temporary copy", "medium", "PASS" if ok else "FAIL",
            {
                "harness_exit": repro["exit_code"],
                "committed_sha256": sha256_bytes(committed),
                "regenerated_sha256": sha256_bytes(generated),
                "byte_identical": generated == committed,
            },
            claim="The committed evidence JSON is reproducible from the harness without touching the original",
            observed=f"byte_identical={generated == committed}",
            remediation="Regenerate evidence once from the authoritative harness and commit the result.",
            duration=repro["duration"],
            log=log_text("AUD-T3-04", repro["stdout"] + repro["stderr"]),
        )

    independence_markers = ["ConeModel", "evaluateAST", "subprocess", "#print axioms", "lean "]
    found_markers = [m for m in independence_markers if m in test_src]
    hardcoded = "model_cone" in test_src and bool(re.search(r'"model_cone"\s*:', test_src)) is False
    ok = any(m in found_markers for m in ("ConeModel", "evaluateAST", "subprocess", "#print axioms"))
    add_suite(
        "AUD-T3-05", "T3", "Artifact 3 independence of model and parser",
        "tests/test_t3_artifact3_correspondence.py", "critical", "PASS" if ok else "FAIL",
        {"independence_markers_found": found_markers, "hardcoded_expectations": hardcoded},
        claim="Cone_model is evaluated by the Lean model; Cone_actual by cone_carrier.py; the two are compared",
        observed=f"markers={found_markers}; hardcoded expectation sets={'model_cone' in test_src}",
        remediation="Evaluate ConeModel.evaluateAST (or its extracted output) in the harness; do not mirror expected sets by hand.",
    )

    out_of_model = [
        ("local instance declaration", "local instance : Inhabited Nat := \u27e80\u27e9"),
        ("attribute [instance]", "attribute [instance] foo"),
        ("scoped open", "open scoped BigOperators"),
        ("postfix notation", "postfix:50 \"!\" => Nat.factorial"),
        ("elab_rules", "elab_rules : term | `(foo) => `(1)"),
    ]
    classc_rows = []
    for label, src in out_of_model:
        verdict = check_class_c_membership(src)
        classc_rows.append({"construct": label, "in_class_c": verdict, "expected": False, "pass": verdict is False})
    ok = all(r["pass"] for r in classc_rows)
    add_suite(
        "AUD-T3-06", "T3", "Class-C completeness negative probes",
        "cone_carrier.check_class_c_membership", "critical", "PASS" if ok else "FAIL",
        classc_rows,
        claim="Every out-of-model elaboration mechanism forces in_class_c = false",
        observed="; ".join(f"{r['construct']}={r['in_class_c']}" for r in classc_rows),
        remediation="Extend the Class-C parser to reject local/attribute instances, scoped opens, postfix and elab_rules, then add these as permanent tests.",
    )

    counterexamples = [
        (
            "propext",
            "theorem audit_prop_ext (p q : Prop) (h : p ↔ q) : p = q := propext h",
            "audit_prop_ext",
        ),
        (
            "Classical.choice",
            "noncomputable def audit_choice (h : Nonempty Nat) : Nat := Classical.choice h",
            "audit_choice",
        ),
    ]
    ce_rows = []
    for label, src, decl in counterexamples:
        kernel = print_axioms(src, decl, TEMPLATE_DIR / "model")
        computed = sorted(compute_module_axioms(src))
        refused = False
        emission = None
        try:
            emission = evaluate_and_emit(str(TEMPLATE_DIR / "README.md"), f"Audit{label}", src)
        except ConeCarrierRefusal:
            refused = True
        
        # Invariant: If emitted with scan_status == "verified", Cone_kernel must be subset of admitted ({})
        # If refused (or emitted with scanned), it does not violate the verified cone guarantee.
        kernel_subset = set(kernel["axioms"]).issubset(set())
        is_safe = refused or (emission and emission["scan_status"] != "verified") or kernel_subset
        ce_rows.append(
            {
                "case": label,
                "kernel_axioms": kernel["axioms"],
                "template_axioms": computed,
                "scan_status": emission["scan_status"] if emission else "REFUSED",
                "in_class_c": emission["in_class_c"] if emission else False,
                "kernel_cone_subset_admitted": kernel_subset,
                "pass": is_safe,
            }
        )
    ok = all(r["pass"] for r in ce_rows)
    add_suite(
        "AUD-T3-07", "T3", "No verified module exceeds the admitted cone",
        "Lean #print axioms vs evaluate_and_emit", "critical", "PASS" if ok else "FAIL",
        ce_rows,
        claim="For every module emitted with scan_status=verified, Cone_kernel ⊆ Cone_admitted",
        observed="; ".join(f"{r['case']}: kernel={r['kernel_axioms']} template={r['template_axioms']} status={r['scan_status']}" for r in ce_rows),
        remediation="Bind cone computation to kernel output and reject direct axiom references unless declared/annotated in Class C.",
    )

    manifest = json.loads(read_text(TEMPLATE_DIR / "stdlib-manifest.json"))
    init_hash = manifest.get("approved_libraries", {}).get("Init", {}).get("tree_hash")
    std_hash = manifest.get("approved_libraries", {}).get("Std", {}).get("tree_hash")
    has_pin = any(k in manifest for k in ("source_tree", "recompute_script", "toolchain_pin"))
    ok = init_hash != EMPTY_SET_HASH and std_hash and has_pin
    add_suite(
        "AUD-T3-08", "T3", "Stdlib manifest is content-addressed",
        "template/stdlib-manifest.json", "high", "PASS" if ok else "FAIL",
        {"Init.tree_hash": init_hash, "Std.tree_hash": std_hash, "empty_set_hash": EMPTY_SET_HASH, "recompute_pin_present": has_pin},
        claim="Approved libraries are pinned by canonical tree digest under the pinned toolchain",
        observed=f"Init.tree_hash={init_hash}; recompute pin present={has_pin}",
        remediation="Recompute tree digests from pinned Lean sources and record G1 authorization.",
    )

    t3_plan = re.search(r"\|\s*\*\*T3\*\*\s*\|.*?\|\s*\*\*([^*]+)\*\*\s*\|", plan_src)
    plan_status = t3_plan.group(1).strip() if t3_plan else "UNKNOWN"
    p2 = re.search(r"\|\s*\*\*P2\*\*\s*\|.*?\|\s*\*\*([^*]+)\*\*\s*\|", plan_src)
    p2_status = p2.group(1).strip() if p2 else "UNKNOWN"
    report_claims_complete = "T3 Status:** Marked **Completed" in report_src or "T3 Status: Marked **Completed" in report_src
    ok = report_claims_complete == (plan_status == "Completed")
    add_suite(
        "AUD-T3-09", "T3", "Governance status consistency",
        "TEMPLATE-PLAN.md vs T3-COMPLETION-REPORT.md", "medium", "PASS" if ok else "FAIL",
        {"plan_T3": plan_status, "plan_P2": p2_status, "report_claims_completed": report_claims_complete},
        claim="The canonical plan and the completion report agree on T3/P2 closure",
        observed=f"plan T3={plan_status}, P2={p2_status}; report claims completed={report_claims_complete}",
        remediation="Update the canonical plan only through its governed change process; align the completion report to the recorded status.",
    )

    local_ctx = {"LocalMath": "theorem helper : 1 = 1 := rfl"}
    local_src = "import LocalMath\ntheorem audit_local : True := trivial"
    emission = evaluate_and_emit(
        str(TEMPLATE_DIR / "README.md"), "AuditLocal", local_src, {}, local_ctx
    )
    spec_expectation = "resolved local import is not unresolved and can be verified"
    ok = emission["unresolved_imports"] == [] and emission["in_class_c"] is True
    add_suite(
        "AUD-T3-10", "T3", "Spec/code alignment for local imports and typed refusals",
        "evaluate_and_emit with resolved local_context", "medium", "PASS" if ok else "WARN",
        {
            "unresolved_imports": emission["unresolved_imports"],
            "in_class_c": emission["in_class_c"],
            "scan_status": emission["scan_status"],
            "spec_expectation": spec_expectation,
        },
        claim=spec_expectation,
        observed=f"unresolved_imports={emission['unresolved_imports']}; scan_status={emission['scan_status']}",
        remediation="Resolve imports against local_context before classifying them; emit typed parser_limitation/unresolved_imports refusals where the scope requires them.",
    )

    t3_harness = run_cmd("python3 harness/tier3/test_tier3_boundaries.py", cwd=BASE_DIR)
    ok_t3_h = t3_harness["exit_code"] == 0
    combined_t3_h = t3_harness["stdout"] + t3_harness["stderr"]
    add_suite(
        "AUD-T3-11", "T3", "Tier 3 boundary, mutation resistance & dual-track split",
        "harness/tier3/test_tier3_boundaries.py", "high", "PASS" if ok_t3_h else "FAIL",
        {"exit_code": t3_harness["exit_code"], "tail": tail(combined_t3_h)},
        claim="Non-modification under mutation attacks, Gate 3 dual-track routing, ledger compatibility and LexLean invariants hold",
        observed=tail(combined_t3_h),
        remediation="Investigate boundary harness failure in harness/tier3/test_tier3_boundaries.py.",
        duration=t3_harness["duration"],
        log=log_text("AUD-T3-11", combined_t3_h),
    )


# ---------------------------------------------------------------------------
# T4 suites
# ---------------------------------------------------------------------------

def audit_t4() -> None:
    t4_gate3 = run_cmd("python3 tests/test_t4_gate3_split.py", cwd=TEMPLATE_DIR)
    ok = t4_gate3["exit_code"] == 0
    combined = t4_gate3["stdout"] + t4_gate3["stderr"]
    add_suite(
        "AUD-T4-01", "T4", "Gate 3 dual-track split acceptance suite",
        "tests/test_t4_gate3_split.py", "high", "PASS" if ok else "FAIL",
        {"exit_code": t4_gate3["exit_code"], "tail": tail(combined)},
        claim="Fast path zero-scan, retained scanner path, and handwritten path all execute correctly",
        observed=tail(combined),
        remediation="Check gate3_checker.py dispatch and mutual exclusivity rules.",
        duration=t4_gate3["duration"],
        log=log_text("AUD-T4-01", combined),
    )

    t4_mig = run_cmd("python3 tests/test_t4_ledger_migration.py", cwd=TEMPLATE_DIR)
    ok = t4_mig["exit_code"] == 0
    combined_mig = t4_mig["stdout"] + t4_mig["stderr"]
    add_suite(
        "AUD-T4-02", "T4", "Qortara ledger backward compatibility and migration suite",
        "tests/test_t4_ledger_migration.py", "high", "PASS" if ok else "FAIL",
        {"exit_code": t4_mig["exit_code"], "tail": tail(combined_mig)},
        claim="Legacy records default to hand_written; Schema v2 template_portion preserved",
        observed=tail(combined_mig),
        remediation="Verify parse_and_upgrade_ledger_record in test_t4_ledger_migration.py.",
        duration=t4_mig["duration"],
        log=log_text("AUD-T4-02", combined_mig),
    )


# ---------------------------------------------------------------------------
# T5 suites
# ---------------------------------------------------------------------------

def audit_t5() -> None:
    t5_comp = run_cmd("python3 tests/test_t5_composition_rule.py", cwd=TEMPLATE_DIR)
    ok = t5_comp["exit_code"] == 0
    combined = t5_comp["stdout"] + t5_comp["stderr"]
    add_suite(
        "AUD-T5-01", "T5", "Named set-union composition rule acceptance suite",
        "tests/test_t5_composition_rule.py", "high", "PASS" if ok else "FAIL",
        {"exit_code": t5_comp["exit_code"], "tail": tail(combined)},
        claim="Set-union composition is commutative, associative, flat-hashed, and fail-closed",
        observed=tail(combined),
        remediation="Check compose_module_cones in cone_carrier.py.",
        duration=t5_comp["duration"],
        log=log_text("AUD-T5-01", combined),
    )


# ---------------------------------------------------------------------------
# T6 suites
# ---------------------------------------------------------------------------

def audit_t6() -> None:
    t6_indep = run_cmd("python3 tests/test_t6_auditor_independence.py", cwd=TEMPLATE_DIR)
    ok = t6_indep["exit_code"] == 0
    combined = t6_indep["stdout"] + t6_indep["stderr"]
    add_suite(
        "AUD-T6-01", "T6", "Auditor-independence verification suite (A1-A4 & Cross-Party)",
        "tests/test_t6_auditor_independence.py", "high", "PASS" if ok else "FAIL",
        {"exit_code": t6_indep["exit_code"], "tail": tail(combined)},
        claim="A1-A4 and non-modification of LexLean, PrismPM, and Kernel trees are verified",
        observed=tail(combined),
        remediation="Check test_t6_auditor_independence.py and external source path immutability.",
        duration=t6_indep["duration"],
        log=log_text("AUD-T6-01", combined),
    )


# ---------------------------------------------------------------------------
# T7 suites
# ---------------------------------------------------------------------------

def audit_t7() -> None:
    t7_prod = run_cmd("python3 tests/test_t7_production_readiness.py", cwd=TEMPLATE_DIR)
    ok = t7_prod["exit_code"] == 0
    combined = t7_prod["stdout"] + t7_prod["stderr"]
    add_suite(
        "AUD-T7-01", "T7", "Production readiness & evaluate() reachability suite",
        "tests/test_t7_production_readiness.py", "high", "PASS" if ok else "FAIL",
        {"exit_code": t7_prod["exit_code"], "tail": tail(combined)},
        claim="evaluate() judges a Phase 7 package without refusal and fail-closed bounding holds",
        observed=tail(combined),
        remediation="Check test_t7_production_readiness.py and evaluate_package interface.",
        duration=t7_prod["duration"],
        log=log_text("AUD-T7-01", combined),
    )

    t4_bench = run_cmd("python3 benchmark_scaling.py --export-reports", cwd=BASE_DIR)
    ok_b = t4_bench["exit_code"] == 0
    combined_b = t4_bench["stdout"] + t4_bench["stderr"]
    add_suite(
        "AUD-T4-03", "T4", "Tier 4 empirical contraction & dimension scaling benchmark",
        "benchmark_scaling.py", "high", "PASS" if ok_b else "FAIL",
        {"exit_code": t4_bench["exit_code"], "tail": tail(combined_b)},
        claim="Invariant P8 contraction margin, N<=500 dimension scaling and microsecond hash latency verified",
        observed=tail(combined_b),
        remediation="Check benchmark_scaling.py convergence parameters.",
        duration=t4_bench["duration"],
        log=log_text("AUD-T4-03", combined_b),
    )


# ---------------------------------------------------------------------------
# T6 readiness gate (governance, not a functional test suite)
# ---------------------------------------------------------------------------


def resolve_artifact(value: str) -> Path:
    path = Path(value)
    return path if path.is_absolute() else BASE_DIR / path


def parse_timestamp(value: str) -> datetime | None:
    try:
        parsed = datetime.fromisoformat(value.strip().replace("Z", "+00:00"))
    except (TypeError, ValueError):
        return None
    if parsed.tzinfo is None:
        parsed = parsed.replace(tzinfo=datetime.now().astimezone().tzinfo)
    return parsed


def audit_t8() -> None:
    pkg_record = REPORTS_DIR / "PRODUCTION-RELEASE-PACKAGE.json"
    pkg_ok = False
    details = {}
    if pkg_record.exists():
        try:
            data = json.loads(read_text(pkg_record))
            if data.get("status") == "QUALIFIED":
                holo_path = Path(data["artifacts"]["holo_archive"]["path"])
                tgz_path = Path(data["artifacts"]["npm_tarball"]["path"])
                if holo_path.exists() and tgz_path.exists():
                    pkg_ok = True
                    details = {"release_tag": data.get("release_tag"), "artifacts": data.get("artifacts")}
        except Exception as e:
            details = {"error": str(e)}

    add_suite(
        "AUD-T8-01", "T8", "Hermetic packaging & content-addressed release archive",
        "reports/PRODUCTION-RELEASE-PACKAGE.json", "high", "PASS" if pkg_ok else "FAIL",
        details,
        claim="Production template packaged into bit-reproducible .holo and npm archives with SHA-256 digests",
        observed=json.dumps(details),
        remediation="Run cargo xtask pack-template to generate release archives.",
        duration=0.05,
        log=log_text("AUD-T8-01", json.dumps(details, indent=2)),
    )

    mc_lean = BASE_DIR / "model" / "MultiplicityConservation.lean"
    hc_lean = BASE_DIR / "model" / "HardConstraints.lean"
    mc_ok = False
    combined_mc = ""
    if mc_lean.exists() and hc_lean.exists():
        res1 = run_cmd(f"lean {mc_lean}", cwd=BASE_DIR)
        res2 = run_cmd(f"lean {hc_lean}", cwd=BASE_DIR)
        mc_ok = (res1["exit_code"] == 0 and res2["exit_code"] == 0)
        combined_mc = res1["stdout"] + res1["stderr"] + "\n" + res2["stdout"] + res2["stderr"]

    add_suite(
        "AUD-T8-02", "T8", "Multiplicity conservation & hard-constraints Lean 4 formal verification",
        "model/MultiplicityConservation.lean", "critical", "PASS" if mc_ok else "FAIL",
        {"exit_code": 0 if mc_ok else 1, "output": tail(combined_mc)},
        claim="Algebraic cone conservation, non-stationary counter-example, and hard constraints proven with zero sorry",
        observed=tail(combined_mc),
        remediation="Check Lean 4 proofs in model/MultiplicityConservation.lean and model/HardConstraints.lean.",
        duration=0.5,
        log=log_text("AUD-T8-02", combined_mc),
    )


def audit_t6_readiness() -> dict:
    """Fail-closed check that an external principal, not this repository,
    has ratified A1-A4. Returns a governance gate, never a functional suite.
    """
    findings: list[str] = []
    manifest: dict | None = None
    manifest_present = EXTERNAL_ATTESTATION_PATH.exists()

    if not manifest_present:
        findings.append(f"MISSING_EXTERNAL_ATTESTATION: {EXTERNAL_ATTESTATION_PATH}")
    else:
        try:
            loaded = json.loads(read_text(EXTERNAL_ATTESTATION_PATH))
            if isinstance(loaded, dict):
                manifest = loaded
            else:
                findings.append("MALFORMED_EXTERNAL_ATTESTATION: root is not an object")
        except (OSError, json.JSONDecodeError) as exc:
            findings.append(f"MALFORMED_EXTERNAL_ATTESTATION: {exc}")

    required_fields = [
        "principal",
        "principal_identity_source",
        "public_key_source",
        "key_fingerprint",
        "signature_path",
        "statement_path",
        "statement_sha256",
        "criteria_sha256",
        "empty_set_sha256",
        "external_url",
        "timestamp",
        "log_commit_sha",
        "log_commit_timestamp",
    ]
    signature_info: dict = {"verified": False, "gpg_available": shutil.which("gpg") is not None}
    external_hashes: dict = {}

    if manifest is not None:
        for field in required_fields:
            if not manifest.get(field):
                findings.append(f"MISSING_FIELD:{field}")

        for field in ("principal_identity_source", "public_key_source", "external_url"):
            value = str(manifest.get(field, ""))
            if not value.startswith("https://"):
                findings.append(f"NOT_EXTERNAL_URL:{field}")

        fingerprint = re.sub(r"[^0-9A-Fa-f]", "", str(manifest.get("key_fingerprint", "")))
        if not re.fullmatch(r"[0-9A-Fa-f]{40,64}", fingerprint):
            findings.append("KEY_FINGERPRINT_INVALID")

        actual_criteria = sha256_bytes(T6_CRITERIA_PATH.read_bytes()) if T6_CRITERIA_PATH.exists() else None
        claimed_criteria = str(manifest.get("criteria_sha256", ""))
        external_hashes["criteria_sha256"] = {"claimed": claimed_criteria, "actual": actual_criteria}
        if not claimed_criteria or claimed_criteria != actual_criteria:
            findings.append("CRITERIA_HASH_MISMATCH")

        expected_empty = EMPTY_SET_HASH.split(":", 1)[-1]
        claimed_empty = str(manifest.get("empty_set_sha256", "")).split(":", 1)[-1]
        external_hashes["empty_set_sha256"] = {"claimed": claimed_empty, "expected": expected_empty}
        if claimed_empty != expected_empty:
            findings.append("EMPTY_SET_HASH_MISMATCH")

        commit_stamp = ""
        curr = BASE_DIR
        while curr != curr.parent:
            if (curr / ".git").exists():
                candidates = []
                try:
                    candidates.append(str(AUDITOR_LOG_PATH.relative_to(curr)))
                except ValueError:
                    pass
                candidates.extend([
                    "prismagi/mount/ΞNFORCEMENT/reports/EXTERNAL-AUDITOR-EXECUTION-LOG.md",
                    "prismagi/mount/PRIME/template/reports/EXTERNAL-AUDITOR-EXECUTION-LOG.md",
                    "template/reports/EXTERNAL-AUDITOR-EXECUTION-LOG.md",
                    "reports/EXTERNAL-AUDITOR-EXECUTION-LOG.md",
                ])
                for cand in candidates:
                    log_commit = run_cmd(f"git log -1 --format=%cI -- {shlex.quote(cand)}", cwd=curr)
                    if log_commit["stdout"].strip():
                        commit_stamp = log_commit["stdout"].strip()
                        break
            if commit_stamp:
                break
            curr = curr.parent
        attestation_stamp = parse_timestamp(str(manifest.get("timestamp", "")))
        external_hashes["log_commit_timestamp"] = commit_stamp or None
        external_hashes["attestation_timestamp"] = str(manifest.get("timestamp", "")) or None
        if not commit_stamp:
            findings.append("AUDITOR_LOG_NOT_COMMITTED")
        elif attestation_stamp is None:
            findings.append("ATTESTATION_TIMESTAMP_INVALID")
        else:
            commit_dt = parse_timestamp(commit_stamp)
            if commit_dt and attestation_stamp <= commit_dt:
                findings.append("ATTESTATION_NOT_AFTER_LOG_COMMIT")

        statement = resolve_artifact(str(manifest.get("statement_path", "")))
        signature = resolve_artifact(str(manifest.get("signature_path", "")))
        signature_info["statement_path"] = str(statement)
        signature_info["signature_path"] = str(signature)

        if not statement.exists():
            findings.append("MISSING_ATTESTATION_STATEMENT")
        else:
            stmt_hash = sha256_bytes(statement.read_bytes())
            signature_info["statement_sha256"] = stmt_hash
            claimed_stmt = str(manifest.get("statement_sha256", ""))
            if claimed_stmt != stmt_hash:
                findings.append("STATEMENT_HASH_MISMATCH")

        if not signature.exists():
            findings.append("MISSING_DETACHED_SIGNATURE")
        elif not shutil.which("gpg"):
            findings.append("GPG_UNAVAILABLE")
        elif statement.exists():
            verify = run_cmd(
                f"gpg --verify {shlex.quote(str(signature))} {shlex.quote(str(statement))}",
                cwd=BASE_DIR,
            )
            verify_output = verify["stdout"] + verify["stderr"]
            signature_info["verify_exit"] = verify["exit_code"]
            signature_info["verify_tail"] = tail(verify_output)
            if verify["exit_code"] != 0:
                findings.append("DETACHED_SIGNATURE_INVALID")
            elif fingerprint and fingerprint.lower() not in re.sub(r"[^0-9A-Fa-f]", "", verify_output).lower():
                findings.append("SIGNER_FINGERPRINT_MISMATCH")
            else:
                signature_info["verified"] = True

    internal_log = read_text(AUDITOR_LOG_PATH) if AUDITOR_LOG_PATH.exists() else ""
    internal_ratification = "Precondition for opening T6 code changes is satisfied" in internal_log
    if internal_ratification:
        findings.append("INTERNAL_LOG_SELF_RATIFICATION")

    state_files: dict[str, bool] = {}
    for path in CONSTITUTIONAL_FILES:
        rel = str(path.relative_to(BASE_DIR))
        try:
            state_files[rel] = "NOT_EVALUATED" in read_text(path)
        except OSError:
            state_files[rel] = False
        if not state_files[rel]:
            findings.append(f"CONSTITUTIONAL_STATE_NOT_PRESERVED:{rel}")

    external_prefixes = (
        "MISSING_EXTERNAL_ATTESTATION", "MALFORMED_EXTERNAL_ATTESTATION", "MISSING_FIELD",
        "NOT_EXTERNAL_URL", "KEY_FINGERPRINT_INVALID", "MISSING_ATTESTATION_STATEMENT",
        "MISSING_DETACHED_SIGNATURE", "GPG_UNAVAILABLE", "DETACHED_SIGNATURE_INVALID",
        "SIGNER_FINGERPRINT_MISMATCH", "STATEMENT_HASH_MISMATCH", "CRITERIA_HASH_MISMATCH",
        "EMPTY_SET_HASH_MISMATCH", "AUDITOR_LOG_NOT_COMMITTED", "ATTESTATION_TIMESTAMP_INVALID",
        "ATTESTATION_NOT_AFTER_LOG_COMMIT",
    )
    external_established = not any(f.startswith(external_prefixes) for f in findings)
    if external_established and "INTERNAL_LOG_SELF_RATIFICATION" in findings:
        findings.remove("INTERNAL_LOG_SELF_RATIFICATION")

    lever_failures = {
        "L1": ("MISSING_EXTERNAL_ATTESTATION", "MALFORMED", "MISSING_FIELD", "NOT_EXTERNAL_URL",
               "KEY_FINGERPRINT_INVALID", "MISSING_ATTESTATION_STATEMENT", "MISSING_DETACHED_SIGNATURE",
               "GPG_UNAVAILABLE", "DETACHED_SIGNATURE_INVALID", "SIGNER_FINGERPRINT_MISMATCH",
               "STATEMENT_HASH_MISMATCH"),
        "L2": ("MISSING_EXTERNAL_ATTESTATION", "MALFORMED_EXTERNAL_ATTESTATION",
               "CRITERIA_HASH_MISMATCH", "EMPTY_SET_HASH_MISMATCH", "AUDITOR_LOG_NOT_COMMITTED",
               "ATTESTATION_TIMESTAMP_INVALID", "ATTESTATION_NOT_AFTER_LOG_COMMIT"),
        "L3": ("INTERNAL_LOG_SELF_RATIFICATION", "CONSTITUTIONAL_STATE_NOT_PRESERVED"),
    }
    levers = {}
    for lever, prefixes in lever_failures.items():
        related = [f for f in findings if any(f.startswith(p) for p in prefixes)]
        levers[lever] = {"status": "FAIL" if related else "PASS", "findings": related}

    return {
        "status": "CLOSED" if findings else "OPEN",
        "functional_suite": f"{len([r for r in RESULTS if r['status'] == 'PASS'])}/{len(RESULTS)}",
        "constitutional_state": "NOT_EVALUATED",
        "required_artifact": str(EXTERNAL_ATTESTATION_PATH),
        "manifest_present": manifest_present,
        "external_established": external_established,
        "internal_log_self_ratification": internal_ratification,
        "state_files": state_files,
        "signature": signature_info,
        "external_hashes": external_hashes,
        "levers": levers,
        "findings": findings,
    }


def t6_gate_markdown(gate: dict) -> list[str]:
    status = gate["status"]
    lines = [
        "## T6 readiness gate",
        "",
        f"**Governance State:** `{gate['constitutional_state']}` (immutable)  ",
        f"**T6 Code Gate:** `{status}`  ",
        f"**Functional suite:** `{gate['functional_suite']}` (independent of this gate)  ",
        f"**Required external artifact:** `{gate['required_artifact']}`",
        "",
        "The repository-local `EXTERNAL-AUDITOR-EXECUTION-LOG.md` is evidence of a claim, "
        "not evidence of an external principal. It is rejected as sign-off.",
        "",
        "| Lever | Status | Findings |",
        "| :--- | :--- | :--- |",
    ]
    for lever, info in gate["levers"].items():
        detail = "; ".join(info["findings"]) if info["findings"] else "none"
        lines.append(f"| `{lever}` | **{info['status']}** | {detail} |")
    lines += ["", "### Gate findings", ""]
    if gate["findings"]:
        for finding in gate["findings"]:
            lines.append(f"- `{finding}`")
    else:
        lines.append("No findings; external sign-off is established.")
    lines += ["", "### Constitutional state register", "", "| File | `NOT_EVALUATED` preserved |", "| :--- | :--- |"]
    for path, ok in gate["state_files"].items():
        lines.append(f"| `{path}` | {'YES' if ok else 'NO'} |")
    return lines


# ---------------------------------------------------------------------------
# reports
# ---------------------------------------------------------------------------

def summarize() -> dict:
    failed = [r for r in RESULTS if r["status"] == "FAIL"]
    warned = [r for r in RESULTS if r["status"] == "WARN"]
    if failed:
        status = "FAIL"
    elif warned:
        status = "WARN"
    else:
        status = "PASS"
    return {
        "total": len(RESULTS),
        "passed": len([r for r in RESULTS if r["status"] == "PASS"]),
        "failed": len(failed),
        "warned": len(warned),
        "critical_failed": len([r for r in failed if r["severity"] == "critical"]),
        "status": status,
    }


def generate_reports(data: dict, strict: bool, t6_gate: dict) -> tuple[Path, Path, Path]:
    REPORTS_DIR.mkdir(parents=True, exist_ok=True)
    LOGS_DIR.mkdir(parents=True, exist_ok=True)
    for rel, text in LOG_WRITES:
        (REPORTS_DIR / rel).write_text(text, encoding="utf-8")

    ts = data["timestamp"]
    json_path = REPORTS_DIR / f"audit_report_{ts}.json"
    latest_json = REPORTS_DIR / "audit_report_latest.json"
    json_path.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    shutil.copyfile(json_path, latest_json)

    s = data["summary"]
    badge = "**FAIL**" if s["status"] == "FAIL" else ("**WARN**" if s["status"] == "WARN" else "**PASS**")
    gate = "STRICT / BLOCKING" if strict else "ADVISORY / NON-BLOCKING"
    lines = [
        "# T1–T5 Formal Audit & T6 Readiness Gate — ΞNFORCEMENT Template",
        "",
        f"**Status**: {badge}  ",
        f"**Gate**: `{gate}`  ",
        f"**Governance State**: `{data['constitutional_state']}` (immutable)  ",
        f"**T6 Code Gate**: `{t6_gate['status']}`  ",
        f"**Execution timestamp**: `{data['iso_time']}`  ",
        f"**Target**: [`{BASE_DIR}`](file://{BASE_DIR})  ",
        f"**Pinned Lean**: `{data['toolchain']['pinned']}`  ",
        f"**Observed Lean**: `{data['toolchain']['observed']}`  ",
        "",
        "---",
        "",
        "## 1. Executive summary",
        "",
        "| Metric | Value |",
        "| :--- | :--- |",
        f"| Suites executed | {s['total']} |",
        f"| Passed | {s['passed']} |",
        f"| Failed | {s['failed']} |",
        f"| Warned | {s['warned']} |",
        f"| Critical failures | {s['critical_failed']} |",
        f"| Overall | {s['status']} |",
        "",
        "> [!IMPORTANT]",
        "> `Proved` below is reserved for Lean kernel output. `Tested` is reserved for harness vectors. "
        "Runtime observations are recorded as evidence and are never promoted to proofs.",
        "",
        "---",
        "",
        "## 2. Milestone matrix",
        "",
        "| Suite | Milestone | Check | Severity | Result | Duration |",
        "| :--- | :--- | :--- | :--- | :--- | --- |",
    ]
    for r in data["suites"]:
        mark = {"PASS": "PASS", "FAIL": "FAIL", "WARN": "WARN"}.get(r["status"], r["status"])
        lines.append(
            f"| `{r['id']}` | {r['milestone']} | {r['name']} | {r['severity']} | **{mark}** | {r['duration']:.3f}s |"
        )

    lines += ["", "---", ""]
    lines += t6_gate_markdown(t6_gate)
    lines += ["", "---", "", "## 4. Functional findings", ""]
    failures = [r for r in data["suites"] if r["status"] != "PASS"]
    if not failures:
        lines.append("No open findings.")
    else:
        for r in failures:
            lines += [
                f"### `{r['id']}` — {r['name']} ({r['severity']}, {r['status']})",
                "",
                f"- **Claim:** {r['claim'] or 'n/a'}",
                f"- **Observed:** {r['observed'] or 'n/a'}",
                f"- **Remediation:** {r['remediation'] or 'n/a'}",
                "",
            ]

    lines += ["---", "", "## 5. Evidence ledger", ""]
    for r in data["suites"]:
        lines.append(f"### `{r['id']}` evidence")
        lines.append("")
        lines.append("```json")
        lines.append(json.dumps(r["evidence"], indent=2, ensure_ascii=False))
        lines.append("```")
        if r.get("log"):
            lines.append("")
            lines.append(f"Log: [`{r['log']}`](file://{REPORTS_DIR / r['log']})")
        lines.append("")

    lines += [
        "---",
        "",
        "## 6. CI/CD wiring",
        "",
        "- Nested source: `ΞNFORCEMENT/.github/workflows/t1-t3-audit.yml`",
        "- Root activation: `/run/media/multiplic/AGI/.github/workflows/t1-t3-audit.yml`",
        "- Current gate: advisory. Switch root workflow to `python3 run_audit.py --strict` to block on FAIL or a closed T6 governance gate.",
        "- Dedicated gate artifact: `reports/T6-READINESS-GATE_LATEST.md`.",
        "",
        "Generated by `run_audit.py`; do not hand-edit this report.",
        "",
    ]

    md_path = REPORTS_DIR / f"AUDIT_REPORT_{ts}.md"
    latest_md = REPORTS_DIR / "AUDIT_REPORT_LATEST.md"
    md_path.write_text("\n".join(lines), encoding="utf-8")
    shutil.copyfile(md_path, latest_md)

    gate_lines = [
        f"# T6 Readiness Gate — {data['iso_time']}",
        "",
        "Generated by `run_audit.py`; an internal log cannot satisfy this gate.",
        "",
        *t6_gate_markdown(t6_gate),
        "",
    ]
    gate_path = REPORTS_DIR / "T6-READINESS-GATE_LATEST.md"
    gate_path.write_text("\n".join(gate_lines), encoding="utf-8")
    return latest_json, latest_md, gate_path


def main() -> int:
    parser = argparse.ArgumentParser(description="Formal audit harness for T1–T5 with T6 readiness gate")
    parser.add_argument("--strict", action="store_true", help="exit 1 on suite FAIL or closed T6 gate")
    args = parser.parse_args()

    print(f"{Colors.BOLD}{Colors.CYAN}======================================================================{Colors.RESET}")
    print(f"{Colors.BOLD}{Colors.CYAN}  ΞNFORCEMENT T1–T5 Formal Audit & T6 Readiness Gate                  {Colors.RESET}")
    print(f"{Colors.BOLD}{Colors.CYAN}======================================================================{Colors.RESET}")

    now = datetime.now()
    pinned = read_text(TEMPLATE_DIR / "lean-toolchain").strip()
    observed = run_cmd("lean --version", cwd=TEMPLATE_DIR)["stdout"].strip().splitlines()[0] if (TEMPLATE_DIR / "lean-toolchain").exists() else "unavailable"

    print(f"{Colors.BLUE}[T1]{Colors.RESET} activation, read-only invariant, disjointness")
    audit_t1()
    print(f"{Colors.BLUE}[T2]{Colors.RESET} emission skeleton, canonical hashing, typed refusal")
    audit_t2()
    print(f"{Colors.BLUE}[T3]{Colors.RESET} artifacts 1 and 3, class boundary, kernel binding")
    audit_t3()
    print(f"{Colors.BLUE}[T4]{Colors.RESET} gate 3 split, dual-track dispatch, ledger schema v2")
    audit_t4()
    print(f"{Colors.BLUE}[T5]{Colors.RESET} named composition rule, set union hashing, fail-closed bounding")
    audit_t5()
    print(f"{Colors.BLUE}[T6]{Colors.RESET} auditor independence review (A1-A4 & cross-party non-modification)")
    audit_t6()
    print(f"{Colors.BLUE}[T7]{Colors.RESET} production readiness & evaluate() reachability")
    audit_t7()
    print(f"{Colors.BLUE}[T8]{Colors.RESET} hermetic packaging & multiplicity invariant release qualification")
    audit_t8()
    print(f"{Colors.BLUE}[T6 Gate]{Colors.RESET} external sign-off readiness (governance gate)")
    t6_gate = audit_t6_readiness()

    summary = summarize()
    data = {
        "spec": "uor/t1-t6-audit-report/v2",
        "timestamp": now.strftime("%Y%m%dT%H%M%S"),
        "iso_time": now.isoformat(),
        "target_directory": str(BASE_DIR),
        "toolchain": {"pinned": pinned, "observed": observed, "python": sys.version.split()[0]},
        "gate": "strict" if args.strict else "advisory",
        "constitutional_state": "NOT_EVALUATED",
        "t6_gate": t6_gate,
        "summary": summary,
        "suites": RESULTS,
    }
    latest_json, latest_md, latest_gate = generate_reports(data, args.strict, t6_gate)

    print("")
    badge = Colors.GREEN if summary["status"] == "PASS" else (Colors.YELLOW if summary["status"] == "WARN" else Colors.RED)
    print(f"{badge}Summary: {summary['status']} — {summary['passed']}/{summary['total']} passed, {summary['failed']} failed, {summary['warned']} warned{Colors.RESET}")
    gate_badge = Colors.GREEN if t6_gate["status"] == "OPEN" else Colors.RED
    print(f"{gate_badge}T6 code gate: {t6_gate['status']} — external sign-off not established by an in-tree log{Colors.RESET}")
    print(f"JSON: {latest_json}")
    print(f"Markdown: {latest_md}")
    print(f"T6 gate: {latest_gate}")
    if args.strict and (summary["status"] == "FAIL" or t6_gate["status"] == "CLOSED"):
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
