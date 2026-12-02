module
public import Init
public import LexLean.TargetSyntax
set_option autoImplicit false
set_option maxRecDepth 100000
set_option maxHeartbeats 1000000000
set_option linter.constructorNameAsVariable false
namespace LexLean.RuntimeSyntax

public inductive RtType where
  | unit
  | bool
  | nat
  | fixed (_ : LexLean.TargetSyntax.IntKind)
  | ordering
  | selfType
  | param (_ : Nat)
  | ref (_ : RtType)
  | pair (_ : RtType) (_ : RtType)
  | named (_ : String) (_ : List (RtType))
  | wide (_ : Bool)
  | size
  | char
  | str
  | slice (_ : RtType)
  | refMut (_ : RtType)

public inductive RtLit where
  | unit
  | bool (_ : Bool)
  | nat (_ : Nat)
  | char (_ : String)
  | str (_ : String)

public inductive RtOp where
  | add
  | sub
  | mul
  | div
  | rem
  | andAnd
  | orOr
  | ne
  | lt
  | le
  | gt
  | ge

public inductive RtPat where
  | wild
  | bind (_ : String)
  | path (_ : List (String))
  | bindMut (_ : String)
  | tuple (_ : List (RtPat))
  | tupleStruct (_ : List (String)) (_ : List (RtPat))
  | structPat (_ : List (String)) (_ : List (String)) (_ : List (RtPat))
  | lit (_ : RtLit)

mutual
public inductive RtExpr where
  | var (_ : String)
  | lit (_ : RtLit)
  | path (_ : List (String))
  | call (_ : List (String)) (_ : List (RtExpr))
  | method (_ : RtExpr) (_ : String) (_ : List (RtExpr))
  | field (_ : RtExpr) (_ : Nat)
  | borrow (_ : RtExpr)
  | equals (_ : RtExpr) (_ : RtExpr)
  | matchOn (_ : RtExpr) (_ : List (RtArm))
  | letE (_ : RtPat) (_ : Option (RtType)) (_ : RtExpr)
  | assign (_ : RtExpr) (_ : RtExpr)
  | ifElse (_ : RtExpr) (_ : RtBlock) (_ : RtBlock)
  | whileLoop (_ : RtExpr) (_ : RtBlock)
  | whileLet (_ : RtPat) (_ : RtExpr) (_ : RtBlock)
  | loopE (_ : RtBlock)
  | forIn (_ : RtPat) (_ : RtExpr) (_ : RtBlock)
  | breakE
  | returnE (_ : Option (RtExpr))
  | tuple (_ : List (RtExpr))
  | structLit (_ : List (String)) (_ : List (String)) (_ : List (RtExpr))
  | binary (_ : RtOp) (_ : RtExpr) (_ : RtExpr)
  | notE (_ : RtExpr)
  | cast (_ : RtExpr) (_ : RtType)
  | index (_ : RtExpr) (_ : RtExpr)
  | rangeSlice (_ : RtExpr) (_ : Option (RtExpr)) (_ : Option (RtExpr))
  | deref (_ : RtExpr)
  | borrowMut (_ : RtExpr)
  | methodOf (_ : RtExpr) (_ : String) (_ : List (RtType)) (_ : List (RtExpr))
  | blockE (_ : RtBlock)
  | fieldNamed (_ : RtExpr) (_ : String)

public inductive RtArm where
  | mk (_ : RtPat) (_ : RtExpr)
  | guarded (_ : RtPat) (_ : RtExpr) (_ : RtExpr)

public inductive RtBlock where
  | mk (_ : List (RtExpr)) (_ : RtExpr)
end

public structure RtGeneric where
  name : String
  bounds : List (String)

public structure RtParam where
  name : String
  mutable : Bool
  type : RtType

public structure RtSig where
  name : String
  receiver : Bool
  exclusive : Bool
  parameters : List (RtParam)
  result : RtType

public structure RtFn where
  signature : RtSig
  generics : List (RtGeneric)
  «public» : Bool
  body : RtBlock

public inductive RtVariant where
  | unitV (_ : String)
  | tupleV (_ : String) (_ : List (RtType))
  | structV (_ : String) (_ : List (String)) (_ : List (RtType))

public inductive RtItem where
  | useItem (_ : List (String)) (_ : Option (String))
  | unitStruct (_ : String) (_ : List (String))
  | alias (_ : String) (_ : List (String)) (_ : RtType)
  | staticItem (_ : String) (_ : RtType) (_ : RtExpr)
  | traitItem (_ : String) (_ : List (RtSig))
  | implItem (_ : List (RtGeneric)) (_ : Option (String)) (_ : RtType) (_ : List (RtFn))
  | fnItem (_ : RtFn)
  | tupleStruct (_ : String) (_ : List (String)) (_ : List (String)) (_ : List (RtType))
  | recordStruct (_ : String) (_ : List (String)) (_ : List (String)) (_ : List (String)) (_ : List (RtType))
  | enumItem (_ : String) (_ : List (String)) (_ : List (String)) (_ : List (RtVariant))

public inductive RtProfile where
  | core
  | std

public structure RtCrate where
  profile : RtProfile
  items : List (RtItem)

end LexLean.RuntimeSyntax
