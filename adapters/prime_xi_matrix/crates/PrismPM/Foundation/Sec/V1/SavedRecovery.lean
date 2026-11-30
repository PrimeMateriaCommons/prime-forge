module
public import Init
set_option autoImplicit false
set_option maxRecDepth 100000
set_option maxHeartbeats 1000000000
namespace PrismPM.Foundation.Sec.V1.SavedRecovery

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

public structure SavedCodeSlot where
  codeRef : ByteArray
  verifierCommitment : ByteArray
  consumed : Bool

public structure SavedCodeInventory where
  slots : List (SavedCodeSlot)

public structure CredentialBinding where
  scope : ByteArray
  account : ByteArray
  revision : Nat
  recoveryEpoch : Nat
  credentialRef : ByteArray
  authorizationRef : ByteArray

public structure SavedRecoveryState where
  binding : CredentialBinding
  enabled : Bool
  retentionCapacity : Nat
  slots : List (SavedCodeSlot)

public structure SavedRecoveryRequest where
  binding : CredentialBinding
  codeRef : ByteArray
  replacementCredentialRef : ByteArray

public structure AdmittedSavedRecovery where
  request : SavedRecoveryRequest
  matchedCommitment : ByteArray
  replacementCode : SavedCodeSlot

public structure SavedCodeReplacement where
  binding : CredentialBinding
  replacementCodes : List (SavedCodeSlot)

public structure AdmittedCodeReplacement where
  request : SavedCodeReplacement

public structure RecoveryNotificationIntent where
  scope : ByteArray
  account : ByteArray
  previousRevision : Nat
  revision : Nat
  previousEpoch : Nat
  recoveryEpoch : Nat
  credentialRef : ByteArray
  credentialsRecovered : Bool

public inductive SavedRecoveryError where
  | InvalidState
  | IdentityDisabled
  | WrongScope
  | WrongAccount
  | StaleRevision
  | StaleEpoch
  | CurrentCredentialMismatch
  | CurrentAuthorizationMismatch
  | InvalidRequest
  | EvidenceMismatch
  | UnknownCode
  | ConsumedCode
  | VerifierMismatch
  | ReusedCode
  | InvalidReplacement
  | RetentionExhausted
  | CounterExhausted

public inductive SavedRecoveryTransition where
  | Rejected (_ : SavedRecoveryError)
  | Accepted (_ : SavedRecoveryState) (_ : RecoveryNotificationIntent)

@[expose] public def recoveryBytesEqual (left : ByteArray) (right : ByteArray) : Bool := (LexLeanRuntime.equal ((LexLeanRuntime.compareBytes (left) (right) : Ordering)) ((LexLeanRuntime.compareBytes (ByteArray.mk #[0]) (ByteArray.mk #[0]) : Ordering)) : Bool)

@[expose] public def recoveryReferenceValid (value : ByteArray) : Bool := ((Nat.ble (1) ((LexLeanRuntime.length (value) : Nat))) && ((Nat.ble ((LexLeanRuntime.length (value) : Nat)) (128)) && true))

@[expose] public def savedCodeCount : (slots : List (SavedCodeSlot)) -> Nat
  | List.nil => 0
  | List.cons _ rest => (1 + savedCodeCount (rest))

@[expose] public def savedCodeConflicts : (slots : List (SavedCodeSlot)) -> (slot : SavedCodeSlot) -> Bool
  | List.nil, _slot => false
  | List.cons first rest, slot => (recoveryBytesEqual ((first).codeRef) ((slot).codeRef) || (recoveryBytesEqual ((first).verifierCommitment) ((slot).verifierCommitment) || (savedCodeConflicts (rest) (slot) || false)))

@[expose] public def savedCodesValid : (slots : List (SavedCodeSlot)) -> Bool
  | List.nil => true
  | List.cons first rest => (recoveryReferenceValid ((first).codeRef) && (recoveryReferenceValid ((first).verifierCommitment) && ((!savedCodeConflicts (rest) (first)) && (savedCodesValid (rest) && true))))

@[expose] public def savedCodesActive : (slots : List (SavedCodeSlot)) -> Bool
  | List.nil => true
  | List.cons first rest => ((!(first).consumed) && (savedCodesActive (rest) && true))

@[expose] public def savedCodesFresh : (fresh : List (SavedCodeSlot)) -> (previous : List (SavedCodeSlot)) -> Bool
  | List.nil, _previous => true
  | List.cons first rest, previous => ((!savedCodeConflicts (previous) (first)) && (savedCodesFresh (rest) (previous) && true))

@[expose] public def savedCodeFind : (slots : List (SavedCodeSlot)) -> (codeRef : ByteArray) -> Option (SavedCodeSlot)
  | List.nil, _codeRef => Option.none
  | List.cons first rest, codeRef => (match recoveryBytesEqual ((first).codeRef) (codeRef) with | Bool.false => savedCodeFind (rest) (codeRef) | Bool.true => Option.some (first))

@[expose] public def consumeSavedCode : (slots : List (SavedCodeSlot)) -> (codeRef : ByteArray) -> SavedCodeInventory
  | List.nil, _codeRef => ({ slots := ([] : List (SavedCodeSlot)) } : SavedCodeInventory)
  | List.cons first rest, codeRef => ({ slots := ((match recoveryBytesEqual ((first).codeRef) (codeRef) with | Bool.false => first | Bool.true => ({ codeRef := (first).codeRef, verifierCommitment := (first).verifierCommitment, consumed := true } : SavedCodeSlot)) :: (consumeSavedCode (rest) (codeRef)).slots) } : SavedCodeInventory)

@[expose] public def retireSavedCodes : (slots : List (SavedCodeSlot)) -> SavedCodeInventory
  | List.nil => ({ slots := ([] : List (SavedCodeSlot)) } : SavedCodeInventory)
  | List.cons first rest => ({ slots := (({ codeRef := (first).codeRef, verifierCommitment := (first).verifierCommitment, consumed := true } : SavedCodeSlot) :: (retireSavedCodes (rest)).slots) } : SavedCodeInventory)

@[expose] public def appendSavedCodes : (left : List (SavedCodeSlot)) -> (right : List (SavedCodeSlot)) -> SavedCodeInventory
  | List.nil, right => ({ slots := right } : SavedCodeInventory)
  | List.cons first rest, right => ({ slots := (first :: (appendSavedCodes (rest) (right)).slots) } : SavedCodeInventory)

@[expose] public def savedCodesEqual : (left : List (SavedCodeSlot)) -> (right : List (SavedCodeSlot)) -> Bool
  | List.nil, right => (match right with | List.nil => true | List.cons _ _ => false)
  | List.cons first rest, right => (match right with | List.nil => false | List.cons other tail => (recoveryBytesEqual ((first).codeRef) ((other).codeRef) && (recoveryBytesEqual ((first).verifierCommitment) ((other).verifierCommitment) && ((match (first).consumed with | Bool.false => (!(other).consumed) | Bool.true => (other).consumed) && (savedCodesEqual (rest) (tail) && true)))))

@[expose] public def credentialBindingValid (binding : CredentialBinding) : Bool := (recoveryReferenceValid ((binding).scope) && (recoveryReferenceValid ((binding).account) && (recoveryReferenceValid ((binding).credentialRef) && (recoveryReferenceValid ((binding).authorizationRef) && ((Nat.ble ((binding).revision) (4294967295)) && ((Nat.ble ((binding).recoveryEpoch) (4294967295)) && true))))))

@[expose] public def credentialBindingsEqual (left : CredentialBinding) (right : CredentialBinding) : Bool := (recoveryBytesEqual ((left).scope) ((right).scope) && (recoveryBytesEqual ((left).account) ((right).account) && (recoveryBytesEqual ((left).credentialRef) ((right).credentialRef) && (recoveryBytesEqual ((left).authorizationRef) ((right).authorizationRef) && ((Nat.beq ((left).revision) ((right).revision)) && ((Nat.beq ((left).recoveryEpoch) ((right).recoveryEpoch)) && true))))))

@[expose] public def savedRecoveryStateValid (state : SavedRecoveryState) : Bool := (credentialBindingValid ((state).binding) && ((Nat.ble (1) ((state).retentionCapacity)) && ((Nat.ble ((state).retentionCapacity) (256)) && ((Nat.ble (savedCodeCount ((state).slots)) ((state).retentionCapacity)) && (savedCodesValid ((state).slots) && true)))))

@[expose] public def savedRecoveryRequestsEqual (left : SavedRecoveryRequest) (right : SavedRecoveryRequest) : Bool := (credentialBindingsEqual ((left).binding) ((right).binding) && (recoveryBytesEqual ((left).codeRef) ((right).codeRef) && (recoveryBytesEqual ((left).replacementCredentialRef) ((right).replacementCredentialRef) && true)))

@[expose] public def savedCodeReplacementsEqual (left : SavedCodeReplacement) (right : SavedCodeReplacement) : Bool := (credentialBindingsEqual ((left).binding) ((right).binding) && (savedCodesEqual ((left).replacementCodes) ((right).replacementCodes) && true))

@[expose] public def recoverSavedCredential (state : SavedRecoveryState) (request : SavedRecoveryRequest) (admission : AdmittedSavedRecovery) : SavedRecoveryTransition := (match savedRecoveryStateValid (state) with | Bool.false => SavedRecoveryTransition.Rejected (SavedRecoveryError.InvalidState) | Bool.true => (match (state).enabled with | Bool.false => SavedRecoveryTransition.Rejected (SavedRecoveryError.IdentityDisabled) | Bool.true => (match recoveryBytesEqual (((state).binding).scope) (((request).binding).scope) with | Bool.false => SavedRecoveryTransition.Rejected (SavedRecoveryError.WrongScope) | Bool.true => (match recoveryBytesEqual (((state).binding).account) (((request).binding).account) with | Bool.false => SavedRecoveryTransition.Rejected (SavedRecoveryError.WrongAccount) | Bool.true => (match (Nat.beq (((state).binding).revision) (((request).binding).revision)) with | Bool.false => SavedRecoveryTransition.Rejected (SavedRecoveryError.StaleRevision) | Bool.true => (match (Nat.beq (((state).binding).recoveryEpoch) (((request).binding).recoveryEpoch)) with | Bool.false => SavedRecoveryTransition.Rejected (SavedRecoveryError.StaleEpoch) | Bool.true => (match recoveryBytesEqual (((state).binding).credentialRef) (((request).binding).credentialRef) with | Bool.false => SavedRecoveryTransition.Rejected (SavedRecoveryError.CurrentCredentialMismatch) | Bool.true => (match recoveryBytesEqual (((state).binding).authorizationRef) (((request).binding).authorizationRef) with | Bool.false => SavedRecoveryTransition.Rejected (SavedRecoveryError.CurrentAuthorizationMismatch) | Bool.true => (match (recoveryReferenceValid ((request).codeRef) && (recoveryReferenceValid ((request).replacementCredentialRef) && ((!recoveryBytesEqual ((request).replacementCredentialRef) (((state).binding).credentialRef)) && true))) with | Bool.false => SavedRecoveryTransition.Rejected (SavedRecoveryError.InvalidRequest) | Bool.true => (match savedRecoveryRequestsEqual (request) ((admission).request) with | Bool.false => SavedRecoveryTransition.Rejected (SavedRecoveryError.EvidenceMismatch) | Bool.true => (match savedCodeFind ((state).slots) ((request).codeRef) with | Option.none => SavedRecoveryTransition.Rejected (SavedRecoveryError.UnknownCode) | Option.some found => (match (!(found).consumed) with | Bool.false => SavedRecoveryTransition.Rejected (SavedRecoveryError.ConsumedCode) | Bool.true => (match recoveryBytesEqual ((found).verifierCommitment) ((admission).matchedCommitment) with | Bool.false => SavedRecoveryTransition.Rejected (SavedRecoveryError.VerifierMismatch) | Bool.true => (match (recoveryReferenceValid (((admission).replacementCode).codeRef) && (recoveryReferenceValid (((admission).replacementCode).verifierCommitment) && ((!((admission).replacementCode).consumed) && true))) with | Bool.false => SavedRecoveryTransition.Rejected (SavedRecoveryError.InvalidReplacement) | Bool.true => (match (!savedCodeConflicts ((state).slots) ((admission).replacementCode)) with | Bool.false => SavedRecoveryTransition.Rejected (SavedRecoveryError.ReusedCode) | Bool.true => (match (Nat.blt (savedCodeCount ((state).slots)) ((state).retentionCapacity)) with | Bool.false => SavedRecoveryTransition.Rejected (SavedRecoveryError.RetentionExhausted) | Bool.true => (match ((Nat.blt (((state).binding).revision) (4294967295)) && ((Nat.blt (((state).binding).recoveryEpoch) (4294967295)) && true)) with | Bool.false => SavedRecoveryTransition.Rejected (SavedRecoveryError.CounterExhausted) | Bool.true => SavedRecoveryTransition.Accepted (({ binding := ({ scope := ((state).binding).scope, account := ((state).binding).account, revision := (((state).binding).revision + 1), recoveryEpoch := (((state).binding).recoveryEpoch + 1), credentialRef := (request).replacementCredentialRef, authorizationRef := ((state).binding).authorizationRef } : CredentialBinding), enabled := (state).enabled, retentionCapacity := (state).retentionCapacity, slots := (appendSavedCodes ((consumeSavedCode ((state).slots) ((request).codeRef)).slots) (((admission).replacementCode :: ([] : List (SavedCodeSlot))))).slots } : SavedRecoveryState)) (({ scope := ((state).binding).scope, account := ((state).binding).account, previousRevision := ((state).binding).revision, revision := (((state).binding).revision + 1), previousEpoch := ((state).binding).recoveryEpoch, recoveryEpoch := (((state).binding).recoveryEpoch + 1), credentialRef := (request).replacementCredentialRef, credentialsRecovered := true } : RecoveryNotificationIntent)))))))))))))))))))

@[expose] public def replaceSavedCodes (state : SavedRecoveryState) (request : SavedCodeReplacement) (admission : AdmittedCodeReplacement) : SavedRecoveryTransition := (match savedRecoveryStateValid (state) with | Bool.false => SavedRecoveryTransition.Rejected (SavedRecoveryError.InvalidState) | Bool.true => (match (state).enabled with | Bool.false => SavedRecoveryTransition.Rejected (SavedRecoveryError.IdentityDisabled) | Bool.true => (match recoveryBytesEqual (((state).binding).scope) (((request).binding).scope) with | Bool.false => SavedRecoveryTransition.Rejected (SavedRecoveryError.WrongScope) | Bool.true => (match recoveryBytesEqual (((state).binding).account) (((request).binding).account) with | Bool.false => SavedRecoveryTransition.Rejected (SavedRecoveryError.WrongAccount) | Bool.true => (match (Nat.beq (((state).binding).revision) (((request).binding).revision)) with | Bool.false => SavedRecoveryTransition.Rejected (SavedRecoveryError.StaleRevision) | Bool.true => (match (Nat.beq (((state).binding).recoveryEpoch) (((request).binding).recoveryEpoch)) with | Bool.false => SavedRecoveryTransition.Rejected (SavedRecoveryError.StaleEpoch) | Bool.true => (match recoveryBytesEqual (((state).binding).credentialRef) (((request).binding).credentialRef) with | Bool.false => SavedRecoveryTransition.Rejected (SavedRecoveryError.CurrentCredentialMismatch) | Bool.true => (match recoveryBytesEqual (((state).binding).authorizationRef) (((request).binding).authorizationRef) with | Bool.false => SavedRecoveryTransition.Rejected (SavedRecoveryError.CurrentAuthorizationMismatch) | Bool.true => (match savedCodeReplacementsEqual (request) ((admission).request) with | Bool.false => SavedRecoveryTransition.Rejected (SavedRecoveryError.EvidenceMismatch) | Bool.true => (match ((Nat.blt (0) (savedCodeCount ((request).replacementCodes))) && (savedCodesValid ((request).replacementCodes) && (savedCodesActive ((request).replacementCodes) && true))) with | Bool.false => SavedRecoveryTransition.Rejected (SavedRecoveryError.InvalidReplacement) | Bool.true => (match savedCodesFresh ((request).replacementCodes) ((state).slots) with | Bool.false => SavedRecoveryTransition.Rejected (SavedRecoveryError.ReusedCode) | Bool.true => (match (Nat.ble ((savedCodeCount ((state).slots) + savedCodeCount ((request).replacementCodes))) ((state).retentionCapacity)) with | Bool.false => SavedRecoveryTransition.Rejected (SavedRecoveryError.RetentionExhausted) | Bool.true => (match (Nat.blt (((state).binding).recoveryEpoch) (4294967295)) with | Bool.false => SavedRecoveryTransition.Rejected (SavedRecoveryError.CounterExhausted) | Bool.true => SavedRecoveryTransition.Accepted (({ binding := ({ scope := ((state).binding).scope, account := ((state).binding).account, revision := ((state).binding).revision, recoveryEpoch := (((state).binding).recoveryEpoch + 1), credentialRef := ((state).binding).credentialRef, authorizationRef := ((state).binding).authorizationRef } : CredentialBinding), enabled := (state).enabled, retentionCapacity := (state).retentionCapacity, slots := (appendSavedCodes ((retireSavedCodes ((state).slots)).slots) ((request).replacementCodes)).slots } : SavedRecoveryState)) (({ scope := ((state).binding).scope, account := ((state).binding).account, previousRevision := ((state).binding).revision, revision := ((state).binding).revision, previousEpoch := ((state).binding).recoveryEpoch, recoveryEpoch := (((state).binding).recoveryEpoch + 1), credentialRef := ((state).binding).credentialRef, credentialsRecovered := false } : RecoveryNotificationIntent)))))))))))))))

end PrismPM.Foundation.Sec.V1.SavedRecovery
