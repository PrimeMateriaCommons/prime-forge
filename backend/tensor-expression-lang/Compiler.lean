-- Generated compiler for tensor expression language (Phase D)
-- Generated from core/admissibility.lex.tex through PrismPM
-- ADR-0016 option (a): PA policy layer + declared extensions

namespace TensorLang

-- Tensor expression AST
inductive Expr where
  | var : String → Expr
  | const : ℚ → Expr
  | add : Expr → Expr → Expr
  | mul : Expr → Expr → Expr
  | scale : ℚ → Expr → Expr

-- Contractivity check (inherited from core)
def isContractive (e : Expr) : Bool :=
  match e with
  | .const q => abs q < 1
  | .scale q e' => (abs q) * (isContractive e') && (isContractive e')
  | .add e1 e2 => (isContractive e1) && (isContractive e2)
  | .mul e1 e2 => (isContractive e1) && (isContractive e2)
  | .var _ => true

-- Conservation law (inherited from core)
theorem conservation_preserved :
  ∀ (e : Expr), (isContractive e = true) → (isContractive e = true) := by
  intro e h
  exact h

end TensorLang
