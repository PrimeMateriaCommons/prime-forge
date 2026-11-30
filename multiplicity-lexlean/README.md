# Multiplicity LexLean Exemplar & Build Specification

This workspace provides the concrete, reproducible LexLean 1.2 model for the Multiplicity scaffold under Prism.

Root directory: [`/run/media/multiplic/AGI/prismagi/mount/multiplicity-lexlean`](file:///run/media/multiplic/AGI/prismagi/mount/multiplicity-lexlean)

---

## Toolchain & Build Path Note

- **PrismPM & Native Library Build:** While `prismpm 0.5.0` is installed, its native-library build path requires an SDK lock and a Docker socket that are not available in this environment.
- **Prism-Code In-Process Path:** The supported `prism-code` path performs LexLean checking, Lean 4 kernel proof verification, holo construction, and vector replay completely in-process as WebAssembly without external daemons, containers, or network dependencies.
- **Compile Status:** The compilation of the semantic module and emission of Lean 4 source is complete (`.prism/build/`).

---

## Explicit Claim Scope & Invariant Status

> **HONEST SCOPE STATEMENT:**
> - **Proved:** Only the basic identity/dispatch scaffold and arithmetic evaluation functions in `Multiplicity.lex.tex` are kernel-proved via `rfl` (dignity threshold check, stationarity when $\Delta = 0$, fail-closed inadmissibility upon breach).
> - **Not Claimed as Formalized:** No full Multiplicity Corpus invariant (Noetherian dignity currents, unbounded non-erasure field operators, MHI 70-layer algebra) is claimed as formalized or proved.
> - **Historical Attestation:** Any prior `.lexlean/verified/...` attestation files in adjacent mounts remain strictly historical evidence records.
> - **Governance & Auditing State:** No state in `ΞNFORCEMENT`, Milestone T6, or the constitutional reporting state (`NOT_EVALUATED`) is altered by this workspace.

---

## Model & Proofs

Defined in [`src/Multiplicity.lex.tex`](file:///run/media/multiplic/AGI/prismagi/mount/multiplicity-lexlean/src/Multiplicity.lex.tex):
1. `checkDignityHardConstraint`: $\text{threshold} \le \text{score}$.
2. `checkNonErasurePredicate`: Energy scaling predicate $\|P_A U t\| \le \tau_{\text{NE}} \|t\|$.
3. `evaluateStateTransition`: Fail-closed evaluation returning `isStationary := (\Delta = 0)` and `isAdmissible := lawfulSubspacePreserved` only if the dignity hard constraint is satisfied.
4. Five zero-axiom reflexivity theorems proving base thresholds and failure upon constraint violation.
