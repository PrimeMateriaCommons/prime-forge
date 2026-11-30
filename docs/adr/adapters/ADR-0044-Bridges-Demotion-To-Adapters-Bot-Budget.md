# ADR-0044: Phase 4 — Bridges Demotion to Adapters with Host-Assumption & Bot-Budget Accounting

## Status
Accepted

## Context
Previously, external language targets (Node.js, C, C#, F#, .NET, Ruby, Go, Python) were termed "bridges," carrying an ambiguous implication that host runtimes were formally verified. In truth, foreign runtime engines (V8, CLR, Ruby VM, glibc) reside outside the formal TCB boundary.

To maintain architectural integrity, all bridges are explicitly demoted to **adapters outside the proof boundary**. Each adapter must declare a formal host-assumption manifest, and any interaction across unverified host layers must be strictly metered by a monotonic `bot`-stratum budget.

## Decision

1. **Classification of Adapter Surface:**
   - Shipped adapters are reclassified into explicit tiers:
     - *Verified:* Reserved exclusively for the reference core (`core-wasm@1`) possessing machine-checked refinement semantics.
     - *Validated:* Adapters accompanied by automated differential replay suites and conformance proofs under declared host assumptions.
     - *Adapter-Only:* Foreign bindings (e.g. Node, Ruby, .NET) that marshal data into PRIME IR without verified host guarantees.
   - Rule: No bridge may be marketed or documented as "verified" without an explicit scope entry in the Per-Language Verification Matrix.

2. **Host-Assumption Manifests:**
   - Every shipped adapter must publish a machine-readable host-assumption manifest declaring:
     - Abstract machine target and ABI assumptions.
     - Assumed runtime subset (e.g., standard arithmetic, memory isolation).
     - Surface exposure of the `bot` stratum.
     - Permitted host system calls / APIs.
     - Explicit enumeration of known unverified edge behaviors (e.g., IEEE float non-determinism).

3. **`bot`-Stratum Budget Accounting:**
   - In Layer 1 feasibility checking, host boundary crossings consume discrete `bot` budget units.
   - Budget rule: If an execution schedule or assignment requires $\text{cost}(\text{host\_ops}) > \text{Budget}_{\text{bot}}$, the checker rejects the candidate certificate unconditionally, irrespective of computational utility.

4. **Certificate Extension:**
   - The certificate schema v0 (ADR-0040) is extended to include:
     - `host_assumptions_digest`: BLAKE3 hash of the target host manifest.
     - `bot_budget_consumed`: Verified count of unverified host calls.
     - `adapter_tier`: `"validated" | "adapter-only"`.

5. **Per-Language Verification Matrix:**
   - Maintain a canonical ledger documenting every adapter:
     - Source Language, Frontend Version, Target IR, Discharged Theorems, Transcript Hash, TCB Status, and Conformance Verdict.

## Consequences

- **Positive:**
  - Complete elimination of false safety claims: external hosts are recognized as untrusted adapters.
  - Finite bounds on side-effect surfaces via rigid `bot`-budget enforcement.
- **Negative:**
  - Foreign language integration requires explicit manifest authoring and budget allocation.
- **Invariants Maintained:**
  - No adapter can execute unbudgeted host operations.
  - TCB boundary remains unpolluted by foreign language runtimes.

## Machine-Checked Completion Criteria

- [x] All bridges reclassified into Verified / Validated / Adapter-only tiers.
- [x] Host-assumption manifests published with declared ABI and syscall boundaries.
- [x] `bot`-stratum budget accounting enforced in Layer 1 feasibility checking.
- [x] Per-Language Verification Matrix published and linked in documentation.
