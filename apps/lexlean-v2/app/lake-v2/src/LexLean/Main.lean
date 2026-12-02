module
public import Init
public import LexLean.BudgetOracle
public import LexLean.Certification
public import LexLean.Gnaf
public import LexLean.GnafCertificates
public import LexLean.GnafFixtures
public import LexLean.GradeOracle
public import LexLean.PlannerOracle
public import LexLean.ReasoningFixtures
public import LexLean.ReasoningOracle
public import LexLean.RustSemantics
public import LexLean.RustSyntax
public import LexLean.ScreeningOracle
public import LexLean.TargetFixtures
public import LexLean.TargetOracle
public import LexLean.TargetSemantics
public import LexLean.TargetSyntax
set_option autoImplicit false
set_option maxRecDepth 100000
set_option maxHeartbeats 1000000000
set_option linter.constructorNameAsVariable false
namespace LexLean.Main

@[expose] public def emptyProgram : LexLean.TargetSyntax.Program := ({ adts := ([] : List (LexLean.TargetSyntax.Adt)), functions := ([] : List (LexLean.TargetSyntax.Function)) } : LexLean.TargetSyntax.Program)

end LexLean.Main
