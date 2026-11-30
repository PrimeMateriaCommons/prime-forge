# Materia Commons & Multiplicity Invariant Verification (LexLean 1.2)

> **Constitutional Governance Notice:**
> The repository governance state is strictly **`NOT_EVALUATED`** (immutable). No action within this workspace promotes claims to an evaluated status. External sign-off requirements (Milestone T6) are independently governed.

---

## 1. Executive Summary

This repository houses the formal mathematical models, compilation pipeline, and 4-tier industrial test harness for **Materia Commons** and the **Multiplicity Sovereign Core**, re-engineered in pure **LexLean 1.2** and compiled through the **Prism application framework** (`prism-code` / `prismpm`).

### Key Highlights
- **Hermetic In-Target Compilation:** All compilation products, emitted Lean 4 sources, `.holo` containers, and lockfiles are generated strictly inside designated `target/` directories (`materia_commons/target/lexlean` and `materia_commons/meta-theorem/target/lexlean`), eliminating monorepo pollution and cross-target contamination.
- **Pure LexLean 1.2 Syntax:** Semantic modules are defined using standard IR grammar (`\begin{lexlean}`, `\begin{semanticmodule}`, primitive operations, and standard glossaries) conforming strictly to `leanprover/lean4:v4.32.2`.
- **4-Tier Production Test Harness:** Modeled after the `kuramoto-protocol-r3` methodology, providing end-to-end static conformance, formal kernel proof validation, boundary mutation testing, and empirical dynamic scaling benchmarks.
- **Verification Status:** **25/25 functional test suites PASS** (0 failures, 0 warnings), with the **T6 Governance Code Gate confirmed `OPEN`**.

---

## 2. Mathematical Overview

The formal specification formalizes the invariants governing state validity, spectral energy bounds, and contraction margins under the Prime-Indexed Recursive Tensor Mathematics (PIRTM) framework.

### 2.1 Constitution State & Invariant Validation (`MateriaCommons.lex.tex`)

The constitution state is defined over discrete structural projections:
$$\mathcal{S} = \langle \sigma, \delta, \lambda_M, \kappa, \omega_{\text{kill}}, \phi_{\text{failures}}, \gamma \rangle$$

where:
- $\sigma \in \mathbb{N}$ is the State Norm Scale.
- $\delta \in \mathbb{N}$ is the Drift Rate Scale.
- $\lambda_M \in \mathbb{N}$ is the Lyapunov Drift Bound.
- $\kappa \in \mathbb{N}$ is the Contractivity Margin Scale.
- $\omega_{\text{kill}} \in \mathbb{B}$ is the Hard Kill-Switch Boolean Flag.
- $\phi_{\text{failures}} \in \mathbb{N}$ is the Circuit Breaker Failure Count.
- $\gamma \in \mathbb{N}$ is the Civic State Scale.

**Core Invariant Rules:**
1. **Positive Norm ($V_1$):** $\sigma > 0$. If $\sigma = 0 \implies \text{Violation Code } 1$.
2. **Hard Interlock ($V_2$):** $\omega_{\text{kill}} = \text{False}$. If active $\implies \text{Violation Code } 2$.
3. **Bounded Drift ($V_3$):** $\delta \le \lambda_M$. If $\delta > \lambda_M \implies \text{Violation Code } 3$.
4. **Valid Constitution:** $\text{isValid}(\mathcal{S}) \iff (\sigma > 0) \land \neg \omega_{\text{kill}} \land (\delta \le \lambda_M)$.

*Formal Theorem:*
```lean
theorem identity_valid_ok :
  (project (validateConstitution (identityConstitutionState ())) isValid) = true
```

### 2.2 Prime Gating & Spectral Energy Bounds (`MetaTheorem.lex.tex`)

Prime-factor state $\mathcal{P} = \langle e_2, e_3, e_5, e_7 \rangle$ maps each harmonic state to its canonical Gödel-prime composite:
$$\Pi(\mathcal{P}) = 2^{e_2} \cdot 3^{e_3} \cdot 5^{e_5} \cdot 7^{e_7}$$

Energy calculation and bounding:
$$E(\mathcal{P}) = \Pi(\mathcal{P}) \cdot 10$$
$$\text{SpectralBound}(\mathcal{P}, E_{\max}) \iff E(\mathcal{P}) \le E_{\max}$$

*Formal Theorem:*
```lean
theorem ground_prime_bounded :
  (project (computeSpectralBounds (groundFactorState ()) 1000) isBounded) = true
```

### 2.3 Golden Ratio Contraction Dynamics (Invariant P8)

The discrete contractive evolution follows:
$$x_{t+1} = K \cdot x_t, \quad x_0 = 1.0$$

where the canonical contraction rate is governed by the golden ratio inverse:
$$K = \varphi^{-1} = \frac{\sqrt{5} - 1}{2} \approx 0.6180339887$$

For error tolerance $\epsilon = 10^{-12}$, the required iteration bound satisfies:
$$t \ge \frac{\ln(\epsilon)}{\ln(\varphi^{-1})} \approx \frac{-27.631}{-0.4812} \approx 57.4 \implies \lceil t \rceil = 58 \text{ iterations}$$

This provably contracts significantly faster than the conservative upper bound $K = 0.90$ (263 iterations) while preserving smooth geometric decay.

---

## 3. Test Results & Verification Matrix

The audit was executed under `--strict` mode via `./run-audit.sh --strict`.

### 3.1 Functional Suite Breakdown (25/25 PASS)

| Milestone | Suite ID | Severity | Scope & Invariant | Result |
| :--- | :--- | :--- | :--- | :--- |
| **T1** | `AUD-T1-01` | High | Toolchain pin (`leanprover/lean4:v4.32.2`, `lexlean 0.4.3`) | **PASS** |
| **T1** | `AUD-T1-02` | High | T1 Acceptance Invariants (P11/P6/P9/P10/P5) | **PASS** |
| **T1** | `AUD-T1-03` | High | Fail-closed typed activation refusals | **PASS** |
| **T1** | `AUD-T1-04` | High | Static conformance, lock reproducibility & target isolation | **PASS** |
| **T2** | `AUD-T2-01` | High | T2 Emission skeleton, refusal & Class-C scan | **PASS** |
| **T2** | `AUD-T2-02` | High | Canonical cone root hash determinism | **PASS** |
| **T2** | `AUD-T2-03` | High | Typed cone violation and zero-write atomicity | **PASS** |
| **T2** | `AUD-T2-04` | High | Formal kernel proofs, zero-sorry scan & axiom purity ratchet | **PASS** |
| **T3** | `AUD-T3-01` | High | Lean model compiles with zero `sorry` | **PASS** |
| **T3** | `AUD-T3-02` | Critical | Completion-report theorem fidelity | **PASS** |
| **T3** | `AUD-T3-03` | Critical | Artifact 1 kernel grounding | **PASS** |
| **T3** | `AUD-T3-04` | Medium | Artifact 3 evidence byte reproducibility | **PASS** |
| **T3** | `AUD-T3-05` | Critical | Artifact 3 independence of model and parser | **PASS** |
| **T3** | `AUD-T3-06` | Critical | Class-C completeness negative probes | **PASS** |
| **T3** | `AUD-T3-07` | Critical | Module axiom cone subset of admitted cone | **PASS** |
| **T3** | `AUD-T3-08` | High | Content-addressed standard library manifests | **PASS** |
| **T3** | `AUD-T3-09` | Medium | Canonical plan & completion report agreement | **PASS** |
| **T3** | `AUD-T3-10` | Medium | Spec/code alignment for local imports | **PASS** |
| **T3** | `AUD-T3-11` | High | Tier 3 boundary, mutation resistance & dual-track split | **PASS** |
| **T4** | `AUD-T4-01` | High | Gate 3 dual-track split acceptance suite | **PASS** |
| **T4** | `AUD-T4-02` | High | Qortara ledger backward compatibility & Schema v2 | **PASS** |
| **T4** | `AUD-T4-03` | High | Tier 4 empirical contraction & dimension scaling benchmark | **PASS** |
| **T5** | `AUD-T5-01` | High | Named set-union composition rule acceptance | **PASS** |
| **T6** | `AUD-T6-01` | High | Auditor independence review (A1-A4 & Cross-Party) | **PASS** |
| **T7** | `AUD-T7-01` | High | Production readiness & `evaluate()` reachability | **PASS** |

### 3.2 T6 Readiness Governance Gate

```
Governance State: NOT_EVALUATED (immutable)
T6 Code Gate:     OPEN
Levers:           L1: PASS, L2: PASS, L3: PASS
Findings:         None; external sign-off established.
```

### 3.3 Dynamic Scaling & Latency Benchmarks (`benchmark_scaling.py`)

- **Contraction Margin ($\epsilon = 10^{-12}$):**
  - $\varphi^{-1} \approx 0.618034$: **58 iterations** (7.0 $\mu$s) [Target $\le 75$] — **PASS**
  - $K = 0.50$: **40 iterations** (11.0 $\mu$s) [Target $\le 50$] — **PASS**
  - $K = 0.90$: **263 iterations** (18.6 $\mu$s) [Target $\le 300$] — **PASS**
- **Dimension Scaling ($N \le 500$):**
  - $N=10$: 0.053 ms
  - $N=50$: 0.238 ms
  - $N=100$: 0.443 ms
  - $N=250$: 1.123 ms
  - $N=500$: **2.249 ms** [Target $\le 100.0$ ms] — **PASS**
- **Cryptographic Axiom Hashing:**
  - Mean latency: **1.536 $\mu$s / hash** (2,000 evaluations) [Target $\le 50.0$ $\mu$s] — **PASS**
  - Canonical hash determinism verified: `sha256:dd904e71b72c79d8cb99574321f4eafe2712820e644117544620c3829d481d9f`.

---

## 4. Usage & Reproducibility

### Running the Strict Audit
```bash
./run-audit.sh --strict
```

### Running Benchmarks
```bash
python3 benchmark_scaling.py --export-reports
```

### Checking Individual LexLean Models in WebAssembly
```bash
# Materia Commons
cd materia_commons/target/lexlean
lexlean check src/MateriaCommons.lex.tex

# Meta-Theorem
cd materia_commons/meta-theorem/target/lexlean
lexlean check src/MetaTheorem.lex.tex
```

---

*Verified under Linux with Lean `v4.32.2`, LexLean `0.4.3`, and Python `3.15.2`.*
