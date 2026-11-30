# ADR-PT-001: Project-Local LexLean Production Boundary

**Status:** Proposed

**Series:** Post-Trauma Physics LexLean Production

**Depends on:** —

## Context

The post-trauma physics corpus currently consists of theory and control-plane documents. None of its claims are machine-checked, and none of its executable behavior is generated from a verified source. The host `LexLean/` repository provides a closed-lexicon LaTeX-to-Lean 4 compiler with a production realization calculus, but it must not become an implicit source tree for this project. A production implementation therefore needs a hard boundary: one project-local LexLean package, one pinned toolchain, one closed lexicon set, one receipt chain, and no edits to the host compiler or root governance directories.

The existing root `AGENTS.md` requires ADRs, claim tables, and axiom ledgers. The user constraint for this workstream is that all production remains inside `Foundations/Projects/post_trauma/`. This ADR resolves the apparent conflict by creating a project-local governance pair (`docs/` and `artifacts/`) whose contents mirror each other byte-for-byte.

## Decision

### 1. Single production root

Create the LexLean project at:

```text
Foundations/Projects/post_trauma/lexlean/post-trauma/
```

All formal definitions, theorems, production roots, generated Rust, runtime harnesses, receipts, and verification scripts live under `Foundations/Projects/post_trauma/`. The host `LexLean/` checkout is read-only for this workstream and is pinned by commit and toolchain.

### 2. Project manifest

`lexlean/post-trauma/lexlean.toml` shall declare:

```toml
spec = "lexlean/project/1"
language = "1.2"
module_prefix = "PostTrauma"
source_roots = ["src"]
entrypoints = ["src/Main.lex.tex"]
build_root = ".lexlean"
lockfile = "lexlean.lock"
lean_toolchain = "leanprover/lean4:v4.32.1"
```

The toolchain is the LexLean repository pin (`v4.32.1`), not the host Multiplicity pin (`v4.33.0-rc2`). The two toolchains must never be mixed in one build.

### 3. Closed lexicon packages

Every domain token is declared in a project-local glossary package. No semantic module may introduce an undeclared identifier. The initial package set is:

| Package | Purpose |
| :--- | :--- |
| `pt.core@1.0.0` | `Agent`, `Channel`, `Triad`, `Seat`, `Node`, `State`, `Scaled` |
| `pt.physics@1.0.0` | `ExpectationFrame`, `Transport`, `Holonomy`, `Curvature`, `Drift`, `FeedbackOperator` |
| `pt.governance@1.0.0` | `GateState`, `Verdict`, `Interlock`, `KillSwitch`, `Override` |
| `pt.telemetry@1.0.0` | `CapacityCard`, `ConsentState`, `LowerQuantile`, `ProofReceipt` |
| `pt.topology@1.0.0` | `MitosisPlan`, `FederationLink`, `SurplusTransfer` |
| `pt.ai@1.0.0` | `AgentAction`, `ProofWitness`, `JSR`, `BiosemanticPause` |
| `pt.treasury@1.0.0` | `Disbursement`, `DualControl`, `DignityImpact`, `Envelope` |

Each package contains a `lexicon.toml` and versioned entries. Package versions are immutable; a semantic change requires a new package version and an ADR amendment.

### 4. Exact arithmetic, no float proofs

All quantitative reasoning uses an exact fixed-point encoding:

```text
Scaled := Nat
scale  := 1000000        -- 10^6
one    := 1000000
```

A value `x` denotes `x / scale`. Thresholds are integer constants, for example `E_min = 650000`, `kappa_max = 50000`, `c_max = 995000`. No `Float`, `Float32`, or `Float64` literal may occur in a proof path or in a production root that feeds a certificate. Floating-point values may appear only at a sensor boundary, where they must be enclosed by a certified interval before entering `Scaled`.

### 5. Production roots and runtime

Executable behavior is defined by LexLean production roots under `src/`. `lexlean verify` extracts these roots to Rust under `runtime/generated/`. Handwritten Rust is limited to:

- sensor adapters that produce certified `Scaled` intervals;
- OS-level process and signal handling;
- WORM storage and network transport;
- Kani harnesses under `runtime/kani/`.

Handwritten Rust must not re-implement governance decisions. It may only call generated functions whose contracts are verified.

### 6. Project-local evidence

The following directories are authoritative for this project:

```text
post_trauma/docs/                 # ADRs, claim table, axiom ledger
post_trauma/artifacts/            # byte-identical mirrors + receipts
post_trauma/lexlean/post-trauma/expected/build/
post_trauma/lexlean/post-trauma/expected/verify/
post_trauma/runtime/generated/
post_trauma/runtime/kani/
post_trauma/ci/verify.sh
```

`docs/` and `artifacts/` are synchronized by `ci/verify.sh`; a mismatch is a hard failure.

### 7. CI entrypoint

`ci/verify.sh` is the only supported local gate. It shall run, in order:

1. `lexlean check`
2. `lexlean build`
3. `lexlean verify`
4. axiom audit (`#print axioms`-equivalent audit emitted by LexLean)
5. `grep -R "sorry\|admit" src/` must be empty
6. float-literal scan of proof and production paths
7. deterministic rebuild and byte comparison of `expected/`
8. `cargo test` and `cargo kani` for `runtime/`
9. `docs/` ↔ `artifacts/` mirror check
10. receipt SHA-256 verification

Any non-zero step aborts the gate.

## Formal obligations

The project boundary itself is not a mathematical theorem, but it is enforced by the following machine checks:

| Check | Enforcement |
| :--- | :--- |
| Closed lexicon | `lexlean check` rejects undeclared identifiers |
| Toolchain isolation | `lean-toolchain` and `lexlean.lock` pin one version |
| No host edits | `ci/verify.sh` records `git -C LexLean status --porcelain` and fails if non-empty |
| No float proofs | static scan plus `lexlean verify` certificate audit |
| No proof debt | `sorry`/`admit` scan plus axiom ledger reconciliation |
| Mirror integrity | byte comparison of `docs/` and `artifacts/` |

## Acceptance gate

ADR-PT-001 is accepted when:

1. `lexlean/post-trauma/lexlean.toml` exists with the manifest above.
2. `lexlean lock` produces a committed `lexlean.lock`.
3. A minimal `src/Main.lex.tex` imports `pt.core` and proves one closed-lexicon theorem.
4. `lexlean check`, `lexlean build`, and `lexlean verify` exit `0`.
5. `ci/verify.sh` exits `0` from a clean checkout.
6. `docs/PIRTM-README-Claim-Table.md` and `artifacts/PIRTM-README-Claim-Table.md` are byte-identical.

## Consequences

- **Positive:** Reproducible, isolated, auditable production package; no accidental coupling to host Lean development.
- **Positive:** Closed lexicon makes domain drift a compile error rather than a review comment.
- **Negative:** Every new domain term requires a lexicon package version and an ADR amendment.
- **Negative:** Fixed-point encoding requires explicit scale and rounding proofs for every sensor path.
- **Constraint:** The host `LexLean/` tree is read-only; any missing compiler feature must be handled by a project-local lexicon or by a separate ADR against LexLean, not by a local patch.

## Traceability & artifact links

- Source specification: `Post Trauma Physics.tex`, `TRAUMA & POST-TRAUMA OPERATIONAL STATE TRANSITIONS.tex`.
- Host compiler contract: `LexLean/SPEC.md` §17.10–§17.14, §17.17.
- Host project example: `LexLean/projects/core-multiplicity/lexlean.toml`.
- Project ADR index: `docs/adr/README.md`.
- Claim table: `docs/PIRTM-README-Claim-Table.md`.
- Axiom ledger: `docs/PIRTM-axiom-ledger.md`.
