# ADR-0066: `pirtm install` — Toolchain Installation

**Status:** Proposed  
**Date:** 2026-12-05  
**Project:** PRIME / prime-forge (`crates/pirtm/`)  
**Supersedes:** none  
**Related:** ADR-0065 (`pirtm init`), ADR-0067 (`pirtm doctor`), ADR-0006 (lockfile state machine)

## 1. Problem

`pirtm init` scaffolds `pirtm.lock` with placeholder pins. `pirtm doctor` requires the Lean 4 pin and Kani pin to match `pirtm.lock` (criterion 1 of the production gate). No `pirtm install` command exists to populate `~/.pirtm/` with the pinned toolchain. Running `pirtm doctor` after `pirtm init` reports FAIL on the pin checks; there is no command to reach the passing state.

## 2. Decision

Add a `pirtm install` subcommand to the `pirtm` CLI that installs the toolchain declared in `pirtm.lock` into `~/.pirtm/`:

```
pirtm install
```

Artifacts installed into `~/.pirtm/`:
- Lean 4 toolchain (version from `pirtm.lock`'s `[toolchain].lean`)
- Kani toolchain (version from `pirtm.lock`'s `[toolchain].kani`)
- The `pirtm` crate (built from the declared version)
- `gate-decide` binary (built)
- Per-target generator adapters (`prime_wasm`, `prime_elf`, and per-language generators)

`pirtm install` reads `pirtm.lock` and writes the pins into `~/.pirtm/`, making `pirtm doctor`'s pin checks pass.

## 3. Consequences

### Positive
- `pirtm init && pirtm install && pirtm doctor` reaches PASS on a clean machine (all six checks).
- Toolchain pins are version-pinned in `pirtm.lock`; `pirtm install` installs exactly those versions (reproducible environment).
- `~/.pirtm/` is the single toolchain directory; no implicit network in the build path after installation.

### Negative
- `pirtm install` does not build the project or run `pirtm build`; those are separate commands.
- Pin values come from `pirtm.lock`; if `pirtm.lock`'s pins are wrong, `pirtm install` installs the wrong toolchain (garbage in, garbage out).

## 4. Does Not Establish
- That the installed toolchain is semantically correct (installation = acquisition, not verification).
- That `pirtm build` succeeds (requires source + lockfile correspondence).
- That `pirtm verify` passes (requires `.av` output).

## 5. References
- ADR-0006 — lockfile state machine
- ADR-0065 — `pirtm init` (project scaffolding)
- ADR-0067 — `pirtm doctor` (environment verification)

## Changelog
| Version | Date | Changes |
|---------|------|---------|
| 1.0.0 | 2026-12-05 | Initial decision: `pirtm install` installs the pinned toolchain |
