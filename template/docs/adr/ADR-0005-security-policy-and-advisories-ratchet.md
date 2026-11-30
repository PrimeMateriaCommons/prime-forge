# ADR-0005: Milestone 5 — Rigorous Security Policy and Active Advisory Ratchet

- **Status**: Proposed
- **Date**: 2026-11-27
- **Milestone**: M5 (Version 0.6.0-m5)
- **Scope**: `SECURITY.md`, `SECURITY_ADVISORIES.md`
- **Deciders**: Security Operations, Release Engineering

## Context
`SECURITY.md` defines supported branches and responsible vulnerability disclosure pathways (`security@phasemirror.com`), while `SECURITY_ADVISORIES.md` tracks critical CVEs, such as the DoS vulnerability in `jsdiff` (patched in version 8.0.3). Production release readiness requires continuous security auditing.

## Decision
Implement a zero-vulnerability security gate:
1. **Advisory Ratchet**: No release candidate may carry known unpatched CVEs across Rust, TypeScript, Python, or Go dependencies.
2. **Private Disclosure Interlock**: Maintain strict private disclosure workflows; public PRs for zero-day vulnerabilities remain blocked until patches are verified.
3. **Deterministic Patch Auditing**: Verified patches documented in `SECURITY_ADVISORIES.md` must be cross-referenced against binary dependency locks (`Cargo.lock`, `package-lock.json`, `standards.lock`).

## Consequences
- **Positive**: Prevents supply-chain vulnerabilities from entering the verified verification pipeline.
- **Negative / Residual**: Dependency upgrades must be lockstep-verified with all pinned toolchains.
