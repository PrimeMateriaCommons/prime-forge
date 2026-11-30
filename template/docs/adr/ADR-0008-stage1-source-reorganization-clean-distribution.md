# ADR-0008: Stage 1 — Source Reorganization, Core Separation, and Clean Distribution Path

- **Status**: Proposed
- **Date**: 2026-11-28
- **Milestone**: M8-Stage1 (Version 0.8.1-s1)
- **Scope**: Repository structure, `template/`, `core/`, `dist/`
- **Deciders**: Systems Architect, Formal Methods Steward, Template Maintainer

## Context
The repository currently maintains a nested directory structure at `template/template/` that holds both the core cone-carrier implementation (`cone_carrier.py`, `gate3_checker.py`, `model/ConeModel.lean`) and consumer template seed files (`README.md`, `stdlib-manifest.json`). This nesting creates conceptual ambiguity, naming stutter (`template/template`), and runs counter to Rule R1 (the Immutability Mandate), which requires release artifacts to be compiled outputs rather than hand-maintained source trees.

Furthermore, `run_audit.py` currently binds directly to this nested folder (`TEMPLATE_DIR = BASE_DIR / "template"`), conflating development source files with the prospective production distribution.

## Decision
Refactor the workspace to decouple source machinery from compiler distribution targets:
1. **Source Separation**: Relocate the cone-carrier engine and formal correspondence models from `template/template/` to dedicated top-level source directories:
   - `core/` (or `carrier/`): contains `cone_carrier.py`, `gate3_checker.py`, and runtime enforcement routines.
   - `model/`: unified location for formal Lean correspondence proofs (`ConeModel.lean`).
2. **Scaffold Decoupling**: Move canonical consumer template seeds and declarations to `scaffold/prism-default/`.
3. **Dedicated Distribution Target (`dist/template/`)**:
   - Establish `dist/template/` as the transient, compiler-emitted release target directory.
   - Add `dist/` to `.gitignore` to prevent committing generated distribution code.
4. **Harness Binding Update**: Update `run_audit.py` to point `TEMPLATE_DIR` to `dist/template/` after triggering an automated generation pass.

## Completion Criteria
- [ ] Nested directory `template/template/` is dismantled.
- [ ] Core execution engines exist cleanly under `core/` (`cone_carrier.py`, `gate3_checker.py`).
- [ ] Scaffolds and blueprints reside under `scaffold/`.
- [ ] `dist/` is added to `.gitignore`.
- [ ] No broken imports in `tests/test_t*.py` or `run_audit.py`.

## Consequences
- **Positive**: Eliminates directory stutter and establishes a strict, clean separation between authoring source code and compiled release artifacts.
- **Negative / Residual**: Requires updating relative path bindings across existing acceptance test harnesses.
