# Semiotic Physics — LexLean Edition

A verified formalization of **Symbolic Cognition Archeology (SCA)**, the **Mirror Yantra Reflection Operator**, empirical arithmetic audit gates, and **Yantra convergence dynamics** written as a closed LexLean Language 1.1 semantic module.

This project transitions the speculative essays of *Semiotic Physics* into machine-checked formal epistemology, satisfying Phase Mirror governance requirements (ADR-015 On-Tree Ground Truth, zero-sorry, zero-axiom core).

---

## Layout

| File | Role |
|---|---|
| [`src/SemioticPhysics.lex.tex`](src/SemioticPhysics.lex.tex) | **Authoritative source.** LexLean compiles this closed semantic module to Lean 4. |
| [`tools/gen_core.py`](tools/gen_core.py) | Canonical Python generator that constructs the `.lex.tex` semantic data graph. |
| [`lexlean.toml`](lexlean.toml), [`lexlean.lock`](lexlean.lock) | LexLean project definition and cryptographic lockfile (Language 1.1). |
| [`lakefile.toml`](lakefile.toml), [`lean-toolchain`](lean-toolchain), [`lake-manifest.json`](lake-manifest.json) | Lean 4 workspace, pinned to `leanprover/lean4:v4.32.1`. |
| [`reference/SemioticPhysics.generated.lean.txt`](reference/SemioticPhysics.generated.lean.txt) | Byte-for-byte Lean 4 code emitted during verification (for review only). |
| [`vendor/lexlean-0.3.0.crate`](vendor/lexlean-0.3.0.crate) | Packaged source crate for LexLean 0.3.0 compiler. |
| [Original Documents](.) | Theoretical background: `The Mirror Yantra.md`, `White Paper_ Symbolic Cognition Archeology.md`, `Beginner_s Guide.md`, `YantraUniverse.md`. |

---

## Formal Model Overview

### 1. Epistemological Heuristics (SCA Framework)
The SCA framework converts speculative claims from ungrounded physics into cultural data by evaluating:
- **Genre Declaration**: Distinguishes `empiricalHypothesis` from `symbolicModel`, `philosophicalProvocation`, and `poeticExegesis`.
- **Metaphor Ledger**: Partitions analogies into `typeA_validMetaphor` (structural similarity preserving domain separation) and `typeB_categoryError` (domain conflation, literal attribution of mechanisms without proof).
- **Morphism Validation**: Demands proof of `verifiedHomomorphism` versus an `unmappedTalisman` (technical jargon invoked poetically).
- **Archaeological Constraint**: Enforces preservation of cultural and anthropological context against historical erasure.

### 2. The Mirror Yantra Operator
The Mirror Yantra function inverts the analytical gaze:
$$\mathrm{invertGaze} : \mathrm{AnalysisMode} \to \mathrm{EpistemicTarget}$$
- $\mathrm{speculativeProjection} \mapsto \mathrm{externalRelic}$ (unverified projection onto stone / coordinates)
- $\mathrm{mirrorYantraReflection} \mapsto \mathrm{observerCognition}$ (reflexive diagnostic of modern scientific myth-making)

### 3. Falsification & Arithmetic Gate
As diagnosed in *The Mirror Yantra* (§3), speculative claims frequently fail basic arithmetic verification (e.g., claiming Giza coordinates in base-13 yield prime 803, when $803 = 11 \times 73$). The `verifyComposite` predicate formally checks non-trivial composite witnesses ($n = a \times b$ with $a > 1, b > 1$), discharging machine-checked falsification.

### 4. Yantra Convergence Dynamics
Following *YantraUniverse*, awareness convergence is modeled as a discrete dynamical flow on `YantraState` ($\mathrm{curvature}, \mathrm{depth}$) contracting toward the stationary $\mathrm{Bindu}$ state ($\mathrm{curvature} = 0$).

---

## Types

| Type | Kind | Definition / Role |
|---|---|---|
| `Genre` | Inductive | `empiricalHypothesis`, `symbolicModel`, `philosophicalProvocation`, `poeticExegesis` |
| `MetaphorKind` | Inductive | `typeA_validMetaphor`, `typeB_categoryError` |
| `MorphismStatus` | Inductive | `verifiedHomomorphism`, `unmappedTalisman` |
| `EpistemicTarget` | Inductive | `externalRelic`, `observerCognition` |
| `AnalysisMode` | Inductive | `speculativeProjection`, `mirrorYantraReflection` |
| `SiteId` | Inductive | `teotihuacan`, `gizaPlateau`, `gobekliTepe`, `amazonNexus` |
| `AuditDecision` | Inductive | `acceptedAsFormalModel`, `acceptedAsHeuristicAnalogy`, `rejectedAsCategoryError`, `flaggedAsUnmappedTalisman`, `rejectedAsHistoricalErasure` |
| `SpeculativeClaim` | Structure | Record: `site`, `genre`, `metaphor`, `morphism`, `preservesArchaeologicalContext` |
| `ArithmeticWitness` | Structure | Record: `decodedValue`, `factorA`, `factorB` |
| `YantraState` | Structure | Record: `curvature`, `depth` |

---

## Functions

| Function | Signature | Semantics |
|---|---|---|
| `isEmpirical` | `Genre -> Bool` | True only for `empiricalHypothesis` |
| `isFormalModel` | `Genre -> Bool` | True only for `symbolicModel` |
| `isAdmissibleMetaphor` | `MetaphorKind -> Bool` | True for Type A; False for Type B |
| `isCategoryError` | `MetaphorKind -> Bool` | True for Type B; False for Type A |
| `isMorphismGrounded` | `MorphismStatus -> Bool` | True for `verifiedHomomorphism` |
| `invertGaze` | `AnalysisMode -> EpistemicTarget` | Reflection maps to `observerCognition`; projection to `externalRelic` |
| `isReflexiveTarget` | `EpistemicTarget -> Bool` | True only for `observerCognition` |
| `verifyComposite` | `ArithmeticWitness -> Bool` | Verified factorization test: $a \times b = n \land a > 1 \land b > 1$ |
| `auditClaim` | `SpeculativeClaim -> AuditDecision` | Multi-stage SCA evaluation pipeline |
| `isAccepted` | `AuditDecision -> Bool` | True for accepted models and heuristic analogies |
| `isFormalModelAccepted`| `AuditDecision -> Bool` | True strictly for `acceptedAsFormalModel` |
| `isBindu` | `YantraState -> Bool` | True when `curvature == 0` |
| `stepFlow` | `YantraState -> YantraState` | Decrements curvature and increments depth until Bindu |

---

## Verified Theorems (44 Declarations, 0 Axioms, 0 Sorry)

All theorems are formally verified under Lean 4.32.1, audited with `leanchecker`, and confirmed axiom-free:

| Theorem | Statement | Proof |
|---|---|---|
| `mirror_yantra_inverts_gaze_to_observer` | `invertGaze mirrorYantraReflection = observerCognition` | `rfl` |
| `mirror_yantra_is_reflexive` | `isReflexiveTarget (invertGaze mirrorYantraReflection) = true` | `rfl` |
| `speculative_projection_targets_relic` | `invertGaze speculativeProjection = externalRelic` | `rfl` |
| `speculative_projection_not_reflexive` | `isReflexiveTarget (invertGaze speculativeProjection) = false` | `rfl` |
| `category_error_always_rejected` | Claim with Type B metaphor always yields `rejectedAsCategoryError` | `rfl` |
| `category_error_never_accepted` | Claim with Type B metaphor is never accepted | `rfl` |
| `empirical_unmapped_talisman_flagged` | Empirical claim with unmapped talisman is flagged | `rfl` |
| `giza_803_composite_witness` | Witness $(803, 11, 73)$ satisfies `verifyComposite` | `rfl` |
| `case_teotihuacan_prime_field_rejected` | Teotihuacan "prime-field tensor space" rejected as Category Error | `rfl` |
| `case_teotihuacan_operator_analogy_accepted` | Teotihuacan "symbols as operators" accepted as heuristic analogy | `rfl` |
| `case_giza_pyramid_stabilizer_flagged` | Giza "Lie-algebraic prime projection" flagged as unmapped talisman | `rfl` |
| `case_formal_grounded_model_accepted` | Grounded symbolic model with morphism accepted as formal model | `rfl` |
| `case_amazon_nexus_category_error_rejected` | Amazon coordinate numerology rejected as Category Error | `rfl` |
| `empirical_preserves_archaeology_accepted` | Grounded empirical claim preserving archaeology is accepted | `rfl` |
| `empirical_erases_archaeology_rejected` | Empirical claim ignoring archaeological context rejected as erasure | `rfl` |
| `bindu_quiescent` | Flow at zero curvature is a stationary fixed point | `rfl` |
| `bindu_curvature_zero` | State with curvature 0 satisfies `isBindu` | `rfl` |
| `bindu_positive_not_bindu` | State with positive curvature does not satisfy `isBindu` | `rfl` |
| `step_reduces_curvature` | Single flow step decrements curvature from 3 to 2 | `rfl` |
| `convergence_step_sequence` | 3 flow steps reduce curvature from 3 to 0 | `rfl` |
| `convergence_reaches_bindu` | 3 flow steps reach `isBindu = true` | `rfl` |

---

## Verification & Build Gate

To verify this project locally using the installed LexLean compiler and Lean 4.32.1 toolchain:

```bash
# 1. Regenerate semantic source if modified
python3 tools/gen_core.py

# 2. Update cryptographic workspace lockfile
lexlean lock

# 3. Check typed intermediate representation
lexlean check

# 4. Run full compiler, Lean 4.32.1 verification, leanchecker, and axiom audit
lexlean verify
```

### Attestation Summary
- **Attestation ID**: `0915f3140cd572e9c252e9c3c87b6764d1ba680de3754a658ecd0e2ad732956b`
- **Compiler Version**: `lexlean 0.3.0`
- **Lean Toolchain**: `leanprover/lean4:v4.32.1`
- **Declarations Verified**: 44
- **Observed Axioms**: `0`
- **Attestation JSON**: [`.lexlean/verified/0915f3140cd572e9c252e9c3c87b6764d1ba680de3754a658ecd0e2ad732956b/attestation.json`](.lexlean/verified/0915f3140cd572e9c252e9c3c87b6764d1ba680de3754a658ecd0e2ad732956b/attestation.json)
