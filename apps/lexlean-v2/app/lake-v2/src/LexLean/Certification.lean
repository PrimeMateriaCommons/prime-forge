module
public import Init
public import LexLeanRuntime.Portable
public import LexLean.Gnaf
public import LexLean.TargetSemantics
public import LexLean.TargetSyntax
set_option autoImplicit false
set_option maxRecDepth 100000
set_option maxHeartbeats 1000000000
set_option linter.constructorNameAsVariable false
namespace LexLean.Certification

public inductive Schema where
  | collapse
  | specializeSmall
  | specializeLarge

public inductive Premise where
  | excluded (_ : Nat)
  | paysAtLeast (_ : List (Nat))
  | measured
  | reduced (_ : Schema)

public structure Bridge where
  slope : Nat
  offset : Nat

public inductive Route where
  | lowerBound (_ : Nat) (_ : List (Nat))
  | frontierCover (_ : List (Nat))
  | reduction
  | representation (_ : Nat) (_ : Option (Bridge))
  | normality (_ : Nat)

public structure Certificate where
  verifier : String
  «universe» : String
  objective : LexLean.Gnaf.Objective
  claim : LexLean.Gnaf.ClaimClass
  scope : LexLean.Gnaf.Scope
  route : Route
  premises : List (Premise)

public inductive Fact where
  | inadmissible
  | admitted (_ : Nat) (_ : Nat)
  | atLeast (_ : Nat) (_ : Nat)
  | reduces (_ : Nat)
  | unresolved
  | unproven

public inductive Refusal where
  | verifierMismatch
  | requestRejected (_ : LexLean.Gnaf.Rejection)
  | universeMismatch
  | objectiveMismatch
  | claimMismatch
  | scopeMismatch
  | routeIncompatible
  | missingPremise (_ : Nat)
  | extraPremise (_ : Nat)

public inductive Obligation where
  | unresolvedMember (_ : Nat)
  | memberUnproven (_ : Nat)
  | memberBelowBound (_ : Nat)
  | attainerOmitted (_ : Nat)
  | attainerUnmeasured (_ : Nat)
  | attainerInadmissible (_ : Nat)
  | attainerAboveBound (_ : Nat)
  | attainersMalformed
  | boundUnattained
  | frontierMemberUnmeasured (_ : Nat)
  | frontierMemberDominated (_ : Nat)
  | frontierMemberOmitted (_ : Nat)
  | reductionIncomplete (_ : Nat)
  | noAdmittedMember
  | bridgeMissing
  | bridgeViolated (_ : Nat)
  | bridgeUnproved (_ : Nat)
  | normalOutOfRange
  | normalNotMinimal (_ : Nat)
  | normalUnmeasured
  | optimalityUnproved
  | systemNotNormal

public inductive Established where
  | notCertified
  | correctOnly (_ : Nat) (_ : Nat) (_ : Nat)
  | locallyNormalized (_ : Nat)
  | representationMinimal (_ : Nat) (_ : Nat)

public inductive Certified where
  | optimum (_ : List (Nat)) (_ : Nat)
  | argmin (_ : List (Nat)) (_ : Nat)
  | frontier (_ : List (Nat))

public inductive Verdict where
  | refused (_ : Refusal)
  | certified (_ : Certified)
  | incomplete (_ : Obligation) (_ : Established)

@[expose] public def positionOf : (selectors : List (LexLean.Gnaf.Selector)) -> (selector : LexLean.Gnaf.Selector) -> (next : Nat) -> Option (Nat)
  | List.nil, _selector, _next => Option.none
  | List.cons head rest, selector, next => (if LexLean.Gnaf.selectorEq (selector) (head) then Option.some (next) else positionOf (rest) (selector) ((next + 1)))

@[expose] public def selectorAt : (items : List (LexLean.Gnaf.Selector)) -> (index : Nat) -> Option (LexLean.Gnaf.Selector)
  | List.nil, _index => Option.none
  | List.cons head rest, index => (match index with | Nat.zero => Option.some (head) | Nat.succ remaining => selectorAt (rest) (remaining))

@[expose] public def valueAt : (items : List (LexLean.TargetSyntax.Value)) -> (index : Nat) -> Option (LexLean.TargetSyntax.Value)
  | List.nil, _index => Option.none
  | List.cons head rest, index => (match index with | Nat.zero => Option.some (head) | Nat.succ remaining => valueAt (rest) (remaining))

@[expose] public def factAt : (items : List (Fact)) -> (index : Nat) -> Option (Fact)
  | List.nil, _index => Option.none
  | List.cons head rest, index => (match index with | Nat.zero => Option.some (head) | Nat.succ remaining => factAt (rest) (remaining))

@[expose] public def natAt : (items : List (Nat)) -> (index : Nat) -> Option (Nat)
  | List.nil, _index => Option.none
  | List.cons head rest, index => (match index with | Nat.zero => Option.some (head) | Nat.succ remaining => natAt (rest) (remaining))

@[expose] public def pickFrom : (values : List (LexLean.TargetSyntax.Value)) -> (index : Nat) -> (positions : List (Nat)) -> List (LexLean.TargetSyntax.Value)
  | List.nil, _index, _positions => ([] : List (LexLean.TargetSyntax.Value))
  | List.cons head rest, index, positions => (match positions with | List.nil => ([] : List (LexLean.TargetSyntax.Value)) | List.cons wanted later => (if (Nat.beq (wanted) (index)) then (head :: pickFrom (rest) ((index + 1)) (later)) else pickFrom (rest) ((index + 1)) (positions)))

@[expose] public def ascending : (positions : List (Nat)) -> (lower : Nat) -> Bool
  | List.nil, _lower => true
  | List.cons head rest, lower => ((Nat.ble (lower) (head)) && ascending (rest) ((head + 1)))

@[expose] public def allBelow : (positions : List (Nat)) -> (bound : Nat) -> Bool
  | List.nil, _bound => true
  | List.cons head rest, bound => ((Nat.blt (head) (bound)) && allBelow (rest) (bound))

@[expose] public def isList (value : LexLean.TargetSyntax.Value) (_limit : Nat) : Bool := (match value with | LexLean.TargetSyntax.Value.unit => false | LexLean.TargetSyntax.Value.bool _ => false | LexLean.TargetSyntax.Value.nat _ => false | LexLean.TargetSyntax.Value.int _ => false | LexLean.TargetSyntax.Value.u8 _ => false | LexLean.TargetSyntax.Value.u16 _ => false | LexLean.TargetSyntax.Value.u32 _ => false | LexLean.TargetSyntax.Value.u64 _ => false | LexLean.TargetSyntax.Value.i8 _ => false | LexLean.TargetSyntax.Value.i16 _ => false | LexLean.TargetSyntax.Value.i32 _ => false | LexLean.TargetSyntax.Value.i64 _ => false | LexLean.TargetSyntax.Value.string _ => false | LexLean.TargetSyntax.Value.bytes _ => false | LexLean.TargetSyntax.Value.ordering _ => false | LexLean.TargetSyntax.Value.none => false | LexLean.TargetSyntax.Value.some _ => false | LexLean.TargetSyntax.Value.ok _ => false | LexLean.TargetSyntax.Value.error _ => false | LexLean.TargetSyntax.Value.list _ => true | LexLean.TargetSyntax.Value.pair _ _ => false | LexLean.TargetSyntax.Value.adt _ _ => false | LexLean.TargetSyntax.Value.closure _ _ => false)

@[expose] public def isShorter (value : LexLean.TargetSyntax.Value) (limit : Nat) : Bool := (match value with | LexLean.TargetSyntax.Value.unit => false | LexLean.TargetSyntax.Value.bool _ => false | LexLean.TargetSyntax.Value.nat _ => false | LexLean.TargetSyntax.Value.int _ => false | LexLean.TargetSyntax.Value.u8 _ => false | LexLean.TargetSyntax.Value.u16 _ => false | LexLean.TargetSyntax.Value.u32 _ => false | LexLean.TargetSyntax.Value.u64 _ => false | LexLean.TargetSyntax.Value.i8 _ => false | LexLean.TargetSyntax.Value.i16 _ => false | LexLean.TargetSyntax.Value.i32 _ => false | LexLean.TargetSyntax.Value.i64 _ => false | LexLean.TargetSyntax.Value.string _ => false | LexLean.TargetSyntax.Value.bytes _ => false | LexLean.TargetSyntax.Value.ordering _ => false | LexLean.TargetSyntax.Value.none => false | LexLean.TargetSyntax.Value.some _ => false | LexLean.TargetSyntax.Value.ok _ => false | LexLean.TargetSyntax.Value.error _ => false | LexLean.TargetSyntax.Value.list items => (Nat.blt ((LexLeanRuntime.length (items) : Nat)) (limit)) | LexLean.TargetSyntax.Value.pair _ _ => false | LexLean.TargetSyntax.Value.adt _ _ => false | LexLean.TargetSyntax.Value.closure _ _ => false)

@[expose] public def isLong (value : LexLean.TargetSyntax.Value) (limit : Nat) : Bool := (match value with | LexLean.TargetSyntax.Value.unit => false | LexLean.TargetSyntax.Value.bool _ => false | LexLean.TargetSyntax.Value.nat _ => false | LexLean.TargetSyntax.Value.int _ => false | LexLean.TargetSyntax.Value.u8 _ => false | LexLean.TargetSyntax.Value.u16 _ => false | LexLean.TargetSyntax.Value.u32 _ => false | LexLean.TargetSyntax.Value.u64 _ => false | LexLean.TargetSyntax.Value.i8 _ => false | LexLean.TargetSyntax.Value.i16 _ => false | LexLean.TargetSyntax.Value.i32 _ => false | LexLean.TargetSyntax.Value.i64 _ => false | LexLean.TargetSyntax.Value.string _ => false | LexLean.TargetSyntax.Value.bytes _ => false | LexLean.TargetSyntax.Value.ordering _ => false | LexLean.TargetSyntax.Value.none => false | LexLean.TargetSyntax.Value.some _ => false | LexLean.TargetSyntax.Value.ok _ => false | LexLean.TargetSyntax.Value.error _ => false | LexLean.TargetSyntax.Value.list items => (Nat.ble (limit) ((LexLeanRuntime.length (items) : Nat))) | LexLean.TargetSyntax.Value.pair _ _ => false | LexLean.TargetSyntax.Value.adt _ _ => false | LexLean.TargetSyntax.Value.closure _ _ => false)

@[expose] public def allLists : (values : List (LexLean.TargetSyntax.Value)) -> (limit : Nat) -> Bool
  | List.nil, _limit => true
  | List.cons head rest, limit => (isList (head) (limit) && allLists (rest) (limit))

@[expose] public def allShorter : (values : List (LexLean.TargetSyntax.Value)) -> (limit : Nat) -> Bool
  | List.nil, _limit => true
  | List.cons head rest, limit => (isShorter (head) (limit) && allShorter (rest) (limit))

@[expose] public def allLong : (values : List (LexLean.TargetSyntax.Value)) -> (limit : Nat) -> Bool
  | List.nil, _limit => true
  | List.cons head rest, limit => (isLong (head) (limit) && allLong (rest) (limit))

mutual
@[expose] public def exprIsolated : (expression : LexLean.TargetSyntax.Expr) -> Bool
  | LexLean.TargetSyntax.Expr.value _ _ => true
  | LexLean.TargetSyntax.Expr.var _ => true
  | LexLean.TargetSyntax.Expr.«let» _ _ bound body => (true && (exprIsolated (bound) && exprIsolated (body)))
  | LexLean.TargetSyntax.Expr.cond condition thenBranch elseBranch => (true && (exprIsolated (condition) && (exprIsolated (thenBranch) && exprIsolated (elseBranch))))
  | LexLean.TargetSyntax.Expr.«match» _ scrutinee arms => (true && (exprIsolated (scrutinee) && armsIsolated (arms)))
  | LexLean.TargetSyntax.Expr.build _ _ operands => (true && exprsIsolated (operands))
  | LexLean.TargetSyntax.Expr.call function operands => ((!(Nat.beq (function) (0))) && exprsIsolated (operands))
  | LexLean.TargetSyntax.Expr.closure _ operands => (true && exprsIsolated (operands))
  | LexLean.TargetSyntax.Expr.apply target operands => (false && (exprIsolated (target) && exprsIsolated (operands)))
  | LexLean.TargetSyntax.Expr.prim _ operands => (true && exprsIsolated (operands))
  | LexLean.TargetSyntax.Expr.first inner => (true && exprIsolated (inner))
  | LexLean.TargetSyntax.Expr.second inner => (true && exprIsolated (inner))
  | LexLean.TargetSyntax.Expr.field inner _ => (true && exprIsolated (inner))
termination_by structural expression => expression

@[expose] public def exprsIsolated : (expressions : List (LexLean.TargetSyntax.Expr)) -> Bool
  | List.nil => true
  | List.cons head rest => (exprIsolated (head) && exprsIsolated (rest))
termination_by structural expressions => expressions

@[expose] public def armsIsolated : (arms : List (LexLean.TargetSyntax.Arm)) -> Bool
  | List.nil => true
  | List.cons head rest => (armIsolated (head) && armsIsolated (rest))
termination_by structural arms => arms

@[expose] public def armIsolated : (arm : LexLean.TargetSyntax.Arm) -> Bool
  | LexLean.TargetSyntax.Arm.arm _ _ body => (true && exprIsolated (body))
termination_by structural arm => arm
end

@[expose] public def plansIsolated : (plans : List (LexLean.Gnaf.Plan)) -> Bool
  | List.nil => true
  | List.cons plan rest => (exprIsolated (((plan).function).body) && plansIsolated (rest))

@[expose] public def rewrite (schema : Schema) (selector : LexLean.Gnaf.Selector) : Option (LexLean.Gnaf.Selector) := (match schema with | Schema.collapse => (match selector with | LexLean.Gnaf.Selector.fixed _ => Option.none | LexLean.Gnaf.Selector.dispatch _ small large => (if (Nat.beq (small) (large)) then Option.some (LexLean.Gnaf.Selector.fixed (small)) else Option.none)) | Schema.specializeSmall => (match selector with | LexLean.Gnaf.Selector.fixed _ => Option.none | LexLean.Gnaf.Selector.dispatch _ small _ => Option.some (LexLean.Gnaf.Selector.fixed (small))) | Schema.specializeLarge => (match selector with | LexLean.Gnaf.Selector.fixed _ => Option.none | LexLean.Gnaf.Selector.dispatch _ _ large => Option.some (LexLean.Gnaf.Selector.fixed (large))))

@[expose] public def eligible (request : LexLean.Gnaf.Request) (grammar : LexLean.Gnaf.Grammar) (selector : LexLean.Gnaf.Selector) (schema : Schema) : Bool := (plansIsolated ((grammar).plans) && (match selector with | LexLean.Gnaf.Selector.fixed _ => false | LexLean.Gnaf.Selector.dispatch threshold small large => (match schema with | Schema.collapse => ((Nat.beq (small) (large)) && allLists ((request).domain) (0)) | Schema.specializeSmall => allShorter ((request).domain) (threshold) | Schema.specializeLarge => allLong ((request).domain) (threshold))))

@[expose] public def staticSize (grammar : LexLean.Gnaf.Grammar) (selector : LexLean.Gnaf.Selector) : Nat := (let system : LexLean.TargetSyntax.Program := LexLean.Gnaf.realize (grammar) (selector); LexLean.Gnaf.reachableSize ((system).functions) (LexLean.Gnaf.reachable ((system).functions)))

@[expose] public def staticCharge (request : LexLean.Gnaf.Request) (grammar : LexLean.Gnaf.Grammar) (selector : LexLean.Gnaf.Selector) : Nat := (let system : LexLean.TargetSyntax.Program := LexLean.Gnaf.realize (grammar) (selector); (LexLeanRuntime.multiply ((LexLeanRuntime.length ((request).domain) : Nat)) (LexLean.Gnaf.reachableCharge (((request).machine).actions) ((grammar).plans) (LexLean.Gnaf.reachable ((system).functions))) : Nat))

@[expose] public def improves (request : LexLean.Gnaf.Request) (grammar : LexLean.Gnaf.Grammar) (selector : LexLean.Gnaf.Selector) (schema : Schema) : Bool := (match rewrite (schema) (selector) with | Option.none => false | Option.some target => (eligible (request) (grammar) (selector) (schema) && ((Nat.ble (staticSize (grammar) (target)) (staticSize (grammar) (selector))) && (Nat.ble (staticCharge (request) (grammar) (target)) (staticCharge (request) (grammar) (selector))))))

@[expose] public def isNormal (request : LexLean.Gnaf.Request) (grammar : LexLean.Gnaf.Grammar) (selector : LexLean.Gnaf.Selector) : Bool := ((!improves (request) (grammar) (selector) (Schema.collapse)) && ((!improves (request) (grammar) (selector) (Schema.specializeSmall)) && (!improves (request) (grammar) (selector) (Schema.specializeLarge))))

@[expose] public def premiseFact (request : LexLean.Gnaf.Request) (grammar : LexLean.Gnaf.Grammar) (selectors : List (LexLean.Gnaf.Selector)) (selector : LexLean.Gnaf.Selector) (premise : Premise) : Fact := (let system : LexLean.TargetSyntax.Program := LexLean.Gnaf.realize (grammar) (selector); (match premise with | Premise.excluded position => (match valueAt ((request).domain) (position) with | Option.none => Fact.unproven | Option.some argument => (match LexLean.Gnaf.statusOn (system) ((request).reference) (((request).machine).fuel) ((argument :: ([] : List (LexLean.TargetSyntax.Value)))) with | LexLean.Gnaf.Status.admitted _ _ => Fact.unproven | LexLean.Gnaf.Status.inadmissible => Fact.inadmissible | LexLean.Gnaf.Status.unresolved => Fact.unproven)) | Premise.paysAtLeast positions => (let picked : List (LexLean.TargetSyntax.Value) := pickFrom ((request).domain) (0) (positions); (if ((Nat.beq ((LexLeanRuntime.length (picked) : Nat)) ((LexLeanRuntime.length (positions) : Nat))) && ascending (positions) (0)) then (match LexLean.Gnaf.statusOn (system) ((request).reference) (((request).machine).fuel) (picked) with | LexLean.Gnaf.Status.admitted steps _ => Fact.atLeast ((steps + staticCharge (request) (grammar) (selector))) (staticSize (grammar) (selector)) | LexLean.Gnaf.Status.inadmissible => Fact.unproven | LexLean.Gnaf.Status.unresolved => Fact.unproven) else Fact.unproven)) | Premise.measured => (match LexLean.Gnaf.status (request) (grammar) (selector) with | LexLean.Gnaf.Status.admitted cost size => Fact.admitted (cost) (size) | LexLean.Gnaf.Status.inadmissible => Fact.inadmissible | LexLean.Gnaf.Status.unresolved => Fact.unresolved) | Premise.reduced schema => (match rewrite (schema) (selector) with | Option.none => Fact.unproven | Option.some target => (match positionOf (selectors) (target) (0) with | Option.none => Fact.unproven | Option.some targetPosition => (if improves (request) (grammar) (selector) (schema) then Fact.reduces (targetPosition) else Fact.unproven)))))

@[expose] public def factsOf : (request : LexLean.Gnaf.Request) -> (grammar : LexLean.Gnaf.Grammar) -> (all : List (LexLean.Gnaf.Selector)) -> (selectors : List (LexLean.Gnaf.Selector)) -> (premises : List (Premise)) -> List (Fact)
  | _request, _grammar, _all, List.nil, _premises => ([] : List (Fact))
  | request, grammar, all, List.cons selector rest, premises => (match premises with | List.nil => (Fact.unproven :: factsOf (request) (grammar) (all) (rest) (premises)) | List.cons premise later => (premiseFact (request) (grammar) (all) (selector) (premise) :: factsOf (request) (grammar) (all) (rest) (later)))

@[expose] public def sizesOf : (grammar : LexLean.Gnaf.Grammar) -> (selectors : List (LexLean.Gnaf.Selector)) -> List (Nat)
  | _grammar, List.nil => ([] : List (Nat))
  | grammar, List.cons selector rest => (staticSize (grammar) (selector) :: sizesOf (grammar) (rest))

@[expose] public def factRows : (facts : List (Fact)) -> (position : Nat) -> List ((Prod (Nat) (List (Nat))))
  | List.nil, _position => ([] : List ((Prod (Nat) (List (Nat)))))
  | List.cons head rest, position => (match head with | Fact.inadmissible => factRows (rest) ((position + 1)) | Fact.admitted cost size => ((position, (cost :: (size :: ([] : List (Nat))))) :: factRows (rest) ((position + 1))) | Fact.atLeast _ _ => factRows (rest) ((position + 1)) | Fact.reduces _ => factRows (rest) ((position + 1)) | Fact.unresolved => factRows (rest) ((position + 1)) | Fact.unproven => factRows (rest) ((position + 1)))

@[expose] public def rowsOfMembers : (rows : List ((Prod (Nat) (List (Nat))))) -> (members : List (Nat)) -> List ((Prod (Nat) (List (Nat))))
  | List.nil, _members => ([] : List ((Prod (Nat) (List (Nat)))))
  | List.cons row rest, members => (if LexLean.Gnaf.natIn ((row).1) (members) then (row :: rowsOfMembers (rest) (members)) else rowsOfMembers (rest) (members))

@[expose] public def argumentStatus (request : LexLean.Gnaf.Request) (grammar : LexLean.Gnaf.Grammar) (fuel : Nat) (selector : LexLean.Gnaf.Selector) (argument : LexLean.TargetSyntax.Value) : LexLean.Gnaf.Status := LexLean.Gnaf.statusOn (LexLean.Gnaf.realize (grammar) (selector)) ((request).reference) (fuel) ((argument :: ([] : List (LexLean.TargetSyntax.Value))))

@[expose] public def keepsObservation (before : LexLean.Gnaf.Status) (after : LexLean.Gnaf.Status) : Bool := (match before with | LexLean.Gnaf.Status.admitted _ _ => (match after with | LexLean.Gnaf.Status.admitted _ _ => true | LexLean.Gnaf.Status.inadmissible => false | LexLean.Gnaf.Status.unresolved => false) | LexLean.Gnaf.Status.inadmissible => true | LexLean.Gnaf.Status.unresolved => true)

@[expose] public def cheaperObservation (before : LexLean.Gnaf.Status) (after : LexLean.Gnaf.Status) : Bool := (match before with | LexLean.Gnaf.Status.admitted cost _ => (match after with | LexLean.Gnaf.Status.admitted cheaper _ => (Nat.blt (cheaper) (cost)) | LexLean.Gnaf.Status.inadmissible => false | LexLean.Gnaf.Status.unresolved => false) | LexLean.Gnaf.Status.inadmissible => true | LexLean.Gnaf.Status.unresolved => true)

@[expose] public def sameObservationsAt : (request : LexLean.Gnaf.Request) -> (grammar : LexLean.Gnaf.Grammar) -> (fuel : Nat) -> (selector : LexLean.Gnaf.Selector) -> (target : LexLean.Gnaf.Selector) -> (arguments : List (LexLean.TargetSyntax.Value)) -> Bool
  | _request, _grammar, _fuel, _selector, _target, List.nil => true
  | request, grammar, fuel, selector, target, List.cons argument rest => (keepsObservation (argumentStatus (request) (grammar) (fuel) (selector) (argument)) (argumentStatus (request) (grammar) (fuel) (target) (argument)) && sameObservationsAt (request) (grammar) (fuel) (selector) (target) (rest))

@[expose] public def strictlyCheaperAt : (request : LexLean.Gnaf.Request) -> (grammar : LexLean.Gnaf.Grammar) -> (fuel : Nat) -> (selector : LexLean.Gnaf.Selector) -> (target : LexLean.Gnaf.Selector) -> (arguments : List (LexLean.TargetSyntax.Value)) -> Bool
  | _request, _grammar, _fuel, _selector, _target, List.nil => true
  | request, grammar, fuel, selector, target, List.cons argument rest => (cheaperObservation (argumentStatus (request) (grammar) (fuel) (selector) (argument)) (argumentStatus (request) (grammar) (fuel) (target) (argument)) && strictlyCheaperAt (request) (grammar) (fuel) (selector) (target) (rest))

@[expose] public def sameObservations (request : LexLean.Gnaf.Request) (grammar : LexLean.Gnaf.Grammar) (selector : LexLean.Gnaf.Selector) (target : LexLean.Gnaf.Selector) : Bool := sameObservationsAt (request) (grammar) (((request).machine).fuel) (selector) (target) ((request).domain)

@[expose] public def strictlyCheaper (request : LexLean.Gnaf.Request) (grammar : LexLean.Gnaf.Grammar) (selector : LexLean.Gnaf.Selector) (target : LexLean.Gnaf.Selector) : Bool := strictlyCheaperAt (request) (grammar) (((request).machine).fuel) (selector) (target) ((request).domain)

@[expose] public def preserves (request : LexLean.Gnaf.Request) (grammar : LexLean.Gnaf.Grammar) (selector : LexLean.Gnaf.Selector) (schema : Schema) : Bool := (match rewrite (schema) (selector) with | Option.none => false | Option.some target => (improves (request) (grammar) (selector) (schema) && (sameObservations (request) (grammar) (selector) (target) && strictlyCheaper (request) (grammar) (selector) (target))))

@[expose] public def pairRelation (request : LexLean.Gnaf.Request) (first : Nat) (second : Nat) (cheaper : Bool) : Bool := (match (request).carrier with | LexLean.Gnaf.Carrier.grammar grammar => (let selectors : List (LexLean.Gnaf.Selector) := LexLean.Gnaf.expand (grammar); (match selectorAt (selectors) (first) with | Option.none => false | Option.some left => (match selectorAt (selectors) (second) with | Option.none => false | Option.some right => (if cheaper then strictlyCheaper (request) (grammar) (left) (right) else sameObservations (request) (grammar) (left) (right))))) | LexLean.Gnaf.Carrier.internalPlans => false | LexLean.Gnaf.Carrier.optimizerOutput => false | LexLean.Gnaf.Carrier.discovered _ => false | LexLean.Gnaf.Carrier.cached => false)

@[expose] public def reductionsPreserve : (request : LexLean.Gnaf.Request) -> (grammar : LexLean.Gnaf.Grammar) -> (selectors : List (LexLean.Gnaf.Selector)) -> (premises : List (Premise)) -> Bool
  | _request, _grammar, List.nil, _premises => true
  | request, grammar, List.cons selector rest, premises => (match premises with | List.nil => true | List.cons premise later => ((match premise with | Premise.excluded _ => true | Premise.paysAtLeast _ => true | Premise.measured => true | Premise.reduced schema => preserves (request) (grammar) (selector) (schema)) && reductionsPreserve (request) (grammar) (rest) (later)))

@[expose] public def certificateReductionsPreserve (request : LexLean.Gnaf.Request) (certificate : Certificate) : Bool := (match (request).carrier with | LexLean.Gnaf.Carrier.grammar grammar => reductionsPreserve (request) (grammar) (LexLean.Gnaf.expand (grammar)) ((certificate).premises) | LexLean.Gnaf.Carrier.internalPlans => false | LexLean.Gnaf.Carrier.optimizerOutput => false | LexLean.Gnaf.Carrier.discovered _ => false | LexLean.Gnaf.Carrier.cached => false)

@[expose] public def lowerPosition (strict : Bool) (bound : Nat) (attainer : Bool) (fact : Fact) (position : Nat) : Option (Obligation) := (match fact with | Fact.inadmissible => (if attainer then Option.some (Obligation.attainerInadmissible (position)) else Option.none) | Fact.admitted cost _ => (if attainer then (if (Nat.beq (cost) (bound)) then Option.none else (if (Nat.blt (cost) (bound)) then Option.some (Obligation.memberBelowBound (position)) else Option.some (Obligation.attainerAboveBound (position)))) else (if (Nat.blt (cost) (bound)) then Option.some (Obligation.memberBelowBound (position)) else (if (strict && (Nat.beq (cost) (bound))) then Option.some (Obligation.attainerOmitted (position)) else Option.none))) | Fact.atLeast cost _ => (if attainer then Option.some (Obligation.attainerUnmeasured (position)) else (if strict then (if (Nat.blt (bound) (cost)) then Option.none else Option.some (Obligation.memberUnproven (position))) else (if (Nat.ble (bound) (cost)) then Option.none else Option.some (Obligation.memberUnproven (position))))) | Fact.reduces _ => (if attainer then Option.some (Obligation.attainerUnmeasured (position)) else Option.none) | Fact.unresolved => Option.some (Obligation.unresolvedMember (position)) | Fact.unproven => Option.some (Obligation.memberUnproven (position)))

@[expose] public def scanLower : (strict : Bool) -> (bound : Nat) -> (attainers : List (Nat)) -> (facts : List (Fact)) -> (position : Nat) -> Option (Obligation)
  | _strict, _bound, _attainers, List.nil, _position => Option.none
  | strict, bound, attainers, List.cons head rest, position => (match lowerPosition (strict) (bound) (LexLean.Gnaf.natIn (position) (attainers)) (head) (position) with | Option.none => scanLower (strict) (bound) (attainers) (rest) ((position + 1)) | Option.some obligation => Option.some (obligation))

@[expose] public def establishedFrom (facts : List (Fact)) (attainers : List (Nat)) : Established := (match attainers with | List.nil => Established.notCertified | List.cons head _ => (match factAt (facts) (head) with | Option.none => Established.notCertified | Option.some found => (match found with | Fact.inadmissible => Established.notCertified | Fact.admitted cost size => Established.correctOnly (head) (cost) (size) | Fact.atLeast _ _ => Established.notCertified | Fact.reduces _ => Established.notCertified | Fact.unresolved => Established.notCertified | Fact.unproven => Established.notCertified)))

@[expose] public def lowerVerdict (strict : Bool) (bound : Nat) (attainers : List (Nat)) (facts : List (Fact)) : Verdict := (if (!(ascending (attainers) (0) && allBelow (attainers) ((LexLeanRuntime.length (facts) : Nat)))) then Verdict.incomplete (Obligation.attainersMalformed) (Established.notCertified) else (match scanLower (strict) (bound) (attainers) (facts) (0) with | Option.none => (match attainers with | List.nil => Verdict.incomplete (Obligation.boundUnattained) (Established.notCertified) | List.cons _ _ => (if strict then Verdict.certified (Certified.argmin (attainers) (bound)) else Verdict.certified (Certified.optimum (attainers) (bound)))) | Option.some obligation => Verdict.incomplete (obligation) (establishedFrom (facts) (attainers))))

@[expose] public def frontierPosition (member : Bool) (memberRows : List ((Prod (Nat) (List (Nat))))) (fact : Fact) (position : Nat) : Option (Obligation) := (if member then (match fact with | Fact.inadmissible => Option.some (Obligation.frontierMemberUnmeasured (position)) | Fact.admitted cost size => (if LexLean.Gnaf.dominatedIn (Nat) ((cost :: (size :: ([] : List (Nat))))) (memberRows) then Option.some (Obligation.frontierMemberDominated (position)) else Option.none) | Fact.atLeast _ _ => Option.some (Obligation.frontierMemberUnmeasured (position)) | Fact.reduces _ => Option.some (Obligation.frontierMemberUnmeasured (position)) | Fact.unresolved => Option.some (Obligation.unresolvedMember (position)) | Fact.unproven => Option.some (Obligation.memberUnproven (position))) else (match fact with | Fact.inadmissible => Option.none | Fact.admitted cost size => (if LexLean.Gnaf.dominatedIn (Nat) ((cost :: (size :: ([] : List (Nat))))) (memberRows) then Option.none else Option.some (Obligation.frontierMemberOmitted (position))) | Fact.atLeast cost size => (if LexLean.Gnaf.dominatedIn (Nat) ((cost :: (size :: ([] : List (Nat))))) (memberRows) then Option.none else Option.some (Obligation.memberUnproven (position))) | Fact.reduces _ => Option.none | Fact.unresolved => Option.some (Obligation.unresolvedMember (position)) | Fact.unproven => Option.some (Obligation.memberUnproven (position))))

@[expose] public def scanFrontier : (members : List (Nat)) -> (memberRows : List ((Prod (Nat) (List (Nat))))) -> (facts : List (Fact)) -> (position : Nat) -> Option (Obligation)
  | _members, _memberRows, List.nil, _position => Option.none
  | members, memberRows, List.cons head rest, position => (match frontierPosition (LexLean.Gnaf.natIn (position) (members)) (memberRows) (head) (position) with | Option.none => scanFrontier (members) (memberRows) (rest) ((position + 1)) | Option.some obligation => Option.some (obligation))

@[expose] public def frontierVerdict (members : List (Nat)) (facts : List (Fact)) : Verdict := (let memberRows : List ((Prod (Nat) (List (Nat)))) := rowsOfMembers (factRows (facts) (0)) (members); (if (!(ascending (members) (0) && allBelow (members) ((LexLeanRuntime.length (facts) : Nat)))) then Verdict.incomplete (Obligation.attainersMalformed) (Established.notCertified) else (match scanFrontier (members) (memberRows) (facts) (0) with | Option.none => (match members with | List.nil => Verdict.incomplete (Obligation.noAdmittedMember) (Established.notCertified) | List.cons _ _ => Verdict.certified (Certified.frontier (members))) | Option.some obligation => Verdict.incomplete (obligation) (Established.notCertified))))

@[expose] public def scanReduction : (facts : List (Fact)) -> (position : Nat) -> Option (Obligation)
  | List.nil, _position => Option.none
  | List.cons head rest, position => (match (match head with | Fact.inadmissible => Option.none | Fact.admitted _ _ => Option.none | Fact.atLeast _ _ => Option.some (Obligation.reductionIncomplete (position)) | Fact.reduces _ => Option.none | Fact.unresolved => Option.some (Obligation.unresolvedMember (position)) | Fact.unproven => Option.some (Obligation.reductionIncomplete (position))) with | Option.none => scanReduction (rest) ((position + 1)) | Option.some obligation => Option.some (obligation))

@[expose] public def reductionVerdict (shape : Nat) (facts : List (Fact)) : Verdict := (match scanReduction (facts) (0) with | Option.none => (let rows : List ((Prod (Nat) (List (Nat)))) := factRows (facts) (0); (if (Nat.blt (shape) (3)) then (match LexLean.Gnaf.argmin (Nat) (LexLean.Gnaf.scalarRows (rows)) with | Option.none => Verdict.incomplete (Obligation.noAdmittedMember) (Established.notCertified) | Option.some found => lowerVerdict ((Nat.beq (shape) (2))) ((found).2) ((found).1) (facts)) else (match rows with | List.nil => Verdict.incomplete (Obligation.noAdmittedMember) (Established.notCertified) | List.cons _ _ => frontierVerdict (LexLean.Gnaf.frontier (Nat) (rows)) (facts)))) | Option.some obligation => Verdict.incomplete (obligation) (Established.notCertified))

@[expose] public def bridgePosition (bridge : Bridge) (fact : Fact) (measuredSize : Nat) (position : Nat) : Option (Obligation) := (match fact with | Fact.inadmissible => Option.none | Fact.admitted cost _ => (if (Nat.ble (((LexLeanRuntime.multiply ((bridge).slope) (measuredSize) : Nat) + (bridge).offset)) (cost)) then Option.none else Option.some (Obligation.bridgeViolated (position))) | Fact.atLeast cost _ => (if (Nat.ble (((LexLeanRuntime.multiply ((bridge).slope) (measuredSize) : Nat) + (bridge).offset)) (cost)) then Option.none else Option.some (Obligation.bridgeUnproved (position))) | Fact.reduces _ => Option.some (Obligation.bridgeUnproved (position)) | Fact.unresolved => Option.some (Obligation.unresolvedMember (position)) | Fact.unproven => Option.some (Obligation.bridgeUnproved (position)))

@[expose] public def firstSmaller : (sizes : List (Nat)) -> (limit : Nat) -> (position : Nat) -> Option (Nat)
  | List.nil, _limit, _position => Option.none
  | List.cons head rest, limit, position => (if (Nat.blt (head) (limit)) then Option.some (position) else firstSmaller (rest) (limit) ((position + 1)))

@[expose] public def scanBridge : (bridge : Bridge) -> (facts : List (Fact)) -> (sizes : List (Nat)) -> (position : Nat) -> Option (Obligation)
  | _bridge, List.nil, _sizes, _position => Option.none
  | bridge, List.cons head rest, sizes, position => (match sizes with | List.nil => Option.some (Obligation.bridgeUnproved (position)) | List.cons measuredSize laterSizes => (match bridgePosition (bridge) (head) (measuredSize) (position) with | Option.none => scanBridge (bridge) (rest) (laterSizes) ((position + 1)) | Option.some obligation => Option.some (obligation)))

@[expose] public def representationVerdict (normal : Nat) (bridgeOption : Option (Bridge)) (facts : List (Fact)) (sizes : List (Nat)) : Verdict := (match natAt (sizes) (normal) with | Option.none => Verdict.incomplete (Obligation.normalOutOfRange) (Established.notCertified) | Option.some normalSize => (match firstSmaller (sizes) (normalSize) (0) with | Option.none => (match bridgeOption with | Option.none => Verdict.incomplete (Obligation.bridgeMissing) (Established.representationMinimal (normal) (normalSize)) | Option.some given => (let bridge : Bridge := given; (match scanBridge (bridge) (facts) (sizes) (0) with | Option.none => (let limit : Nat := ((LexLeanRuntime.multiply ((bridge).slope) (normalSize) : Nat) + (bridge).offset); (match factAt (facts) (normal) with | Option.none => Verdict.incomplete (Obligation.normalUnmeasured) (Established.notCertified) | Option.some found => (match found with | Fact.inadmissible => Verdict.incomplete (Obligation.normalUnmeasured) (Established.notCertified) | Fact.admitted cost size => (if (Nat.beq (cost) (limit)) then Verdict.certified (Certified.optimum ((normal :: ([] : List (Nat)))) (cost)) else Verdict.incomplete (Obligation.boundUnattained) (Established.correctOnly (normal) (cost) (size))) | Fact.atLeast _ _ => Verdict.incomplete (Obligation.normalUnmeasured) (Established.notCertified) | Fact.reduces _ => Verdict.incomplete (Obligation.normalUnmeasured) (Established.notCertified) | Fact.unresolved => Verdict.incomplete (Obligation.normalUnmeasured) (Established.notCertified) | Fact.unproven => Verdict.incomplete (Obligation.normalUnmeasured) (Established.notCertified)))) | Option.some obligation => Verdict.incomplete (obligation) (Established.notCertified)))) | Option.some smaller => Verdict.incomplete (Obligation.normalNotMinimal (smaller)) (Established.notCertified)))

@[expose] public def normalityVerdict (request : LexLean.Gnaf.Request) (grammar : LexLean.Gnaf.Grammar) (selectors : List (LexLean.Gnaf.Selector)) (normal : Nat) (facts : List (Fact)) : Verdict := (match factAt (facts) (normal) with | Option.none => Verdict.incomplete (Obligation.normalUnmeasured) (Established.notCertified) | Option.some found => (match found with | Fact.inadmissible => Verdict.incomplete (Obligation.normalUnmeasured) (Established.notCertified) | Fact.admitted cost size => (match selectorAt (selectors) (normal) with | Option.none => Verdict.incomplete (Obligation.normalOutOfRange) (Established.notCertified) | Option.some selector => (if isNormal (request) (grammar) (selector) then Verdict.incomplete (Obligation.optimalityUnproved) (Established.locallyNormalized (normal)) else Verdict.incomplete (Obligation.systemNotNormal) (Established.correctOnly (normal) (cost) (size)))) | Fact.atLeast _ _ => Verdict.incomplete (Obligation.normalUnmeasured) (Established.notCertified) | Fact.reduces _ => Verdict.incomplete (Obligation.normalUnmeasured) (Established.notCertified) | Fact.unresolved => Verdict.incomplete (Obligation.normalUnmeasured) (Established.notCertified) | Fact.unproven => Verdict.incomplete (Obligation.normalUnmeasured) (Established.notCertified)))

@[expose] public def claimShape (claim : LexLean.Gnaf.ClaimClass) : Nat := (match claim with | LexLean.Gnaf.ClaimClass.exact => 0 | LexLean.Gnaf.ClaimClass.normalForm => 0 | LexLean.Gnaf.ClaimClass.canonical => 0 | LexLean.Gnaf.ClaimClass.representationMinimal => 0 | LexLean.Gnaf.ClaimClass.comparisonTheorem => 0 | LexLean.Gnaf.ClaimClass.profileDefinedComparison _ _ _ => 0 | LexLean.Gnaf.ClaimClass.inputTotal => 0 | LexLean.Gnaf.ClaimClass.globalOptimal => 1 | LexLean.Gnaf.ClaimClass.argminComplete => 2 | LexLean.Gnaf.ClaimClass.paretoOptimal => 3 | LexLean.Gnaf.ClaimClass.frontierComplete => 4 | LexLean.Gnaf.ClaimClass.pointwiseEnvelopeComplete => 0 | LexLean.Gnaf.ClaimClass.queryFamilyAnswerComplete => 0 | LexLean.Gnaf.ClaimClass.useCaseGlobalOptimal => 0 | LexLean.Gnaf.ClaimClass.workloadArgminComplete => 0 | LexLean.Gnaf.ClaimClass.workloadParetoOptimal => 0 | LexLean.Gnaf.ClaimClass.workloadFrontierComplete => 0 | LexLean.Gnaf.ClaimClass.familyOptimal => 0 | LexLean.Gnaf.ClaimClass.competitiveBound => 0 | LexLean.Gnaf.ClaimClass.competitiveOptimal => 0 | LexLean.Gnaf.ClaimClass.asymptoticBound => 0 | LexLean.Gnaf.ClaimClass.asymptoticOptimal => 0 | LexLean.Gnaf.ClaimClass.useCaseClassComplete => 0 | LexLean.Gnaf.ClaimClass.useCaseClassAnswerComplete => 0 | LexLean.Gnaf.ClaimClass.maintainedUseCaseClass => 0 | LexLean.Gnaf.ClaimClass.restrictedUniverseOptimal => 0 | LexLean.Gnaf.ClaimClass.revisionPreserved => 0 | LexLean.Gnaf.ClaimClass.bestKnown => 0 | LexLean.Gnaf.ClaimClass.measuredBestAmongTested => 0 | LexLean.Gnaf.ClaimClass.heuristicSelected => 0 | LexLean.Gnaf.ClaimClass.instanceOptimal _ _ => 0)

@[expose] public def sameObjective (left : LexLean.Gnaf.Objective) (right : LexLean.Gnaf.Objective) : Bool := (match left with | LexLean.Gnaf.Objective.scalar => (match right with | LexLean.Gnaf.Objective.scalar => true | LexLean.Gnaf.Objective.vector => false) | LexLean.Gnaf.Objective.vector => (match right with | LexLean.Gnaf.Objective.scalar => false | LexLean.Gnaf.Objective.vector => true))

@[expose] public def sameScope (left : LexLean.Gnaf.Scope) (right : LexLean.Gnaf.Scope) : Bool := (match left with | LexLean.Gnaf.Scope.grammarUniverse => (match right with | LexLean.Gnaf.Scope.grammarUniverse => true | LexLean.Gnaf.Scope.calculusPrograms => false | LexLean.Gnaf.Scope.rustPrograms => false) | LexLean.Gnaf.Scope.calculusPrograms => (match right with | LexLean.Gnaf.Scope.grammarUniverse => false | LexLean.Gnaf.Scope.calculusPrograms => true | LexLean.Gnaf.Scope.rustPrograms => false) | LexLean.Gnaf.Scope.rustPrograms => (match right with | LexLean.Gnaf.Scope.grammarUniverse => false | LexLean.Gnaf.Scope.calculusPrograms => false | LexLean.Gnaf.Scope.rustPrograms => true))

@[expose] public def check (request : LexLean.Gnaf.Request) (certificate : Certificate) : Verdict := (if (!(LexLeanRuntime.equal ((certificate).verifier) ("lexlean/gnaf-certification/1") : Bool)) then Verdict.refused (Refusal.verifierMismatch) else (match LexLean.Gnaf.validate (request) with | Option.none => (match (request).carrier with | LexLean.Gnaf.Carrier.grammar grammar => (if (!(LexLeanRuntime.equal ((certificate).«universe») ((request).«universe») : Bool)) then Verdict.refused (Refusal.universeMismatch) else (if (!sameObjective ((certificate).objective) ((request).objective)) then Verdict.refused (Refusal.objectiveMismatch) else (if (!((!(Nat.beq (claimShape ((certificate).claim)) (0))) && (Nat.beq (claimShape ((certificate).claim)) (claimShape ((request).claim))))) then Verdict.refused (Refusal.claimMismatch) else (if (!sameScope ((certificate).scope) ((request).scope)) then Verdict.refused (Refusal.scopeMismatch) else (let selectors : List (LexLean.Gnaf.Selector) := LexLean.Gnaf.expand (grammar); (let count : Nat := (LexLeanRuntime.length (selectors) : Nat); (let given : Nat := (LexLeanRuntime.length ((certificate).premises) : Nat); (if (Nat.blt (given) (count)) then Verdict.refused (Refusal.missingPremise (given)) else (if (Nat.blt (count) (given)) then Verdict.refused (Refusal.extraPremise (count)) else (let facts : List (Fact) := factsOf (request) (grammar) (selectors) (selectors) ((certificate).premises); (let shape : Nat := claimShape ((certificate).claim); (match (certificate).route with | Route.lowerBound bound attainers => (if (Nat.blt (shape) (3)) then lowerVerdict ((Nat.beq (shape) (2))) (bound) (attainers) (facts) else Verdict.refused (Refusal.routeIncompatible)) | Route.frontierCover members => (if (Nat.ble (3) (shape)) then frontierVerdict (members) (facts) else Verdict.refused (Refusal.routeIncompatible)) | Route.reduction => reductionVerdict (shape) (facts) | Route.representation normal bridge => (if (Nat.beq (shape) (1)) then representationVerdict (normal) (bridge) (facts) (sizesOf (grammar) (selectors)) else Verdict.refused (Refusal.routeIncompatible)) | Route.normality normal => normalityVerdict (request) (grammar) (selectors) (normal) (facts))))))))))))) | LexLean.Gnaf.Carrier.internalPlans => Verdict.refused (Refusal.requestRejected (LexLean.Gnaf.Rejection.internalPlanUniverse)) | LexLean.Gnaf.Carrier.optimizerOutput => Verdict.refused (Refusal.requestRejected (LexLean.Gnaf.Rejection.optimizerDefinedUniverse)) | LexLean.Gnaf.Carrier.discovered _ => Verdict.refused (Refusal.requestRejected (LexLean.Gnaf.Rejection.discoveredUniverse)) | LexLean.Gnaf.Carrier.cached => Verdict.refused (Refusal.requestRejected (LexLean.Gnaf.Rejection.cachedUniverse))) | Option.some rejection => Verdict.refused (Refusal.requestRejected (rejection))))

end LexLean.Certification
