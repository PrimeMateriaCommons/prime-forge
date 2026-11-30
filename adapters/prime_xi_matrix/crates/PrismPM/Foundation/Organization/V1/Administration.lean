module
public import Init
set_option autoImplicit false
set_option maxRecDepth 100000
set_option maxHeartbeats 1000000000
namespace PrismPM.Foundation.Organization.V1.Administration

namespace LexLeanRuntime

public class ToMathInt (α : Type) where
  toInt : α -> Int

public class Fixed (α : Type) extends ToMathInt α where
  fromInt : Int -> α
  minimum : Int
  maximum : Int
  bitAnd : α -> α -> α
  bitOr : α -> α -> α
  bitXor : α -> α -> α
  bitNot : α -> α
  shiftLeft : α -> UInt32 -> Option α
  shiftRight : α -> UInt32 -> Option α

public instance : ToMathInt Int where toInt := fun value => value

public instance : Fixed Int8 where
  toInt := Int8.toInt
  fromInt := Int8.ofInt
  minimum := -128
  maximum := 127
  bitAnd := Int8.land
  bitOr := Int8.lor
  bitXor := Int8.xor
  bitNot := Int8.complement
  shiftLeft := fun value amount => if amount.toNat < 8 then some (Int8.shiftLeft value (Int8.ofNat amount.toNat)) else none
  shiftRight := fun value amount => if amount.toNat < 8 then some (Int8.shiftRight value (Int8.ofNat amount.toNat)) else none

public instance : Fixed Int16 where
  toInt := Int16.toInt
  fromInt := Int16.ofInt
  minimum := -32768
  maximum := 32767
  bitAnd := Int16.land
  bitOr := Int16.lor
  bitXor := Int16.xor
  bitNot := Int16.complement
  shiftLeft := fun value amount => if amount.toNat < 16 then some (Int16.shiftLeft value (Int16.ofNat amount.toNat)) else none
  shiftRight := fun value amount => if amount.toNat < 16 then some (Int16.shiftRight value (Int16.ofNat amount.toNat)) else none

public instance : Fixed Int32 where
  toInt := Int32.toInt
  fromInt := Int32.ofInt
  minimum := -2147483648
  maximum := 2147483647
  bitAnd := Int32.land
  bitOr := Int32.lor
  bitXor := Int32.xor
  bitNot := Int32.complement
  shiftLeft := fun value amount => if amount.toNat < 32 then some (Int32.shiftLeft value (Int32.ofNat amount.toNat)) else none
  shiftRight := fun value amount => if amount.toNat < 32 then some (Int32.shiftRight value (Int32.ofNat amount.toNat)) else none

public instance : Fixed Int64 where
  toInt := Int64.toInt
  fromInt := Int64.ofInt
  minimum := -9223372036854775808
  maximum := 9223372036854775807
  bitAnd := Int64.land
  bitOr := Int64.lor
  bitXor := Int64.xor
  bitNot := Int64.complement
  shiftLeft := fun value amount => if amount.toNat < 64 then some (Int64.shiftLeft value (Int64.ofNat amount.toNat)) else none
  shiftRight := fun value amount => if amount.toNat < 64 then some (Int64.shiftRight value (Int64.ofNat amount.toNat)) else none

public instance : Fixed UInt8 where
  toInt := fun value => Int.ofNat value.toNat
  fromInt := UInt8.ofInt
  minimum := 0
  maximum := 255
  bitAnd := UInt8.land
  bitOr := UInt8.lor
  bitXor := UInt8.xor
  bitNot := UInt8.complement
  shiftLeft := fun value amount => if amount.toNat < 8 then some (UInt8.shiftLeft value (UInt8.ofNat amount.toNat)) else none
  shiftRight := fun value amount => if amount.toNat < 8 then some (UInt8.shiftRight value (UInt8.ofNat amount.toNat)) else none

public instance : Fixed UInt16 where
  toInt := fun value => Int.ofNat value.toNat
  fromInt := UInt16.ofInt
  minimum := 0
  maximum := 65535
  bitAnd := UInt16.land
  bitOr := UInt16.lor
  bitXor := UInt16.xor
  bitNot := UInt16.complement
  shiftLeft := fun value amount => if amount.toNat < 16 then some (UInt16.shiftLeft value (UInt16.ofNat amount.toNat)) else none
  shiftRight := fun value amount => if amount.toNat < 16 then some (UInt16.shiftRight value (UInt16.ofNat amount.toNat)) else none

public instance : Fixed UInt32 where
  toInt := fun value => Int.ofNat value.toNat
  fromInt := UInt32.ofInt
  minimum := 0
  maximum := 4294967295
  bitAnd := UInt32.land
  bitOr := UInt32.lor
  bitXor := UInt32.xor
  bitNot := UInt32.complement
  shiftLeft := fun value amount => if amount.toNat < 32 then some (UInt32.shiftLeft value amount) else none
  shiftRight := fun value amount => if amount.toNat < 32 then some (UInt32.shiftRight value amount) else none

public instance : Fixed UInt64 where
  toInt := fun value => Int.ofNat value.toNat
  fromInt := UInt64.ofInt
  minimum := 0
  maximum := 18446744073709551615
  bitAnd := UInt64.land
  bitOr := UInt64.lor
  bitXor := UInt64.xor
  bitNot := UInt64.complement
  shiftLeft := fun value amount => if amount.toNat < 64 then some (UInt64.shiftLeft value (UInt64.ofNat amount.toNat)) else none
  shiftRight := fun value amount => if amount.toNat < 64 then some (UInt64.shiftRight value (UInt64.ofNat amount.toNat)) else none

@[expose] public def checkedFromInt {α : Type} [Fixed α] (value : Int) : Option α :=
  if value < Fixed.minimum (α := α) then none else if Fixed.maximum (α := α) < value then none else some (Fixed.fromInt value)

@[expose] public def checkedConvert {α β : Type} [ToMathInt α] [Fixed β] (value : α) : Option β :=
  checkedFromInt (ToMathInt.toInt value)

@[expose] public def checkedAdd {α : Type} [Fixed α] (left right : α) : Option α :=
  checkedFromInt (ToMathInt.toInt left + ToMathInt.toInt right)

@[expose] public def checkedSubtract {α : Type} [Fixed α] (left right : α) : Option α :=
  checkedFromInt (ToMathInt.toInt left - ToMathInt.toInt right)

@[expose] public def checkedMultiply {α : Type} [Fixed α] (left right : α) : Option α :=
  checkedFromInt (ToMathInt.toInt left * ToMathInt.toInt right)

@[expose] public def checkedNegate {α : Type} [Fixed α] (value : α) : Option α :=
  checkedFromInt (-ToMathInt.toInt value)

@[expose] public def checkedQuotient {α : Type} [Fixed α] (left right : α) : Option α :=
  if ToMathInt.toInt right = 0 then none else checkedFromInt (Int.tdiv (ToMathInt.toInt left) (ToMathInt.toInt right))

@[expose] public def checkedAddInt64 (left right : Int64) : Option Int64 :=
  let value := left + right
  if (0 < right && value < left) || (right < 0 && left < value) then none else some value

@[expose] public def checkedSubtractInt64 (left right : Int64) : Option Int64 :=
  let value := left - right
  if (0 < right && left < value) || (right < 0 && value < left) then none else some value

@[expose] public def checkedNegateInt64 (value : Int64) : Option Int64 :=
  if value == (-9223372036854775808 : Int64) then none else some (-value)

public def magnitudeInt64 (value : Int64) : UInt64 :=
  let bits := value.toUInt64
  if value < 0 then 0 - bits else bits

public def signedMagnitudeInt64 (negative : Bool) (value : UInt64) : Int64 :=
  (if negative then 0 - value else value).toInt64

public def divideMagnitudeInt64 : Nat -> UInt64 -> UInt64 -> UInt64 -> UInt64 -> UInt64
  | 0, _, _, _, quotient => quotient
  | Nat.succ fuel, source, divisor, remainder, quotient =>
      let high := 9223372036854775808 <= source
      let source := source + source
      let remainder := remainder + remainder + if high then 1 else 0
      let quotient := quotient + quotient
      if divisor <= remainder then
        divideMagnitudeInt64 fuel source divisor (remainder - divisor) (quotient + 1)
      else
        divideMagnitudeInt64 fuel source divisor remainder quotient

@[expose] public def checkedQuotientInt64 (left right : Int64) : Option Int64 :=
  if right == 0 then none
  else if left == (-9223372036854775808 : Int64) && right == (-1 : Int64) then none
  else
    let negative := (left < 0) != (right < 0)
    some (signedMagnitudeInt64 negative
      (divideMagnitudeInt64 64 (magnitudeInt64 left) (magnitudeInt64 right) 0 0))

public def multiplyMagnitudeInt64 : Nat -> UInt64 -> UInt64 -> UInt64 -> Bool -> Option UInt64
  | 0, _, _, accumulator, _ => some accumulator
  | Nat.succ fuel, source, multiplicand, accumulator, negative =>
      let high := 9223372036854775808 <= source
      let limit := if negative then 9223372036854775808 else 9223372036854775807
      let halfLimit := if negative then 4611686018427387904 else 4611686018427387903
      if halfLimit < accumulator then none
      else
        let doubled := accumulator + accumulator
        if high then
          if limit < multiplicand || limit - multiplicand < doubled then none
          else multiplyMagnitudeInt64 fuel (source + source) multiplicand
            (doubled + multiplicand) negative
        else
          multiplyMagnitudeInt64 fuel (source + source) multiplicand doubled negative

@[expose] public def checkedMultiplyInt64 (left right : Int64) : Option Int64 :=
  let negative := (left < 0) != (right < 0)
  match multiplyMagnitudeInt64 64 (magnitudeInt64 right) (magnitudeInt64 left) 0 negative with
  | none => none
  | some value => some (signedMagnitudeInt64 negative value)

@[noinline] public def subtract {α : Type} [Sub α] (left right : α) : α := left - right
@[noinline] public def multiply {α : Type} [Mul α] (left right : α) : α := left * right
@[noinline] public def negate {α : Type} [Neg α] (value : α) : α := -value

public class Quotient (α : Type) where
  quotient : α -> α -> α
  remainder : α -> α -> α
  isZero : α -> Bool

public instance : Quotient Nat where
  quotient := Nat.div
  remainder := Nat.mod
  isZero := fun value => value == 0

public instance : Quotient Int where
  quotient := Int.tdiv
  remainder := Int.tmod
  isZero := fun value => value == 0

@[noinline] public def quotient {α : Type} [Quotient α] (left right zeroCase : α) : α :=
  if Quotient.isZero right then zeroCase else Quotient.quotient left right

@[noinline] public def remainder {α : Type} [Quotient α] (left right zeroCase : α) : α :=
  if Quotient.isZero right then zeroCase else Quotient.remainder left right

@[expose] public def bitAnd {α : Type} [Fixed α] (left right : α) : α := Fixed.bitAnd left right
@[expose] public def bitOr {α : Type} [Fixed α] (left right : α) : α := Fixed.bitOr left right
@[expose] public def bitXor {α : Type} [Fixed α] (left right : α) : α := Fixed.bitXor left right
@[expose] public def bitNot {α : Type} [Fixed α] (value : α) : α := Fixed.bitNot value
@[expose] public def shiftLeft {α : Type} [Fixed α] (value : α) (amount : UInt32) : Option α := Fixed.shiftLeft value amount
@[expose] public def shiftRight {α : Type} [Fixed α] (value : α) (amount : UInt32) : Option α := Fixed.shiftRight value amount

public class Appendable (α : Type) where append : α -> α -> α
public instance {α : Type} : Appendable (List α) where append := List.append
public instance : Appendable ByteArray where append := ByteArray.append
@[expose] public def append {α : Type} [Appendable α] (left right : α) : α := Appendable.append left right

public class Lengthable (α : Type) where length : α -> Nat
public instance {α : Type} : Lengthable (List α) where length := List.length
public instance : Lengthable ByteArray where length := ByteArray.size
public instance : Lengthable String where length := String.length
@[expose] public def length {α : Type} [Lengthable α] (value : α) : Nat := Lengthable.length value

@[expose] public def listIndex {α : Type} : List α -> Nat -> Option α
  | [], _ => none
  | head :: _, 0 => some head
  | _ :: tail, index + 1 => listIndex tail index

public class Indexable (α β : Type) where index : α -> Nat -> Option β
public instance {α : Type} : Indexable (List α) α where index := listIndex
public instance : Indexable ByteArray UInt8 where index := fun value offset => value.data[offset]?
@[noinline] public def index {α β : Type} [Indexable α β] (value : α) (offset : Nat) : Option β := Indexable.index value offset

public class Sliceable (α : Type) where slice : α -> Nat -> Nat -> Option α
public instance {α : Type} : Sliceable (List α) where
  slice := fun value start count => if start + count <= value.length then some ((value.drop start).take count) else none
public instance : Sliceable ByteArray where
  slice := fun value start count => if start + count <= value.size then some (value.extract start (start + count)) else none
@[noinline] public def slice {α : Type} [Sliceable α] (value : α) (start count : Nat) : Option α := Sliceable.slice value start count

@[noinline] public def utf8Encode (value : String) : ByteArray := value.toUTF8
@[noinline] public def utf8Decode (value : ByteArray) : Option String := String.fromUTF8? value
@[noinline] public def compareBytes (left right : ByteArray) : Ordering := compare left.toList right.toList
@[expose] public def equal {α : Type} [BEq α] (left right : α) : Bool := left == right

@[noinline] public def splitExact (value delimiter : String) (maximum : UInt32) : Option (List String) :=
  let fields := value.splitOn delimiter
  if delimiter.isEmpty || maximum.toNat < fields.length then none else some fields

@[noinline] public def join (values : List String) (delimiter : String) : String := delimiter.intercalate values

public class Decimal (α : Type) where
  parse : String -> Option α
  format : α -> String

public instance : Decimal Int where
  parse := fun value => match value.toInt? with | some parsed => if toString parsed = value then some parsed else none | none => none
  format := toString

public instance {α : Type} [Fixed α] [ToString α] : Decimal α where
  parse := fun value => match value.toInt? with | some parsed => if toString parsed = value then checkedFromInt parsed else none | none => none
  format := toString

@[noinline] public def parseDecimal {α : Type} [Decimal α] (value : String) : Option α := Decimal.parse value
@[noinline] public def formatDecimal {α : Type} [Decimal α] (value : α) : String := Decimal.format value

end LexLeanRuntime

public inductive AdministrationStage where
  | Provisional
  | Active

public structure AdministratorUser where
  user : String
  enabled : Bool

public structure AdministrationScope where
  scope : String
  parent : String
  inherits : Bool
  minimum : Nat
  quorum : Nat

public structure AdministratorGrant where
  scope : String
  user : String

public structure AdministrationPlan where
  root : String
  label : String
  stage : AdministrationStage
  users : List (AdministratorUser)
  scopes : List (AdministrationScope)
  grants : List (AdministratorGrant)

public structure AdministrationSnapshot where
  organization : String
  revision : Nat
  plan : AdministrationPlan

public structure AdministrationApproval where
  organization : String
  revision : Nat
  request : String
  proposalRef : String
  plan : AdministrationPlan
  user : String

public structure AdministrationRequest where
  organization : String
  revision : Nat
  request : String
  proposalRef : String
  plan : AdministrationPlan
  approvals : List (AdministrationApproval)

public inductive AdministrationError where
  | BadState
  | ResourceLimit
  | WrongOrganization
  | StaleRevision
  | RevisionExhausted
  | BadRequest
  | RootChanged
  | StageRollback
  | ScopeRemoval
  | BadProposal
  | NoChange
  | BadApproval
  | DuplicateApproval
  | OutOfScopeApproval
  | InsufficientApproval
  | CoverageLoss

@[expose] public def administrationActive (stage : AdministrationStage) : Bool := (match stage with | AdministrationStage.Provisional => false | AdministrationStage.Active => true)

@[expose] public def administrationBoundedText (value : String) (maximum : Nat) : Bool := ((Nat.blt (0) ((LexLeanRuntime.length ((LexLeanRuntime.utf8Encode (value) : ByteArray)) : Nat))) && ((Nat.ble ((LexLeanRuntime.length ((LexLeanRuntime.utf8Encode (value) : ByteArray)) : Nat)) (maximum)) && true))

@[expose] public def administrationMember : (user : String) -> (users : List (AdministratorUser)) -> Bool
  | _user, List.nil => false
  | user, List.cons head rest => ((LexLeanRuntime.equal (user) ((head).user) : Bool) || (administrationMember (user) (rest) || false))

@[expose] public def administrationEnabled : (user : String) -> (users : List (AdministratorUser)) -> Bool
  | _user, List.nil => false
  | user, List.cons head rest => (((LexLeanRuntime.equal (user) ((head).user) : Bool) && ((head).enabled && true)) || (administrationEnabled (user) (rest) || false))

@[expose] public def administrationFindScope : (scope : String) -> (scopes : List (AdministrationScope)) -> Option (AdministrationScope)
  | _scope, List.nil => Option.none
  | scope, List.cons head rest => (match (LexLeanRuntime.equal (scope) ((head).scope) : Bool) with | Bool.false => administrationFindScope (scope) (rest) | Bool.true => Option.some (head))

@[expose] public def administrationScopeExists (scope : String) (scopes : List (AdministrationScope)) : Bool := (match administrationFindScope (scope) (scopes) with | Option.none => false | Option.some _ => true)

@[expose] public def administrationGranted : (scope : String) -> (user : String) -> (grants : List (AdministratorGrant)) -> Bool
  | _scope, _user, List.nil => false
  | scope, user, List.cons head rest => (((LexLeanRuntime.equal (scope) ((head).scope) : Bool) && ((LexLeanRuntime.equal (user) ((head).user) : Bool) && true)) || (administrationGranted (scope) (user) (rest) || false))

@[expose] public def administrationUserGranted : (user : String) -> (grants : List (AdministratorGrant)) -> Bool
  | _user, List.nil => false
  | user, List.cons head rest => ((LexLeanRuntime.equal (user) ((head).user) : Bool) || (administrationUserGranted (user) (rest) || false))

@[expose] public def administrationUsersValid : (users : List (AdministratorUser)) -> Bool
  | List.nil => true
  | List.cons head rest => (administrationBoundedText ((head).user) (128) && ((!administrationMember ((head).user) (rest)) && (administrationUsersValid (rest) && true)))

@[expose] public def administrationScopesValid : (root : String) -> (scopes : List (AdministrationScope)) -> (all : List (AdministrationScope)) -> Bool
  | _root, List.nil, _all => true
  | root, List.cons head rest, all => (administrationBoundedText ((head).scope) (128) && ((!administrationScopeExists ((head).scope) (rest)) && ((Nat.ble (2) ((head).minimum)) && ((Nat.ble ((head).minimum) (64)) && ((Nat.ble (1) ((head).quorum)) && ((Nat.ble ((head).quorum) (64)) && ((match (LexLeanRuntime.equal ((head).scope) (root) : Bool) with | Bool.false => (administrationBoundedText ((head).parent) (128) && ((!(LexLeanRuntime.equal ((head).parent) ((head).scope) : Bool)) && (administrationScopeExists ((head).parent) (all) && true))) | Bool.true => ((LexLeanRuntime.equal ((head).parent) ("") : Bool) && ((!(head).inherits) && true))) && (administrationScopesValid (root) (rest) (all) && true))))))))

@[expose] public def administrationGrantsValid : (grants : List (AdministratorGrant)) -> (users : List (AdministratorUser)) -> (scopes : List (AdministrationScope)) -> Bool
  | List.nil, _users, _scopes => true
  | List.cons head rest, users, scopes => (administrationMember ((head).user) (users) && (administrationScopeExists ((head).scope) (scopes) && ((!administrationGranted ((head).scope) ((head).user) (rest)) && (administrationGrantsValid (rest) (users) (scopes) && true))))

@[expose] public def administrationRootReachable : (scope : String) -> (root : String) -> (scopes : List (AdministrationScope)) -> (fuel : Nat) -> Bool
  | _scope, _root, _scopes, Nat.zero => false
  | scope, root, scopes, Nat.succ fuelRest => (match (LexLeanRuntime.equal (scope) (root) : Bool) with | Bool.false => (match administrationFindScope (scope) (scopes) with | Option.none => false | Option.some found => administrationRootReachable ((found).parent) (root) (scopes) (fuelRest)) | Bool.true => true)

@[expose] public def administrationAllReachRoot : (root : String) -> (scopes : List (AdministrationScope)) -> (all : List (AdministrationScope)) -> Bool
  | _root, List.nil, _all => true
  | root, List.cons head rest, all => (administrationRootReachable ((head).scope) (root) (all) (64) && (administrationAllReachRoot (root) (rest) (all) && true))

@[expose] public def administrationPlanBounded (plan : AdministrationPlan) : Bool := (administrationBoundedText ((plan).root) (128) && (administrationBoundedText ((plan).label) (256) && ((Nat.ble ((LexLeanRuntime.length ((plan).users) : Nat)) (64)) && ((Nat.ble ((LexLeanRuntime.length ((plan).scopes) : Nat)) (64)) && ((Nat.ble ((LexLeanRuntime.length ((plan).grants) : Nat)) (256)) && true)))))

@[expose] public def administrationPlanValid (plan : AdministrationPlan) : Bool := (administrationPlanBounded (plan) && (administrationUsersValid ((plan).users) && (administrationScopesValid ((plan).root) ((plan).scopes) ((plan).scopes) && (administrationScopeExists ((plan).root) ((plan).scopes) && (administrationAllReachRoot ((plan).root) ((plan).scopes) ((plan).scopes) && (administrationGrantsValid ((plan).grants) ((plan).users) ((plan).scopes) && true))))))

@[expose] public def administrationAuthorizedAt : (scope : String) -> (user : String) -> (plan : AdministrationPlan) -> (fuel : Nat) -> Bool
  | _scope, _user, _plan, Nat.zero => false
  | scope, user, plan, Nat.succ fuelRest => (administrationEnabled (user) ((plan).users) && ((administrationGranted (scope) (user) ((plan).grants) || ((match administrationFindScope (scope) ((plan).scopes) with | Option.none => false | Option.some found => ((found).inherits && (administrationAuthorizedAt ((found).parent) (user) (plan) (fuelRest) && true))) || false)) && true))

@[expose] public def administrationAdministratorCount : (scope : String) -> (plan : AdministrationPlan) -> (users : List (AdministratorUser)) -> Nat
  | _scope, _plan, List.nil => 0
  | scope, plan, List.cons head rest => ((match administrationAuthorizedAt (scope) ((head).user) (plan) (64) with | Bool.false => 0 | Bool.true => 1) + administrationAdministratorCount (scope) (plan) (rest))

@[expose] public def administrationRetainedMinimum (scope : AdministrationScope) (full : Bool) : Nat := (match full with | Bool.false => 1 | Bool.true => (match (Nat.blt ((scope).minimum) (2)) with | Bool.false => (scope).minimum | Bool.true => 2))

@[expose] public def administrationCoverage : (plan : AdministrationPlan) -> (scopes : List (AdministrationScope)) -> (full : Bool) -> Bool
  | _plan, List.nil, _full => true
  | plan, List.cons head rest, full => ((Nat.ble (administrationRetainedMinimum (head) (full)) (administrationAdministratorCount ((head).scope) (plan) ((plan).users))) && ((Nat.ble ((head).quorum) (administrationAdministratorCount ((head).scope) (plan) ((plan).users))) && (administrationCoverage (plan) (rest) (full) && true)))

@[expose] public def administrationSameAdministratorUser (left : AdministratorUser) (right : AdministratorUser) : Bool := ((LexLeanRuntime.equal ((left).user) ((right).user) : Bool) && ((LexLeanRuntime.equal ((left).enabled) ((right).enabled) : Bool) && true))

@[expose] public def administrationSameAdministrationScope (left : AdministrationScope) (right : AdministrationScope) : Bool := ((LexLeanRuntime.equal ((left).scope) ((right).scope) : Bool) && ((LexLeanRuntime.equal ((left).parent) ((right).parent) : Bool) && ((LexLeanRuntime.equal ((left).inherits) ((right).inherits) : Bool) && ((LexLeanRuntime.equal ((left).minimum) ((right).minimum) : Bool) && ((LexLeanRuntime.equal ((left).quorum) ((right).quorum) : Bool) && true)))))

@[expose] public def administrationSameAdministratorGrant (left : AdministratorGrant) (right : AdministratorGrant) : Bool := ((LexLeanRuntime.equal ((left).scope) ((right).scope) : Bool) && ((LexLeanRuntime.equal ((left).user) ((right).user) : Bool) && true))

@[expose] public def administrationSameUsers : (left : List (AdministratorUser)) -> (right : List (AdministratorUser)) -> Bool
  | List.nil, right => (match right with | List.nil => true | List.cons _ _ => false)
  | List.cons head rest, right => (match right with | List.nil => false | List.cons other others => (administrationSameAdministratorUser (head) (other) && (administrationSameUsers (rest) (others) && true)))

@[expose] public def administrationSameScopes : (left : List (AdministrationScope)) -> (right : List (AdministrationScope)) -> Bool
  | List.nil, right => (match right with | List.nil => true | List.cons _ _ => false)
  | List.cons head rest, right => (match right with | List.nil => false | List.cons other others => (administrationSameAdministrationScope (head) (other) && (administrationSameScopes (rest) (others) && true)))

@[expose] public def administrationSameGrants : (left : List (AdministratorGrant)) -> (right : List (AdministratorGrant)) -> Bool
  | List.nil, right => (match right with | List.nil => true | List.cons _ _ => false)
  | List.cons head rest, right => (match right with | List.nil => false | List.cons other others => (administrationSameAdministratorGrant (head) (other) && (administrationSameGrants (rest) (others) && true)))

@[expose] public def administrationSamePlan (left : AdministrationPlan) (right : AdministrationPlan) : Bool := ((LexLeanRuntime.equal ((left).root) ((right).root) : Bool) && ((LexLeanRuntime.equal ((left).label) ((right).label) : Bool) && ((LexLeanRuntime.equal (administrationActive ((left).stage)) (administrationActive ((right).stage)) : Bool) && (administrationSameUsers ((left).users) ((right).users) && (administrationSameScopes ((left).scopes) ((right).scopes) && (administrationSameGrants ((left).grants) ((right).grants) && true))))))

@[expose] public def administrationScopesRetained : (scopes : List (AdministrationScope)) -> (after : List (AdministrationScope)) -> Bool
  | List.nil, _after => true
  | List.cons head rest, after => (administrationScopeExists ((head).scope) (after) && (administrationScopesRetained (rest) (after) && true))

@[expose] public def administrationUsersPreserved : (users : List (AdministratorUser)) -> (after : List (AdministratorUser)) -> Bool
  | List.nil, _after => true
  | List.cons head rest, after => (administrationMember ((head).user) (after) && (((!(head).enabled) || (administrationEnabled ((head).user) (after) || false)) && (administrationUsersPreserved (rest) (after) && true)))

@[expose] public def administrationGrantsPreserved : (grants : List (AdministratorGrant)) -> (after : List (AdministratorGrant)) -> Bool
  | List.nil, _after => true
  | List.cons head rest, after => (administrationGranted ((head).scope) ((head).user) (after) && (administrationGrantsPreserved (rest) (after) && true))

@[expose] public def administrationScopesUnchanged : (scopes : List (AdministrationScope)) -> (after : List (AdministrationScope)) -> Bool
  | List.nil, _after => true
  | List.cons head rest, after => ((match administrationFindScope ((head).scope) (after) with | Option.none => false | Option.some found => administrationSameAdministrationScope (head) (found)) && (administrationScopesUnchanged (rest) (after) && true))

@[expose] public def administrationDestructive (before : AdministrationPlan) (after : AdministrationPlan) : Bool := (!(administrationUsersPreserved ((before).users) ((after).users) && (administrationGrantsPreserved ((before).grants) ((after).grants) && (administrationScopesUnchanged ((before).scopes) ((after).scopes) && true))))

@[expose] public def administrationDirectUsersChanged : (scope : String) -> (before : AdministrationPlan) -> (after : AdministrationPlan) -> (users : List (AdministratorUser)) -> Bool
  | _scope, _before, _after, List.nil => false
  | scope, before, after, List.cons head rest => ((!(LexLeanRuntime.equal (administrationGranted (scope) ((head).user) ((before).grants)) (administrationGranted (scope) ((head).user) ((after).grants)) : Bool)) || (((administrationGranted (scope) ((head).user) ((before).grants) || (administrationGranted (scope) ((head).user) ((after).grants) || false)) && ((!(LexLeanRuntime.equal (administrationEnabled ((head).user) ((before).users)) (administrationEnabled ((head).user) ((after).users)) : Bool)) && true)) || (administrationDirectUsersChanged (scope) (before) (after) (rest) || false)))

@[expose] public def administrationDirectChanged (scope : String) (before : AdministrationPlan) (after : AdministrationPlan) : Bool := ((match administrationFindScope (scope) ((before).scopes) with | Option.none => true | Option.some oldScope => (match administrationFindScope (scope) ((after).scopes) with | Option.none => true | Option.some newScope => (!administrationSameAdministrationScope (oldScope) (newScope)))) || (administrationDirectUsersChanged (scope) (before) (after) ((before).users) || (administrationDirectUsersChanged (scope) (before) (after) ((after).users) || false)))

@[expose] public def administrationChangedAncestor : (scope : String) -> (before : AdministrationPlan) -> (after : AdministrationPlan) -> (graph : List (AdministrationScope)) -> (fuel : Nat) -> Bool
  | _scope, _before, _after, _graph, Nat.zero => false
  | scope, before, after, graph, Nat.succ fuelRest => (administrationDirectChanged (scope) (before) (after) || ((match administrationFindScope (scope) (graph) with | Option.none => false | Option.some found => ((!(LexLeanRuntime.equal ((found).parent) ("") : Bool)) && (administrationChangedAncestor ((found).parent) (before) (after) (graph) (fuelRest) && true))) || false))

@[expose] public def administrationAnyDirectChanged : (scopes : List (AdministrationScope)) -> (before : AdministrationPlan) -> (after : AdministrationPlan) -> Bool
  | List.nil, _before, _after => false
  | List.cons head rest, before, after => (administrationDirectChanged ((head).scope) (before) (after) || (administrationAnyDirectChanged (rest) (before) (after) || false))

@[expose] public def administrationUnscopedUserDelta : (users : List (AdministratorUser)) -> (before : AdministrationPlan) -> (after : AdministrationPlan) -> Bool
  | List.nil, _before, _after => false
  | List.cons head rest, before, after => (((!administrationUserGranted ((head).user) ((before).grants)) && ((!administrationUserGranted ((head).user) ((after).grants)) && (((!(LexLeanRuntime.equal (administrationMember ((head).user) ((before).users)) (administrationMember ((head).user) ((after).users)) : Bool)) || ((!(LexLeanRuntime.equal (administrationEnabled ((head).user) ((before).users)) (administrationEnabled ((head).user) ((after).users)) : Bool)) || false)) && true))) || (administrationUnscopedUserDelta (rest) (before) (after) || false))

@[expose] public def administrationAffected (scope : String) (before : AdministrationPlan) (after : AdministrationPlan) : Bool := ((!(LexLeanRuntime.equal (administrationActive ((before).stage)) (administrationActive ((after).stage)) : Bool)) || (((LexLeanRuntime.equal (scope) ((before).root) : Bool) && (((!(LexLeanRuntime.equal ((before).label) ((after).label) : Bool)) || (administrationUnscopedUserDelta ((before).users) (before) (after) || (administrationUnscopedUserDelta ((after).users) (before) (after) || (((!administrationAnyDirectChanged ((after).scopes) (before) (after)) && ((!administrationSamePlan (before) (after)) && true)) || false)))) && true)) || (administrationChangedAncestor (scope) (before) (after) ((before).scopes) (64) || (administrationChangedAncestor (scope) (before) (after) ((after).scopes) (64) || false))))

@[expose] public def administrationOldAnchor : (scope : String) -> (before : List (AdministrationScope)) -> (after : List (AdministrationScope)) -> (fuel : Nat) -> String
  | _scope, _before, _after, Nat.zero => ""
  | scope, before, after, Nat.succ fuelRest => (match administrationScopeExists (scope) (before) with | Bool.false => (match administrationFindScope (scope) (after) with | Option.none => "" | Option.some found => administrationOldAnchor ((found).parent) (before) (after) (fuelRest)) | Bool.true => scope)

@[expose] public def administrationPostCoverage : (before : AdministrationPlan) -> (after : AdministrationPlan) -> (scopes : List (AdministrationScope)) -> (destructive : Bool) -> Bool
  | _before, _after, List.nil, _destructive => true
  | before, after, List.cons head rest, destructive => ((Nat.ble (administrationRetainedMinimum (head) ((administrationActive ((after).stage) || ((destructive && (administrationAffected ((head).scope) (before) (after) && true)) || false)))) (administrationAdministratorCount ((head).scope) (after) ((after).users))) && ((Nat.ble ((head).quorum) (administrationAdministratorCount ((head).scope) (after) ((after).users))) && (administrationPostCoverage (before) (after) (rest) (destructive) && true)))

@[expose] public def administrationParentChanged (scope : AdministrationScope) (before : List (AdministrationScope)) : Bool := (match administrationFindScope ((scope).scope) (before) with | Option.none => true | Option.some found => (!(LexLeanRuntime.equal ((found).parent) ((scope).parent) : Bool)))

@[expose] public def administrationApprovalUserMember : (user : String) -> (approvals : List (AdministrationApproval)) -> Bool
  | _user, List.nil => false
  | user, List.cons head rest => ((LexLeanRuntime.equal (user) ((head).user) : Bool) || (administrationApprovalUserMember (user) (rest) || false))

@[expose] public def administrationApprovalsUnique : (approvals : List (AdministrationApproval)) -> Bool
  | List.nil => true
  | List.cons head rest => ((!administrationApprovalUserMember ((head).user) (rest)) && (administrationApprovalsUnique (rest) && true))

@[expose] public def administrationApprovalsBound : (request : AdministrationRequest) -> (approvals : List (AdministrationApproval)) -> Bool
  | _request, List.nil => true
  | request, List.cons head rest => ((LexLeanRuntime.equal ((head).organization) ((request).organization) : Bool) && ((LexLeanRuntime.equal ((head).revision) ((request).revision) : Bool) && ((LexLeanRuntime.equal ((head).request) ((request).request) : Bool) && ((LexLeanRuntime.equal ((head).proposalRef) ((request).proposalRef) : Bool) && (administrationSamePlan ((head).plan) ((request).plan) && (administrationApprovalsBound (request) (rest) && true))))))

@[expose] public def administrationApprovalCount : (scope : String) -> (before : AdministrationPlan) -> (approvals : List (AdministrationApproval)) -> Nat
  | _scope, _before, List.nil => 0
  | scope, before, List.cons head rest => ((match administrationAuthorizedAt (scope) ((head).user) (before) (64) with | Bool.false => 0 | Bool.true => 1) + administrationApprovalCount (scope) (before) (rest))

@[expose] public def administrationQuorumMet (scope : String) (before : AdministrationPlan) (approvals : List (AdministrationApproval)) : Bool := (match administrationFindScope (scope) ((before).scopes) with | Option.none => false | Option.some found => (Nat.ble ((found).quorum) (administrationApprovalCount (scope) (before) (approvals))))

@[expose] public def administrationScopeApproved (scope : AdministrationScope) (before : AdministrationPlan) (after : AdministrationPlan) (approvals : List (AdministrationApproval)) : Bool := (((!administrationAffected ((scope).scope) (before) (after)) || (administrationQuorumMet (administrationOldAnchor ((scope).scope) ((before).scopes) ((after).scopes) (64)) (before) (approvals) || false)) && (((!administrationParentChanged (scope) ((before).scopes)) || (administrationQuorumMet (administrationOldAnchor ((scope).parent) ((before).scopes) ((after).scopes) (64)) (before) (approvals) || false)) && true))

@[expose] public def administrationAllApproved : (scopes : List (AdministrationScope)) -> (before : AdministrationPlan) -> (after : AdministrationPlan) -> (approvals : List (AdministrationApproval)) -> Bool
  | List.nil, _before, _after, _approvals => true
  | List.cons head rest, before, after, approvals => (administrationScopeApproved (head) (before) (after) (approvals) && (administrationAllApproved (rest) (before) (after) (approvals) && true))

@[expose] public def administrationApprovalRelevant : (user : String) -> (scopes : List (AdministrationScope)) -> (before : AdministrationPlan) -> (after : AdministrationPlan) -> Bool
  | _user, List.nil, _before, _after => false
  | user, List.cons head rest, before, after => ((administrationAffected ((head).scope) (before) (after) && (administrationAuthorizedAt (administrationOldAnchor ((head).scope) ((before).scopes) ((after).scopes) (64)) (user) (before) (64) && true)) || ((administrationParentChanged (head) ((before).scopes) && (administrationAuthorizedAt (administrationOldAnchor ((head).parent) ((before).scopes) ((after).scopes) (64)) (user) (before) (64) && true)) || (administrationApprovalRelevant (user) (rest) (before) (after) || false)))

@[expose] public def administrationAllRelevant : (approvals : List (AdministrationApproval)) -> (before : AdministrationPlan) -> (after : AdministrationPlan) -> Bool
  | List.nil, _before, _after => true
  | List.cons head rest, before, after => (administrationApprovalRelevant ((head).user) ((after).scopes) (before) (after) && (administrationAllRelevant (rest) (before) (after) && true))

@[expose] public def administrationStateValid (state : AdministrationSnapshot) : Bool := (administrationBoundedText ((state).organization) (128) && ((Nat.ble ((state).revision) (4294967295)) && (administrationPlanValid ((state).plan) && (administrationCoverage ((state).plan) (((state).plan).scopes) (administrationActive (((state).plan).stage)) && true))))

@[expose] public def transitionAdministration (state : AdministrationSnapshot) (request : AdministrationRequest) : Except (AdministrationError) (AdministrationSnapshot) := (match administrationStateValid (state) with | Bool.false => Except.error (AdministrationError.BadState) | Bool.true => (match (administrationPlanBounded ((request).plan) && ((Nat.ble ((LexLeanRuntime.length ((request).approvals) : Nat)) (64)) && true)) with | Bool.false => Except.error (AdministrationError.ResourceLimit) | Bool.true => (match (LexLeanRuntime.equal ((state).organization) ((request).organization) : Bool) with | Bool.false => Except.error (AdministrationError.WrongOrganization) | Bool.true => (match (LexLeanRuntime.equal ((state).revision) ((request).revision) : Bool) with | Bool.false => Except.error (AdministrationError.StaleRevision) | Bool.true => (match (Nat.blt ((state).revision) (4294967295)) with | Bool.false => Except.error (AdministrationError.RevisionExhausted) | Bool.true => (match (administrationBoundedText ((request).request) (128) && (administrationBoundedText ((request).proposalRef) (128) && true)) with | Bool.false => Except.error (AdministrationError.BadRequest) | Bool.true => (match (LexLeanRuntime.equal (((state).plan).root) (((request).plan).root) : Bool) with | Bool.false => Except.error (AdministrationError.RootChanged) | Bool.true => (match ((!administrationActive (((state).plan).stage)) || (administrationActive (((request).plan).stage) || false)) with | Bool.false => Except.error (AdministrationError.StageRollback) | Bool.true => (match administrationScopesRetained (((state).plan).scopes) (((request).plan).scopes) with | Bool.false => Except.error (AdministrationError.ScopeRemoval) | Bool.true => (match administrationPlanValid ((request).plan) with | Bool.false => Except.error (AdministrationError.BadProposal) | Bool.true => (match (!administrationSamePlan ((state).plan) ((request).plan)) with | Bool.false => Except.error (AdministrationError.NoChange) | Bool.true => (match administrationApprovalsBound (request) ((request).approvals) with | Bool.false => Except.error (AdministrationError.BadApproval) | Bool.true => (match administrationApprovalsUnique ((request).approvals) with | Bool.false => Except.error (AdministrationError.DuplicateApproval) | Bool.true => (match administrationAllRelevant ((request).approvals) ((state).plan) ((request).plan) with | Bool.false => Except.error (AdministrationError.OutOfScopeApproval) | Bool.true => (match administrationAllApproved (((request).plan).scopes) ((state).plan) ((request).plan) ((request).approvals) with | Bool.false => Except.error (AdministrationError.InsufficientApproval) | Bool.true => (match administrationPostCoverage ((state).plan) ((request).plan) (((request).plan).scopes) (administrationDestructive ((state).plan) ((request).plan)) with | Bool.false => Except.error (AdministrationError.CoverageLoss) | Bool.true => Except.ok (({ organization := (state).organization, revision := ((state).revision + 1), plan := (request).plan } : AdministrationSnapshot))))))))))))))))))

@[expose] public def createAdministration (organization : String) (label : String) (creator : String) (root : String) : Except (AdministrationError) (AdministrationSnapshot) := (match (administrationBoundedText (organization) (128) && (administrationBoundedText (label) (256) && (administrationBoundedText (creator) (128) && (administrationBoundedText (root) (128) && true)))) with | Bool.false => Except.error (AdministrationError.BadRequest) | Bool.true => Except.ok (({ organization := organization, revision := 0, plan := ({ root := root, label := label, stage := AdministrationStage.Provisional, users := (({ user := creator, enabled := true } : AdministratorUser) :: ([] : List (AdministratorUser))), scopes := (({ scope := root, parent := "", inherits := false, minimum := 2, quorum := 1 } : AdministrationScope) :: ([] : List (AdministrationScope))), grants := (({ scope := root, user := creator } : AdministratorGrant) :: ([] : List (AdministratorGrant))) } : AdministrationPlan) } : AdministrationSnapshot)))

end PrismPM.Foundation.Organization.V1.Administration
