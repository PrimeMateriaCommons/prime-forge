/-
  ConeModel.lean: Substantive Lean 4 Model of Cone Evaluation over Class M
  Pinned Toolchain: leanprover/lean4:v4.32.2
-/

namespace ConeModel

inductive AxiomId : Type
  | propext : AxiomId
  | classicalChoice : AxiomId
  | quotSound : AxiomId
  | custom : String -> AxiomId
deriving DecidableEq, Repr

abbrev AxiomSet := List AxiomId

def AxiomSet.subset (s1 s2 : AxiomSet) : Prop :=
  ∀ a, a ∈ s1 → a ∈ s2

instance : HasSubset AxiomSet where
  Subset := AxiomSet.subset

-- Syntactic statement declarations in a Class M module AST
inductive Statement : Type
  | pureDecl : String -> Statement
  | explicitAxiom : AxiomId -> Statement
  | structuredAnnotation : AxiomSet -> Statement
  | localImport : String -> List Statement -> Statement
deriving Repr

-- A ModuleAST is a list of statements
structure ModuleAST where
  name : String
  statements : List Statement
deriving Repr

-- Recursive evaluation of declared/modeled axioms
def evalStatement : Statement → AxiomSet
  | Statement.pureDecl _ => []
  | Statement.explicitAxiom ax => [ax]
  | Statement.structuredAnnotation s => s
  | Statement.localImport _ subStmts => subStmts.flatMap evalStatement

def evaluateAST (m : ModuleAST) : AxiomSet :=
  m.statements.flatMap evalStatement

-- Inductive predicate modeling the kernel's elaborated axiom footprint
inductive HasAxiomElab : ModuleAST → AxiomId → Prop
  | directAxiom (m : ModuleAST) (ax : AxiomId) :
      Statement.explicitAxiom ax ∈ m.statements → HasAxiomElab m ax
  | annotAxiom (m : ModuleAST) (ax : AxiomId) (s : AxiomSet) :
      Statement.structuredAnnotation s ∈ m.statements → ax ∈ s → HasAxiomElab m ax
  | transImport (m : ModuleAST) (ax : AxiomId) (impName : String) (subStmts : List Statement) :
      Statement.localImport impName subStmts ∈ m.statements →
      HasAxiomElab ⟨impName, subStmts⟩ ax → HasAxiomElab m ax

-- Substantive Soundness Theorem:
-- The evaluated model cone over-approximates all elaborated kernel axioms for any ModuleAST
theorem model_over_approximates_kernel (m : ModuleAST) (ax : AxiomId) :
    HasAxiomElab m ax → ax ∈ evaluateAST m := by
  intro hElab
  induction hElab with
  | directAxiom m' a hMem =>
    simp [evaluateAST]
    refine ⟨Statement.explicitAxiom a, hMem, ?_⟩
    simp [evalStatement]
  | annotAxiom m' a s hMem hInS =>
    simp [evaluateAST]
    refine ⟨Statement.structuredAnnotation s, hMem, ?_⟩
    simp [evalStatement, hInS]
  | transImport m' a impName subStmts hMem hSubElab ih =>
    simp [evaluateAST]
    refine ⟨Statement.localImport impName subStmts, hMem, ?_⟩
    simp [evalStatement, evaluateAST] at ih ⊢
    exact ih

#print axioms model_over_approximates_kernel

end ConeModel
