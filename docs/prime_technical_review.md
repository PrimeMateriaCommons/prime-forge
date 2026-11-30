# Preliminary technical review and remediation register
**PRIME Kernel / PIRTM Original / Phase Mirror**  
Review date: 2026-11-29  
Status: Preliminary; open for maintainer response

Ryan, thank you for sharing the source and clarifying that the underlying mathematical engines are distinct from the application layer. This register is intended to support constructive review and remediation. I recognize the substantive language infrastructure, exact rational arithmetic, formal state-transition models and genuine verification tooling present in the materials. Some findings may be known limitations, intentionally mocked components or superseded paths. Please identify those cases and provide the corresponding source and evidence.

## Scope and interpretation
The review covers the pinned repository snapshots below and the supplied Phase Mirror archive. PIRTM and PRIME findings are source-derived; the full builds, Lean proofs, Kani runs and runtime suites were not independently executed. Selected Phase Mirror functions were exercised in isolation with controlled dependencies, not through a deployed application. No finding asserts intentional misrepresentation or AI authorship. Severity is preliminary and reflects the consequence **if the affected path is relied upon for operational certification**, not a completed production security audit. All findings are open pending maintainer review.

Companion visual brief: [PDF graphics](prime_mathematical_evidence_graphics.pdf).

## Findings summary
| Project | Critical | High | Medium | Total |
|---|---:|---:|---:|---:|
| PIRTM Original | 3 | 6 | 0 | 9 |
| PRIME Kernel | 2 | 4 | 1 | 7 |
| Phase Mirror | 5 | 3 | 0 | 8 |
| **Total** | **10** | **13** | **1** | **24** |

## 1. PIRTM Original
Source: https://github.com/PrimeMateriaCommons/pirtm-original  
Reviewed commit: `42104b0c5c6526869a27c9fe1c05502287b00e80`

### PIRTM-001 | Critical | Required verification can fail without stopping compilation
- **Location:** [`rust/pirtm-compiler/src/main.rs`:245-280](https://github.com/PrimeMateriaCommons/pirtm-original/blob/42104b0c5c6526869a27c9fe1c05502287b00e80/rust/pirtm-compiler/src/main.rs#L245-L280)
- **Observation:** Lean verification failure selects a fallback and compilation continues. The event reports `proof_status: verified` whenever `--lean-proof` is requested, rather than when verification succeeds. The proof target is a fixed external DummyProof.lean path.
- **Expected correction:** Reject compilation when required verification fails; bind the proof to the actual input and output, and derive status from observed verification results.

### PIRTM-002 | Critical | File hashing substitutes for mathematical verification
- **Location:** [`rust/pirtm-compiler/src/lean_wrapper.rs`:25-56](https://github.com/PrimeMateriaCommons/pirtm-original/blob/42104b0c5c6526869a27c9fe1c05502287b00e80/rust/pirtm-compiler/src/lean_wrapper.rs#L25-L56)
- **Observation:** If Lean is unavailable, the wrapper scans source text for certain strings and hashes the file. Invalid Lean text lacking these markers can receive a successful result.
- **Expected correction:** Report verification as unavailable or failed; do not treat a digest or string scan as proof.

### PIRTM-003 | Critical | Lean FFI verification is stubbed
- **Location:** [`rust/pirtm-compiler/src/lean_ffi.rs`:65-89](https://github.com/PrimeMateriaCommons/pirtm-original/blob/42104b0c5c6526869a27c9fe1c05502287b00e80/rust/pirtm-compiler/src/lean_ffi.rs#L65-L89)
- **Observation:** The actual Lean call is commented out and replaced by `let result = 1`. Production reachability has not been established.
- **Expected correction:** Implement the real invocation or explicitly disable the stub; establish which production paths can reach it.

### PIRTM-004 | High | Placeholder proof receipt fields
- **Location:** [`rust/pirtm-compiler/src/lib.rs`:116-141](https://github.com/PrimeMateriaCommons/pirtm-original/blob/42104b0c5c6526869a27c9fe1c05502287b00e80/rust/pirtm-compiler/src/lib.rs#L116-L141)
- **Observation:** The receipt hashes source text, initializes mathematical coefficients to zero and uses static text for signature and signer public key.
- **Expected correction:** Derive coefficients from verified calculations; provide authentic signing where claimed or label the receipt as unsigned and non-certifying.

### PIRTM-005 | High | Theorem identity is not verified
- **Location:** [`rust/pirtm-engine/src/spectral.rs`:190-199; 312-320](https://github.com/PrimeMateriaCommons/pirtm-original/blob/42104b0c5c6526869a27c9fe1c05502287b00e80/rust/pirtm-engine/src/spectral.rs#L190-L199)
- **Observation:** The theorem anchor check validates identifier syntax, not theorem existence, proof validity or applicability to the inputs.
- **Expected correction:** Resolve the theorem against a trusted, versioned proof inventory and establish its applicability to the specific inputs.

### PIRTM-006 | High | Insufficient receipt validation
- **Location:** [`rust/pirtm-engine/src/spectral.rs`:312-320; 418-462](https://github.com/PrimeMateriaCommons/pirtm-original/blob/42104b0c5c6526869a27c9fe1c05502287b00e80/rust/pirtm-engine/src/spectral.rs#L312-L320)
- **Observation:** Receipt validation checks theorem-name syntax but does not independently recompute the result or digest.
- **Expected correction:** Provide an independent verifier with the canonical inputs; reject altered results, digests and mismatched evidence.

### PIRTM-007 | High | Compiler soundness proof scope
- **Location:** [`lean/Foundations/ADR/LoweringSoundness.lean`:48-54](https://github.com/PrimeMateriaCommons/pirtm-original/blob/42104b0c5c6526869a27c9fe1c05502287b00e80/lean/Foundations/ADR/LoweringSoundness.lean#L48-L54)
- **Observation:** The theorem establishes nonexpansiveness under composition of already nonexpansive transformations. It does not establish that the actual MLIR or LLVM implementation preserves semantics or strict contraction.
- **Expected correction:** Establish formal-model-to-executable correspondence; distinguish nonexpansiveness from strict contraction and narrow claims until proved.

### PIRTM-008 | High | Outstanding proof obligations
- **Location:** [`docs/PIRTM-axiom-ledger.md`](https://github.com/PrimeMateriaCommons/pirtm-original/blob/42104b0c5c6526869a27c9fe1c05502287b00e80/docs/PIRTM-axiom-ledger.md)
- **Observation:** The ledger records obligations concerning Lipschitz bounds, type safety, linear-map contractivity, primality predicates and enforcement. The ledger may include historical entries.
- **Expected correction:** Reconcile every obligation against the pinned source and executable evidence; qualify claims to the remaining proof scope.

### PIRTM-009 | High | Independent build and verification qualification
- **Location:** [`.github/workflows/sedona_spine_ci.yml`](https://github.com/PrimeMateriaCommons/pirtm-original/blob/42104b0c5c6526869a27c9fe1c05502287b00e80/.github/workflows/sedona_spine_ci.yml)
- **Observation:** The workflow and Kani harnesses exist, but the queried hosted run inventory returned no runs. Ordinary Cargo tests do not execute Kani proofs.
- **Expected correction:** Provide reproducible clean-environment build and test commands, Lean and Kani execution records, and actual end-to-end compiler/runtime qualification.

## 2. PRIME Kernel
Source: https://github.com/PrimeMateriaCommons/prime-kernel  
Reviewed commit: `bb3dea776bad6ebf9506aa568b51bba3781d2dc3`

### PRIME-001 | Critical | Missing axiom evidence is interpreted as an empty cone
- **Location:** [`run_tests.py`:91-97](https://github.com/PrimeMateriaCommons/prime-kernel/blob/bb3dea776bad6ebf9506aa568b51bba3781d2dc3/run_tests.py#L91-L97)
- **Observation:** Missing or unrecognized output returns an empty list, indistinguishable from an explicitly verified empty axiom cone. The fixture classifier treats an empty cone as certified.
- **Expected correction:** Require theorem-specific, successfully parsed output; distinguish VERIFIED_EMPTY from MISSING or MALFORMED, and refuse certification on the latter.

### PRIME-002 | Critical | Axiom restrictions do not govern aggregate fixture results
- **Location:** [`run_tests.py`:417-452](https://github.com/PrimeMateriaCommons/prime-kernel/blob/bb3dea776bad6ebf9506aa568b51bba3781d2dc3/run_tests.py#L417-L452)
- **Observation:** The harness calculates `clean_cone` but the aggregate pass condition uses subprocess exit status and elapsed time rather than the applicable axiom restrictions.
- **Expected correction:** Make applicable axiom-policy acceptance a necessary condition of fixture and aggregate success.

### PRIME-003 | High | Negative controls establish detection rather than enforcement
- **Location:** [`run_tests.py`:204-229](https://github.com/PrimeMateriaCommons/prime-kernel/blob/bb3dea776bad6ebf9506aa568b51bba3781d2dc3/run_tests.py#L204-L229)
- **Observation:** The negative controls check whether prohibited axiom names appear in output; they do not demonstrate rejection through the actual certification path.
- **Expected correction:** Exercise the complete certification path with negative cases and assert refusal, not just detection.

### PRIME-004 | High | Hardcoded axiom cone classification
- **Location:** [`run_tests.py`:408-415](https://github.com/PrimeMateriaCommons/prime-kernel/blob/bb3dea776bad6ebf9506aa568b51bba3781d2dc3/run_tests.py#L408-L415)
- **Observation:** The LexLean fixture branch invokes the verifier but directly assigns an empty cone, clean status and Gate 3 certification.
- **Expected correction:** Derive classifications from theorem-specific observed evidence; do not certify merely because verification was invoked.

### PRIME-005 | High | Standalone reproducibility
- **Location:** [`run_tests.py`:33](https://github.com/PrimeMateriaCommons/prime-kernel/blob/bb3dea776bad6ebf9506aa568b51bba3781d2dc3/run_tests.py#L33)
- **Observation:** The harness uses an external fixture directory absent from the standalone tree. The CI workflow also specifies a nested prime-kernel working directory rather than the repository root.
- **Expected correction:** Document and pin external dependencies, correct standalone paths and demonstrate a clean checkout run.

Additional source: [CI workflow](https://github.com/PrimeMateriaCommons/prime-kernel/blob/bb3dea776bad6ebf9506aa568b51bba3781d2dc3/.github/workflows/prime-kernel-ci.yml).

### PRIME-006 | High | Generated artifact provenance
- **Location:** [`run_tests.py`:290-321](https://github.com/PrimeMateriaCommons/prime-kernel/blob/bb3dea776bad6ebf9506aa568b51bba3781d2dc3/run_tests.py#L290-L321)
- **Observation:** The harness selects existing WASM and model files independently, without explicitly establishing freshness or a shared build identity.
- **Expected correction:** Rebuild or verify provenance, digest and matching build identity before acceptance testing.

### PRIME-007 | Medium | Language-version qualification
- **Location:** [`run_tests.py`:124-133](https://github.com/PrimeMateriaCommons/prime-kernel/blob/bb3dea776bad6ebf9506aa568b51bba3781d2dc3/run_tests.py#L124-L133)
- **Observation:** The project declares LexLean language 1.2, while its saved report records language 1.0. The check tests the executable version, not the language contract. Actual incompatibility is not established.
- **Expected correction:** Document the supported language contract and verify it explicitly; reconcile the report with the declared project version.

Additional source: [saved report](https://github.com/PrimeMateriaCommons/prime-kernel/blob/bb3dea776bad6ebf9506aa568b51bba3781d2dc3/reports/test_report_latest.json).

## 3. Phase Mirror
Source: Supplied `phase-mirror-(echo).zip` source archive

These findings may describe intentionally simulated demonstration components. If so, clearly separating simulation from operational certification is the primary requirement.

### PM-001 | Critical | Certification without mathematical verification
- **Location:** `server.ts`:81-138
- **Observation:** The diagnostic endpoint can certify submissions without demonstrating that the inputs satisfy the stated mathematical properties.
- **Expected correction:** Connect the decision to actual verification evidence, or label and isolate the endpoint as a non-certifying simulation.

### PM-002 | Critical | Randomly generated mathematical evidence
- **Location:** `server.ts`:34-52
- **Observation:** Bounds and witnesses are randomly generated. In an isolated test of the extracted handler with controlled randomness, an expansive bound accompanied successful certification.
- **Expected correction:** Derive bounds from the actual system and reject violations; keep simulated values out of operational evidence.

### PM-003 | Critical | Keyword-based document certification
- **Location:** `components/portal/VerifyWorkflow.tsx`:39-58
- **Observation:** Keyword and partial-hash matching can cause unrelated or invalid inputs to be classified as certified in the inspected logic.
- **Expected correction:** Verify canonical document identity, full digests, registry integrity and applicable attestations.

### PM-004 | Critical | Simulated model-checking results
- **Location:** `components/portal/CreateWorkflow.tsx`:74-108
- **Observation:** A timer and predefined values simulate stress-test results rather than execute a model checker. The isolated handler test returned identical results for distinct perturbation settings.
- **Expected correction:** Execute the relevant verifier and derive all statistics from actual outputs; label simulations explicitly.

### PM-005 | Critical | Predefined proof status
- **Location:** `components/portal/CreateWorkflow.tsx`:49-72
- **Observation:** Proof obligations initialize as proven without a corresponding Lean invocation.
- **Expected correction:** Default to unverified; promote only after the applicable proof has actually been checked.

### PM-006 | High | Static certification hashes
- **Location:** `components/portal/CreateWorkflow.tsx`:81-145
- **Observation:** The workflow uses a constant digest and exports unsigned JSON.
- **Expected correction:** Compute a digest of the canonical artifact and provide independently verifiable signatures where claimed.

### PM-007 | High | Simulated document analysis
- **Location:** `components/portal/AnalyzeWorkflow.tsx`:38-105; 235-255
- **Observation:** Custom content does not drive the displayed invariant extraction; AST re-extraction uses a timed loading operation.
- **Expected correction:** Implement actual parsing and invariant evaluation, or clearly identify the workflow as an educational simulator.

### PM-008 | High | Unverified diagnostic assertions
- **Location:** `server.ts`:106-138
- **Observation:** Gemini-generated analysis and the local fallback can assert successful verification without matching execution evidence.
- **Expected correction:** Restrict diagnostics to observed results; generated text and static fallback text must not establish certification.

## 4. Cross-system qualification requirements

1. **Mathematical soundness:** precisely define properties, assumptions and proof obligations.
2. **Implementation correspondence:** establish that the executable implementation satisfies the mathematical model.
3. **Fail-closed behavior:** missing, failed or malformed verification evidence must never produce successful certification.
4. **Evidence integrity:** produce independently verifiable, artifact-bound receipts with clear provenance.
5. **Adversarial qualification:** reject invalid inputs, prohibited axioms, tampered artifacts and unavailable verification tooling.
6. **Reproducibility:** pin dependencies, execute in a clean environment and preserve inspectable qualification records.
7. **Practical value:** demonstrate meaningful software compliance properties and measurable benefits against established alternatives.
8. **Architectural independence:** preserve separate governance authority, mathematical verification and artifact acceptance boundaries.

## 5. Proposed direction
Rather than combining our governance platforms, I propose evaluating PRIME and PIRTM as optional external mathematical evidence providers to Qortara. A provider would submit scoped, independently verifiable evidence about a specific property and artifact. Qortara would retain policy, authority and disposition decisions. A mathematical receipt would not, by itself, authorize an operation or establish overall compliance. This is a candidate integration boundary, not an integration commitment or a change to the current release plan.

## 6. Maintainer response and closure
For each finding, please provide a disposition (confirmed / corrected / disputed / intentional simulation / not reachable / superseded), the relevant commit and source location, reproducible verification commands and results, and any remaining limitations. Where a finding is disputed, a counterexample or evidence of the actual enforcement path is particularly useful. A correction should be independently reproducible before being treated as qualified.

The objective is to establish a reliable foundation for potential collaboration, not to dismiss the work already invested. I welcome corrections to my interpretation and evidence of more mature implementations.
