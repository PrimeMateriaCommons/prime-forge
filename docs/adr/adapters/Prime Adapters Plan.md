# Phased PRIME Plan

The plan is ordered so that the **trust anchor and decisive proof of value come first**, bridges are demoted to adapters, and formal depth increases only after the architecture is stable. Each phase has a hard exit gate; a phase is not complete until every criterion is met and documented.

## Guiding decisions carried into the plan

- **The PRIME checker and IR are the trust anchor.** Generators, frontends (including `prime-rustc`), and bridges are untrusted until their output is validated.
- **One verified reference backend** (bare metal or `core-wasm@1`) is the reference implementation. Bridges do not define the roadmap.
- **Bridges are adapters outside the proof boundary**, with host-assumption manifests and `bot`-budget accounting.
- **Proof-carrying code** is the delivery model: every artifact carries a machine-checkable certificate.
- **One decisive domain demonstration** decides whether the thesis holds before further breadth is invested.

---

## Phase 0 — Foundations and Trust Declaration

**Goal:** make the architecture auditable on paper before writing more code.

**Work:**
- Publish the threat model: who uploads, who executes, which parsers, what privileges, what is trusted, what is out of scope.
- Publish the TCB declaration: checker = trusted; IR semantics = trusted; generators/frontends/bridges = untrusted; runtime monitors = conditionally trusted with declared assumptions.
- Draft the PRIME IR formal semantics: types, memory model, fixed-point arithmetic (`SCALE_GOLDILOCKS = 2^40`), error model, stratum rules, `ValidCall`.
- Draft the certificate format v0: fields, artifact binding (source/IR/binary/proof hashes), host-assumption set, stratum, proof obligations discharged, checker verdict.
- Define the `bot`-stratum budget: how many unverified host interactions an assignment may consume.
- Define the per-language verification matrix schema.

**Completion criteria:**
- Threat model, TCB declaration, IR semantics draft, certificate schema, and `bot`-budget definition are published and reviewable by an external party.
- A reviewer can answer, from these documents alone: what is proved, what is assumed, what is trusted.
- No phase proceeds until the TCB declaration is stable enough that later work does not silently expand it.

---

## Phase 1 — Verified Reference Core

**Goal:** one verified backend, one independent checker, proof-carrying artifacts, reproducible builds.

**Work:**
- Commit to a single reference backend (recommend `core-wasm@1`, import-free; bare metal as the long-term alternative).
- Implement the **independent checker** (small, auditable, in the TCB). Checker validates certificates against artifacts.
- Implement proof-carrying emission: every artifact emits a certificate; the checker accepts or rejects.
- Expand the Sentinel Gate per backend: imports/exports, custom sections, `start` behavior, memory growth, RWX segments, relocations, entry point, endianness, fixed-point overflow, data segments, malformed headers.
- Install reproducible builds: pinned toolchains, content-addressed hashes, deterministic layout.

**Completion criteria:**
- Reference backend produces **bit-reproducible** artifacts from a clean environment.
- Checker **accepts** valid artifacts and **rejects** invalid ones across the full expanded Sentinel Gate suite, including the four mandatory tests (positive `||G||_1 = 0.5`, boundary `= 1.0`, near-miss `= 1.0 − 10⁻⁶`, negative `= 2.0`) plus the new backend-specific negatives.
- Certificate verification works **standalone** — a third party can verify without trusting the generator, the build system, or the bridges.
- No artifact in the reference pipeline executes if its certificate fails.

---

## Phase 2 — Decisive Domain Demonstration

**Goal:** prove PRIME's guarantees are non-negotiable in a chosen domain before investing further.

**Work:**
- Select one domain. Recommended candidates: **SaMD/robotics/control** (contractivity as safety argument) or **deterministic AI inference kernels** (bit-identical determinism as the guarantee).
- Build one demonstration where the compile-time spectral admission `r(Lambda) < 1 − ε` is the *safety case*, not an empirical claim.
- Produce a public comparison: C, .NET, Node, Ruby produce divergent results on the same fixed-point workload; PRIME produces one bit-identical answer across platforms.
- Package the demonstration as a `.holo` artifact with a certificate a third party verifies in minutes.
- Measure performance and confirm it is acceptable for the domain.

**Completion criteria:**
- External party independently verifies the certificate in minutes.
- Documented comparison shows at least one guarantee (contractivity, determinism, stratum capability) that **no other stack in the comparison can provide**.
- Performance is within the domain's acceptable budget, or the gap is documented with a plan.
- **Decision gate:** if this demonstration is not compelling, re-scope the domain before Phase 3. Do not proceed on breadth alone.

---

## Phase 3 — Runtime Governance Hardening

**Goal:** turn the runtime monitors from design into calibrated, tested enforcement.

**Work:**
- Implement PWEH with calibrated `Xi_max`; measure false positives and false negatives.
- Implement WardMonitor with calibrated `rho` thresholds (warn 0.85, halt 1.0); test kill paths.
- Implement the Adversarial Digital Twin **or** publish a documented deferral with rationale and a narrower substitute.
- Enforce W^X in the runtime; enforce import-free execution; enforce capability allowlist.
- Test adversarial cases: unauthorized `mmap`, non-contractive jumps, unverified syscalls, certificate mismatch.

**Completion criteria:**
- PWEH and WardMonitor thresholds are calibrated with **published FP/FN data**.
- Kill paths are tested end-to-end; a breach triggers termination within the declared latency.
- Runtime overhead is measured and within the domain budget from Phase 2.
- Adversarial test suite passes; failures are documented as either fixed or declared out-of-scope.

---

## Phase 4 — Bridges as Adapters (Demotion)

**Goal:** reframe existing modules (Node, C, C#, F#, .NET, Ruby) as adapters outside the proof boundary.

**Work:**
- Reclassify every bridge: verified vs. validated vs. adapter-only.
- Publish a **host-assumption manifest** per backend: abstract machine, ABI, runtime subset assumed, `bot`-stratum surface, permitted syscalls/APIs, known gaps.
- Enforce `bot`-budget accounting in Layer 1 feasibility: assignments exceeding budget are rejected regardless of cost.
- Extend the certificate to include the host-assumption set and the bridge's cone contribution.
- Publish the **per-language verification matrix** (source, frontend pin, IR target, proof obligations, transcript hash, TCB entries, certificate, conformance status).

**Completion criteria:**
- Every shipped bridge emits a certificate with a host-assumption manifest.
- `bot` budget is enforced; over-budget assignments are rejected by the checker.
- Per-language verification matrix is published and shows **explicitly which theorem each backend carries** and under which host assumptions.
- No bridge is described as "verified" without its matrix entry stating scope.

---

## Phase 5 — Cross-Language Conformance and Differential Testing

**Goal:** make multi-backend composition evidence-based, not assumed.

**Work:**
- Build the cross-language conformance suite: single PRIME IR programs, defined semantics, all backends must agree bit-for-bit where determinism is claimed.
- Fixed-point determinism corpus across `SCALE_GOLDILOCKS = 2^40`.
- Contractivity accept/reject parity across backends.
- Stratum legality parity: `ValidCall` decisions identical across backends.
- Parser-differential fuzzing for polyglot carriers (PNG/JPEG/DICOM/BMP) across image viewers and loaders.
- Fuzz backends with `wasm-smith`/AFL/libFuzzer.

**Completion criteria:**
- Conformance suite passes; every divergence is either fixed or declared out-of-scope with rationale.
- Fuzzing results published; no unresolved high-severity findings in the reference backend or checker.
- The `bot`-budget model is validated against observed host interactions.

---

## Phase 6 — Formal Verification Deepening

**Goal:** raise the strength of the guarantees now that the architecture is stable.

**Work:**
- Formally specify the Layer 1 feasibility oracle.
- Machine-check the **composition theorem**: contractive modules compose contractively under stated coupling conditions (`r(Lambda_1 · Lambda_2) < 1 − ε`).
- Produce a **refinement proof** for at least one backend on a declared semantic fragment (reference backend first).
- Run the **trust-base cone audit** for LexLean/PrismPM: pin toolchains, measure axioms, eliminate `native_decide` in load-bearing proofs, deploy the independent Gate 3 scanner.
- Separate Layer 1 (verified feasibility) from Layer 2 (empirical selector) in the codebase and in the certificate.

**Completion criteria:**
- Composition theorem machine-checked and reproducible.
- Refinement proof for the reference backend on a declared fragment.
- Cone audit published; no un-audited axioms in load-bearing proofs; Gate 3 scanner verdicts recorded.
- Layer 1 / Layer 2 separation is enforced in code, and certificates record the cost-model version used.

---

## Phase 7 — Reproducibility, Audit, and Standardization

**Goal:** make the claims third-party verifiable at industry standard.

**Work:**
- SLSA attestations, SBOM (SPDX/CycloneDX), in-toto provenance.
- Independent external audit of the checker, the reference backend, and the certificate format.
- Standardize the PRIME IR and certificate format for external consumption (aligned with WIT/Component Model where sensible).
- Publish the reproduction guide: clean-environment rebuild, checker run, certificate verification.

**Completion criteria:**
- Reproducible build from a clean environment, verified by an external party.
- SLSA level achieved and documented; SBOM published.
- Independent audit report published with findings addressed or explicitly accepted.
- Spec and certificate format published; at least one external party has verified a PRIME artifact independently.

---

## Cross-Phase Controls (apply throughout)

- **TCB discipline:** any change that expands the TCB requires an explicit decision record and a re-run of the cone audit.
- **No claim without evidence:** no backend, bridge, or monitor is described as "verified" without a matrix entry stating scope and host assumptions.
- **Negative tests are mandatory:** every phase's acceptance requires the Sentinel Gate's boundary, near-miss, and negative cases on the affected component.
- **Cost-model versioning:** the empirical layer is versioned and recorded in certificates; the verified layer never depends on it.
- **Dual-use review:** polyglot construction content is reviewed for defensive framing before publication.

## What this plan deliberately postpones

- Full refinement proofs for every backend (Phase 6 covers the reference backend; others follow).
- Additional frontends beyond Rust and the reference path until Phase 4.
- Broad ecosystem adoption work until Phase 7 publishes a verifiable artifact.
- GraalVM-style unified runtime — explicitly out of scope; PRIME does not need a single runtime.

## Bottom line

The plan puts the **checker, certificate format, and one decisive domain demonstration** ahead of breadth. Bridges survive as adapters with explicit host-assumption manifests and `bot` budgets; they no longer define the roadmap. Formal depth (composition theorem, refinement, cone audit) is earned after the architecture is stable. Reproducibility and independent audit close the loop so "best-in-class resources" becomes "third-party-verifiable best practice."
