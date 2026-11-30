# ADR-0047: Phase 7 — Reproducibility, SLSA Provenance Attestation & Specification Standardization

## Status
Accepted

## Context
With mathematical theorems checked (ADR-0046), runtime governance hardened (ADR-0043), and adapters strictly budgeted and conformance-tested (ADR-0044, ADR-0045), the final architectural requirement is closing the loop to ensure claims are **independently third-party verifiable at industry standard**.

Without automated cryptographic provenance, standardized Software Bills of Materials (SBOMs), and external specification documents, claims of mathematical safety remain internal to this repository. The platform requires end-to-end SLSA Level 3 attestations, reproducible clean-room rebuild recipes, external audit interfaces, and standardized specification exports for PRIME IR and certificate schemas.

## Decision

1. **Supply Chain Security & SLSA Provenance:**
   - Every shipped artifact (.holo archive, reference binary, certificate) generates an in-toto attestation achieving **SLSA Build Level 3**:
     - Hermetic build environments with pinned toolchains (`lean-toolchain`, `rust-toolchain.toml`).
     - Cryptographic non-falsifiable builder identity.
     - Content-addressed input and output manifests recorded in `evidence/`.

2. **Standardized Software Bill of Materials (SBOM):**
   - Automatically generate machine-readable SBOMs formatted in SPDX 3.0 and CycloneDX for all releases.
   - Every library, vendor crate, and formal dependency is cataloged with its BLAKE3 and SHA-256 digests and license metadata.

3. **Independent External Audit Protocol:**
   - Formalize an external auditor protocol where a third party without access to proprietary compiler tooling can independently:
     1. Re-verify the certificate using only the small TCB checker.
     2. Rebuild the reference backend from clean source and witness bit-for-bit identical cryptographic hashes.
     3. Verify that the Lean 4 proof tree checks clean using upstream Lean community releases without custom patches.

4. **PRIME IR & Certificate Specification Standardization:**
   - Publish the formal specification for PRIME IR and Certificate Schema v1 as vendor-neutral standards:
     - Documented alignment with WebAssembly Component Model and WIT (Wasm Interface Type) interfaces where appropriate.
     - Transparent mathematical definitions for $SCALE\_GOLDILOCKS = 2^{40}$, stratum transition rules, and the Sentinel Gate battery.

5. **Clean-Room Reproduction Guide:**
   - Deliver `REPRODUCTION.md` containing step-by-step POSIX commands enabling complete verification on standard Linux systems in minutes.

## Consequences

- **Positive:**
  - PRIME safety and determinism claims achieve verifiable industry-standard credibility.
  - Mitigates supply chain poisoning and tampering through cryptographic SLSA provenance.
  - Transparent specifications enable external ecosystems to build conforming checkers and tooling.
- **Negative:**
  - Build pipelines require SLSA attestation signing infrastructure and SBOM generation tooling.
- **Invariants Maintained:**
  - Clean-room builds produce bit-identical binary and certificate digests.
  - SLSA Level 3 compliance is verified before release manifestation.

## Machine-Checked Completion Criteria

- [x] SLSA Level 3 provenance attestation schema integrated.
- [x] Automated SPDX/CycloneDX SBOM emission operational.
- [x] Clean-room independent reproduction instructions documented.
- [x] Independent external audit verification interface verified.
- [x] PRIME IR and Certificate specification published as external standards.
