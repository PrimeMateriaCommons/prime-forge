# PRIME Monorepo & Autonomous Toolchain

Single source-of-truth repository for the PRIME toolchain and autonomous application generator fleet, governed by
[ADR-0020](../GOVERNANCE/00_ADR/03_accepted/ADR-0020-prime-toolchain-consolidation.md), ADR-0010, and ADR-0011.

## Executive Summary

PRIME combines its core toolchain, formal verification assets, and application fleet in one repository. The Rust integration now has L1 citation tooling (`#[lean_certified]` and `prime-cite-verify`) and L2 cone-sealing tooling (`prime-cone-seal`). These record and check claims; they do not prove that Rust implementations refine the cited Lean theorems.

The latest fast harness run, recorded on 2026-12-10, is **PASS WITH SKIPS**: 16 of 18 gate suites passed, none failed, and Kani proofs and Criterion performance checks were skipped by the fast profile.

## Current State

| Area | State |
|---|---|
| L1 — Citation surface | Attribute macro and binary verifier are implemented. The citation is a machine-readable claim, not proof of Rust-to-Lean refinement. |
| L2 — Cone-carrying | Cone-sealing tooling and an admitted-cone configuration are present. The latest fast report does not include a dedicated end-to-end citation/cone gate result. |
| L3 — Codegen contractivity | Planned; depends on validated MIR lowering and the Sentinel Gate integration. |
| L4 — Unified backend | Deferred until L1–L3 are stable. |
| Application fleet | The latest fast report records 9/9 applications bound to the template policy. |
| Assurance boundary | This run does not establish generation-level diverse double-compilation, receipt soundness, consumer-verifier correctness, license legality, or an eighth VerdictKind. Governance approval (G1) and witnessed Phase 6 (G2) are established. |

### Latest Fast Test Results

Report timestamp: `2026-12-10T08:49:09-05:00`. Overall status: **PASS WITH SKIPS** (16 passed, 0 failed, 2 skipped).

| Gate | Result | Summary |
|---|---|---|
| HG-01 — cargo check + clippy | PASS | `cd crates && cargo check --workspace --all-targets && cargo clippy ...` |
| HG-02 — Harness tests | PASS | `cd crates && cargo test -p phase6-audit -p phase7-federation -p prime-av-parser -p prime-av-lockfile -p pirtm -p av-scan -p av-compile -p av-gen -p av-sync` |
| HG-03 — Kani proofs | NOISE | `bash scripts/run-kani-gate.sh` |
| HG-04 — Criterion performance gate | NOISE | `bash scripts/run-performance-gate.sh` |
| HG-05 — Replay identity | PASS | `bash scripts/run-replay-gate.sh` |
| HG-06 — Documentation gate | PASS | `bash scripts/run-docs-gate.sh` |
| HG-07 — Gate self-tests | PASS | `python3 <self-test modules> -v` |
| HG-08 — CI topology | PASS | `python3 scripts/check_ci_topology.py` |
| HG-09 — Template enforcement & fleet conformance | PASS | `cargo xtask verify-template && scan apps/*` |
| HG-10 — Compliance verification & authorization | PASS | `python3 compliance/run_tests.py` |
| HG-11 — Phase B axiom-delta | PASS | `cd crates && cargo run -p phase-b-audit` |
| HG-12 — Phase C reject witness | PASS | `cd crates && cargo run -p sieve` |
| HG-13 — Phase D cone audit | PASS | `cd crates && cargo run -p phase-d-audit` |
| HG-14 — Phase E cross-pin re-check | PASS | `cd crates && cargo run -p phase-e-audit` |
| HG-15 — S1 gate differential | PASS | `cd crates && cargo run -p prime-core --bin prime-s1-differential` |
| HG-16 — S2/S3/S4 L3 preconditions | PASS | `cargo test -p rustc_codegen_pirtm` |
| HG-17 — Phase T L3 implementation | PASS | `cargo test -p pirtm-attr -p prime-mir-lower` |
| HG-18 — L3a sentinel-gate evidence | PASS | `cargo run -p prime-mir-lower --bin prime-sentinel-xtask` |

## Architecture & Layout

```
PRIME/
├── .cargo/               # Cargo configuration & global xtask alias
├── .githooks/            # Pre-commit hook enforcing HG-01 through HG-10 local gates
├── Justfile              # Root developer task entrypoints (test, template, app factory)
├── toolchain/
│   ├── lexlean/          # LexLean compiler
│   ├── lexlean-mcp/      # LexLean MCP server source
│   └── prismpm/          # PrismPM compiler & SDK
├── crates/               # Core Rust crates, including PRIME citation and cone tooling
├── template/             # Canonical cone-carrier template distribution & compliance verification
│   ├── compliance-verification/
│   │   └── xtask/        # App factory & repo verification runner (cargo xtask)
│   ├── core/             # Cone-carrier & Gate 3 split verification engines
│   ├── model/            # Lean formal proofs (MultiplicityConservation, ConeModel)
│   └── reports/          # Formal audit ledgers & verification evidence
├── apps/                 # Harmonized application fleet conforming to uor/template-cone/v1
│   ├── advisory-bridge/  # Advisory bridge service
│   ├── dataflow-policy/  # Dataflow policy enforcement
│   ├── mnist/            # Certified MNIST model bundle
│   ├── phase-mirror/     # Phase Mirror platform monorepo
│   ├── phase6-verdict/   # Phase 6 fixed-point verification judge
│   └── phase7-federation/# Phase 7 federation boundary projection
├── reports/              # Unified test harness, pre-commit & fleet release manifests
│   └── FLEET-RELEASE-MANIFEST.json
└── run_tests.py          # Local normative test harness pipeline (HG-01 through HG-10)
```

## The Application Fleet & Template Cone Mandate

Every application residing under `apps/*` is governed by the **Template Cone-Carrier & Minimal Activation Mandate**:
1. **Universal Policy Binding:** All apps carry identical universal policy files (`AGENTS.md`, `VERIFICATION.md`, `template-contract.json`) locked via deterministic BLAKE3 `template.lock` (`uor/template-lock/2`).
2. **Minimal Activation Specification:** Every application's `README.md` embeds the normative managed activation block:
   ```toml
   <!-- BEGIN TEMPLATE-CONE -->
   [cone]
   spec = "uor/template-cone/v1"
   admitted_root_hash = "sha256:e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855"
   composition_rule = "set_union"

   [governance]
   authority = "autonomous-decentralized-steward"
   read_only_invariant = true
   fail_closed = true
   <!-- END TEMPLATE-CONE -->
   ```
3. **Hermetic Packaging:** Applications build into self-verifying, bit-identical `.holo` packages inside `apps/<name>/dist/` with accompanying `bundle-receipt.json` audit manifests.

## Developer & Operator Workflows

Commands can be invoked directly from anywhere in the monorepo via `cargo xtask <command>` or `just <command>`:

| Task | Cargo Command | Just Recipe | Description |
|---|---|---|---|
| **Fast Test** | `python3 run_tests.py --profile fast` | `just test-fast` | Runs local harness gates HG-01..HG-10 (required by pre-commit hook) |
| **Full Test** | `python3 run_tests.py --profile full` | `just test-full` | Runs full test harness including Kani proofs & benchmarks |
| **New App** | `cargo xtask new-app <name>` | `just new-app <name>` | Scaffolds a new compliant application under `apps/<name>` |
| **Sync Apps** | `cargo xtask sync-apps` | `just sync-apps` | Harmonizes policy files, locks, and cone sections across `apps/*` |
| **Audit Fleet** | `cargo xtask audit-apps` | `just audit-apps` | Verifies fleet-wide compliance with template cone & lock policies |
| **Build App** | `cargo xtask build-app <name>` | `just build-app <name>` | Hermetically compiles and packages `apps/<name>` into `.holo` |
| **Release Fleet**| `cargo xtask release-apps` | `just release-apps` | Builds and releases all apps emitting `FLEET-RELEASE-MANIFEST.json` |
| **Compile Template** | `cargo xtask generate-template` | `just generate-template` | Compiles multiplicity invariant template to `dist/template/` |
| **Verify Template**  | `cargo xtask verify-template` | `just verify-template` | Executes all 8 template acceptance suites |
| **Package Template** | `cargo xtask pack-template` | `just pack-template` | Emits immutable template release archives (`.holo` and `.tgz`) |

> Auto-generated section: regenerate with `python3 scripts/generate-readme.py` (reads `reports/PRIME_HARNESS_REPORT_LATEST.md`).

## Harness Gates

Pre-commit hooks enforce local harness gates prior to commit acceptance:
- **`[HG-01]`** `cargo check + clippy` across core crates.
- **`[HG-02]`** Unit and integration test suites.
- **`[HG-03]`** Bounded model checking via Kani.
- **`[HG-04]`** Criterion regression & throughput benchmarks.
- **`[HG-05]`** Differential replay identity (sampled cases).
- **`[HG-06]`** Documentation drift and link integrity.
- **`[HG-07]`** Gate self-test validation.
- **`[HG-08]`** CI topology simulation.
- **`[HG-09]`** Template enforcement & app fleet conformance (`cargo xtask verify-template`; latest fast run bound 9/9 apps).
- **`[HG-10]`** Compliance verification & continuous authorization.
