module
public import Init
public import PrismPM.Foundation.Browser.Application.V1.Effects
public import PrismPM.Foundation.Bytes
set_option autoImplicit false
set_option maxRecDepth 100000
set_option maxHeartbeats 1000000000
namespace PrismPM.Foundation.Browser.Application.V1.OperationJournal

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

public structure JournalBinding where
  application : ByteArray
  manifest : ByteArray
  artifacts : ByteArray
  requestedPolicy : ByteArray
  effectivePolicy : ByteArray
  signingKey : ByteArray
  «namespace» : String
  head : String
  stagingHead : String
  maximumRecords : Nat

public structure JournalPayload where
  digest : ByteArray
  length : Nat
  chunks : List (ByteArray)

public structure JournalRecord where
  binding : JournalBinding
  revision : Nat
  previous : ByteArray
  journalSession : ByteArray
  operation : Nat
  runtimeSession : ByteArray
  runtimeOperation : Nat
  resource : String
  requestKind : Nat
  phase : Nat
  request : JournalPayload
  resultKind : Nat
  response : Option (JournalPayload)

public structure JournalState where
  binding : JournalBinding
  records : Nat
  nextOperation : Nat
  head : ByteArray
  pending : Option (JournalRecord)

public structure JournalChunk where
  offset : Nat
  length : Nat

public structure JournalPlan where
  chunks : List (JournalChunk)

public inductive JournalError where
  | BadBinding
  | BadRecord
  | BadState
  | BindingChanged
  | RecordLimit
  | RevisionMismatch
  | PredecessorMismatch
  | OperationOverflow
  | OperationMismatch
  | PendingOperation
  | MissingPending
  | TerminalMismatch

@[expose] public def journalRefValid (value : ByteArray) : Bool := (Nat.beq ((LexLeanRuntime.length (value) : Nat)) (32))

@[expose] public def journalBindingValid (value : JournalBinding) : Bool := (journalRefValid ((value).application) && (journalRefValid ((value).manifest) && (journalRefValid ((value).artifacts) && (journalRefValid ((value).requestedPolicy) && (journalRefValid ((value).effectivePolicy) && ((Nat.beq ((LexLeanRuntime.length ((value).signingKey) : Nat)) (65)) && (PrismPM.Foundation.Browser.Application.V1.Effects.effectNameValid ((value).«namespace») (0) && (PrismPM.Foundation.Browser.Application.V1.Effects.effectNameValid ((value).head) (0) && (PrismPM.Foundation.Browser.Application.V1.Effects.effectNameValid ((value).stagingHead) (0) && ((!(LexLeanRuntime.equal ((value).head) ((value).stagingHead) : Bool)) && ((Nat.ble (2) ((value).maximumRecords)) && ((Nat.ble ((value).maximumRecords) (1024)) && true))))))))))))

@[expose] public def journalBindingEqual (left : JournalBinding) (right : JournalBinding) : Bool := ((LexLeanRuntime.equal ((left).application) ((right).application) : Bool) && ((LexLeanRuntime.equal ((left).manifest) ((right).manifest) : Bool) && ((LexLeanRuntime.equal ((left).artifacts) ((right).artifacts) : Bool) && ((LexLeanRuntime.equal ((left).requestedPolicy) ((right).requestedPolicy) : Bool) && ((LexLeanRuntime.equal ((left).effectivePolicy) ((right).effectivePolicy) : Bool) && ((LexLeanRuntime.equal ((left).signingKey) ((right).signingKey) : Bool) && ((LexLeanRuntime.equal ((left).«namespace») ((right).«namespace») : Bool) && ((LexLeanRuntime.equal ((left).head) ((right).head) : Bool) && ((LexLeanRuntime.equal ((left).stagingHead) ((right).stagingHead) : Bool) && ((Nat.beq ((left).maximumRecords) ((right).maximumRecords)) && true))))))))))

@[expose] public def journalChunksValid : (chunks : List (ByteArray)) -> (remaining : Nat) -> Bool
  | List.nil, remaining => (Nat.beq (remaining) (0))
  | List.cons head tail, remaining => (journalRefValid (head) && ((Nat.blt (0) (remaining)) && ((match (Nat.ble (remaining) (1048576)) with | Bool.false => journalChunksValid (tail) ((LexLeanRuntime.subtract (remaining) (1048576) : Nat)) | Bool.true => journalChunksValid (tail) (0)) && true)))

@[expose] public def journalPayloadValid (value : JournalPayload) : Bool := (journalRefValid ((value).digest) && ((Nat.blt (0) ((value).length)) && ((Nat.ble ((value).length) (67108864)) && (journalChunksValid ((value).chunks) ((value).length) && true))))

@[expose] public def journalPayloadEqual (left : JournalPayload) (right : JournalPayload) : Bool := ((LexLeanRuntime.equal ((left).digest) ((right).digest) : Bool) && ((Nat.beq ((left).length) ((right).length)) && (PrismPM.Foundation.Browser.Application.V1.Effects.effectObjectsEqual ((left).chunks) ((right).chunks) && true)))

@[expose] public def journalRecordValid (value : JournalRecord) : Bool := (journalBindingValid ((value).binding) && ((Nat.blt (0) ((value).revision)) && ((Nat.ble ((value).revision) (1024)) && (journalRefValid ((value).previous) && (journalRefValid ((value).journalSession) && (journalRefValid ((value).runtimeSession) && ((Nat.blt ((value).operation) (4294967295)) && ((Nat.blt ((value).runtimeOperation) (4294967295)) && ((Nat.blt (0) ((LexLeanRuntime.length ((LexLeanRuntime.utf8Encode ((value).resource) : ByteArray)) : Nat))) && ((Nat.ble ((LexLeanRuntime.length ((LexLeanRuntime.utf8Encode ((value).resource) : ByteArray)) : Nat)) (128)) && ((Nat.ble ((value).requestKind) (7)) && ((Nat.ble ((value).phase) (2)) && (journalPayloadValid ((value).request) && ((match (Nat.beq ((value).phase) (0)) with | Bool.false => ((match (Nat.beq ((value).phase) (1)) with | Bool.false => (Nat.beq ((value).resultKind) (8)) | Bool.true => (Nat.beq ((value).resultKind) ((value).requestKind))) && ((match (value).response with | Option.none => false | Option.some payload => journalPayloadValid (payload)) && true)) | Bool.true => ((Nat.beq ((value).resultKind) (9)) && ((match (value).response with | Option.none => true | Option.some _ => false) && true))) && true))))))))))))))

@[expose] public def journalRecordRequestEqual (left : JournalRecord) (right : JournalRecord) : Bool := (journalBindingEqual ((left).binding) ((right).binding) && ((LexLeanRuntime.equal ((left).journalSession) ((right).journalSession) : Bool) && ((LexLeanRuntime.equal ((left).runtimeSession) ((right).runtimeSession) : Bool) && ((Nat.beq ((left).operation) ((right).operation)) && ((Nat.beq ((left).runtimeOperation) ((right).runtimeOperation)) && ((Nat.beq ((left).requestKind) ((right).requestKind)) && ((LexLeanRuntime.equal ((left).resource) ((right).resource) : Bool) && (journalPayloadEqual ((left).request) ((right).request) && true))))))))

@[expose] public def journalStateValid (value : JournalState) : Bool := (journalBindingValid ((value).binding) && ((Nat.ble ((value).records) (((value).binding).maximumRecords)) && ((Nat.ble ((value).nextOperation) (4294967295)) && (journalRefValid ((value).head) && ((match (Nat.beq ((value).records) (0)) with | Bool.false => true | Bool.true => (Nat.beq ((value).nextOperation) (0))) && ((match (value).pending with | Option.none => true | Option.some pending => (journalRecordValid (pending) && (journalBindingEqual ((pending).binding) ((value).binding) && ((Nat.beq ((pending).phase) (0)) && ((Nat.beq ((pending).revision) ((value).records)) && ((Nat.beq (((pending).operation + 1)) ((value).nextOperation)) && true)))))) && true))))))

@[expose] public def beginOperationJournal (binding : JournalBinding) (genesis : ByteArray) : Except (JournalError) (JournalState) := (match (journalBindingValid (binding) && (journalRefValid (genesis) && true)) with | Bool.false => Except.error (JournalError.BadBinding) | Bool.true => Except.ok (({ binding := binding, records := 0, nextOperation := 0, head := genesis, pending := Option.none } : JournalState)))

@[expose] public def appendOperationRecord (state : JournalState) (incoming : JournalRecord) (digest : ByteArray) : Except (JournalError) (JournalState) := (match journalStateValid (state) with | Bool.false => Except.error (JournalError.BadState) | Bool.true => (match (journalRecordValid (incoming) && (journalRefValid (digest) && true)) with | Bool.false => Except.error (JournalError.BadRecord) | Bool.true => (match journalBindingEqual ((state).binding) ((incoming).binding) with | Bool.false => Except.error (JournalError.BindingChanged) | Bool.true => (match (Nat.blt ((state).records) (((state).binding).maximumRecords)) with | Bool.false => Except.error (JournalError.RecordLimit) | Bool.true => (match (Nat.beq ((incoming).revision) (((state).records + 1))) with | Bool.false => Except.error (JournalError.RevisionMismatch) | Bool.true => (match (LexLeanRuntime.equal ((incoming).previous) ((state).head) : Bool) with | Bool.false => Except.error (JournalError.PredecessorMismatch) | Bool.true => (match (Nat.beq ((incoming).phase) (0)) with | Bool.false => (match (state).pending with | Option.none => Except.error (JournalError.MissingPending) | Option.some old => (match journalRecordRequestEqual (old) (incoming) with | Bool.false => Except.error (JournalError.TerminalMismatch) | Bool.true => Except.ok (({ binding := (state).binding, records := (incoming).revision, nextOperation := (state).nextOperation, head := digest, pending := Option.none } : JournalState)))) | Bool.true => (match (Nat.ble (((state).records + 2)) (((state).binding).maximumRecords)) with | Bool.false => Except.error (JournalError.RecordLimit) | Bool.true => (match (Nat.blt ((state).nextOperation) (4294967295)) with | Bool.false => Except.error (JournalError.OperationOverflow) | Bool.true => (match (Nat.beq ((incoming).operation) ((state).nextOperation)) with | Bool.false => Except.error (JournalError.OperationMismatch) | Bool.true => (match (state).pending with | Option.some _ => Except.error (JournalError.PendingOperation) | Option.none => Except.ok (({ binding := (state).binding, records := (incoming).revision, nextOperation := ((state).nextOperation + 1), head := digest, pending := Option.some (incoming) } : JournalState)))))))))))))

@[expose] public def journalOperationKind (value : PrismPM.Foundation.Browser.Application.V1.Effects.EffectOperation) : Nat := (match value with | PrismPM.Foundation.Browser.Application.V1.Effects.EffectOperation.InvokeGuest _ => 0 | PrismPM.Foundation.Browser.Application.V1.Effects.EffectOperation.RandomBytes _ => 1 | PrismPM.Foundation.Browser.Application.V1.Effects.EffectOperation.DigestBytes _ => 2 | PrismPM.Foundation.Browser.Application.V1.Effects.EffectOperation.SignBytes _ => 3 | PrismPM.Foundation.Browser.Application.V1.Effects.EffectOperation.VerifyBytes _ => 4 | PrismPM.Foundation.Browser.Application.V1.Effects.EffectOperation.ReadObject _ => 5 | PrismPM.Foundation.Browser.Application.V1.Effects.EffectOperation.ReadHead _ => 6 | PrismPM.Foundation.Browser.Application.V1.Effects.EffectOperation.Commit _ => 7)

@[expose] public def journalResultKind (value : PrismPM.Foundation.Browser.Application.V1.Effects.EffectResult) : Nat := (match value with | PrismPM.Foundation.Browser.Application.V1.Effects.EffectResult.GuestBytes _ => 0 | PrismPM.Foundation.Browser.Application.V1.Effects.EffectResult.RandomBytes _ => 1 | PrismPM.Foundation.Browser.Application.V1.Effects.EffectResult.Digest _ => 2 | PrismPM.Foundation.Browser.Application.V1.Effects.EffectResult.Signature _ => 3 | PrismPM.Foundation.Browser.Application.V1.Effects.EffectResult.Verification _ => 4 | PrismPM.Foundation.Browser.Application.V1.Effects.EffectResult.Object _ => 5 | PrismPM.Foundation.Browser.Application.V1.Effects.EffectResult.Head _ => 6 | PrismPM.Foundation.Browser.Application.V1.Effects.EffectResult.Committed _ => 7 | PrismPM.Foundation.Browser.Application.V1.Effects.EffectResult.Rejected _ => 8 | PrismPM.Foundation.Browser.Application.V1.Effects.EffectResult.Unknown => 9)

@[expose] public def journalRequestMatches (record : JournalRecord) (request : PrismPM.Foundation.Browser.Application.V1.Effects.EffectRequest) (manifest : PrismPM.Foundation.Browser.Application.V1.Effects.EffectManifest) : Bool := (PrismPM.Foundation.Browser.Application.V1.Effects.effectManifestValid (manifest) && (PrismPM.Foundation.Browser.Application.V1.Effects.effectRequestValid (request) (manifest) ((record).runtimeSession) && (journalRecordValid (record) && ((LexLeanRuntime.equal (((record).binding).application) ((request).application) : Bool) && ((LexLeanRuntime.equal (((record).binding).manifest) ((request).manifest) : Bool) && ((LexLeanRuntime.equal ((record).runtimeSession) ((request).session) : Bool) && ((Nat.beq ((record).runtimeOperation) ((request).operation)) && ((LexLeanRuntime.equal ((record).resource) ((request).resource) : Bool) && ((Nat.beq ((record).requestKind) (journalOperationKind ((request).effect))) && true)))))))))

@[expose] public def journalResultMatches (record : JournalRecord) (request : PrismPM.Foundation.Browser.Application.V1.Effects.EffectRequest) (response : PrismPM.Foundation.Browser.Application.V1.Effects.EffectResult) (manifest : PrismPM.Foundation.Browser.Application.V1.Effects.EffectManifest) : Bool := (journalRequestMatches (record) (request) (manifest) && ((Nat.blt (0) ((record).phase)) && ((Nat.beq ((record).resultKind) (journalResultKind (response))) && ((match PrismPM.Foundation.Browser.Application.V1.Effects.effectFindAdapter ((manifest).grants) ((record).resource) with | Option.none => false | Option.some adapter => PrismPM.Foundation.Browser.Application.V1.Effects.effectResultValid (response) (request) (adapter)) && true))))

@[expose] public def operationChunkPlan : (remaining : Nat) -> (offset : Nat) -> (fuel : Nat) -> JournalPlan
  | _remaining, _offset, Nat.zero => ({ chunks := List.nil } : JournalPlan)
  | remaining, offset, Nat.succ rest => (match (Nat.beq (remaining) (0)) with | Bool.false => ({ chunks := List.cons (({ offset := offset, length := (match (Nat.ble (remaining) (1048576)) with | Bool.false => 1048576 | Bool.true => remaining) } : JournalChunk)) ((operationChunkPlan ((LexLeanRuntime.subtract (remaining) (1048576) : Nat)) ((offset + 1048576)) (rest)).chunks) } : JournalPlan) | Bool.true => ({ chunks := List.nil } : JournalPlan))

end PrismPM.Foundation.Browser.Application.V1.OperationJournal
