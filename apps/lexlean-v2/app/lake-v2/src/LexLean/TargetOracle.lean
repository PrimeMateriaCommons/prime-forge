module
public import Init
public import LexLean.TargetSyntax
set_option autoImplicit false
set_option maxRecDepth 100000
set_option maxHeartbeats 1000000000
set_option linter.constructorNameAsVariable false
namespace LexLean.TargetOracle

@[expose] public def encodeNats : (items : List (Nat)) -> List (LexLean.TargetSyntax.Value)
  | List.nil => ([] : List (LexLean.TargetSyntax.Value))
  | List.cons item rest => (LexLean.TargetSyntax.Value.nat (item) :: encodeNats (rest))

@[expose] public def encodeInts : (items : List (Int)) -> List (LexLean.TargetSyntax.Value)
  | List.nil => ([] : List (LexLean.TargetSyntax.Value))
  | List.cons item rest => (LexLean.TargetSyntax.Value.int (item) :: encodeInts (rest))

@[expose] public def encodeI8s : (items : List (Int8)) -> List (LexLean.TargetSyntax.Value)
  | List.nil => ([] : List (LexLean.TargetSyntax.Value))
  | List.cons item rest => (LexLean.TargetSyntax.Value.i8 (item) :: encodeI8s (rest))

@[expose] public def encodeBools : (items : List (Bool)) -> List (LexLean.TargetSyntax.Value)
  | List.nil => ([] : List (LexLean.TargetSyntax.Value))
  | List.cons item rest => (LexLean.TargetSyntax.Value.bool (item) :: encodeBools (rest))

@[expose] public def encodeStrings : (items : List (String)) -> List (LexLean.TargetSyntax.Value)
  | List.nil => ([] : List (LexLean.TargetSyntax.Value))
  | List.cons item rest => (LexLean.TargetSyntax.Value.string (item) :: encodeStrings (rest))

@[expose] public def encodeNatStrings : (items : List ((Prod (Nat) (String)))) -> List (LexLean.TargetSyntax.Value)
  | List.nil => ([] : List (LexLean.TargetSyntax.Value))
  | List.cons item rest => (LexLean.TargetSyntax.Value.pair (LexLean.TargetSyntax.Value.nat ((item).1)) (LexLean.TargetSyntax.Value.string ((item).2)) :: encodeNatStrings (rest))

@[expose] public def encodeAdjacency : (items : List ((Prod (Nat) (List (Nat))))) -> List (LexLean.TargetSyntax.Value)
  | List.nil => ([] : List (LexLean.TargetSyntax.Value))
  | List.cons item rest => (LexLean.TargetSyntax.Value.pair (LexLean.TargetSyntax.Value.nat ((item).1)) (LexLean.TargetSyntax.Value.list (encodeNats ((item).2))) :: encodeAdjacency (rest))

end LexLean.TargetOracle
