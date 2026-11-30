import Multiplicity.OpenCore

/-!
# Multiplicity·CoreOperator — Core Multiplicity Operator Ω & Commutation (ADR-0172 M3)

Formalizes the *Core Multiplicity Operator* and the lawfulness projector of the
Multiplicity corpus (`docs/adr/Multiplicity_Open_Core_and_the_Core_Multiplicity_Operator.pdf`,
§4–5):

* the prime-graded bundle `H = ⨁_{p ∈ P} H_p ⊗ L²(ℝ) ⊗ ℂ^d`;
* the operator decomposition `Ω = D_σ + K_{α,h} + C + Ξ`;
* the lawfulness projector `P_CSL = P_Π ∧ P_Fix(Ξ)`; and
* the **commutation invariant** `[Ω, P_CSL] = 0` (Theorem 5.1).

## Finite model

The Hilbert-space operators are modelled by the endomorphism algebra of the
**truncated finite prime-graded bundle** `Fin N → Fin d → Int`: a prime index
`Fin N` (a finite prime base `P_N`) and a finite internal factor `Fin d`
(the `ℂ^d` slot). This is exactly the finite object the Rust runtime evaluates and
what Kani bounded model checking ranges over. The three structural facts the
specification's proof relies on are preserved:

* `D_σ`, `K_{α,h}`, `Ξ` act **diagonally on the prime index** (`primeScalar`);
* `C` acts **only on the internal tensor factor** and commutes with prime-fibre
  projections (`lift`, requiring `Int`-linearity of the fibre map);
* `P_Fix(Ξ)` is the spectral projector onto the fixed-point subspace of `Ξ`
  (`primeScalar (fixed ξ)`).

Composition is function composition; the commutator is `commutes A B := A∘B = B∘A`.

Governing artifacts:
* `docs/adr/proposed/ADR-0172-Multiplicity-Corpus-Automated-Development.md` (M3)
* `lean/Multiplicity/OpenCore.lean` (M2 Open Core pattern)
-/

namespace Multiplicity

/-! ## Section: base model — fibres, states, endomorphisms

The bundle is `State N d = Fin N → Fibre d`, with `Fibre d = Fin d → Int`. Two
pointwise operations are built explicitly (the zero-mathlib core carries no
`SMul`/`Add` instance for function spaces). -/

/-- The internal fibre `ℂ^d`, modelled as `Fin d → Int` (exact integers; no
floating point appears on the safety path). -/
abbrev Fibre (d : Nat) := Fin d → Int

/-- Pointwise scalar multiplication of a fibre: `(c • x) j = c * x j`. -/
def mulPoint {d : Nat} (c : Int) (x : Fibre d) : Fibre d := fun j => c * x j

/-- Pointwise addition of fibres: `(x + y) j = x j + y j`. -/
def addPoint {d : Nat} (x y : Fibre d) : Fibre d := fun j => x j + y j

/-- Scalar multiplications commute: `c • (c' • x) = c' • (c • x)`. -/
theorem mulPoint_comm {d : Nat} (c c' : Int) (x : Fibre d) :
    mulPoint c (mulPoint c' x) = mulPoint c' (mulPoint c x) := by
  funext j
  simp only [mulPoint]
  rw [Int.mul_left_comm]

/-- Scalar multiplication distributes over pointwise addition. -/
theorem mulPoint_add {d : Nat} (c : Int) (x y : Fibre d) :
    mulPoint c (addPoint x y) = addPoint (mulPoint c x) (mulPoint c y) := by
  funext j
  simp only [mulPoint, addPoint]
  rw [Int.mul_add]

/-- The truncated prime-graded bundle: a prime index `Fin N` and an internal
fibre `Fibre d`. -/
abbrev State (N d : Nat) := Fin N → Fibre d

/-- The endomorphism algebra of the bundle (operators are endofunctions). -/
abbrev End (N d : Nat) := State N d → State N d

/-! ## Section: the four blocks of `Ω = D_σ + K_{α,h} + C + Ξ`

`primeScalar` is the prime-diagonal block used for `D_σ` (prime-weighted),
`K_{α,h}` (windowed coupling, modelled diagonally and fibre-compatibly), and `Ξ`
(internal/recursive block). `lift` is the coupling on the internal tensor factor
used for `C` (the time-sieve multiplier `Λ_m ∘ M_φ`). -/

/-- The prime-diagonal block: multiplies each fibre `i` by the scalar `s i`. This
is the common shape of `D_σ`, `K_{α,h}`, and `Ξ`, and of the prime-fibre
projector `P_Π`. -/
def primeScalar {N d : Nat} (s : Fin N → Int) : End N d :=
  fun v i => mulPoint (s i) (v i)

/-- Prime-diagonal blocks commute (Lemma A.1 shape: `D_σ` with fibre
projections). -/
theorem primeScalar_comm {N d : Nat} (s t : Fin N → Int) :
    primeScalar (N:=N) (d:=d) s ∘ primeScalar t =
    primeScalar t ∘ primeScalar s := by
  funext v i
  simp only [Function.comp_apply]
  exact mulPoint_comm (s i) (t i) (v i)

/-- An internal-factor operator: an `Int`-linear map of the fibre `Fibre d`. The
`map_smul` field is exactly the compatibility that lets `C` commute with
prime-diagonal operators. -/
structure FibreLinear (d : Nat) where
  /-- The underlying fibre map. -/
  toFun : Fibre d → Fibre d
  /-- `Int`-homogeneity: `F (c • x) = c • F x`. -/
  map_smul : ∀ (c : Int) (x : Fibre d), toFun (mulPoint c x) = mulPoint c (toFun x)

/-- Lift an internal-factor operator to the full bundle, acting identically and
independently on every prime fibre. This models `C`, the time-sieve multiplier
`Λ_m ∘ M_φ`, which acts only on the `L²(ℝ)` factor (Lemma A.3). -/
def lift {N d : Nat} (G : FibreLinear d) : End N d :=
  fun v i => G.toFun (v i)

/-- `C` commutes with prime-diagonal blocks: an internal-factor operator on a
distinct tensor factor commutes with prime-fibre projections (Lemma A.3). -/
theorem primeScalar_lift {N d : Nat} (s : Fin N → Int) (G : FibreLinear d) :
    primeScalar (N:=N) (d:=d) s ∘ lift G = lift G ∘ primeScalar s := by
  funext v i
  simp only [Function.comp_apply]
  exact (G.map_smul (s i) (v i)).symm

/-- Pointwise sum of operators, used to assemble `Ω = D_σ + K_{α,h} + C + Ξ`. -/
def addOp {N d : Nat} (A B : End N d) : End N d := fun v i => addPoint (A v i) (B v i)

/-- Prime-diagonal blocks are additive. -/
theorem primeScalar_add {N d : Nat} (s : Fin N → Int) (x y : State N d) :
    primeScalar (N:=N) (d:=d) s (fun i => addPoint (x i) (y i)) =
    fun i => addPoint (primeScalar s x i) (primeScalar s y i) := by
  funext i j
  dsimp only [primeScalar, mulPoint, addPoint]
  rw [Int.mul_add]

/-! ## Section: commutation calculus -/

/-- Absolute commutation of two operators: `A (B v) = B (A v)` for all `v`. This
is the finite-model form of `[A, B] = 0`. -/
def commutes {N d : Nat} (A P : End N d) : Prop := ∀ v, A (P v) = P (A v)

/-- Commutation from a composition identity. -/
theorem commutes_of_comp {N d : Nat} {A P : End N d} (h : A ∘ P = P ∘ A) :
    commutes A P :=
  fun v => congrFun h v

/-- Meet (composition) of two projectors. When `P` and `Q` commute and are
idempotent, `meetOp P Q` is the orthogonal projection onto `range P ∩ range Q`. -/
def meetOp {N d : Nat} (P Q : End N d) : End N d := fun v => P (Q v)

/-- A sum of operators commuting with `P` commutes with `P`, provided `P` is
additive. -/
theorem commutes_add {N d : Nat} {A B P : End N d}
    (hA : commutes A P) (hB : commutes B P)
    (hPadd : ∀ (x y : State N d), P (fun i => addPoint (x i) (y i)) =
      fun i => addPoint (P x i) (P y i)) :
    commutes (addOp A B) P := by
  intro v
  unfold addOp
  rw [hA v, hB v]
  exact (hPadd (A v) (B v)).symm

/-- Anything commuting with both `P` and `Q` commutes with their meet `P ∧ Q`
(composition). -/
theorem commutes_meet {N d : Nat} {A P Q : End N d}
    (hP : commutes A P) (hQ : commutes A Q) : commutes A (meetOp P Q) := by
  intro v
  show A (P (Q v)) = P (Q (A v))
  rw [hP (Q v), hQ v]

/-! ## Section: the lawfulness projector `P_CSL = P_Π ∧ P_Fix(Ξ)`

`P_Π` is the prime-fibre support projector (the finite analogue of
`P_Π = s-lim Σ_{p ≤ p_N} Π_p`); `P_Fix(Ξ)` is the fixed-point spectral projector
of `Ξ`. Both are prime-diagonal `{0,1}` blocks, and their meet is `P_CSL`. -/

/-- Fixed-point indicator of `Ξ`: fibre `i` is fixed iff the diagonal scalar is
`1` (for `Ξ = primeScalar ξ`, the fixed points in fibre `i` are all of `Fibre d`
when `ξ i = 1`, and only `0` otherwise). -/
def fixed (N : Nat) (xi : Fin N → Int) : Fin N → Int :=
  fun i => if xi i = 1 then 1 else 0

/-- The Core Multiplicity Operator `Ω = D_σ + K_{α,h} + C + Ξ` on the truncated
bundle. `sigma` is the `D_σ` diagonal, `kappa` the `K_{α,h}` coupling diagonal,
`xi` the `Ξ` diagonal, and `G` the internal-factor multiplier `C`. -/
def Omega {N d : Nat} (sigma kappa xi : Fin N → Int) (G : FibreLinear d) : End N d :=
  addOp (addOp (addOp (primeScalar sigma) (primeScalar kappa)) (lift G)) (primeScalar xi)

/-- The lawfulness projector `P_CSL = P_Π ∧ P_Fix(Ξ)`: the meet of the prime
support projector `P_Π = primeScalar support` and the fixed-point projector
`P_Fix(Ξ) = primeScalar (fixed ξ)`. -/
def PCSL {N d : Nat} (support : Fin N → Int) (xi : Fin N → Int) : End N d :=
  meetOp (primeScalar support) (primeScalar (fixed N xi))

/-- `D_σ` commutes with the prime-fibre projector `P_Π` (Lemma A.1). -/
theorem commutes_D_PPi {N d : Nat} (sigma support : Fin N → Int) :
    commutes (primeScalar (N:=N) (d:=d) sigma) (primeScalar support) :=
  commutes_of_comp (primeScalar_comm sigma support)

/-- `K_{α,h}` commutes with `P_Π` (fibre-compatible coupling). -/
theorem commutes_K_PPi {N d : Nat} (kappa support : Fin N → Int) :
    commutes (primeScalar (N:=N) (d:=d) kappa) (primeScalar support) :=
  commutes_of_comp (primeScalar_comm kappa support)

/-- `Ξ` commutes with `P_Π`. -/
theorem commutes_Xi_PPi {N d : Nat} (xi support : Fin N → Int) :
    commutes (primeScalar (N:=N) (d:=d) xi) (primeScalar support) :=
  commutes_of_comp (primeScalar_comm xi support)

/-- `Ξ` commutes with its fixed-point spectral projector `P_Fix(Ξ)`
(Lemma A.4). -/
theorem commutes_Xi_PFix {N d : Nat} (xi : Fin N → Int) :
    commutes (primeScalar (N:=N) (d:=d) xi) (primeScalar (fixed N xi)) :=
  commutes_of_comp (primeScalar_comm xi (fixed N xi))

/-- `C` commutes with `P_Π` (Lemma A.3: operated on a distinct tensor factor). -/
theorem commutes_C_PPi {N d : Nat} (support : Fin N → Int) (G : FibreLinear d) :
    commutes (lift (N:=N) (d:=d) G) (primeScalar support) :=
  commutes_of_comp (primeScalar_lift support G).symm

/-- `P_Π` and `P_Fix(Ξ)` commute, so their meet is a genuine projection. -/
theorem pPi_pFix_comm {N d : Nat} (support xi : Fin N → Int) :
    commutes (primeScalar (N:=N) (d:=d) support) (primeScalar (fixed N xi)) :=
  commutes_of_comp (primeScalar_comm support (fixed N xi))

/-- **Theorem 5.1 (Commutation Invariant).** Every block of
`Ω = D_σ + K_{α,h} + C + Ξ` commutes with the lawfulness projector
`P_CSL = P_Π ∧ P_Fix(Ξ)`; therefore `[Ω, P_CSL] = 0`. -/
theorem commutes_Omega_PCSL {N d : Nat}
    (sigma kappa xi support : Fin N → Int) (G : FibreLinear d) :
    commutes (Omega sigma kappa xi G) (PCSL support xi) := by
  have hD : commutes (primeScalar (N:=N) (d:=d) sigma) (PCSL support xi) :=
    commutes_meet (commutes_D_PPi sigma support) (commutes_Xi_PPi sigma (fixed N xi))
  have hK : commutes (primeScalar (N:=N) (d:=d) kappa) (PCSL support xi) :=
    commutes_meet (commutes_K_PPi kappa support) (commutes_Xi_PPi kappa (fixed N xi))
  have hXi : commutes (primeScalar (N:=N) (d:=d) xi) (PCSL support xi) :=
    commutes_meet (commutes_Xi_PPi xi support) (commutes_Xi_PFix xi)
  have hC : commutes (lift (N:=N) (d:=d) G) (PCSL support xi) :=
    commutes_meet (commutes_C_PPi support G)
      (commutes_of_comp (primeScalar_lift (fixed N xi) G).symm)
  have hPadd : ∀ (x y : State N d), (PCSL support xi) (fun i => addPoint (x i) (y i)) =
      fun i => addPoint (PCSL support xi x i) (PCSL support xi y i) := by
    intro x y
    funext i j
    dsimp only [PCSL, meetOp, primeScalar, mulPoint, addPoint, fixed]
    rw [Int.mul_add, Int.mul_add]
  exact commutes_add (commutes_add (commutes_add hD hK hPadd) hC hPadd) hXi hPadd

end Multiplicity
