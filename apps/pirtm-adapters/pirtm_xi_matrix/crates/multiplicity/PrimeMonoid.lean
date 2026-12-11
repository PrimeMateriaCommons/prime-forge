/-!
# Multiplicity·PrimeMonoid — prime-indexed tensor monoid (ADR-0172 M1)

This module formalizes the *fundamental theorem of arithmetic* encoding used by the
Multiplicity corpus: a composite object `E_X` is the product of prime powers
`∏ pᵢ ^ nᵢ`, indexed by a list of distinct primes. The encoding is a monoid
homomorphism from componentwise exponent addition to `Nat` multiplication, and it is
injective (collision-free) on distinct exponent vectors over distinct primes.

Governing artifacts:
* `docs/adr/proposed/ADR-0172-Multiplicity-Corpus-Automated-Development.md` (M1)
* Axiom Ledger: no unfinished proofs, no floats on the stability path.

The primeness of each factor is *bundled* into the `Primary` structure (its divisor
set and Euclid's lemma), so unique factorization is inherited rather than assumed as
an oracle. `primary_two` discharges the structure concretely, witness that the
abstraction is inhabited; larger primes follow by the same residue argument.
-/

namespace Multiplicity

/-- A prime element of `Nat`, bundling exactly the two number-theoretic inputs needed
for unique factorization: its divisor set is `{1, val}` and it satisfies Euclid's
lemma. `val` is `> 1` so the prime is neither `0` nor a unit. -/
structure Primary where
  /-- The underlying natural number value of the prime. -/
  val : Nat
  /-- The prime exceeds `1`. -/
  gt_one : 1 < val
  /-- Every divisor is the unit `1` or the prime itself. -/
  divisors : ∀ d, d ∣ val → d = 1 ∨ d = val
  /-- Euclid's lemma: `val ∣ a * b` implies `val ∣ a` or `val ∣ b`. -/
  euclid : ∀ a b, val ∣ a * b → val ∣ a ∨ val ∣ b

namespace Primary

theorem pos (p : Primary) : 0 < p.val := Nat.lt_trans Nat.zero_lt_one p.gt_one
theorem ne_zero (p : Primary) : p.val ≠ 0 := Nat.ne_of_gt p.pos
theorem pow_pos (p : Primary) (e : Nat) : 0 < p.val ^ e := Nat.pow_pos p.pos
theorem ne_one (p : Primary) : p.val ≠ 1 := Nat.ne_of_gt p.gt_one

theorem eq_of_dvd {p q : Primary} (h : p.val ∣ q.val) : p.val = q.val := by
  rcases q.divisors p.val h with h1 | h1
  · exact absurd h1 p.ne_one
  · exact h1

theorem dvd_pow {p : Primary} {a : Nat} : ∀ {k : Nat}, p.val ∣ a ^ k → p.val ∣ a
  | 0, h => by
      rw [Nat.pow_zero] at h
      exact absurd (Nat.eq_one_of_dvd_one h) p.ne_one
  | k + 1, h => by
      rw [Nat.pow_succ] at h
      rcases p.euclid (a ^ k) a h with h1 | h1
      · exact dvd_pow h1
      · exact h1

theorem not_dvd_pow_of_ne {p q : Primary} (h : p.val ≠ q.val) {e : Nat} :
    ¬ p.val ∣ q.val ^ e := by
  intro hd
  exact h (p.eq_of_dvd (dvd_pow hd))

end Primary

/-- Encode an exponent profile over a list of primes as `∏ pᵢ ^ eᵢ`.
`enc ps es = 1` when either list is exhausted, so partially-specified profiles are
total. Length agreement is a precondition of the key theorems, not of the encoder. -/
def enc : List Primary → List Nat → Nat
  | [], _ => 1
  | _, [] => 1
  | p :: ps, e :: es => p.val ^ e * enc ps es

/-- Componentwise exponent addition — the monoid operation on exponent profiles. -/
def addExps : List Nat → List Nat → List Nat
  | a :: as, b :: bs => (a + b) :: addExps as bs
  | _, _ => []

/-- Componentwise `≤` — the containment order on exponent profiles. -/
def leExps : List Nat → List Nat → Prop
  | a :: as, b :: bs => a ≤ b ∧ leExps as bs
  | [], [] => True
  | _, _ => False

/-- The exponent assigned to `p` in profile `(ps, es)`, i.e. the `p`-adic valuation. -/
def expOf (p : Primary) : List Primary → List Nat → Nat
  | q :: qs, e :: es => if q.val = p.val then e else expOf p qs es
  | _, _ => 0

/-- A prime not among `ps` does not divide `enc ps es`. -/
theorem not_dvd_enc (p : Primary) : ∀ (ps : List Primary) (es : List Nat),
    (∀ q ∈ ps, p.val ≠ q.val) → ¬ p.val ∣ enc ps es
  | [], es, _ => by
      cases es with
      | nil => simp [enc]; intro h; exact absurd h p.ne_one
      | cons _ _ => simp [enc]; intro h; exact absurd h p.ne_one
  | q :: qs, es, hd => by
      cases es with
      | nil => simp [enc]; intro h; exact absurd h p.ne_one
      | cons e es2 =>
          simp only [enc]
          intro h
          rcases p.euclid (q.val ^ e) (enc qs es2) h with h1 | h1
          · exact absurd (p.eq_of_dvd (Primary.dvd_pow h1)) (hd q (by simp))
          · exact not_dvd_enc p qs es2 (fun r hr => hd r (List.mem_cons_of_mem q hr)) h1

theorem pow_eq_one_imp {p : Primary} {k : Nat} (h : p.val ^ k = 1) : k = 0 := by
  cases k with
  | zero => rfl
  | succ k =>
      exfalso
      rw [Nat.pow_succ] at h
      have hd : p.val ∣ 1 := by rw [← h]; exact Nat.dvd_mul_left p.val (p.val ^ k)
      exact p.ne_one (Nat.eq_one_of_dvd_one hd)

theorem pow_dvd_mul_of_not_dvd {p : Primary} {q : Nat} (hpq : ¬ p.val ∣ q) {m : Nat} :
    ∀ {k : Nat}, p.val ^ k ∣ q * m → p.val ^ k ∣ m
  | 0, _ => by simp
  | k + 1, h => by
      rw [Nat.pow_succ] at h
      have hp : p.val ∣ q * m := Nat.dvd_trans (Nat.dvd_mul_left p.val (p.val ^ k)) h
      rcases p.euclid q m hp with hq | hm
      · exact absurd hq hpq
      · rcases hm with ⟨m', rfl⟩
        have h1 : p.val ^ k ∣ m' := by
          have hh : p.val ^ k * p.val ∣ p.val * (q * m') := by
            simpa only [Nat.mul_assoc, Nat.mul_left_comm, Nat.mul_comm] using h
          rw [Nat.mul_comm (p.val ^ k) p.val] at hh
          exact pow_dvd_mul_of_not_dvd hpq (Nat.dvd_of_mul_dvd_mul_left p.pos hh)
        rw [Nat.pow_succ]
        calc p.val ^ k * p.val ∣ m' * p.val := Nat.mul_dvd_mul h1 (Nat.dvd_refl p.val)
          _ = p.val * m' := Nat.mul_comm m' p.val

/-- Exponent extraction lower bound: `k ≤ expOf p ps es` yields `p^k ∣ enc ps es`. -/
theorem expOf_le_dvd (p : Primary) : ∀ (ps : List Primary) (es : List Nat) {k : Nat},
    k ≤ expOf p ps es → p.val ^ k ∣ enc ps es
  | [], es, k, hk => by
      simp [expOf] at hk
      rw [hk]
      simp [enc]
  | q :: qs, es, k, hk => by
      cases es with
      | nil => simp [expOf] at hk; rw [hk]; simp [enc]
      | cons e es2 =>
          by_cases hq : q.val = p.val
          · simp only [expOf, hq, ite_true] at hk
            simp only [enc, hq]
            exact Nat.dvd_trans (Nat.pow_dvd_pow p.val hk) (Nat.dvd_mul_right (p.val ^ e) (enc qs es2))
          · simp only [expOf, hq, ite_false] at hk
            have ih : p.val ^ k ∣ enc qs es2 := expOf_le_dvd p qs es2 hk
            exact Nat.dvd_trans ih (Nat.dvd_mul_left (enc qs es2) (q.val ^ e))

/-- Exponent extraction upper bound (requires distinct primes): `p^k ∣ enc ps es`
forces `k ≤ expOf p ps es`. Together with `expOf_le_dvd`, this pins the `p`-adic
valuation of the encoding exactly. -/
theorem dvd_expOf_le (p : Primary) : ∀ (ps : List Primary) (es : List Nat),
    (ps.map Primary.val).Nodup → p.val ^ k ∣ enc ps es → k ≤ expOf p ps es
  | [], es, _, h => by
      have h1 : p.val ^ k = 1 := Nat.eq_one_of_dvd_one (by simpa [enc] using h)
      rw [pow_eq_one_imp h1]
      simp [expOf]
  | q :: qs, es, hnd, h => by
      cases es with
      | nil =>
          have h1 : p.val ^ k = 1 := Nat.eq_one_of_dvd_one (by simpa [enc] using h)
          rw [pow_eq_one_imp h1]
          simp [expOf]
      | cons e es2 =>
          simp only [enc] at h
          have htail : (qs.map Primary.val).Nodup := (List.nodup_cons.mp hnd).2
          have hqnotin : q.val ∉ qs.map Primary.val := (List.nodup_cons.mp hnd).1
          by_cases hq : q.val = p.val
          · rw [hq] at h
            simp only [expOf, hq, ite_true]
            by_cases hk : k ≤ e
            · exact hk
            · exfalso
              have hlt : e < k := Nat.lt_of_not_le hk
              have hdecomp : e + (k - e) = k := Nat.add_sub_cancel' (Nat.le_of_lt hlt)
              rw [← hdecomp, Nat.pow_add] at h
              have hd : p.val ^ (k - e) ∣ enc qs es2 :=
                Nat.dvd_of_mul_dvd_mul_left (p.pow_pos e) h
              have hpos : 0 < k - e := Nat.sub_pos_of_lt hlt
              have hdvd : p.val ∣ p.val ^ (k - e) := by
                obtain ⟨d, hd_eq⟩ := Nat.exists_eq_succ_of_ne_zero (Nat.ne_of_gt hpos)
                rw [hd_eq, Nat.pow_succ]
                exact Nat.dvd_mul_left p.val (p.val ^ d)
              have hdist : ∀ r ∈ qs, p.val ≠ r.val := by
                intro r hr heq
                apply hqnotin
                rw [hq, heq]
                exact List.mem_map_of_mem hr
              exact not_dvd_enc p qs es2 hdist (Nat.dvd_trans hdvd hd)
          · simp only [expOf, hq, ite_false]
            have hp_not : ¬ p.val ∣ q.val ^ e := Primary.not_dvd_pow_of_ne (fun hc => hq hc.symm)
            have hc : p.val ^ k ∣ enc qs es2 := pow_dvd_mul_of_not_dvd hp_not h
            exact dvd_expOf_le p qs es2 htail hc

/-- Homomorphism law: the encoding turns componentwise exponent addition into
multiplication of encoded values. -/
theorem enc_add : ∀ (ps : List Primary) (es es' : List Nat),
    es.length = ps.length → es'.length = ps.length →
    enc ps (addExps es es') = enc ps es * enc ps es'
  | [], es, es', h, h' => by
      simp only [List.length_nil] at h h'
      cases es with
      | nil => cases es' with
               | nil => simp [enc]
               | cons _ _ => simp at h'
      | cons _ _ => simp at h
  | p :: ps, es, es', h, h' => by
      cases es with
      | nil => simp at h
      | cons e es2 =>
        cases es' with
        | nil => simp at h'
        | cons e' es2' =>
          simp only [List.length_cons, Nat.add_right_cancel_iff] at h h'
          simp only [addExps, enc]
          rw [Nat.pow_add, enc_add ps es2 es2' h h']
          ac_rfl

/-- Monotonicity: componentwise `≤` of exponents implies divisibility of encodings. -/
theorem enc_dvd_of_leExps : ∀ (ps : List Primary) (es es' : List Nat),
    es.length = ps.length → es'.length = ps.length → leExps es es' →
    enc ps es ∣ enc ps es'
  | [], es, es', h, h', _ => by
      cases es <;> cases es' <;> simp [enc]
  | p :: ps, es, es', h, h', hl => by
      cases es with
      | nil => simp at h
      | cons e es2 =>
        cases es' with
        | nil => simp at h'
        | cons e' es2' =>
          simp only [List.length_cons, Nat.add_right_cancel_iff] at h h'
          rcases hl with ⟨he, htail⟩
          simp only [enc]
          exact Nat.mul_dvd_mul (Nat.pow_dvd_pow p.val he)
            (enc_dvd_of_leExps ps es2 es2' h h' htail)

/-- The `p`-adic valuation is determined by the encoded value. -/
theorem expOf_eq_of_enc_eq (p : Primary) : ∀ (ps : List Primary) (es es' : List Nat),
    (ps.map Primary.val).Nodup → es.length = ps.length → es'.length = ps.length →
    enc ps es = enc ps es' → expOf p ps es = expOf p ps es' := by
  intro ps es es' hnd h h' he
  apply Nat.le_antisymm
  · have hd : p.val ^ expOf p ps es ∣ enc ps es' := by
      rw [← he]; exact expOf_le_dvd p ps es (Nat.le_refl _)
    exact dvd_expOf_le p ps es' hnd hd
  · have hd : p.val ^ expOf p ps es' ∣ enc ps es := by
      rw [he]; exact expOf_le_dvd p ps es' (Nat.le_refl _)
    exact dvd_expOf_le p ps es hnd hd

/-- Collision-freedom / unique factorization: over a list of distinct primes,
equal encodings force equal exponent profiles. -/
theorem enc_injective : ∀ (ps : List Primary) (es es' : List Nat),
    (ps.map Primary.val).Nodup → es.length = ps.length → es'.length = ps.length →
    enc ps es = enc ps es' → es = es'
  | [], es, es', _, h, h', _ => by
      simp only [List.length_nil] at h h'
      cases es <;> cases es' <;> simp_all
  | p :: ps, es, es', hnd, h, h', he => by
      cases es with
      | nil => simp at h
      | cons e es2 =>
        cases es' with
        | nil => simp at h'
        | cons e' es2' =>
          simp only [List.length_cons, Nat.add_right_cancel_iff] at h h'
          have htail : (ps.map Primary.val).Nodup := (List.nodup_cons.mp hnd).2
          have hee : e = e' := by
            have := expOf_eq_of_enc_eq p (p :: ps) (e :: es2) (e' :: es2')
              hnd (by simp [h]) (by simp [h']) he
            simpa [expOf] using this
          have henc : enc ps es2 = enc ps es2' := by
            have hmul : p.val ^ e * enc ps es2 = p.val ^ e * enc ps es2' := by
              simpa only [enc, hee] using he
            exact Nat.mul_left_cancel (p.pow_pos e) hmul
          rw [hee, enc_injective ps es2 es2' htail h h' henc]


/-- A `Primary` is coprime to any `Nat` it does not divide. -/
theorem coprime_of_not_dvd (p : Primary) {A : Nat} (hA : ¬ p.val ∣ A) :
    Nat.Coprime p.val A := by
  show p.val.gcd A = 1
  have hd : p.val.gcd A ∣ p.val := Nat.gcd_dvd_left p.val A
  rcases p.divisors (p.val.gcd A) hd with h | h
  · exact h
  · exfalso
    exact hA (h ▸ Nat.gcd_dvd_right p.val A)

/-- Converse of `enc_dvd_of_leExps`: divisibility of encodings over distinct primes
forces componentwise `≤`. -/
theorem leExps_of_dvd : ∀ (ps : List Primary) (es es' : List Nat),
    (ps.map Primary.val).Nodup → es.length = ps.length → es'.length = ps.length →
    enc ps es ∣ enc ps es' → leExps es es'
  | [], es, es', _, h, h', _ => by
      simp only [List.length_nil] at h h'
      cases es <;> cases es' <;> simp_all [leExps]
  | p :: ps, es, es', hnd, h, h', hd => by
      cases es with
      | nil => simp at h
      | cons e es2 =>
        cases es' with
        | nil => simp at h'
        | cons e' es2' =>
          simp only [List.length_cons, Nat.add_right_cancel_iff] at h h'
          have htail : (ps.map Primary.val).Nodup := (List.nodup_cons.mp hnd).2
          have hqnotin : p.val ∉ ps.map Primary.val := (List.nodup_cons.mp hnd).1
          simp only [enc] at hd
          have hee : e ≤ e' := by
            have hpe : p.val ^ e ∣ enc (p :: ps) (e' :: es2') :=
              Nat.dvd_trans (Nat.dvd_mul_right (p.val ^ e) (enc ps es2)) hd
            have := dvd_expOf_le p (p :: ps) (e' :: es2') hnd hpe
            simpa [expOf] using this
          have hAB : enc ps es2 ∣ enc ps es2' := by
            have he' : e + (e' - e) = e' := Nat.add_sub_cancel' hee
            rw [← he', Nat.pow_add] at hd
            have hcancel : enc ps es2 ∣ p.val ^ (e' - e) * enc ps es2' := by
              have h2 : p.val ^ e * enc ps es2 ∣ p.val ^ e * (p.val ^ (e' - e) * enc ps es2') := by
                simpa only [Nat.mul_assoc] using hd
              exact Nat.dvd_of_mul_dvd_mul_left (p.pow_pos e) h2
            have hnot : ¬ p.val ∣ enc ps es2 :=
              not_dvd_enc p ps es2 (fun r hr heq => hqnotin (by rw [heq]; exact List.mem_map_of_mem hr))
            have hcop : Nat.Coprime (p.val ^ (e' - e)) (enc ps es2) :=
              (coprime_of_not_dvd p hnot).pow_left (e' - e)
            exact (Nat.coprime_comm.mp hcop).dvd_of_dvd_mul_left hcancel
          exact ⟨hee, leExps_of_dvd ps es2 es2' htail h h' hAB⟩

/-- Divisibility containment: `E_X ∣ E_Y` iff `X` is componentwise dominated by `Y`
over a list of distinct primes. -/
theorem enc_dvd_iff_leExps (ps : List Primary) (es es' : List Nat)
    (hnd : (ps.map Primary.val).Nodup) (h : es.length = ps.length)
    (h' : es'.length = ps.length) :
    enc ps es ∣ enc ps es' ↔ leExps es es' :=
  ⟨leExps_of_dvd ps es es' hnd h h', enc_dvd_of_leExps ps es es' h h'⟩

/-- Monoid isomorphism onto the image: `enc` is a homomorphism (from `addExps` to
`*`) that is injective on profiles of the correct length. -/
theorem enc_is_monoid_iso (ps : List Primary) (hnd : (ps.map Primary.val).Nodup) :
    (∀ es es', es.length = ps.length → es'.length = ps.length →
        enc ps (addExps es es') = enc ps es * enc ps es') ∧
    (∀ es es', es.length = ps.length → es'.length = ps.length →
        enc ps es = enc ps es' → es = es') :=
  ⟨fun _ _ h h' => enc_add ps _ _ h h',
   fun _ _ h h' => enc_injective ps _ _ hnd h h'⟩

/-- `2` is prime (divisor set). -/
theorem two_divisors : ∀ d, d ∣ 2 → d = 1 ∨ d = 2 := by
  intro d h
  have hle : d ≤ 2 := Nat.le_of_dvd (by decide) h
  have hpos : 0 < d := Nat.pos_of_dvd_of_pos h (by decide)
  omega

/-- `2` satisfies Euclid's lemma (parity argument). -/
theorem two_euclid : ∀ a b, 2 ∣ a * b → 2 ∣ a ∨ 2 ∣ b := by
  intro a b h
  rw [Nat.dvd_iff_mod_eq_zero] at h
  rw [Nat.mul_mod] at h
  rcases Nat.mod_two_eq_zero_or_one a with ha | ha <;>
    rcases Nat.mod_two_eq_zero_or_one b with hb | hb
  · exact Or.inl (Nat.dvd_of_mod_eq_zero ha)
  · exact Or.inl (Nat.dvd_of_mod_eq_zero ha)
  · exact Or.inr (Nat.dvd_of_mod_eq_zero hb)
  · rw [ha, hb] at h; simp at h

/-- Concrete inhabitant: the prime `2`. Witnesses that `Primary` is non-vacuous. -/
def primary_two : Primary where
  val := 2
  gt_one := by decide
  divisors := two_divisors
  euclid := two_euclid

example : enc [primary_two] [3] = 8 := by native_decide
example : enc [primary_two, primary_two] [1, 2] = 8 := by native_decide

end Multiplicity
