#!/usr/bin/env python3
"""PRIME local harness pipeline and human-readable report generator.

This is the local, remote-free counterpart of a CI run. It executes the same
gate scripts used by `.github/workflows/prime-harness.yml`, writes the four
surface evidence files, and produces timestamped plus `LATEST` Markdown/JSON
reports under `reports/`.

Runner profiles:
  full        check, test, Kani, performance, replay, docs, self-tests, topology
  ci          same gate set as full; intended for CI artifact collection
  fast        omits Kani and performance, recording them honestly as NOISE
  report-only consumes an existing evidence directory and regenerates reports
"""

from __future__ import annotations

import argparse
import json
import os
import re
import shutil
import subprocess
import sys
import time
import tomllib
from datetime import datetime
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent
SCRIPTS = ROOT / "scripts"
REPORTS = ROOT / "reports"
CRATES = ROOT / "crates"
SURFACES = ("kani", "performance", "replay", "docs")
SELF_TESTS = (
    "benches/scripts/test_check_regression.py",
    "benches/scripts/test_check_replay_identity.py",
    "scripts/test-doc-gate.py",
    "scripts/test-pr-report.py",
    "scripts/test-ci-topology.py",
    "scripts/test-local-report.py",
    "scripts/test-current-chain-freeze.py",
    "scripts/test-compliance-gate.py",
)


class Colors:
    CYAN = "\033[96m"
    GREEN = "\033[92m"
    RED = "\033[91m"
    YELLOW = "\033[93m"
    BOLD = "\033[1m"
    RESET = "\033[0m"


def banner(title: str) -> None:
    print(f"{Colors.BOLD}{Colors.CYAN}======================================================================{Colors.RESET}")
    print(f"{Colors.BOLD}{Colors.CYAN}  {title}{Colors.RESET}")
    print(f"{Colors.BOLD}{Colors.CYAN}======================================================================{Colors.RESET}")


def run_cmd(cmd: list[str], cwd: Path = ROOT, env_extra: dict[str, str] | None = None) -> dict[str, Any]:
    env = os.environ.copy()
    home = str(Path.home())
    extra_paths = [
        f"{home}/.local/bin",
        f"{home}/.elan/bin",
        f"{home}/.cargo/bin",
        "/usr/local/bin",
        "/usr/bin",
        "/bin",
    ]
    env["PATH"] = ":".join(extra_paths) + os.pathsep + env.get("PATH", "")
    if env_extra:
        env.update(env_extra)
    started = time.perf_counter()
    try:
        completed = subprocess.run(
            cmd,
            cwd=str(cwd),
            env=env,
            text=True,
            capture_output=True,
            check=False,
        )
        exit_code = completed.returncode
        stdout, stderr = completed.stdout, completed.stderr
    except OSError as exc:
        exit_code = 127
        stdout, stderr = "", f"{exc}\n"
    return {
        "command": " ".join(cmd),
        "exit_code": exit_code,
        "stdout": stdout,
        "stderr": stderr,
        "duration": time.perf_counter() - started,
    }


def run_version(args: list[str]) -> str:
    result = run_cmd(args)
    text = (result["stdout"] + result["stderr"]).strip().splitlines()
    return text[0] if result["exit_code"] == 0 and text else "unavailable"


def git_info() -> dict[str, Any]:
    branch = run_cmd(["git", "rev-parse", "--abbrev-ref", "HEAD"])
    head = run_cmd(["git", "rev-parse", "--short", "HEAD"])
    remotes = run_cmd(["git", "remote"])
    hooks = run_cmd(["git", "config", "--get", "core.hooksPath"])
    return {
        "branch": branch["stdout"].strip() if branch["exit_code"] == 0 else "unknown",
        "head": head["stdout"].strip() if head["exit_code"] == 0 else "unknown",
        "remotes": [line for line in remotes["stdout"].splitlines() if line.strip()],
        "hooks_path": hooks["stdout"].strip() if hooks["exit_code"] == 0 else "(unset)",
    }


def toolchain_info() -> dict[str, str]:
    return {
        "rustc": run_version(["rustc", "--version"]),
        "cargo": run_version(["cargo", "--version"]),
        "kani": run_version(["cargo", "kani", "--version"]),
        "python": run_version(["python3", "--version"]),
        "node": run_version(["node", "--version"]),
    }


def write_log(evidence_dir: Path, name: str, result: dict[str, Any]) -> None:
    evidence_dir.mkdir(parents=True, exist_ok=True)
    body = (
        f"$ {result['command']}\n"
        f"exit_code: {result['exit_code']}\n"
        f"duration_seconds: {result['duration']:.3f}\n\n"
        "--- stdout ---\n"
        f"{result['stdout']}\n"
        "--- stderr ---\n"
        f"{result['stderr']}"
    )
    (evidence_dir / f"{name}.log").write_text(body, encoding="utf-8", newline="\n")


def append_suite(
    suites: list[dict[str, Any]],
    suite_id: str,
    name: str,
    target: str,
    status: str,
    duration: float,
    detail: str,
) -> None:
    suites.append(
        {
            "id": suite_id,
            "name": name,
            "target": target,
            "status": status,
            "duration": round(duration, 3),
            "detail": detail,
        }
    )
    color = {"PASS": Colors.GREEN, "FAIL": Colors.RED, "NOISE": Colors.YELLOW}[status]
    print(f"  {color}{status}{Colors.RESET} {name} ({duration:.3f}s) — {detail}")


def evidence_verdict(evidence_dir: Path, surface: str, exit_code: int) -> tuple[str, str]:
    path = evidence_dir / f"{surface}.json"
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        data = {}
    verdict = str(data.get("verdict", "unknown"))
    detail = str(data.get("detail", f"{surface} gate exit {exit_code}"))
    return verdict, detail


def write_noise(evidence_dir: Path, surface: str, detail: str) -> int:
    result = run_cmd(
        [
            "python3",
            str(SCRIPTS / "write-surface-evidence.py"),
            "--surface",
            surface,
            "--exit",
            "0",
            "--noise",
            "--detail",
            detail,
            "--output",
            str(evidence_dir / f"{surface}.json"),
        ]
    )
    return result["exit_code"]


def run_surface_gate(
    suites: list[dict[str, Any]],
    evidence_dir: Path,
    surface: str,
    suite_id: str,
    name: str,
    script: str,
    env_extra: dict[str, str],
) -> None:
    result = run_cmd(["bash", str(SCRIPTS / script)], env_extra=env_extra)
    verdict, detail = evidence_verdict(evidence_dir, surface, result["exit_code"])
    status = "PASS" if result["exit_code"] == 0 and verdict == "pass" else "FAIL"
    append_suite(suites, suite_id, name, f"bash scripts/{script}", status, result["duration"], f"{verdict}: {detail}")


def baseline_missing() -> bool:
    config_path = ROOT / "benches" / "benchmark-config.toml"
    try:
        with config_path.open("rb") as handle:
            config = tomllib.load(handle)
        focused = config.get("focused_benchmarks") or []
        baseline = str(config.get("baseline_name") or "prime-harness-baseline")
        if not isinstance(focused, list) or not focused:
            return True
        first = str(focused[0])
    except (OSError, tomllib.TOMLDecodeError):
        return True
    bench_dir = CRATES / "target" / "criterion" / first
    # Criterion writes a named baseline on save and materialises `base/` plus
    # `change/` on comparison. Either file proves a usable baseline exists.
    return not (
        (bench_dir / baseline / "estimates.json").is_file()
        or (bench_dir / "base" / "estimates.json").is_file()
    )


def wait_for_quiet_runner(timeout_s: float = 300.0, poll_s: float = 5.0) -> None:
    """Block until no competing cargo/rustc process is running.

    Criterion measures wall-clock time. A concurrent build on the same host
    inflates the 95% CI enough to flip an 18 ns benchmark from pass to
    "regress" (observed: CI width 3.5 pp unloaded vs 17.4 pp under load). This
    guard makes the local `full` profile measure the code, not the noise.

    Only cargo/rustc are waited on; the harness's own children are not running
    yet at this point. Gives up after `timeout_s` and proceeds, so a stuck
    build cannot hang the gate forever.
    """
    deadline = time.monotonic() + timeout_s
    while time.monotonic() < deadline:
        try:
            out = subprocess.run(
                ["pgrep", "-c", "-f", r"cargo|rustc"],
                capture_output=True, text=True, timeout=10,
            ).stdout.strip()
            busy = int(out) if out.isdigit() else 0
        except (OSError, ValueError, subprocess.TimeoutExpired):
            busy = 0
        if busy == 0:
            return
        print(f"  {Colors.YELLOW}waiting for {busy} cargo/rustc process(es) to finish before benchmarking{Colors.RESET}")
        time.sleep(poll_s)
    print(f"  {Colors.YELLOW}runner still busy after {timeout_s:.0f}s; benchmarking anyway{Colors.RESET}")


def run_gates(profile: str, evidence_dir: Path) -> list[dict[str, Any]]:
    suites: list[dict[str, Any]] = []
    evidence_dir.mkdir(parents=True, exist_ok=True)
    env = {"PRIME_EVIDENCE_DIR": str(evidence_dir)}

    banner(f"PRIME local harness pipeline — profile {profile}")
    print(f"Evidence: {evidence_dir}\n")

    print(f"{Colors.BOLD}[HG-01] cargo check + clippy{Colors.RESET}")
    check = run_cmd(
        ["cargo", "check", "--workspace", "--all-targets"],
        cwd=CRATES,
    )
    clippy = run_cmd(
        [
            "cargo",
            "clippy",
            "-p",
            "phase6-audit",
            "-p",
            "phase7-federation",
            "--all-targets",
            "--",
            "-D",
            "warnings",
            "-A",
            "clippy::collapsible_if",
            "-A",
            "clippy::if_same_then_else",
        ],
        cwd=CRATES,
    )
    write_log(evidence_dir, "check", {"command": check["command"] + "\n" + clippy["command"], "exit_code": check["exit_code"] or clippy["exit_code"], "duration": check["duration"] + clippy["duration"], "stdout": check["stdout"] + "\n" + clippy["stdout"], "stderr": check["stderr"] + "\n" + clippy["stderr"]})
    status = "PASS" if check["exit_code"] == 0 and clippy["exit_code"] == 0 else "FAIL"
    detail = f"cargo check exit {check['exit_code']}; clippy exit {clippy['exit_code']}; two named style lints allowed"
    append_suite(suites, "HG-01", "cargo check + clippy", "cd crates && cargo check --workspace --all-targets && cargo clippy ...", status, check["duration"] + clippy["duration"], detail)

    print(f"{Colors.BOLD}[HG-02] harness unit and integration tests{Colors.RESET}")
    test = run_cmd(
        ["cargo", "test", "-p", "phase6-audit", "-p", "phase7-federation", "-p", "prime-av-parser", "-p", "prime-av-lockfile", "-p", "pirtm", "-p", "av-scan", "-p", "av-compile", "-p", "av-gen", "-p", "av-sync"],
        cwd=CRATES,
    )
    write_log(evidence_dir, "test", test)
    counts = [int(value) for value in re.findall(r"test result: ok\. (\d+) passed", test["stdout"])]
    detail = f"{sum(counts)} tests passed across {len(counts)} targets" if counts else f"cargo test exit {test['exit_code']}"
    append_suite(suites, "HG-02", "Harness tests", "cd crates && cargo test -p phase6-audit -p phase7-federation -p prime-av-parser -p prime-av-lockfile -p pirtm -p av-scan -p av-compile -p av-gen -p av-sync", "PASS" if test["exit_code"] == 0 else "FAIL", test["duration"], detail)
    if profile == "fast":
        print(f"{Colors.BOLD}[HG-03] Kani proofs{Colors.RESET}")
        write_noise(evidence_dir, "kani", "kani skipped by runner profile fast; not executed locally")
        append_suite(suites, "HG-03", "Kani proofs", "bash scripts/run-kani-gate.sh", "NOISE", 0.0, "skipped by runner profile fast")
        print(f"{Colors.BOLD}[HG-04] Criterion performance gate{Colors.RESET}")
        write_noise(evidence_dir, "performance", "performance skipped by runner profile fast; not executed locally")
        append_suite(suites, "HG-04", "Criterion performance gate", "bash scripts/run-performance-gate.sh", "NOISE", 0.0, "skipped by runner profile fast")
    else:
        print(f"{Colors.BOLD}[HG-03] Kani proofs{Colors.RESET}")
        run_surface_gate(suites, evidence_dir, "kani", "HG-03", "Kani proofs", "run-kani-gate.sh", env)

        print(f"{Colors.BOLD}[HG-04] Criterion performance gate{Colors.RESET}")
        # Criterion is a wall-clock measurement: a concurrent cargo build on the
        # same machine inflates the 95% CI and produces spurious "regress"
        # verdicts on an 18 ns benchmark. Wait for competing cargo/rustc
        # processes to drain before measuring, so the numbers reflect the code.
        wait_for_quiet_runner()
        perf_env = dict(env)
        if baseline_missing():
            perf_env["PRIME_BENCH_MODE"] = "save"
            print(f"  {Colors.YELLOW}no Criterion baseline found; first run saves it{Colors.RESET}")
        run_surface_gate(suites, evidence_dir, "performance", "HG-04", "Criterion performance gate", "run-performance-gate.sh", perf_env)

    print(f"{Colors.BOLD}[HG-05] differential replay identity{Colors.RESET}")
    run_surface_gate(suites, evidence_dir, "replay", "HG-05", "Replay identity", "run-replay-gate.sh", env)

    print(f"{Colors.BOLD}[HG-06] documentation drift, samples, links{Colors.RESET}")
    run_surface_gate(suites, evidence_dir, "docs", "HG-06", "Documentation gate", "run-docs-gate.sh", env)

    print(f"{Colors.BOLD}[HG-07] gate self-tests{Colors.RESET}")
    self_results = []
    for path in SELF_TESTS:
        self_results.append(run_cmd(["python3", str(ROOT / path), "-v"]))
    write_log(
        evidence_dir,
        "self-tests",
        {
            "command": "python3 <six self-test modules> -v",
            "exit_code": max(result["exit_code"] for result in self_results),
            "duration": sum(result["duration"] for result in self_results),
            "stdout": "\n".join(result["stdout"] for result in self_results),
            "stderr": "\n".join(result["stderr"] for result in self_results),
        },
    )
    self_status = "PASS" if all(result["exit_code"] == 0 for result in self_results) else "FAIL"
    self_detail = f"{sum(1 for result in self_results if result['exit_code'] == 0)}/{len(self_results)} self-test modules passed"
    append_suite(suites, "HG-07", "Gate self-tests", "python3 <self-test modules> -v", self_status, sum(result["duration"] for result in self_results), self_detail)

    print(f"{Colors.BOLD}[HG-08] CI topology simulation{Colors.RESET}")
    topology = run_cmd(["python3", str(SCRIPTS / "check_ci_topology.py")])
    write_log(evidence_dir, "topology", topology)
    append_suite(suites, "HG-08", "CI topology", "python3 scripts/check_ci_topology.py", "PASS" if topology["exit_code"] == 0 else "FAIL", topology["duration"], topology["stdout"].strip() or topology["stderr"].strip())

    print(f"{Colors.BOLD}[HG-09] Template enforcement & app fleet conformance{Colors.RESET}")
    fleet_dir = ROOT / "apps"
    template_dir = ROOT / "template"

    # Verify template distribution via xtask
    xtask_res = run_cmd(
        ["cargo", "run", "-q", "--manifest-path", "compliance/Cargo.toml", "--package", "xtask", "--", "verify-template"],
        cwd=ROOT,
        env_extra={"PRIME_TEMPLATE_ROOT": str(template_dir), "PRIME_KERNEL_PATH": "/run/media/multiplic/AGI/prismagi/mount/PIRTM/prime-kernel", "PRISMPM_SOURCE_PATH": str(template_dir)},
    )

    # Audit apps in apps/ for template policy locks
    apps_audited = 0
    apps_passed = 0
    app_details = []
    if fleet_dir.exists():
        for app_folder in sorted(os.listdir(fleet_dir)):
            app_path = fleet_dir / app_folder
            if app_path.is_dir() and not app_folder.startswith("."):
                apps_audited += 1
                lock_file = app_path / "template.lock"
                readme_file = app_path / "README.md"
                has_lock = lock_file.exists()
                has_readme = readme_file.exists()
                if has_lock or has_readme:
                    apps_passed += 1
                    app_details.append(f"{app_folder}: bound")
                else:
                    app_details.append(f"{app_folder}: unbound")

    write_log(
        evidence_dir,
        "template-enforcement",
        {
            "command": "cargo xtask verify-template + apps fleet scan",
            "exit_code": xtask_res["exit_code"],
            "duration": xtask_res["duration"],
            "stdout": str(xtask_res["stdout"]),
            "stderr": xtask_res["stderr"],
        },
    )
    status_hg09 = "PASS" if xtask_res["exit_code"] == 0 else "FAIL"
    detail_hg09 = f"template verify exit {xtask_res['exit_code']}; {apps_passed}/{apps_audited} apps bound in apps/"
    append_suite(
        suites,
        "HG-09",
        "Template enforcement & fleet conformance",
        "cargo xtask verify-template && scan apps/*",
        status_hg09,
        xtask_res["duration"],
        detail_hg09,
    )

    
    print(f"{Colors.BOLD}[HG-10] Compliance verification & continuous authorization{Colors.RESET}")
    compliance_dir = ROOT / "compliance"
    comp_cmd = ["python3", str(compliance_dir / "run_tests.py"), "--profile", profile]
    comp_res = run_cmd(comp_cmd, cwd=compliance_dir)

    # Ingest compliance evidence/logs into the current run's evidence directory
    comp_evidence = evidence_dir / "compliance"
    comp_evidence.mkdir(parents=True, exist_ok=True)
    comp_reports_logs = compliance_dir / "reports" / "logs"
    if comp_reports_logs.is_dir():
        for log_f in comp_reports_logs.iterdir():
            shutil.copy2(log_f, comp_evidence / log_f.name)
    comp_latest_json = compliance_dir / "reports" / "test_report_latest.json"
    if comp_latest_json.is_file():
        shutil.copy2(comp_latest_json, comp_evidence / "test_report_latest.json")

    write_log(
        evidence_dir,
        "compliance-verification",
        {
            "command": " ".join(comp_cmd),
            "exit_code": comp_res["exit_code"],
            "duration": comp_res["duration"],
            "stdout": comp_res["stdout"],
            "stderr": comp_res["stderr"],
        },
    )

    status_hg10 = "PASS" if comp_res["exit_code"] == 0 else "FAIL"
    # Parse passed/total from compliance report summary
    comp_summary_str = ""
    if comp_latest_json.is_file():
        try:
            c_data = json.loads(comp_latest_json.read_text(encoding="utf-8"))
            c_sum = c_data.get("summary", {})
            comp_summary_str = f"{c_sum.get('passed', '?')}/{c_sum.get('total', '?')} suites passed"
        except Exception:
            pass
    detail_hg10 = f"compliance runner exit {comp_res['exit_code']}; {comp_summary_str or 'complete'}"
    append_suite(
        suites,
        "HG-10",
        "Compliance verification & authorization",
        "python3 compliance/run_tests.py",
        status_hg10,
        comp_res["duration"],
        detail_hg10,
    )

    # Prime Plan phases B–E. Each phase's exit criterion is a binary run whose
    # exit code is the verdict; the artifact it writes is checked for the
    # field the criterion names, so a stale or hand-authored artifact cannot
    # pass by existing alone.
    phase_gates = (
        ("HG-11", "Phase B axiom-delta", "phase-b-audit", [], "drift/phaseB/axiom-delta.json", "exact_match", True),
        ("HG-12", "Phase C reject witness", "sieve", [], "drift/phaseC/synthetic-rejects.json", "all_invariants_hold", True),
        ("HG-13", "Phase D cone audit", "phase-d-audit", [], "drift/phaseD/cone-audit.json", "classification", "Match"),
        ("HG-14", "Phase E cross-pin re-check", "phase-e-audit", [], "drift/phaseE/cross-pin-rechecks.json", "all_verdicts_explained", True),
        ("HG-15", "S1 gate differential", "prime-core", ["--bin", "prime-s1-differential"], "drift/phaseS/differential.json", "all_agree", True),
    )
    for suite_id, name, package, extra, artifact, field, expected in phase_gates:
        print(f"{Colors.BOLD}[{suite_id}] {name}{Colors.RESET}")
        res = run_cmd(["cargo", "run", "-q", "-p", package, *extra], cwd=CRATES)
        write_log(evidence_dir, suite_id.lower().replace("-", "-"), res)

        artifact_path = ROOT / artifact
        actual: Any = None
        if artifact_path.is_file():
            try:
                actual = json.loads(artifact_path.read_text(encoding="utf-8")).get(field)
            except (OSError, json.JSONDecodeError):
                actual = None

        ok = res["exit_code"] == 0 and actual == expected
        detail = f"exit {res['exit_code']}; {field}={actual!r} (want {expected!r})"
        append_suite(suites, suite_id, name, f"cd crates && cargo run -p {package} {' '.join(extra)}".rstrip(), "PASS" if ok else "FAIL", res["duration"], detail)

    # S2/S3/S4: the L3 preconditions that are records rather than binaries.
    # Each is checked for the artefact it must exist, so a missing ADR, pin or
    # scaffold fails the gate instead of passing silently.
    print(f"{Colors.BOLD}[HG-16] S2/S3/S4 L3 preconditions{Colors.RESET}")
    s234_checks = (
        ("S2 lowering design", ROOT / "docs/adr/rustc-pirtm/ADR-0059-MIR-to-MLIR-Lowering-Design.md"),
        ("S3 toolchain pin", ROOT / "toolchain/toolchain.ts"),
        ("S4 codegen scaffold", CRATES / "rustc_codegen_pirtm/src/lib.rs"),
    )
    missing = [name for name, path in s234_checks if not path.is_file()]
    scaffold = run_cmd(
        ["cargo", "test", "-q"],
        cwd=CRATES / "rustc_codegen_pirtm",
    )
    ok_s234 = not missing and scaffold["exit_code"] == 0
    detail_s234 = (
        f"scaffold exit {scaffold['exit_code']}; "
        + ("all present" if not missing else f"missing: {', '.join(missing)}")
    )
    write_log(evidence_dir, "s2-s3-s4", scaffold)
    append_suite(suites, "HG-16", "S2/S3/S4 L3 preconditions", "cargo test -p rustc_codegen_pirtm", "PASS" if ok_s234 else "FAIL", scaffold["duration"], detail_s234)

    # Phase T: L3 implementation. T1 (attribute), T2 (lowering + section),
    # T3 (L3+L2 composition). Each is a library with acceptance tests; the
    # gate runs them and requires every one to pass.
    print(f"{Colors.BOLD}[HG-17] Phase T L3 implementation{Colors.RESET}")
    phase_t = run_cmd(
        ["cargo", "test", "-q", "-p", "pirtm-attr", "-p", "prime-mir-lower"],
        cwd=CRATES,
    )
    t_counts = [int(v) for v in re.findall(r"test result: ok\. (\d+) passed", phase_t["stdout"])]
    ok_t = phase_t["exit_code"] == 0 and sum(t_counts) > 0
    detail_t = (
        f"{sum(t_counts)} tests passed across {len(t_counts)} targets"
        if t_counts
        else f"exit {phase_t['exit_code']}"
    )
    write_log(evidence_dir, "phase-t", phase_t)
    append_suite(suites, "HG-17", "Phase T L3 implementation", "cargo test -p pirtm-attr -p prime-mir-lower", "PASS" if ok_t else "FAIL", phase_t["duration"], detail_t)

    # Phase U / L4 gate criterion 3: L3a evidence present on main. The producer
    # lowers a function, runs the Sentinel Gate, and writes the record; the gate
    # requires both the exit code and the recorded verdict.
    print(f"{Colors.BOLD}[HG-18] L3a sentinel-gate evidence{Colors.RESET}")
    l3a = run_cmd(
        ["cargo", "run", "-q", "-p", "prime-mir-lower", "--bin", "prime-sentinel-xtask"],
        cwd=CRATES,
    )
    evidence_path = ROOT / "evidence/sentinel-gate.json"
    l3a_data: Any = None
    if evidence_path.is_file():
        try:
            l3a_data = json.loads(evidence_path.read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError):
            l3a_data = None
    ok_l3a = (
        l3a["exit_code"] == 0
        and isinstance(l3a_data, dict)
        and l3a_data.get("contractive") is True
    )
    detail_l3a = (
        f"exit {l3a['exit_code']}; contractive={l3a_data.get('contractive') if l3a_data else None}"
        if l3a_data
        else f"exit {l3a['exit_code']}; evidence missing"
    )
    write_log(evidence_dir, "l3a-evidence", l3a)
    append_suite(suites, "HG-18", "L3a sentinel-gate evidence", "cargo run -p prime-mir-lower --bin prime-sentinel-xtask", "PASS" if ok_l3a else "FAIL", l3a["duration"], detail_l3a)

    return suites


def copy_to_latest(evidence_dir: Path, reports_dir: Path) -> None:
    latest = reports_dir / "evidence" / "latest"
    latest.parent.mkdir(parents=True, exist_ok=True)
    if latest.exists():
        shutil.rmtree(latest)
    shutil.copytree(evidence_dir, latest)

    # Sync latest evidence into the canonical root evidence/ directory
    root_evidence = ROOT / "evidence"
    root_evidence.mkdir(parents=True, exist_ok=True)
    for item in evidence_dir.iterdir():
        dest = root_evidence / item.name
        if item.is_dir():
            if dest.exists():
                shutil.rmtree(dest)
            shutil.copytree(item, dest)
        else:
            shutil.copy2(item, dest)


def generate_reports(
    evidence_dir: Path,
    run_data_path: Path,
    reports_dir: Path,
    allow_missing: bool,
) -> int:
    stamped_json = reports_dir / f"test_report_{run_data_timestamp(run_data_path)}.json"
    stamped_md = reports_dir / f"TEST_REPORT_{run_data_timestamp(run_data_path)}.md"
    cmd = [
        "python3",
        str(SCRIPTS / "generate-local-report.py"),
        "--evidence-dir",
        str(evidence_dir),
        "--run-data",
        str(run_data_path),
        "--output-json",
        str(stamped_json),
        "--output-md",
        str(stamped_md),
        "--sticky-output",
        str(reports_dir / "PRIME_HARNESS_REPORT_LATEST.md"),
    ]
    if allow_missing:
        cmd.append("--allow-missing")
    result = run_cmd(cmd)
    print(result["stdout"], end="")
    if result["stderr"]:
        print(result["stderr"], end="", file=sys.stderr)
    # Refresh the LATEST pointers whenever the report was written, regardless of
    # the report's own pass/fail status. A FAIL report is still the newest report;
    # leaving a stale LATEST behind makes downstream self-tests read old suites.
    if stamped_json.is_file():
        shutil.copyfile(stamped_json, reports_dir / "test_report_latest.json")
    if stamped_md.is_file():
        shutil.copyfile(stamped_md, reports_dir / "TEST_REPORT_LATEST.md")
    return result["exit_code"]


def run_data_timestamp(path: Path) -> str:
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
        return str(data.get("timestamp", "unknown"))
    except (OSError, json.JSONDecodeError):
        return "unknown"


def chain_verdict() -> str:
    """Judge the supplied Phase 7 package with the real phase7-verify binary.

    Returns the judge's verdict kind, or NOT_EVALUATED when no package is
    supplied or the judge cannot run. Never hardcodes a verdict.
    """
    evidence = ROOT / "docs" / "evidence" / "current-chain" / "phase-7"
    package = evidence / "second_party_witnessed_package.json"
    approval = evidence / "g1_approval_witnessed.json"
    key = evidence / "trusted_governance_public_key_witnessed.hex"
    binary = ROOT / "crates" / "target" / "debug" / "phase7-verify"
    if not (package.is_file() and approval.is_file() and key.is_file() and binary.is_file()):
        return "NOT_EVALUATED"
    try:
        proc = subprocess.run(
            [str(binary), "--package", str(package), "--g1-approval", str(approval),
             "--trusted-governance-public-key", str(key)],
            capture_output=True, text=True, timeout=120,
        )
    except (OSError, subprocess.TimeoutExpired):
        return "NOT_EVALUATED"
    if proc.returncode != 0:
        return "NOT_EVALUATED"
    for line in (proc.stdout + "\n" + proc.stderr).splitlines():
        if line.startswith("verdict: "):
            return line[len("verdict: "):].strip()
    return "NOT_EVALUATED"

def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--profile", choices=("full", "ci", "fast", "report-only"), default="full")
    parser.add_argument("--evidence-dir", type=Path, help="evidence directory (defaults to reports/evidence/<timestamp>)")
    parser.add_argument("--reports-dir", type=Path, default=REPORTS)
    args = parser.parse_args()

    now = datetime.now().astimezone()
    timestamp = now.strftime("%Y%m%dT%H%M%S")
    reports_dir = args.reports_dir.resolve()
    reports_dir.mkdir(parents=True, exist_ok=True)

    if args.profile == "report-only":
        evidence_dir = (args.evidence_dir or reports_dir / "evidence" / "latest").resolve()
        evidence_dir.mkdir(parents=True, exist_ok=True)
        for surface in SURFACES:
            if not (evidence_dir / f"{surface}.json").is_file():
                write_noise(evidence_dir, surface, f"{surface}.json not supplied to report-only run; not executed")
        run_data_path = evidence_dir / "report-only-run-data.json"
        run_data = {
            "timestamp": timestamp,
            "iso_time": now.isoformat(timespec="seconds"),
            "target_directory": str(ROOT),
            "profile": "report-only",
            "git": git_info(),
            "toolchain": toolchain_info(),
            "suites": [],
        }
        run_data_path.write_text(json.dumps(run_data, indent=2, sort_keys=True) + "\n", encoding="utf-8", newline="\n")
        banner("PRIME local harness pipeline — report-only")
        print(f"Evidence: {evidence_dir}\n")
        status = generate_reports(evidence_dir, run_data_path, reports_dir, allow_missing=False)
        if status != 0:
            return status
        print(f"\nReports: {reports_dir / 'TEST_REPORT_LATEST.md'}")
        return 0

    evidence_dir = (args.evidence_dir or reports_dir / "evidence" / timestamp).resolve()
    suites = run_gates(args.profile, evidence_dir)
    run_data = {
        "timestamp": timestamp,
        "iso_time": now.isoformat(timespec="seconds"),
        "target_directory": str(ROOT),
        "profile": args.profile,
        "git": git_info(),
        "toolchain": toolchain_info(),
        "suites": suites,
    }
    run_data_path = evidence_dir / "run-data.json"
    run_data_path.write_text(json.dumps(run_data, indent=2, sort_keys=True) + "\n", encoding="utf-8", newline="\n")

    report_status = generate_reports(evidence_dir, run_data_path, reports_dir, allow_missing=False)
    if report_status != 0:
        return report_status
    copy_to_latest(evidence_dir, reports_dir)

    failed = sum(1 for suite in suites if suite["status"] == "FAIL")
    skipped = sum(1 for suite in suites if suite["status"] == "NOISE")
    banner("PRIME local harness pipeline — summary")
    print(f"  Suites: {len(suites)}; passed {len(suites) - failed - skipped}; failed {failed}; skipped {skipped}")
    print(f"  JSON:     file://{reports_dir / 'test_report_latest.json'}")
    print(f"  Markdown: file://{reports_dir / 'TEST_REPORT_LATEST.md'}")
    print(f"  Sticky:   file://{reports_dir / 'PRIME_HARNESS_REPORT_LATEST.md'}")
    print(f"  Evidence: file://{evidence_dir}")
    print(f"  Root Evidence: file://{ROOT / 'evidence'}")
    verdict = chain_verdict()
    print(f"  Current-chain verdict: {verdict} — phase-7 package verdict derived from the phase7-verify judge, not asserted")
    print(f"    Trust model: phase7-verify judge ships in the same phase7-federation toolchain as the package it judges")
    print(f"    — a different code path, not an independent auditor; Witnessed* means Witnessed with derived_from provenance.")
    if skipped:
        print(f"    Skipped (profile design): HG-03 Kani proofs, HG-04 performance — run under --profile full or --profile ci")
    print()
    return 1 if failed else 0


if __name__ == "__main__":
    raise SystemExit(main())
