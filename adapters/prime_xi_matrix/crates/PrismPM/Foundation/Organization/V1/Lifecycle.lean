module
public import Init
public import PrismPM.Foundation.Organization.V1.Administration
set_option autoImplicit false
set_option maxRecDepth 100000
set_option maxHeartbeats 1000000000
namespace PrismPM.Foundation.Organization.V1.Lifecycle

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

public inductive OrganizationLifecycleError where
  | BadRegistry
  | BadRequest
  | WrongRegistry
  | StaleRevision
  | RevisionExhausted
  | ActorMismatch
  | DuplicateOrganization
  | DuplicateCreationRequest
  | RegistryFull
  | UnknownOrganization
  | WrongOrganization
  | AdministrationRejected (_ : PrismPM.Foundation.Organization.V1.Administration.AdministrationError)

public structure OrganizationEntry where
  creator : String
  creationRequest : String
  administration : PrismPM.Foundation.Organization.V1.Administration.AdministrationSnapshot

public structure OrganizationEntries where
  entries : List (OrganizationEntry)

public structure OrganizationRegistry where
  registry : String
  revision : Nat
  capacity : Nat
  entries : List (OrganizationEntry)

public structure OrganizationCreation where
  registry : String
  revision : Nat
  request : String
  actor : String
  organization : String
  root : String
  label : String

public structure OrganizationAdministration where
  registry : String
  revision : Nat
  actor : String
  organization : String
  administration : PrismPM.Foundation.Organization.V1.Administration.AdministrationRequest

@[expose] public def lifecycleEntryCount : (entries : List (OrganizationEntry)) -> Nat
  | List.nil => 0
  | List.cons _ tail => (1 + lifecycleEntryCount (tail))

@[expose] public def lifecycleHistoryRevision : (entries : List (OrganizationEntry)) -> Nat
  | List.nil => 0
  | List.cons head tail => ((1 + ((head).administration).revision) + lifecycleHistoryRevision (tail))

@[expose] public def lifecycleHasOrganization : (entries : List (OrganizationEntry)) -> (reference : String) -> Bool
  | List.nil, _reference => false
  | List.cons head tail, reference => ((LexLeanRuntime.equal (((head).administration).organization) (reference) : Bool) || (lifecycleHasOrganization (tail) (reference) || false))

@[expose] public def lifecycleHasCreationRequest : (entries : List (OrganizationEntry)) -> (reference : String) -> Bool
  | List.nil, _reference => false
  | List.cons head tail, reference => ((LexLeanRuntime.equal ((head).creationRequest) (reference) : Bool) || (lifecycleHasCreationRequest (tail) (reference) || false))

@[expose] public def lifecycleEntriesValid : (entries : List (OrganizationEntry)) -> Bool
  | List.nil => true
  | List.cons head tail => (PrismPM.Foundation.Organization.V1.Administration.administrationBoundedText ((head).creator) (128) && (PrismPM.Foundation.Organization.V1.Administration.administrationBoundedText ((head).creationRequest) (128) && (PrismPM.Foundation.Organization.V1.Administration.administrationStateValid ((head).administration) && ((!lifecycleHasOrganization (tail) (((head).administration).organization)) && ((!lifecycleHasCreationRequest (tail) ((head).creationRequest)) && (lifecycleEntriesValid (tail) && true))))))

@[expose] public def lifecycleRegistryValid (state : OrganizationRegistry) : Bool := (PrismPM.Foundation.Organization.V1.Administration.administrationBoundedText ((state).registry) (128) && ((Nat.blt (0) ((state).capacity)) && ((Nat.ble ((state).capacity) (64)) && ((Nat.ble ((state).revision) (4294967295)) && ((Nat.ble (lifecycleEntryCount ((state).entries)) ((state).capacity)) && (lifecycleEntriesValid ((state).entries) && ((Nat.beq (lifecycleHistoryRevision ((state).entries)) ((state).revision)) && true)))))))

@[expose] public def lifecycleAppend : (entries : List (OrganizationEntry)) -> (entry : OrganizationEntry) -> OrganizationEntries
  | List.nil, entry => ({ entries := (entry :: ([] : List (OrganizationEntry))) } : OrganizationEntries)
  | List.cons head tail, entry => ({ entries := (head :: (lifecycleAppend (tail) (entry)).entries) } : OrganizationEntries)

@[expose] public def lifecycleFind : (entries : List (OrganizationEntry)) -> (organization : String) -> Option (OrganizationEntry)
  | List.nil, _organization => Option.none
  | List.cons head tail, organization => (match (LexLeanRuntime.equal (((head).administration).organization) (organization) : Bool) with | Bool.false => lifecycleFind (tail) (organization) | Bool.true => Option.some (head))

@[expose] public def lifecycleReplace : (entries : List (OrganizationEntry)) -> (organization : String) -> (next : PrismPM.Foundation.Organization.V1.Administration.AdministrationSnapshot) -> OrganizationEntries
  | List.nil, _organization, _next => ({ entries := ([] : List (OrganizationEntry)) } : OrganizationEntries)
  | List.cons head tail, organization, next => (match (LexLeanRuntime.equal (((head).administration).organization) (organization) : Bool) with | Bool.false => ({ entries := (head :: (lifecycleReplace (tail) (organization) (next)).entries) } : OrganizationEntries) | Bool.true => ({ entries := (({ creator := (head).creator, creationRequest := (head).creationRequest, administration := next } : OrganizationEntry) :: tail) } : OrganizationEntries))

@[expose] public def emptyOrganizationRegistry (registry : String) (capacity : Nat) : Except (OrganizationLifecycleError) (OrganizationRegistry) := (match (PrismPM.Foundation.Organization.V1.Administration.administrationBoundedText (registry) (128) && ((Nat.blt (0) (capacity)) && ((Nat.ble (capacity) (64)) && true))) with | Bool.false => Except.error (OrganizationLifecycleError.BadRequest) | Bool.true => Except.ok (({ registry := registry, revision := 0, capacity := capacity, entries := ([] : List (OrganizationEntry)) } : OrganizationRegistry)))

@[expose] public def createOrganization (state : OrganizationRegistry) (account : String) (request : OrganizationCreation) : Except (OrganizationLifecycleError) (OrganizationRegistry) := (match lifecycleRegistryValid (state) with | Bool.false => Except.error (OrganizationLifecycleError.BadRegistry) | Bool.true => (match (PrismPM.Foundation.Organization.V1.Administration.administrationBoundedText (account) (128) && (PrismPM.Foundation.Organization.V1.Administration.administrationBoundedText ((request).registry) (128) && (PrismPM.Foundation.Organization.V1.Administration.administrationBoundedText ((request).actor) (128) && ((Nat.ble ((request).revision) (4294967295)) && true)))) with | Bool.false => Except.error (OrganizationLifecycleError.BadRequest) | Bool.true => (match (LexLeanRuntime.equal ((state).registry) ((request).registry) : Bool) with | Bool.false => Except.error (OrganizationLifecycleError.WrongRegistry) | Bool.true => (match (Nat.beq ((state).revision) ((request).revision)) with | Bool.false => Except.error (OrganizationLifecycleError.StaleRevision) | Bool.true => (match (Nat.blt ((state).revision) (4294967295)) with | Bool.false => Except.error (OrganizationLifecycleError.RevisionExhausted) | Bool.true => (match (LexLeanRuntime.equal (account) ((request).actor) : Bool) with | Bool.false => Except.error (OrganizationLifecycleError.ActorMismatch) | Bool.true => (match (PrismPM.Foundation.Organization.V1.Administration.administrationBoundedText ((request).request) (128) && (PrismPM.Foundation.Organization.V1.Administration.administrationBoundedText ((request).organization) (128) && (PrismPM.Foundation.Organization.V1.Administration.administrationBoundedText ((request).root) (128) && (PrismPM.Foundation.Organization.V1.Administration.administrationBoundedText ((request).label) (256) && true)))) with | Bool.false => Except.error (OrganizationLifecycleError.BadRequest) | Bool.true => (match (!lifecycleHasOrganization ((state).entries) ((request).organization)) with | Bool.false => Except.error (OrganizationLifecycleError.DuplicateOrganization) | Bool.true => (match (!lifecycleHasCreationRequest ((state).entries) ((request).request)) with | Bool.false => Except.error (OrganizationLifecycleError.DuplicateCreationRequest) | Bool.true => (match (Nat.blt (lifecycleEntryCount ((state).entries)) ((state).capacity)) with | Bool.false => Except.error (OrganizationLifecycleError.RegistryFull) | Bool.true => (match PrismPM.Foundation.Organization.V1.Administration.createAdministration ((request).organization) ((request).label) (account) ((request).root) with | Except.error error => Except.error (OrganizationLifecycleError.AdministrationRejected (error)) | Except.ok administration => Except.ok (({ registry := (state).registry, revision := ((state).revision + 1), capacity := (state).capacity, entries := (lifecycleAppend ((state).entries) (({ creator := account, creationRequest := (request).request, administration := administration } : OrganizationEntry))).entries } : OrganizationRegistry)))))))))))))

@[expose] public def lifecycleApplyAdministration (current : PrismPM.Foundation.Organization.V1.Administration.AdministrationSnapshot) (request : PrismPM.Foundation.Organization.V1.Administration.AdministrationRequest) : Except (PrismPM.Foundation.Organization.V1.Administration.AdministrationError) (PrismPM.Foundation.Organization.V1.Administration.AdministrationSnapshot) := PrismPM.Foundation.Organization.V1.Administration.transitionAdministration (current) (request)

@[expose] public def administerOrganization (state : OrganizationRegistry) (account : String) (request : OrganizationAdministration) : Except (OrganizationLifecycleError) (OrganizationRegistry) := (match lifecycleRegistryValid (state) with | Bool.false => Except.error (OrganizationLifecycleError.BadRegistry) | Bool.true => (match (PrismPM.Foundation.Organization.V1.Administration.administrationBoundedText (account) (128) && (PrismPM.Foundation.Organization.V1.Administration.administrationBoundedText ((request).registry) (128) && (PrismPM.Foundation.Organization.V1.Administration.administrationBoundedText ((request).actor) (128) && ((Nat.ble ((request).revision) (4294967295)) && true)))) with | Bool.false => Except.error (OrganizationLifecycleError.BadRequest) | Bool.true => (match (LexLeanRuntime.equal ((state).registry) ((request).registry) : Bool) with | Bool.false => Except.error (OrganizationLifecycleError.WrongRegistry) | Bool.true => (match (Nat.beq ((state).revision) ((request).revision)) with | Bool.false => Except.error (OrganizationLifecycleError.StaleRevision) | Bool.true => (match (Nat.blt ((state).revision) (4294967295)) with | Bool.false => Except.error (OrganizationLifecycleError.RevisionExhausted) | Bool.true => (match (LexLeanRuntime.equal (account) ((request).actor) : Bool) with | Bool.false => Except.error (OrganizationLifecycleError.ActorMismatch) | Bool.true => (match PrismPM.Foundation.Organization.V1.Administration.administrationBoundedText ((request).organization) (128) with | Bool.false => Except.error (OrganizationLifecycleError.BadRequest) | Bool.true => (match (LexLeanRuntime.equal ((request).organization) (((request).administration).organization) : Bool) with | Bool.false => Except.error (OrganizationLifecycleError.WrongOrganization) | Bool.true => (match lifecycleFind ((state).entries) ((request).organization) with | Option.none => Except.error (OrganizationLifecycleError.UnknownOrganization) | Option.some entry => (match lifecycleApplyAdministration ((entry).administration) ((request).administration) with | Except.error error => Except.error (OrganizationLifecycleError.AdministrationRejected (error)) | Except.ok next => Except.ok (({ registry := (state).registry, revision := ((state).revision + 1), capacity := (state).capacity, entries := (lifecycleReplace ((state).entries) ((request).organization) (next)).entries } : OrganizationRegistry))))))))))))

end PrismPM.Foundation.Organization.V1.Lifecycle
