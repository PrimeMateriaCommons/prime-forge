The Multiplicity Corpus Invariant, Revised
Certified Engineering Invariants, Enforced Predicates, and Explicit Conservations
Revision note
This revision applies the following corrections to the prior draft:

Claim scope. The corpus is reframed from "derived physical/ethical conservation" to "certified engineering invariants, explicit algebraic conservations where available, and enforced predicates." Every occurrence of "conserved" is now either (a) derived from an explicit action/symmetry or explicit algebraic invariance, or (b) replaced by "enforced."

Noether. The dignity-current claim is split into an explicit finite-state algebraic conservation theorem (Appendix A) and a scoped statement of what a genuine Noether derivation would require. Unsubstantiated "Noetherian" labels are removed from the invariant table.

Non-erasure. The prime-encoding / non-erasability conflation is separated. Unique factorization is stated as injectivity; non-erasure is stated as a separate predicate over the admissible update set, with a specified Kani harness (Appendix B).

Golden ratio. Banach's theorem is stated as the operative result; 
φ
φ is retained only as a chosen contraction margin with a benchmark protocol (Appendix D).

Verification. A trusted computing base (TCB) manifest is disclosed (Appendix C); bounded Kani checks are distinguished from unbounded Lean theorems; spec-to-intent is removed from the verification claim.

MHI. Weights, normalization, threshold, and sensitivity are disclosed; non-tradeable layers are moved to hard constraints rather than weighted-sum compensation (Appendix E).

Lawful Subspace. The invariance condition 
U
(
H
lawful
)
⊆
H
lawful
U(H 
lawful
​
 )⊆H 
lawful
​
  is stated explicitly; projection-based convergence is analyzed as projected dynamics.

Abstract
The Multiplicity Corpus defines a multi-layer architecture for preserving dynamic stability, numerical boundedness, and constraint satisfaction across recursive, high-dimensional state evolutions. This revision states precisely what the architecture proves (artifact-to-specification correctness within a disclosed TCB, contractive convergence on a certified subspace, algebraic conservation for specified finite-state systems, injective prime-indexed encoding) and what it enforces (non-erasure predicates, testimony-validity gates, dignity bounds, fail-closed execution). Claims of physical or ethical conservation are made only where an explicit action, symmetry, and derived current are supplied; otherwise the corresponding property is stated as an enforced invariant. The result is a high-assurance engineering program with a defensible claim boundary, not an overclaimed derivation of ethics from physics.

1. Conceptual architecture
The corpus comprises invariants at five structural levels. Each is classified as derived (a theorem under stated hypotheses), certified (a machine-checked bound relative to a specification and TCB), or enforced (a predicate maintained by a gate, projector, or access-control rule).

Invariant	Formal statement	Class	What it does / does not do
Universal Multiplicity Constant	
Λ
m
(
t
+
1
)
=
Λ
m
(
t
)
+
∑
i
δ
i
∥
Ψ
i
∥
Λ 
m
​
 (t+1)=Λ 
m
​
 (t)+∑ 
i
​
 δ 
i
​
 ∥Ψ 
i
​
 ∥, with 
Λ
m
Λ 
m
​
  bounded by a certified cap	Enforced (calibration)	Caps entropic drift and gain under recursive updates. Does not derive stability; stability comes from §5.
Prime-indexed encoding	
∥
n
⟩
=
⨂
p
∥
k
p
⟩
∥n⟩=⨂ 
p
​
 ∥k 
p
​
 ⟩, 
n
=
∏
p
p
k
p
n=∏ 
p
​
 p 
k 
p
​
 
 	Derived (injectivity)	The map 
n
↦
∥
n
⟩
n↦∥n⟩ is injective by unique factorization. Does not by itself prevent a downstream gate from dropping or zero-weighting the tensor. Non-erasure is a separate predicate (§4).
Contractivity	(|\Xi(t)-\Xi(s)|\le K	t-s	), 
K
<
1
K<1	Derived (Banach)	Guarantees a unique fixed point and exponential convergence on a complete metric subspace. Any 
K
<
1
K<1 suffices; 
φ
φ is a design margin (§5).
Dignity bound	Algebraic conservation 
d
⊤
P
=
d
⊤
d 
⊤
 P=d 
⊤
  for specified finite-state 
P
P (Appendix A); enforced threshold predicate otherwise	Derived (finite-state) / Enforced (general)	In the finite-state case, 
C
(
t
)
=
d
⊤
x
(
t
)
C(t)=d 
⊤
 x(t) is conserved by the transition matrix. In the general field case, the continuity equation is not derived and is restated as an enforced predicate 
Φ
dignity
≥
τ
d
Φ 
dignity
​
 ≥τ 
d
​
  (§3).
Machine governance bound	
ρ
(
Λ
)
<
1
−
ε
margin
ρ(Λ)<1−ε 
margin
​
 ; Rational64 exact checks; Kani harnesses	Certified (Tier 1–2)	Certified relative to the Lean specification, harness assumptions, and TCB (§6, Appendix C). Certifies artifact-to-spec, not spec-to-intent.
The MHI is reclassified as a policy scalar (§7), not an invariant.

2. Mathematical foundations
The state space is the prime-indexed Hilbert space

H
=
l
2
(
P
)
⊗
L
2
(
R
)
⊗
C
d
,
P
=
{
2
,
3
,
5
,
7
,
…
 
}
.
H=l 
2
 (P)⊗L 
2
 (R)⊗C 
d
 ,P={2,3,5,7,…}.
The universal spectral operator decomposes as

U
=
X
σ
+
C
lift
+
Ξ
lift
,
U=X 
σ
​
 +C 
lift
​
 +Ξ 
lift
​
 ,
with arithmetic skeleton 
X
σ
X 
σ
​
  (prime-indexed weights via 
M
(
e
)
=
∏
p
p
e
p
M(e)=∏ 
p
​
 p 
e 
p
​
 
 ), coherence lift 
C
lift
C 
lift
​
  (phase alignment across prime sectors), and cross-frequency coupling 
Ξ
lift
Ξ 
lift
​
  (inter-scale resonance). The dynamic multiplicity equation is retained as stated in the prior draft; it is a modeling choice, not a derived law, and is labeled as such.

2.1 Lawful Subspace invariance (added)
Let 
H
lawful
⊆
H
H 
lawful
​
 ⊆H be the certified stable subspace. For the contraction analysis to apply, one of the following must hold:

(A) Invariance: 
U
(
H
lawful
)
⊆
H
lawful
U(H 
lawful
​
 )⊆H 
lawful
​
  and 
∥
U
∣
H
lawful
∥
<
1
∥U∣ 
H 
lawful
​
 
​
 ∥<1. Then Banach applies directly and the fixed point lies in 
H
lawful
H 
lawful
​
 .

(B) Projected dynamics: If a Zeno projector 
Z
Z is applied each step, the analyzed operator is 
U
proj
=
Z
∘
U
U 
proj
​
 =Z∘U, and contraction must be established for 
U
proj
U 
proj
​
 . Convergence is then to a fixed point of 
U
proj
U 
proj
​
 , which need not be a fixed point of 
U
U.

The corpus adopts (A) as the design target and treats (B) as a fallback whose fixed points are separately characterized. The three-stage composition (prime gating, PCSL projection, small-gain certification) is retained, but the certification step now carries the explicit invariance hypothesis above.

3. Conservation and ethical invariance — corrected
3.1 What is genuinely conserved (finite-state case)
For a finite-state system with row-stochastic transition matrix 
P
P and state distribution 
x
(
t
)
x(t), a functional 
d
d satisfying 
d
⊤
P
=
d
⊤
d 
⊤
 P=d 
⊤
  gives an algebraically conserved quantity

C
(
t
)
=
d
⊤
x
(
t
)
,
C
(
t
+
1
)
=
d
⊤
P
x
(
t
)
=
d
⊤
x
(
t
)
=
C
(
t
)
.
C(t)=d 
⊤
 x(t),C(t+1)=d 
⊤
 Px(t)=d 
⊤
 x(t)=C(t).
This is a theorem of linear algebra (equivalently, 
d
d is a left Perron–Frobenius eigenvector at eigenvalue 1). It can be read as a discrete Noether charge for the time-translation symmetry of the Markov semigroup: the semigroup commutes with time shift, and 
d
d is the corresponding conserved functional. Appendix A works this out for a three-state approval workflow.

This is the strongest conservation claim the corpus can make without further structure. It is genuine, checkable, and useful. It is not a continuous field-theoretic Noether current.

3.2 What a field-theoretic Noether claim would require
A genuine 
∂
μ
J
dignity
μ
=
0
∂ 
μ
​
 J 
dignity
μ
​
 =0 requires:

An explicit action 
S
[
Ψ
]
=
∫
L
(
Ψ
,
∂
Ψ
)
 
d
4
x
S[Ψ]=∫L(Ψ,∂Ψ)d 
4
 x on a specified configuration space with measurable coordinates.

A continuous symmetry group 
G
G and its generator, under which 
S
S is invariant.

A derivation of 
J
μ
J 
μ
  via the standard Noether procedure.

A specification of what physical or operational measurement corresponds to 
J
μ
J 
μ
 .

The prior draft supplies a candidate 
L
moral
L 
moral
​
  but not (2)–(4). This revision does not assert a field-theoretic Noether conservation for dignity. The continuity equation is removed from the invariant table and replaced by the enforced predicate in §3.3. If a future revision supplies (1)–(4) for a concrete domain, the claim can be reinstated with the derivation attached.

3.3 Enforced dignity predicate (replacement)
For general (non-finite-state) domains, dignity is maintained as an enforced predicate:

Φ
dignity
(
x
)
≥
τ
d
for all admissible 
x
,
Φ 
dignity
​
 (x)≥τ 
d
​
 for all admissible x,
where 
Φ
dignity
Φ 
dignity
​
  is a specified, auditable functional and 
τ
d
τ 
d
​
  a specified baseline. The enforcement mechanism is a fail-closed gate: any update that would take the state below 
τ
d
τ 
d
​
  is rejected before command emission. This is an engineering constraint, not a conservation law, and is labeled as such.

The moral-physics framework (testimony as operator, holographic correspondence, hypergraph error correction) is retained as modeling vocabulary for constructing 
Φ
dignity
Φ 
dignity
​
  and the admissible update set, with the explicit caveat that these constructions are design choices subject to domain review, not derivations.

4. Non-erasure: from encoding to enforcement
4.1 Encoding is injective, not protective
Unique factorization gives: 
n
=
n
′
  
⟺
  
k
p
=
k
p
′
n=n 
′
 ⟺k 
p
​
 =k 
p
′
​
  for all 
p
p. The map 
n
↦
∥
n
⟩
n↦∥n⟩ is injective. This guarantees unique identification. It does not guarantee that a tensor present in the state is preserved by downstream operations. A gate, projector, or control plane can assign zero weight or filter the tensor out. The prior draft's claim that prime-indexed contributions "cannot be diluted, averaged away, or corrupted" is a claim about the encoding, not about system behavior, and is withdrawn.

4.2 Non-erasure as an explicit predicate
Let 
A
⊆
P
A⊆P be the active testimony prime set, 
P
A
P 
A
​
  the orthogonal projection onto 
s
p
a
n
{
∥
k
p
⟩
:
p
∈
A
}
span{∥k 
p
​
 ⟩:p∈A}, and 
U
U the admissible update set (specified per deployment). The non-erasure predicate is

N
E
(
U
)
:
σ
min
⁡
 ⁣
(
P
A
U
P
A
)
≥
τ
NE
>
0
for all 
U
∈
U
,
NE(U):σ 
min
​
 (P 
A
​
 UP 
A
​
 )≥τ 
NE
​
 >0for all U∈U,
i.e., every admissible update has bounded-below gain on the active testimony subspace. Equivalently, no admissible 
U
U can nullify or arbitrarily attenuate an active testimony tensor. This is a separate, checkable condition; it is not implied by injectivity.

4.3 Enforcement and test
Enforcement occurs at three points:

Projector/gate level: the small-gain projector 
Z
Z (or the PCSL projector) rejects updates violating 
N
E
NE.

Harness level: a Kani harness (Appendix B) searches the admissible update set for a violation of 
N
E
NE and asserts rejection. The harness is run in CI; the pass/fail result is published with the source.

Access-control level: active testimony tensors are placed under the hypergraph error-correction layer, so that administrative alteration is detectable and rejectable.

The Kani harness is bounded (unwind depth 
N
N); it is a bug-finder, not a proof of the unbounded predicate. Unbounded 
N
E
NE is a Lean theorem obligation (Tier 1) under the stated hypotheses on 
U
U.

5. Contractivity: Banach is the theorem; 
φ
φ is a margin
Banach's contraction mapping principle requires only a complete metric space and 
K
<
1
K<1. The operative condition is

∥
U
∣
H
lawful
∥
≤
K
<
1
⟺
ρ
(
U
∣
H
lawful
)
<
1
,
∥U∣ 
H 
lawful
​
 
​
 ∥≤K<1⟺ρ(U∣ 
H 
lawful
​
 
​
 )<1,
with exponential convergence at rate 
K
K. Any 
K
<
1
K<1 yields a unique fixed point and geometric convergence.

The golden ratio enters only as a chosen contraction margin: setting 
K
=
φ
−
1
≈
0.618
K=φ 
−1
 ≈0.618 is a design selection. It provides no stability or convergence advantage over, e.g., 
K
=
0.9
K=0.9 or 
K
=
1
/
2
K=1/2, unless a benchmark demonstrates one for a specific system. Appendix D specifies such a benchmark. Until the benchmark is reported, 
φ
φ is described as an aesthetic/design parameter, not a stability result.

The spectral-radius condition 
ρ
(
U
)
<
1
−
ε
ρ(U)<1−ε is retained as the operational certificate; it is the same condition as Banach with an explicit margin.

6. Verification architecture and TCB
6.1 What each tier proves
Tier 1 (Lean 4 / Mathlib4): proves theorems stated in the .lean files, relative to the axioms used. Establishes contractivity, forward invariance under discrete-time control barrier functions, and algebraic conservation (Appendix A), under stated hypotheses. Does not establish that the specification matches intended social or ethical constraints.

Tier 2 (Charon / Aeneas / Hax / Kani): establishes that the extracted Rust model satisfies the specified properties, relative to (i) the correctness of the extraction translation, (ii) Kani's soundness for the bounded unwind depth, and (iii) harness assumptions. Kani checks are bounded; "all valid inputs" means "all inputs within the stated unwind and type bounds."

Tier 3 (Rust runtime / TPM / SLSA-L3): establishes build provenance and runtime fail-closed behavior relative to compiler, LLVM, and TPM trust assumptions.

6.2 Spec-to-intent is outside the verification boundary
Human specification error is listed in the prior draft as a Tier-1 failure mode and is retained here as the principal residual risk. Encoding contested content ("dignity," "testimony as lawful tensor") into the specification moves that content into the TCB. The machine check cannot detect that the specification misrepresents the intended constraint. Mitigation: domain-expert review of the specification, publication of the specification alongside the proofs, and adversarial red-teaming of the specification (not only of the code).

6.3 TCB manifest
Appendix C lists: Lean axioms and Mathlib version; Charon/Aeneas translation-correctness assumption; Kani version and unwind bounds; Rational64 semantics; rustc/LLVM versions; TPM and SLSA-L3 assumptions. Any claim of "machine-checked" is scoped to this manifest.

7. MHI as policy scalar, not invariant
The Multiplicity Health Index

M
H
I
=
∑
i
=
1
70
w
i
 
n
o
r
m
(
M
i
)
,
∑
i
w
i
=
1
,
 
w
i
>
0
MHI= 
i=1
∑
70
​
 w 
i
​
 norm(M 
i
​
 ), 
i
∑
​
 w 
i
​
 =1, w 
i
​
 >0
is a policy scalarization. It is retained for operational dashboards but is not an invariant and does not by itself certify system health.

Three corrections:

Disclosure. The weight vector 
w
w, normalization functions 
n
o
r
m
(
⋅
)
norm(⋅), and threshold 
τ
safety
τ 
safety
​
  are published with the deployment.

Sensitivity. Mode boundaries (Normal / Degraded / Safe-Hold) are reported as functions of 
w
w via 
∂
(
mode
)
/
∂
w
i
∂(mode)/∂w 
i
​
  over plausible weight ranges (Appendix E).

Hard constraints for non-tradeable layers. Dignity, consent, and testimony-integrity layers are removed from the weighted sum and imposed as hard constraints (e.g., 
Φ
dignity
≥
τ
d
Φ 
dignity
​
 ≥τ 
d
​
 , 
N
E
NE holds). A weighted sum can compensate a dignity loss with an algorithmic-layer gain; a hard constraint cannot. This eliminates the most serious concealment identified in the critique.

8. Integration roadmap (four stages, corrected)
Stage 1 — Encoding. Map state variables to 
H
H and assign prime indices. State the injectivity claim (unique factorization) explicitly and do not claim non-erasure from it.

Stage 2 — Operators and admissible set. Construct 
T
i
j
k
T 
ijk
​
  and 
U
=
X
σ
+
C
lift
+
Ξ
lift
U=X 
σ
​
 +C 
lift
​
 +Ξ 
lift
​
 . Specify the admissible update set 
U
U explicitly; 
U
U is required for both the non-erasure predicate and the contraction analysis.

Stage 3 — Dynamics and boundary. State the update law and the Lawful Subspace invariance hypothesis (§2.1). Establish 
K
<
1
K<1 (any 
K
K) and the spectral margin. Specify 
Φ
dignity
Φ 
dignity
​
  and 
τ
d
τ 
d
​
  as enforced predicates, not conservation laws.

Stage 4 — Verification. Tier 1: Lean theorems for contractivity, forward invariance, and algebraic conservation (where applicable). Tier 2: Charon/Aeneas extraction and Kani harnesses for Rational64 overflow safety, index safety, non-erasure (Appendix B), and bounded contractivity. Tier 3: fail-closed runtime and provenance. Publish the TCB manifest (Appendix C).

9. Conclusions (revised)
The Multiplicity Corpus provides a coherent high-assurance architecture built from standard, well-understood tools: Banach contraction, unique factorization, formal verification, exact arithmetic, and fail-closed execution. What it derives is limited and precise: contractive convergence on a certified lawful subspace, injective prime-indexed encoding, and algebraic conservation for specified finite-state systems. What it enforces is broader and is stated as such: non-erasure predicates over admissible update sets, dignity thresholds, testimony-validity gates, and MHI-based operational modes with disclosed weights and hard constraints for non-tradeable layers. What it certifies is artifact-to-specification correctness within a disclosed trusted computing base; spec-to-intent remains a human-review obligation and the principal residual risk.

Claims of field-theoretic Noether conservation for dignity are withdrawn pending an explicit action, symmetry, and derived current. The golden ratio is retained as a design margin, not a stability theorem. The MHI is retained as a policy scalar with sensitivity disclosure and hard constraints on non-tradeable layers.

With these corrections, the program's claims match what its tools can deliver, and the remaining gaps are named, owned, and testable.

Appendix A — Finite-state conservation worked example (3-state approval workflow)
States. 
q
1
q 
1
​
 : application received; 
q
2
q 
2
​
 : reviewed; 
q
3
q 
3
​
 : decided (approved or denied). State distribution 
x
(
t
)
∈
Δ
2
x(t)∈Δ 
2
 .

Transition matrix.

P
=
(
0.2
0.7
0.1
0.1
0.3
0.6
0.0
0.0
1.0
)
.
P= 
​
  
0.2
0.1
0.0
​
  
0.7
0.3
0.0
​
  
0.1
0.6
1.0
​
  
​
 .
Row-stochastic; 
q
3
q 
3
​
  absorbing (decision is final).

Dignity functional. Let 
d
=
(
1
,
1
,
2
)
⊤
d=(1,1,2) 
⊤
  represent the claim that a decided application carries twice the dignity weight of a received one, and reviewed and received carry equal weight. Check:

d
⊤
P
=
(
1
⋅
0.2
+
1
⋅
0.1
+
2
⋅
0
,
 
1
⋅
0.7
+
1
⋅
0.3
+
2
⋅
0
,
 
1
⋅
0.1
+
1
⋅
0.6
+
2
⋅
1
)
=
(
0.3
,
 
1.0
,
 
2.7
)
≠
d
⊤
.
d 
⊤
 P=(1⋅0.2+1⋅0.1+2⋅0,1⋅0.7+1⋅0.3+2⋅0,1⋅0.1+1⋅0.6+2⋅1)=(0.3,1.0,2.7)

=d 
⊤
 .
So 
d
=
(
1
,
1
,
2
)
d=(1,1,2) is not conserved. This is the point: the claim must be checked, not asserted.

Find a conserved 
d
d. Solve 
d
⊤
P
=
d
⊤
d 
⊤
 P=d 
⊤
 , 
d
⊤
1
=
1
d 
⊤
 1=1:

{
0.2
d
1
+
0.1
d
2
=
d
1
0.7
d
1
+
0.3
d
2
=
d
2
0.1
d
1
+
0.6
d
2
+
d
3
=
d
3
⎩
⎨
⎧
​
  
0.2d 
1
​
 +0.1d 
2
​
 =d 
1
​
 
0.7d 
1
​
 +0.3d 
2
​
 =d 
2
​
 
0.1d 
1
​
 +0.6d 
2
​
 +d 
3
​
 =d 
3
​
 
​
 
From the first: 
−
0.8
d
1
+
0.1
d
2
=
0
⇒
d
2
=
8
d
1
−0.8d 
1
​
 +0.1d 
2
​
 =0⇒d 
2
​
 =8d 
1
​
 . Second: 
0.7
d
1
+
0.3
(
8
d
1
)
=
0.7
d
1
+
2.4
d
1
=
3.1
d
1
≠
8
d
1
0.7d 
1
​
 +0.3(8d 
1
​
 )=0.7d 
1
​
 +2.4d 
1
​
 =3.1d 
1
​
 

=8d 
1
​
 . No nonzero solution with 
d
1
>
0
d 
1
​
 >0 — because the chain has an absorbing state and the stationary distribution is concentrated on 
q
3
q 
3
​
 . Indeed the stationary distribution is 
(
0
,
0
,
1
)
(0,0,1).

Corrected example. To obtain a nontrivial conserved functional, use a chain with a non-degenerate stationary distribution, e.g.

P
=
(
0.5
0.5
0
0.25
0.5
0.25
0
0.5
0.5
)
.
P= 
​
  
0.5
0.25
0
​
  
0.5
0.5
0.5
​
  
0
0.25
0.5
​
  
​
 .
Stationary: 
π
=
(
0.25
,
0.5
,
0.25
)
π=(0.25,0.5,0.25). Then 
d
=
π
d=π satisfies 
d
⊤
P
=
d
⊤
d 
⊤
 P=d 
⊤
 , and 
C
(
t
)
=
π
⊤
x
(
t
)
=
0.25
x
1
+
0.5
x
2
+
0.25
x
3
C(t)=π 
⊤
 x(t)=0.25x 
1
​
 +0.5x 
2
​
 +0.25x 
3
​
  is conserved. This is a discrete Noether charge for time-translation symmetry of the Markov semigroup, derived, not asserted.

Verification obligation. The Lean theorem conservation_iff_stationary : d^T * P = d^T ↔ C_invariant d P. The Kani harness checks Rational64 exactness of the eigenvalue equation on the deployed matrix.

Lesson. The original 
d
=
(
1
,
1
,
2
)
d=(1,1,2) failed; the correction required solving for 
d
d rather than positing it. This is the discipline the revision imposes: every conservation claim is a theorem with a check, or it is an enforced predicate.

Appendix B — Non-erasure Kani harness specification
Goal. Search the admissible update set 
U
U (bounded) for a 
U
U and active testimony tensor 
t
∈
s
p
a
n
{
∥
k
p
⟩
:
p
∈
A
}
t∈span{∥k 
p
​
 ⟩:p∈A} such that 
∥
P
A
U
t
∥
<
τ
NE
∥
t
∥
∥P 
A
​
 Ut∥<τ 
NE
​
 ∥t∥; assert the gate rejects such 
U
U.

Harness (sketch).

text
#[kani::proof]
#[kani::unwind(16)]
fn ne_no_nullification() {
    let u: U = kani::any();
    kani::assume(admissible(&u));
    let t: TestimonyTensor = kani::any();
    kani::assume(active(&t) && norm(&t) > 0);
    let out = project_active(&u.apply(&t));
    if norm(&out) < TAU_NE * norm(&t) {
        assert!(gate_rejects(&u));   // rejection obligation
    }
}
Pass criterion. For all bounded inputs, either the gain bound holds or the gate rejects. Publish: pass/fail, unwind bound, and the number of SAT iterations.

Known limit. Bounded unwind depth 
N
=
16
N=16 covers 16-dimensional kinematic vectors; testimony tensors of higher dimension require a separate harness or a Lean theorem. The harness is a bug-finder; the unbounded predicate is a Lean obligation.

Appendix C — Trusted computing base manifest (template)
Component	Version	Assumption / scope
Lean 4 kernel	pinned	soundness of kernel; axioms listed in AXIOMS.md
Mathlib4	pinned commit	standard axioms (propext, Classical.choice, Quot.sound)
Charon / Aeneas	pinned	translation preserves operational semantics for the extracted subset
Kani	pinned	soundness for bounded unwind; CBMC backend assumptions
Rational64	specified	cross-multiplication overflow-checked; fail-closed on overflow
rustc / LLVM	pinned	compilation correctness for the emitted subset
TPM / SLSA-L3	specified	measured boot and provenance assumptions
Specification	versioned	domain-expert reviewed; not machine-certified
Scope statement. "Machine-checked" means checked against this manifest. Spec-to-intent is outside the manifest and is a human-review obligation.

Appendix D — Contraction benchmark protocol
Purpose. Determine whether 
K
=
φ
−
1
≈
0.618
K=φ 
−1
 ≈0.618 has any advantage over 
K
=
0.9
K=0.9 or 
K
=
0.5
K=0.5 for the deployed system.

Procedure.

Fix a test system (the finite-state chain of Appendix A, or a specified continuous control loop).

For 
K
∈
{
φ
−
1
,
0.9
,
0.5
}
K∈{φ 
−1
 ,0.9,0.5}, construct 
U
K
U 
K
​
  with certified 
∥
U
K
∥
H
lawful
≤
K
∥U 
K
​
 ∥ 
H 
lawful
​
 
​
 ≤K.

Measure: iteration count to 
∥
x
t
−
x
∗
∥
<
ϵ
∥x 
t
​
 −x 
∗
 ∥<ϵ; feasible initial-condition envelope; sensitivity to additive noise 
η
η.

Report a table. If no advantage appears, 
φ
φ is retained as an aesthetic margin and the text says so.

Acceptance. A published table either demonstrating an advantage or explicitly stating none.

Appendix E — MHI sensitivity template
Disclosure fields. 
w
∈
R
>
0
70
w∈R 
>0
70
​
 , 
∑
w
i
=
1
∑w 
i
​
 =1; normalization 
n
o
r
m
i
norm 
i
​
 ; threshold 
τ
safety
τ 
safety
​
 ; hard-constraint set 
C
hard
C 
hard
​
  (dignity, consent, testimony integrity).

Sensitivity. For each mode boundary 
b
∈
{
Normal/Degraded
,
Degraded/Safe-Hold
}
b∈{Normal/Degraded,Degraded/Safe-Hold}, compute 
∂
b
/
∂
w
i
∂b/∂w 
i
​
  over a stated range of 
w
i
w 
i
​
 . Report the maximum mode-transition shift induced by a 
±
10
%
±10% perturbation of each 
w
i
w 
i
​
 .

Hard-constraint rule. Layers in 
C
hard
C 
hard
​
  are removed from the weighted sum and imposed as 
Φ
j
≥
τ
j
Φ 
j
​
 ≥τ 
j
​
 . A violation triggers Safe-Hold directly, regardless of MHI.

Acceptance. A published table of 
∂
b
/
∂
w
i
∂b/∂w 
i
​
 , a Pareto plot of (MHI, dignity-violation rate), and a statement that hard constraints cannot be compensated by weighted-sum gains.

Summary of changes from the prior draft
Prior claim	Revised status
"Conserved dignity current 
∂
μ
J
μ
=
0
∂ 
μ
​
 J 
μ
 =0"	Withdrawn as field-theoretic claim; replaced by finite-state algebraic conservation (derived, Appendix A) and enforced predicate 
Φ
dignity
≥
τ
d
Φ 
dignity
​
 ≥τ 
d
​
 
"Prime-indexed non-erasability"	Split into injectivity (derived) and non-erasure predicate (enforced, Appendix B)
"Golden-ratio contractivity"	Banach with any 
K
<
1
K<1; 
φ
φ as design margin pending benchmark (Appendix D)
"Machine-checked governance invariants"	Certified artifact-to-spec within TCB (Appendix C); spec-to-intent excluded
"MHI invariant"	Policy scalar with disclosed weights, sensitivity, and hard constraints (Appendix E)
Lawful Subspace analysis	Added explicit invariance hypothesis 
U
(
H
lawful
)
⊆
H
lawful
U(H 
lawful
​
 )⊆H 
lawful
​
  (§2.1)
Unqualified "Noetherian" labels	Removed from invariant table; retained only where a derivation is attached
