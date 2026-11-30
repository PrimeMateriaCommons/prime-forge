# ADR-0001: Milestone 1 — Integration of Minimal Activation into Release Manifest

- **Status**: Proposed
- **Date**: 2026-11-27
- **Milestone**: M1 (Version 0.2.0-m1)
- **Scope**: `RELEASE.md` and `ACTIVATION.md`
- **Deciders**: Formal Methods Steward, Crate Maintainers, Governance Kernel

## Context
`RELEASE.md` previously documented the ADR-NNNN cone-carrier proposal in isolation. However, `ACTIVATION.md` (Revision 2) provides the normative minimal-activation specification: moving from brittle, kit-based managed-section mutations (`AGENTS.md` / `template.lock` conflicts) to a decoupled model requiring only a README declaration and folder placement.

## Decision
Incorporate `ACTIVATION.md` directly into the release governance manifest (`RELEASE.md`):
1. **Coupling Decomposition**: Explicitly separate Governance Activation (authorized owner), Structural Activation (cone root hash declared in README), and Project Content.
2. **Resolution of External Instruction Locks**: Deprecate the multi-artifact append pattern that created false conflicts between SHA-256 and BLAKE3 pins.
3. **Precondition Ratchet**: Establish Preconditions P9 (removal of multi-artifact writes), P10 (closing external-instruction-lock actions), and P11 (README format normative specification) as non-bypassable gates for release qualification.

## Consequences
- **Positive**: Eliminates kit-induced merge conflicts and ensures production release manifests reflect prospective build-time constraints rather than retrospective post-hoc scans.
- **Negative / Residual**: Current templates still generate multi-artifact files until P9 is fulfilled; release status remains strictly `NOT_EVALUATED`.
