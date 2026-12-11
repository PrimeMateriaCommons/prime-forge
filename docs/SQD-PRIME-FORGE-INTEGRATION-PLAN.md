# Plan: Production-Grade Integration of SQD v2 with prime-forge

**Status:** Proposed — entry gate for ADR-0053
**Date:** 2026-12-10
**Source:** `docs/Signature Quantum Data Architecture Review.md` (SQD v2 spec)
**Scope:** Integrate SQD v2 (C-SQD / Q-SQD / Signed Envelope) into the `.av` artifact family and the CSL Gate (gate-decide), with TPM 2.0/HSM attestation, ML-DSA-87 PQC seals, and ZK decoupling (PWEH).

## 1. Objective

Extend prime-forge from classical verifiable compute to hybrid quantum-classical verifiable compute by:

1. Upgrading the `.av` manifest with an SQD Signed Envelope (C-SQD + Q-SQD + TPM attestation).
2. Upgrading the CSL Gate (`gate-decide`) into the ALP Gate enforcing the five mandatory assertions.
3. Implementing `sqd.lean` with the five mechanized proofs.
4. Adding `av check --quantum`.
5. Wiring PWEH + ZK decoupling (Poseidon2/BN254, ~5,087 R1CS gates).

## 2. Phase Breakdown

### Phase 0 — Foundations & TCB Boundary (ADR-0040 alignment)
- Declare SQD primitives as conditionally trusted (QPU orchestrator, TPM AK).
- Publish threat model additions (orchestration malfeasance, physical QPU dynamics).
- TCB: Lean kernel, rustc, TPM 2.0/HSM, calibration DB, TRNG, SHA-256/SHA3-384, governance PKs.

### Phase 1 — `sqd.lean` Formalization
- Implement five proofs:
  1. C-SQD Microstate Injectivity.
  2. Q-SQD Feasibility Lemma (`lambda * se_k < 1/(2B)`).
  3. Boundary Consistency (`d_k < lambda * se_k`).
  4. Union-Bound Error Accounting.
  5. Governance Gate Invariant Preservation.
- Extract build constants (`SQD_B_DEFAULT=50`, `SQD_LAMBDA_GUARD_SCALED=20000`, `SQD_MAX_WEIGHT=2`, `SQD_N_MIN=100000`).
- Differential fuzzing: Lean extracted vs Rust `sqd.rs`.

### Phase 2 — `.av` Manifest v2 (SQD Envelope)
- Add `Q-SQD` block: `q_k`, `unstable[]`, `se_k`, calibration id, firmware hash.
- Keep `content_hash` = C-SQD checksum (`SHA256(canonical(e))`).
- Add TPM quote fields: `pcr_new`, `ak_pub`, `nonce_eta`, signature.

### Phase 3 — ALP Gate in `gate-decide`
- Five assertions: signature authenticity, structural well-formedness, stability (unstable empty), firmware/calibration integrity, constants parity.
- Fail-closed: halt pipeline, revoke token, record audit fault on any failure.
- `SILENCE_QUANTUM_NOISE` halt code.

### Phase 4 — `av check --quantum`
- Parse Q-SQD block, validate TPM quote, assert `unstable` empty, constants parity.
- Exit codes + machine-readable JSON for CI.

### Phase 5 — PWEH + ZK Decoupling
- Host verifier (Rust) validates ML-DSA-87 before ZK proof gen.
- ZK circuit: Poseidon2 over BN254, ~5,087 R1CS gates for state transitions.
- Host verifier is critical trust boundary; document.

### Phase 6 — Client Dual Signature Station
- Analog wet-ink canvas + WASM ML-DSA-87 seal (FIPS 204, ML-DSA-87).
- Hybrid ECDSA P-256 wrapper for legacy fallback.
- 180s auto-purge: Slate→Amber→Crimson→purge, `SIGNATURE_SESSION_EXPIRED_PURGE`.
- Append-only hash chain ledger anchored to TPM NV counters.

### Phase 7 — Physical QDS Optical Layer (optional, fail-closed fallback)
- Three-party QDS (Alice/Bob/Charlie), thresholds `s_1 < s_2`.
- QBER bound; abort to ML-DSA-87 if exceeded.

## 3. Seven Mandatory Deployment Gates (from SQD v2)

1. Predicate Verification Gate.
2. Formal Verification Artifact Gate.
3. Hardware RoT Audit Gate.
4. PQC Client Migration Gate.
5. Ledger Anchoring Gate.
6. Empirical Noise Calibration Gate.
7. Documentation Source Policy Gate (deprecate Google Drive refs → NIST FIPS).

## 4. Entry / Exit Criteria

- Entry: ADR-0053 accepted; `sqd.lean` skeleton compiles.
- Exit: `av check --quantum` passes on reference `.holo`; differential fuzzing green; ALP gate rejects synthetic noisy envelope.

## 5. Risks

- Host verifier compromise bypasses ZK (documented trust boundary).
- Q-SQD is not full tomography; scope limited.
- Empirical calibration required; analytical approximations insufficient.
- Auto-purge is hygiene, not forensic protection.

## 6. Deliverables

- `crates/sqd/` (Rust) + `lean/SQD.lean`.
- `docs/adr/adapters/ADR-0053-*.md`.
- `av check --quantum` CLI flag.
- Updated `.av` schema + `.holo` envelope v2 spec.
- Differential fuzz harness.
