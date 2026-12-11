import Multiplicity.PrimeMonoid

/-!
# Multiplicity·OpenCore — Open Core simulator pattern (ADR-0172 M2)

Formalizes the *Multiplicity Open Core* specification v0.1
(`docs/adr/Multiplicity_Open_Core_and_the_Core_Multiplicity_Operator.pdf`): the
minimal simulator pattern shared by lawful multiplicity dynamics, consisting of
three required slots — visible indexed **generators** `Ξ(t)`, a latent
**stabilizer** (`[Ω, P] ≈ 0`), and a **lawful projection** `R_s` — together with
an **optional certification layer** carrying the four obligations `C1`–`C4`:

* `C1 : ‖[Ωs, P]‖ ≤ ε`
* `C2 : γt ≤ 1`
* `C3 : Rt ∈ [ρmin, ρmax]`
* `C4 : Mt = H(Mt−1 ‖ Ωs,t)` (a chained hash)

All stability quantities are **milli-unit `Int`** (×1000); no floating point
appears on the safety path. The `C4` chain hash reuses the M1 prime monoid
(`2ᵖ · 3ᵒ`), so collision-freedom of the certification chain is inherited from
unique factorization rather than assumed.

This module discharges the M2 Binding Gate: **Open Core structure definitions and
certification-predicate soundness** (the commuting-signature and norm-expansion
theorems are owned by M3).

Governing artifacts:
* `docs/adr/proposed/ADR-0172-Multiplicity-Corpus-Automated-Development.md` (M2)
* `lean/Multiplicity/PrimeMonoid.lean` (M1 chain-hash dependency)
-/

namespace Multiplicity

/-! ## Section: the certification chain hash (C4)

The chained hash `Mt = H(Mt−1 ‖ Ωs,t)` is instantiated with the M1 prime encoding
over the first two primes, `H(prev, op) = 2^prev · 3^op`. Injectivity is a direct
corollary of `enc_injective`. -/

/-- `3` is prime (divisor set). -/
theorem three_divisors : ∀ d, d ∣ 3 → d = 1 ∨ d = 3 := by
  intro d h
  have hle : d ≤ 3 := Nat.le_of_dvd (by decide) h
  have hpos : 0 < d := Nat.pos_of_dvd_of_pos h (by decide)
  have hd : d = 1 ∨ d = 2 ∨ d = 3 := by omega
  rcases hd with h1 | h2 | h3
  · exact Or.inl h1
  · exfalso; subst h2; exact absurd (Nat.dvd_iff_mod_eq_zero.mp h) (by decide)
  · exact Or.inr h3

/-- `3` satisfies Euclid's lemma (residue case analysis). -/
theorem three_euclid : ∀ a b, 3 ∣ a * b → 3 ∣ a ∨ 3 ∣ b := by
  intro a b h
  rw [Nat.dvd_iff_mod_eq_zero] at h
  rw [Nat.mul_mod] at h
  have ha : a % 3 = 0 ∨ a % 3 = 1 ∨ a % 3 = 2 := by
    have := Nat.mod_lt a (by decide : 0 < 3); omega
  have hb : b % 3 = 0 ∨ b % 3 = 1 ∨ b % 3 = 2 := by
    have := Nat.mod_lt b (by decide : 0 < 3); omega
  rcases ha with ha | ha | ha <;> rcases hb with hb | hb | hb
  · exact Or.inl (Nat.dvd_of_mod_eq_zero ha)
  · exact Or.inl (Nat.dvd_of_mod_eq_zero ha)
  · exact Or.inl (Nat.dvd_of_mod_eq_zero ha)
  · exact Or.inr (Nat.dvd_of_mod_eq_zero hb)
  · rw [ha, hb] at h; simp at h
  · rw [ha, hb] at h; simp at h
  · exact Or.inr (Nat.dvd_of_mod_eq_zero hb)
  · rw [ha, hb] at h; simp at h
  · rw [ha, hb] at h; simp at h

/-- Concrete inhabitant: the prime `3`. -/
def primary_three : Primary where
  val := 3
  gt_one := by decide
  divisors := three_divisors
  euclid := three_euclid

/-- The `C4` chained hash `H(prev, op) = 2^prev · 3^op` over the M1 prime monoid. -/
def chainHash (prev op : Nat) : Nat := enc [primary_two, primary_three] [prev, op]

/-- The chain hash is collision-free: equal hashes force equal origins. This
inherits unique factorization from M1 (`enc_injective`) rather than assuming it. -/
theorem chainHash_injective {p o p' o' : Nat} (h : chainHash p o = chainHash p' o') :
    p = p' ∧ o = o' := by
  have hh : [p, o] = [p', o'] :=
    enc_injective [primary_two, primary_three] [p, o] [p', o']
      (by decide) (by simp) (by simp) h
  simp only [List.cons.injEq, and_true] at hh
  exact hh

/-- The chain hash of the empty prefix and additive identity is `1`. -/
theorem chainHash_zero : chainHash 0 0 = 1 := by decide

/-! ## Section: certification bounds and predicate (C1–C4)

Bounds are milli-unit integers. `Certified` is the conjunction of the four
Open Core obligations. Its soundness lemmas (`certified_c1` … `certified_c4`)
extract each obligation. -/

/-- Certification thresholds. `ε ≥ 0` and `ρmin ≤ ρmax` are part of the
well-formedness contract carried with the bounds. -/
structure Bounds where
  /-- `ε × 1000`: the commutation tolerance (`C1`). -/
  epsMilli : Int
  /-- `ρmin × 1000`: lower resonance bound (`C3`). -/
  rhoMinMilli : Int
  /-- `ρmax × 1000`: upper resonance bound (`C3`). -/
  rhoMaxMilli : Int
  /-- The commutation tolerance is nonnegative. -/
  eps_nonneg : 0 ≤ epsMilli
  /-- The resonance window is well-formed. -/
  res_ordered : rhoMinMilli ≤ rhoMaxMilli

/-- A candidate certificate: the four measured quantities attached to a
restriction. `gammaMilli = γt × 1000`; `resMilli = Rt × 1000`. -/
structure Cert where
  /-- `‖[Ωs, P]‖ × 1000`. -/
  commMilli : Int
  /-- `γt × 1000`, the contraction ratio. -/
  gammaMilli : Int
  /-- `Rt × 1000`, the resonance value. -/
  resMilli : Int
  /-- `Mt`, the chained hash. -/
  chain : Nat

/-- The Open Core certification predicate: the conjunction of `C1`–`C4`. `prev`
is the previous chain hash and `op` the current operator identifier, so `C4`
binds the certificate to `Mt = H(Mt−1 ‖ Ωs,t)`. -/
def Certified (b : Bounds) (prev op : Nat) (c : Cert) : Prop :=
  c.commMilli ≤ b.epsMilli ∧
  c.gammaMilli ≤ 1000 ∧
  b.rhoMinMilli ≤ c.resMilli ∧ c.resMilli ≤ b.rhoMaxMilli ∧
  c.chain = chainHash prev op

/-- The certification predicate is decidable (all atoms are `Int`/`Nat`
comparisons), so the runtime gate can branch on it without `Classical`. -/
instance (b : Bounds) (prev op : Nat) (c : Cert) : Decidable (Certified b prev op c) := by
  unfold Certified; infer_instance

/-- `C1` soundness: certification implies the commutation bound. -/
theorem certified_c1 {b p o c} (h : Certified b p o c) : c.commMilli ≤ b.epsMilli :=
  h.1

/-- `C2` soundness: certification implies `γt ≤ 1`. -/
theorem certified_c2 {b p o c} (h : Certified b p o c) : c.gammaMilli ≤ 1000 :=
  h.2.1

/-- `C3` soundness: certification implies `Rt ∈ [ρmin, ρmax]`. -/
theorem certified_c3 {b p o c} (h : Certified b p o c) :
    b.rhoMinMilli ≤ c.resMilli ∧ c.resMilli ≤ b.rhoMaxMilli :=
  ⟨h.2.2.1, h.2.2.2.1⟩

/-- `C4` soundness: certification implies the chained hash. -/
theorem certified_c4 {b p o c} (h : Certified b p o c) : c.chain = chainHash p o :=
  h.2.2.2.2

/-- The latent stabilizer condition (`[Ω, P] ≈ 0`) holds at the certified
tolerance: certification yields `‖[Ωs,P]‖ ≤ ε`. -/
theorem certified_stabilizes {b p o c} (h : Certified b p o c) :
    c.commMilli ≤ b.epsMilli :=
  certified_c1 h

/-- Certification is monotone: weakening the bounds (larger `ε`, wider resonance
window) preserves certification. No tightening can be inferred — the gate is
one-directional. -/
theorem certified_mono {b b' : Bounds} {p o : Nat} {c : Cert}
    (h : Certified b p o c)
    (heps : b.epsMilli ≤ b'.epsMilli)
    (hlo : b'.rhoMinMilli ≤ b.rhoMinMilli)
    (hhi : b.rhoMaxMilli ≤ b'.rhoMaxMilli) :
    Certified b' p o c :=
  ⟨Int.le_trans (certified_c1 h) heps,
   certified_c2 h,
   Int.le_trans hlo (certified_c3 h).1,
   Int.le_trans (certified_c3 h).2 hhi,
   certified_c4 h⟩

/-- `C4` determines provenance: two certificates with the same chain hash over
distinct operator identifiers cannot both be certified. -/
theorem certified_chain_determines_origin {b p o p' o' c}
    (h : Certified b p o c) (h' : Certified b p' o' c) : p = p' ∧ o = o' :=
  chainHash_injective (by rw [← certified_c4 h, ← certified_c4 h'])

/-! ## Section: Open Core records and the lawful restriction

The three required slots plus the `LawfulRestriction` object of the two-object
design (Listings 1–2 of the specification). `certify` is the fail-closed gate:
it emits a lawful restriction only for a certified certificate. -/

/-- The sectoral specializations named by the Open Core specification. -/
inductive Sector where
  | frameFlat
  | modular
  | stochastic
  | aceProjected
  | lFunctorial
  deriving DecidableEq, Repr

/-- Visible indexed generators `Ξ(t) = ∑_{p ∈ P_N} aₚ(t) Uₚ(t)`: a finite
prime-index support and its amplitudes (milli-unit integers). -/
structure Generators where
  /-- The finite prime index set `P_N`. -/
  support : List Nat
  /-- The amplitudes `aₚ(t) × 1000`, aligned with `support`. -/
  amplitudes : List Int

/-- The latent stabilizer slot. Carries the measured commutation defect
`‖[Ω, P]‖ × 1000` that the certification layer bounds. -/
structure Stabilizer where
  /-- `‖[Ω, P]‖ × 1000`. -/
  commMilli : Int

/-- The projection slot: the target sector of the lawful restriction. -/
structure Projection where
  /-- The destination sector. -/
  sector : Sector

/-- The Multiplicity Open Core: generators, stabilizer, projection. -/
structure OpenCore where
  /-- Visible indexed generators. -/
  generators : Generators
  /-- Latent stabilizer. -/
  stabilizer : Stabilizer
  /-- Lawful projection target. -/
  projection : Projection

/-- A certified restriction carrying sector metadata, admissibility state, and
certification result (the `LawfulRestriction` of the specification). -/
structure LawfulRestriction where
  /-- Destination sector. -/
  sector : Sector
  /-- The operator identifier `Ωs,t`. -/
  opId : Nat
  /-- Admissibility flag. -/
  lawful : Bool
  /-- The sealed certificate, if any. -/
  cert : Option Cert

/-- The fail-closed certification gate: emits a lawful restriction only when the
supplied certificate satisfies `Certified`; otherwise `none`. -/
def certify (b : Bounds) (prev : Nat) (r : LawfulRestriction) (c : Cert) :
    Option LawfulRestriction :=
  if Certified b prev r.opId c then
    some { r with lawful := true, cert := some c }
  else
    none

/-- Gate soundness: any emitted restriction is lawful and carries a certified
certificate. -/
theorem certify_sound {b prev r c r'} (h : certify b prev r c = some r') :
    r'.lawful = true ∧ Certified b prev r.opId c := by
  unfold certify at h
  split at h
  · rename_i hc
    have hr : r' = { r with lawful := true, cert := some c } := by
      injection h with hA
      exact hA.symm
    subst hr
    exact ⟨rfl, hc⟩
  · exact absurd h (by simp)

/-- Gate fail-closure: an uncertified certificate is never admitted. -/
theorem certify_fail_closed {b prev r c} (h : ¬ Certified b prev r.opId c) :
    certify b prev r c = none := by
  unfold certify
  simp only [h, ite_false]

/-- The gate is never lawful without a certificate. -/
theorem certify_lawful_requires_cert {b prev r c r'} (h : certify b prev r c = some r') :
    Certified b prev r.opId c :=
  (certify_sound h).2

/-- The gate leaves the operator identifier untouched: it only flips the
admissibility flag and seals the certificate. -/
theorem certify_preserves_opId {b prev r c r'} (h : certify b prev r c = some r') :
    r'.opId = r.opId := by
  unfold certify at h
  split at h
  · have hr : r' = { r with lawful := true, cert := some c } := by
      injection h with hA
      exact hA.symm
    subst hr; rfl
  · exact absurd h (by simp)

end Multiplicity
