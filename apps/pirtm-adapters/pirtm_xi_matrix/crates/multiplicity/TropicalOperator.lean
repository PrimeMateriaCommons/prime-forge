/-!
# Multiplicity.TropicalOperator

Tropical Max-Plus Operators, Projective Hilbert Contraction,
Fixed-Lattice Invariance, and Polyhedral Shard Predicates (ADR-0195, ADR-0196, ADR-0197).

Formalizes:
1. Two-sided maximum inequality on $\mathbb{Z}$:
   $|\max(a, b) - \max(c, d)| \le \max(|a - c|, |b - d|)$.
2. Tropical $2 \times 2$ matrix-vector operator $T_A(x)_i = \max_j (A_{ij} + x_j)$.
3. Monotonicity and additive homogeneity:
   $x \le y \implies T_A(x) \le T_A(y)$ and $T_A(x + c\mathbf{1}) = T_A(x) + c\mathbf{1}$.
4. Sup-norm non-expansiveness:
   $\|T_A(x) - T_A(y)\|_\infty \le \|x - y\|_\infty$.
5. Row-difference diameter bounds and Hilbert projective seminorm bounds:
   $\min_k (A_{1k} - A_{2k}) \le (T_A(x))_1 - (T_A(x))_2 \le \max_k (A_{1k} - A_{2k})$.
   When row-difference diameter $R(A) = 0$, projective collapse is instantaneous.
6. Fixed-lattice preservation:
   Max-plus operations require only addition and maximization; the integer lattice $\mathbb{Z}^n$
   is strictly invariant without denominator growth.
7. Polyhedral shard boundary tie-gap robustness:
   For term gap $\operatorname{gap}(t_1, t_2) > 2\varepsilon$, perturbations bounded by $\varepsilon$
   cannot alter the active shard decision.

Zero-mathlib, zero-`sorry` implementation.
-/

namespace Multiplicity
namespace TropicalOperator

/-! ## 1. Basic Integer Functions & Two-Sided Maximum Inequality -/

/-- Maximum of two integers. -/
def max2 (a b : Int) : Int :=
  if a ≤ b then b else a

/-- Minimum of two integers. -/
def min2 (a b : Int) : Int :=
  if a ≤ b then a else b

/-- Absolute value of an integer. -/
def absVal (a : Int) : Int :=
  if a ≥ 0 then a else -a

/-- Absolute difference of two integers. -/
def absDiff (a b : Int) : Int :=
  absVal (a - b)

/-- Basic property: absolute value is non-negative. -/
theorem absVal_nonneg (a : Int) : absVal a ≥ 0 := by
  dsimp [absVal]
  split <;> omega

/-- Basic property: absolute difference is symmetric. -/
theorem absDiff_comm (a b : Int) : absDiff a b = absDiff b a := by
  dsimp [absDiff, absVal]
  split <;> split <;> omega

/-- Maximum bound helper lemma. -/
theorem max2_le {a b s : Int} (ha : a ≤ s) (hb : b ≤ s) : max2 a b ≤ s := by
  dsimp [max2]
  split <;> omega

/-- Single-variable maximum Lipschitz continuity:
    $|\max(a, b) - a| \le |b - a|$. -/
theorem max_sub_self_le (a b : Int) :
    absVal (max2 a b - a) ≤ absDiff b a := by
  dsimp [max2, absDiff, absVal]
  split <;> split <;> omega

/-- Two-sided maximum inequality:
    $|\max(a, b) - \max(c, d)| \le \max(|a - c|, |b - d|)$. -/
theorem max_sub_max_le_max_sub (a b c d : Int) :
    absVal (max2 a b - max2 c d) ≤ max2 (absDiff a c) (absDiff b d) := by
  dsimp [max2, absDiff, absVal]
  repeat' split
  all_goals omega

/-- Right monotonicity of max2. -/
theorem max2_mono_right (a : Int) {b c : Int} (h : b ≤ c) : max2 a b ≤ max2 a c := by
  dsimp [max2]
  split <;> split <;> omega

/-- 3-ary maximum inequality. -/
theorem max3_sub_max3_le (a b c d e f : Int) :
    absVal (max2 a (max2 b c) - max2 d (max2 e f)) ≤
      max2 (absDiff a d) (max2 (absDiff b e) (absDiff c f)) := by
  have h1 := max_sub_max_le_max_sub a (max2 b c) d (max2 e f)
  have h2 := max_sub_max_le_max_sub b c e f
  have h3 : max2 (absDiff a d) (absDiff (max2 b c) (max2 e f)) ≤
            max2 (absDiff a d) (max2 (absDiff b e) (absDiff c f)) :=
    max2_mono_right (absDiff a d) h2
  exact Int.le_trans h1 h3

/-- General $n$-ary vector maximum over finite integer lists. -/
def vecMax (defaultVal : Int) : List Int → Int
  | [] => defaultVal
  | x :: xs => max2 x (vecMax defaultVal xs)

/-- Sup-norm distance between two finite integer lists of equal length. -/
def vecSupDist : List Int → List Int → Int
  | [], [] => 0
  | x :: xs, y :: ys => max2 (absDiff x y) (vecSupDist xs ys)
  | _, _ => 0

/-- Inductive $n$-ary maximum Lipschitz continuity (Corollary A.3):
    $|\max_i x_i - \max_i y_i| \le \max_i |x_i - y_i|$ for arbitrary length lists. -/
theorem vec_max_sub_le (d : Int) (xs ys : List Int) (hlen : xs.length = ys.length) :
    absVal (vecMax d xs - vecMax d ys) ≤ vecSupDist xs ys := by
  induction xs generalizing ys with
  | nil =>
    cases ys with
    | nil =>
      dsimp [vecMax, vecSupDist, absVal]
      omega
    | cons y ys => contradiction
  | cons x xs ih =>
    cases ys with
    | nil => contradiction
    | cons y ys =>
      dsimp [vecMax, vecSupDist]
      have hlen' : xs.length = ys.length := by
        simp at hlen; exact hlen
      have h1 := max_sub_max_le_max_sub x (vecMax d xs) y (vecMax d ys)
      have h2 := ih ys hlen'
      have h3 : max2 (absDiff x y) (absDiff (vecMax d xs) (vecMax d ys)) ≤
                max2 (absDiff x y) (vecSupDist xs ys) :=
        max2_mono_right (absDiff x y) h2
      exact Int.le_trans h1 h3

/-- Element-wise tropical affine row form: $a_j + x_j$. -/
def vecTropRow (a x : List Int) : List Int :=
  List.zipWith (· + ·) a x

/-- Absolute difference translation invariance under scalar shift. -/
theorem absDiff_add_cancel (a x y : Int) :
    absDiff (a + x) (a + y) = absDiff x y := by
  dsimp [absDiff, absVal]
  split <;> split <;> omega

/-- Translation invariance of list sup-distance under affine row shift. -/
theorem vecSupDist_add_row (a x y : List Int) (ha : a.length = x.length) (hxy : x.length = y.length) :
    vecSupDist (vecTropRow a x) (vecTropRow a y) = vecSupDist x y := by
  induction a generalizing x y with
  | nil =>
    cases x with
    | nil =>
      cases y with
      | nil => rfl
      | cons _ _ => contradiction
    | cons _ _ => contradiction
  | cons a_hd a_tl ih =>
    cases x with
    | nil => contradiction
    | cons x_hd x_tl =>
      cases y with
      | nil => contradiction
      | cons y_hd y_tl =>
        have ha' : a_tl.length = x_tl.length := by simpa using ha
        have hxy' : x_tl.length = y_tl.length := by simpa using hxy
        have h_hd : absDiff (a_hd + x_hd) (a_hd + y_hd) = absDiff x_hd y_hd :=
          absDiff_add_cancel a_hd x_hd y_hd
        have h_tl := ih x_tl y_tl ha' hxy'
        dsimp [vecTropRow, vecSupDist] at *
        rw [h_hd, h_tl]

/-- General $n$-ary row non-expansiveness for arbitrary finite dimension $n$:
    $|\max_{1 \le j \le n} (a_j + x_j) - \max_{1 \le j \le n} (a_j + y_j)| \le \|\mathbf{x} - \mathbf{y}\|_\infty$.
    Every row of a tropical matrix-vector operator is 1-Lipschitz in sup-norm unconditionally! -/
theorem general_n_ary_row_nonexpansive (d : Int) (a x y : List Int)
    (ha : a.length = x.length) (hxy : x.length = y.length) :
    absVal (vecMax d (vecTropRow a x) - vecMax d (vecTropRow a y)) ≤ vecSupDist x y := by
  have hlen : (vecTropRow a x).length = (vecTropRow a y).length := by
    dsimp [vecTropRow]
    simp [ha, hxy]
  have h1 := vec_max_sub_le d (vecTropRow a x) (vecTropRow a y) hlen
  have h2 := vecSupDist_add_row a x y ha hxy
  rw [h2] at h1
  exact h1

/-! ## 2. Tropical Matrix-Vector Operator on 2-Vectors -/

/-- $2 \times 2$ tropical matrix. -/
@[ext]
structure TropMatrix2 where
  a11 : Int
  a12 : Int
  a21 : Int
  a22 : Int
deriving Repr, DecidableEq

/-- 2-dimensional integer state vector. -/
@[ext]
structure Vec2 where
  x1 : Int
  x2 : Int
deriving Repr, DecidableEq

/-- Tropical matrix-vector multiplication:
    $(T_A x)_1 = \max(a_{11} + x_1, a_{12} + x_2)$
    $(T_A x)_2 = \max(a_{21} + x_1, a_{22} + x_2)$. -/
def applyTrop (A : TropMatrix2) (x : Vec2) : Vec2 :=
  { x1 := max2 (A.a11 + x.x1) (A.a12 + x.x2),
    x2 := max2 (A.a21 + x.x1) (A.a22 + x.x2) }

/-- Order on Vec2. -/
def vecLe (x y : Vec2) : Prop :=
  x.x1 ≤ y.x1 ∧ x.x2 ≤ y.x2

/-- Tropical operator is monotone: $x \le y \implies T_A(x) \le T_A(y)$. -/
theorem trop_op_monotone (A : TropMatrix2) (x y : Vec2) (h : vecLe x y) :
    vecLe (applyTrop A x) (applyTrop A y) := by
  dsimp [vecLe, applyTrop, max2]
  rcases h with ⟨h1, h2⟩
  constructor
  · split <;> split <;> omega
  · split <;> split <;> omega

/-- Additive scalar shift $x + c\mathbf{1}$. -/
def vecShift (x : Vec2) (c : Int) : Vec2 :=
  { x1 := x.x1 + c, x2 := x.x2 + c }

/-- Tropical operator is additively homogeneous:
    $T_A(x + c\mathbf{1}) = T_A(x) + c\mathbf{1}$. -/
theorem trop_op_add_homogeneous (A : TropMatrix2) (x : Vec2) (c : Int) :
    applyTrop A (vecShift x c) = vecShift (applyTrop A x) c := by
  dsimp [applyTrop, vecShift, max2]
  have h1 : (if A.a11 + (x.x1 + c) ≤ A.a12 + (x.x2 + c) then A.a12 + (x.x2 + c) else A.a11 + (x.x1 + c)) =
            (if A.a11 + x.x1 ≤ A.a12 + x.x2 then A.a12 + x.x2 else A.a11 + x.x1) + c := by
    split <;> split <;> omega
  have h2 : (if A.a21 + (x.x1 + c) ≤ A.a22 + (x.x2 + c) then A.a22 + (x.x2 + c) else A.a21 + (x.x1 + c)) =
            (if A.a21 + x.x1 ≤ A.a22 + x.x2 then A.a22 + x.x2 else A.a21 + x.x1) + c := by
    split <;> split <;> omega
  ext
  · exact h1
  · exact h2

/-! ## 3. Sup-Norm Non-Expansiveness -/

/-- Sup-norm distance between two 2-vectors:
    $\|x - y\|_\infty = \max(|x_1 - y_1|, |x_2 - y_2|)$. -/
def supDist2 (x y : Vec2) : Int :=
  max2 (absDiff x.x1 y.x1) (absDiff x.x2 y.x2)

/-- First component is contractive under sup distance. -/
theorem trop_op_comp1_nonexpansive (A : TropMatrix2) (x y : Vec2) :
    absDiff (applyTrop A x).x1 (applyTrop A y).x1 ≤ supDist2 x y := by
  dsimp [applyTrop, supDist2]
  have h := max_sub_max_le_max_sub (A.a11 + x.x1) (A.a12 + x.x2) (A.a11 + y.x1) (A.a12 + y.x2)
  have hd1 : absDiff (A.a11 + x.x1) (A.a11 + y.x1) = absDiff x.x1 y.x1 := by
    dsimp [absDiff, absVal]; split <;> split <;> omega
  have hd2 : absDiff (A.a12 + x.x2) (A.a12 + y.x2) = absDiff x.x2 y.x2 := by
    dsimp [absDiff, absVal]; split <;> split <;> omega
  rw [hd1, hd2] at h
  exact h

/-- Second component is contractive under sup distance. -/
theorem trop_op_comp2_nonexpansive (A : TropMatrix2) (x y : Vec2) :
    absDiff (applyTrop A x).x2 (applyTrop A y).x2 ≤ supDist2 x y := by
  dsimp [applyTrop, supDist2]
  have h := max_sub_max_le_max_sub (A.a21 + x.x1) (A.a22 + x.x2) (A.a21 + y.x1) (A.a22 + y.x2)
  have hd1 : absDiff (A.a21 + x.x1) (A.a21 + y.x1) = absDiff x.x1 y.x1 := by
    dsimp [absDiff, absVal]; split <;> split <;> omega
  have hd2 : absDiff (A.a22 + x.x2) (A.a22 + y.x2) = absDiff x.x2 y.x2 := by
    dsimp [absDiff, absVal]; split <;> split <;> omega
  rw [hd1, hd2] at h
  exact h

/-- Global sup-norm non-expansiveness:
    $\|T_A(x) - T_A(y)\|_\infty \le \|x - y\|_\infty$. -/
theorem trop_op_sup_norm_nonexpansive (A : TropMatrix2) (x y : Vec2) :
    supDist2 (applyTrop A x) (applyTrop A y) ≤ supDist2 x y := by
  dsimp [supDist2]
  apply max2_le
  · exact trop_op_comp1_nonexpansive A x y
  · exact trop_op_comp2_nonexpansive A x y

/-! ## 4. Row-Difference Diameter Bounds & Projective Contraction -/

/-- Component-wise difference of row entries:
    $d_1 = A_{11} - A_{21}$ and $d_2 = A_{12} - A_{22}$. -/
def rowDiff1 (A : TropMatrix2) : Int := A.a11 - A.a21
def rowDiff2 (A : TropMatrix2) : Int := A.a12 - A.a22

/-- Row difference lower bound:
    $(T_A x)_1 - (T_A x)_2 \ge \min(A_{11} - A_{21}, A_{12} - A_{22})$. -/
theorem trop_row_diff_ge_min (A : TropMatrix2) (x : Vec2) :
    (applyTrop A x).x1 - (applyTrop A x).x2 ≥ min2 (rowDiff1 A) (rowDiff2 A) := by
  dsimp [applyTrop, rowDiff1, rowDiff2, max2, min2]
  split <;> split <;> split <;> omega

/-- Row difference upper bound:
    $(T_A x)_1 - (T_A x)_2 \le \max(A_{11} - A_{21}, A_{12} - A_{22})$. -/
theorem trop_row_diff_le_max (A : TropMatrix2) (x : Vec2) :
    (applyTrop A x).x1 - (applyTrop A x).x2 ≤ max2 (rowDiff1 A) (rowDiff2 A) := by
  dsimp [applyTrop, rowDiff1, rowDiff2, max2]
  split <;> split <;> split <;> omega

/-- Row-difference diameter $R(A) = |(A_{11} - A_{21}) - (A_{12} - A_{22})|$. -/
def rowDifferenceDiameter (A : TropMatrix2) : Int :=
  absDiff (rowDiff1 A) (rowDiff2 A)

/-- Oscillation of coordinate difference across any two state vectors $x$ and $y$
    is bounded by the row-difference diameter $R(A)$:
    $|((T_A x)_1 - (T_A x)_2) - ((T_A y)_1 - (T_A y)_2)| \le R(A)$. -/
theorem row_difference_diameter_bounds_oscillation (A : TropMatrix2) (x y : Vec2) :
    absVal (((applyTrop A x).x1 - (applyTrop A x).x2) - ((applyTrop A y).x1 - (applyTrop A y).x2)) ≤
      rowDifferenceDiameter A := by
  have hx_min := trop_row_diff_ge_min A x
  have hx_max := trop_row_diff_le_max A x
  have hy_min := trop_row_diff_ge_min A y
  have hy_max := trop_row_diff_le_max A y
  dsimp [rowDifferenceDiameter, rowDiff1, rowDiff2, absDiff, absVal, min2, max2] at *
  repeat' split
  all_goals omega

/-- Projective distance between two 2-vectors in $\mathbb{R}^2 / \mathbb{R}\mathbf{1}$:
    $d_H(u, v) = |(u_1 - u_2) - (v_1 - v_2)|$. -/
def projectiveDist2 (u v : Vec2) : Int :=
  absVal ((u.x1 - u.x2) - (v.x1 - v.x2))

/-- Projective diameter of the image: for any two state vectors $x, y$,
    the projective distance between their tropical images is bounded by $R(A)$:
    $d_H(T_A x, T_A y) \le R(A)$. -/
theorem projective_image_diameter_bound (A : TropMatrix2) (x y : Vec2) :
    projectiveDist2 (applyTrop A x) (applyTrop A y) ≤ rowDifferenceDiameter A :=
  row_difference_diameter_bounds_oscillation A x y

/-- Instantaneous projective collapse:
    When $R(A) = 0$, the coordinate difference is strictly constant for all $x$:
    $(T_A x)_1 - (T_A x)_2 = A_{11} - A_{21}$. -/
theorem row_diameter_zero_constant_diff (A : TropMatrix2) (hR : rowDifferenceDiameter A = 0) (x : Vec2) :
    (applyTrop A x).x1 - (applyTrop A x).x2 = rowDiff1 A := by
  have hx_min := trop_row_diff_ge_min A x
  have hx_max := trop_row_diff_le_max A x
  dsimp [rowDifferenceDiameter, absDiff, absVal] at hR
  have heq : rowDiff1 A = rowDiff2 A := by
    split at hR <;> omega
  dsimp [min2, max2] at hx_min hx_max
  rw [← heq] at hx_min hx_max
  simp at hx_min hx_max
  omega

/-! ## 5. Fixed-Lattice Preservation -/

/-- In max-plus matrix algebra, all operations are additions and maximums.
    Therefore, integer coordinates remain integers without rational division (D=1 lattice invariance). -/
theorem fixed_lattice_preservation_step (A : TropMatrix2) (x : Vec2) :
    ∃ (x'_1 x'_2 : Int), (applyTrop A x).x1 = x'_1 ∧ (applyTrop A x).x2 = x'_2 := by
  exact ⟨(applyTrop A x).x1, (applyTrop A x).x2, rfl, rfl⟩

/-! ## 6. Polyhedral Shard Boundary Tie-Gap Robustness -/

/-- Tie gap between two candidate terms $t_1$ and $t_2$:
    $\operatorname{gap}(t_1, t_2) = |t_1 - t_2|$. -/
def tieGap2 (t1 t2 : Int) : Int :=
  absDiff t1 t2

/-- If $t_1 > t_2$ and the tie gap $\operatorname{gap}(t_1, t_2) > 2\varepsilon$,
    then for any perturbations $e_1, e_2$ bounded by $\varepsilon$,
    $t_1 + e_1 > t_2 + e_2$. -/
theorem tie_gap_strict_separation (t1 t2 e1 e2 eps : Int)
    (hgap : tieGap2 t1 t2 > 2 * eps)
    (he1_pos : absVal e1 ≤ eps)
    (he2_pos : absVal e2 ≤ eps)
    (horder : t1 > t2) :
    t1 + e1 > t2 + e2 := by
  dsimp [tieGap2, absDiff, absVal] at *
  split at hgap <;> split at he1_pos <;> split at he2_pos <;> omega

/-- Active shard decision: 1 if term 1 is strictly greater, 2 otherwise. -/
def activeShard (t1 t2 : Int) : Nat :=
  if t1 > t2 then 1 else 2

/-- Tie-gap robustness radius theorem:
    Under perturbations $\le \varepsilon$, when $\operatorname{gap} > 2\varepsilon$,
    the active shard decision is strictly preserved. -/
theorem active_shard_robustness (t1 t2 e1 e2 eps : Int)
    (hgap : tieGap2 t1 t2 > 2 * eps)
    (he1 : absVal e1 ≤ eps)
    (he2 : absVal e2 ≤ eps)
    (horder : t1 > t2) :
    activeShard (t1 + e1) (t2 + e2) = activeShard t1 t2 := by
  have hsep := tie_gap_strict_separation t1 t2 e1 e2 eps hgap he1 he2 horder
  dsimp [activeShard]
  repeat' split
  all_goals (first | rfl | omega)

end TropicalOperator
end Multiplicity
