# ADR-0001: Production-Grade Adapter Revision

## Status
Proposed

## Context
Adapters under `/run/media/multiplic/AGI/prismagi/mount/PRIME/adapters` are machine-generated. Industry best practices require reproducible builds, tests, lint/typecheck, and versioned interfaces.

## Decision
Adopt a standard toolchain per adapter: build, test, lint, typecheck, and document. Keep generated code under `src/`, expose a stable CLI/API, add CI checks, and version breaking changes.

## Consequences
- Consistent quality gates across adapters.
- Higher maintenance cost but lower regression risk.
