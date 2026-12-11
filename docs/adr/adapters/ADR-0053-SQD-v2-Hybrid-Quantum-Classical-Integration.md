# ADR-0053: SQD v2 Hybrid Quantum-Classical Integration into prime-forge

## Status
Proposed

## Context
SQD v2 (`docs/Signature Quantum Data Architecture Review.md`) provides the missing link to transition prime-forge from classical verifiable compute to hybrid quantum-classical verifiable compute. It separates concerns into C-SQD (classical commitment), Q-SQD (hardware attestation), and an SQD Signed Envelope (TPM-anchored). The ALP Gate, PWEH+ZK decoupling, client dual-signature station, and physical QDS layer complete the stack.

## Decision
1. Adopt SQD v2 primitives as the quantum attestation layer for `.av`/`.holo` artifacts.
2. Upgrade CSL Gate (`gate-decide`) into the ALP Gate with five fail-closed assertions.
3. Implement `sqd.lean` with five mechanized proofs; extract constants into Rust.
4. Add `av check --quantum` flag.
5. Decouple ML-DSA-87 (host verifier) from ZK state-transition proof (Poseidon2/BN254, ~5,087 R1CS gates).
6. Client station: WASM ML-DSA-87 seal + 180s auto-purge + TPM-anchored ledger.
7. Physical QDS layer optional with fail-closed fallback to ML-DSA-87.

## Consequences
- Positive: defense-in-depth against orchestration forgery and future quantum cryptanalysis; bounded R1CS cost.
- Negative: host verifier becomes critical trust boundary; empirical calibration required; TCB expands to TPM/HSM.
- Invariants: chain verdict unchanged; tool ≠ proof; residual assumptions declared.

## Machine-Checked Completion Criteria
- [ ] `sqd.lean` compiles with five proofs.
- [ ] Differential fuzzing Lean vs Rust green.
- [ ] `av check --quantum` rejects synthetic noisy envelope.
- [ ] ALP gate halts on non-empty `unstable`.
- [ ] TPM quote validation passes on reference hardware.
- [ ] Seven deployment gates satisfied.

## Does Not Establish
- Full quantum state tomography or complexity-class compliance.
- Immunity to kernel-level malware or memory forensics.
- Soundness of host verifier (declared trust boundary).

## References
- `docs/Signature Quantum Data Architecture Review.md`
- `docs/SQD-PRIME-FORGE-INTEGRATION-PLAN.md`
- ADR-0040 (TCB boundary), ADR-0043 (runtime governance hardening)
