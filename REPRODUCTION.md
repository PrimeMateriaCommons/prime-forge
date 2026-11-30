# Clean-Room Reproduction & Independent Verification Guide
<!-- Complies with ADR-0047: Phase 7 Specification & Audit Protocol -->

This guide specifies the exact, hermetic POSIX shell procedure enabling any independent third party to audit and reproduce PRIME reference artifacts without relying on proprietary or privileged build infrastructure.

---

## 1. Prerequisites & Toolchains

The build environment is pinned hermetically:
- **Architecture**: `x86_64-linux` or `aarch64-linux`
- **Rust Toolchain**: `rustc 1.82.0+` (or pinned in `rust-toolchain.toml`)
- **Node.js**: `v20.x+` (for `prism-code` CLI verification)
- **Lean 4**: Upstream community release `leanprover/lean4:v4.12.0` (zero downstream kernel patches required)

---

## 2. Step-by-Step Clean-Room Verification

### Step 1: Re-verify Proof Certificates Standalone
Verify candidate certificates against target artifacts using only the auditable, minimal TCB checker (`prime-cert-checker`):

```bash
cd crates/prime-core
cargo test -p prime-core
```

### Step 2: Clean-Room Bit-for-Bit Rebuild
Rebuild the reference core from clean source:

```bash
cargo build --release -p prime-core
```

Verify that the emitted WebAssembly reference binary matches the published content-addressed digest:
```bash
sha256sum target/release/libprime_core.rlib
```

### Step 3: SLSA Level 3 Provenance & SBOM Inspection
Inspect the cryptographic In-Toto SLSA Level 3 attestation and SPDX 3.0 / CycloneDX SBOM:
- Builder Identity: `https://github.com/PRIME-Framework/slsa-builder@v1`
- Provenance Type: `https://slsa.dev/provenance/v1`
- Attestation Subject: `core-wasm@1` + `.holo` container package

### Step 4: Upstream Lean 4 Kernel Axiom Verification
Execute Lean's native `#print axioms` over the formal modules:
```bash
# Verify no sorryAx or native_decide appears in load-bearing proofs
lake exe gate-scan --policy policy.toml
```

---

## 3. Machine-Checked Audit Guarantees
- **TCB Containment**: Checker and formal IR semantics remain isolated from compilers/frontends.
- **Contractivity Invariant**: $SCALE\_GOLDILOCKS = 2^{40}$, $r(\Lambda) < 1.0$ strictly enforced.
- **SLSA Level 3 Compliance**: Built in hermetic container with non-falsifiable provenance.
