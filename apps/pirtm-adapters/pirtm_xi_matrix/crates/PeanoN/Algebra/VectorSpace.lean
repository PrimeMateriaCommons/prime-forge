import Foundations.PeanoN.Algebra.Field
import Foundations.PeanoN.Algebra.Module

set_option warn.classDefReducibility false

/-!
# Abstract Algebra: Vector Spaces

Pure Lean 4 core definitions of vector spaces over a field:
- `VectorSpace (K : Type) (V : Type) [Field K] [AddAbelianGroup V] extends Module K V`
- Canonical self-vector space construction: any field `K` is a vector space over itself

Satisfies **Phase P6** of `ADR-PEANO-001`.
Zero Mathlib, zero `sorry`, zero undeclared axioms.
-/

namespace Foundations.PeanoN

namespace Algebra

/-- Vector space: an abelian additive group `V` that forms a module over a field `K`. -/
class VectorSpace (K : Type) (V : Type) [Field K] [AddAbelianGroup V] extends Module K V

namespace VectorSpace

/-- Canonical vector space of a field over itself. -/
def ofFieldSelf (K : Type) [f : Field K] [ag : AddAbelianGroup K]
    (h_add : ∀ a b, f.add a b = ag.add a b)
    (h_zero : f.zero = ag.zero) : VectorSpace K K where
  toModule := Module.ofRingSelf K h_add h_zero

end VectorSpace

end Algebra

end Foundations.PeanoN
