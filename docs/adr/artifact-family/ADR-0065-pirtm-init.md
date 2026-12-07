# ADR-0065: `pirtm init` — Project Scaffolding

**Status:** Proposed  
**Date:** 2026-12-05  
**Project:** PRIME / prime-forge (`crates/pirtm/`)  
**Supersedes:** none  
**Related:** ADR-0001 (artifact family), ADR-0009 (two-audit split), ADR-0036 (`av.toml`/`av.lock`), ADR-0066 (`pirtm install`), ADR-0067 (`pirtm doctor`)

## 1. Problem

`pirtm doctor` (criterion 1 of the production gate) requires a scaffolded PIRTM project: `pirtm.toml`, `pirtm.lock` skeleton, `src/`, `.gitignore`, `.github/workflows/ci.yml`, and `chain-verdict.txt` = `NOT_EVALUATED`. No `pirtm init` command exists to produce this scaffold. Running `pirtm doctor` on an unscaffolded machine reports six FAILs; there is no command to reach the state doctor verifies.

## 2. Decision

Add a `pirtm init` subcommand to the `pirtm` CLI that scaffolds a minimal valid PIRTM project in the current directory:

```
pirtm init
```

Artifacts written:
- `pirtm.toml` — project manifest (name, version, toolchain, cone)
- `pirtm.lock` — lockfile skeleton (`pre-build` state per ADR-0036 state machine; pins placeholder until `pirtm install`)
- `src/` — source directory with a placeholder `.pirtm` file
- `.gitignore` — excludes `target/`, `~/.pirtm/`, build outputs
- `.github/workflows/ci.yml` — CI workflow running `pirtm doctor` on every change
- `chain-verdict.txt` — contains `NOT_EVALUATED` (Invariant 3)

The scaffolded project must build (compile cleanly) and `chain-verdict.txt` must be `NOT_EVALUATED`.

## 3. Consequences

### Positive
- `pirtm init && pirtm doctor` reaches a defined state (doctor's six checks are then checkable, though some fail until `pirtm install`).
- The CI workflow is present on scaffold, satisfying doctor's CI-workflow check.
- `chain-verdict.txt` starts as `NOT_EVALUATED`, matching Invariant 3.

### Negative
- `pirtm init` does not install the toolchain; `pirtm install` is a separate command (ADR-0066).
- `pirtm lock` skeleton pins are placeholders; `pirtm install` fills them.

## 4. Does Not Establish
- That the scaffolded project's `.pirtm` source is semantically correct (build = compilation, not verification).
- That `pirtm build` succeeds (requires `pirtm install` first).
- That `pirtm verify` passes (requires `.av` output and lockfile correspondence).

## 5. References
- ADR-0001 — artifact family architecture overview
- ADR-0009 — two-audit split (build vs verify)
- ADR-0036 — `av.toml` schema and `av.lock` state machine (`pre-build` state)
- ADR-0066 — `pirtm install` (toolchain installation)
- ADR-0067 — `pirtm doctor` (environment verification)

## Changelog
| Version | Date | Changes |
|---------|------|---------|
| 1.0.0 | 2026-12-05 | Initial decision: `pirtm init` scaffolds the PIRTM project |
