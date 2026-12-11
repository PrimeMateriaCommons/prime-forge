module
public import Init
public import PrismPM.Foundation.Browser.Application.V1.EffectsWire
public import PrismPM.Foundation.Browser.Application.V1.OperationJournal
public import PrismPM.Foundation.Codec.Cbor.V1.Primitive
set_option autoImplicit false
set_option maxRecDepth 100000
set_option maxHeartbeats 1000000000
namespace PrismPM.Foundation.Browser.Application.V1.OperationJournalWire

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

public structure JournalWireReadJournalBinding where
  value : PrismPM.Foundation.Browser.Application.V1.OperationJournal.JournalBinding
  cursor : Nat

@[expose] public def readJournalWireJournalBinding (input : PrismPM.Foundation.Browser.Application.V1.EffectsWire.EffectWireInput) (cursor : Nat) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (JournalWireReadJournalBinding) := (match PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireReadArray (input) (cursor) (10) with | Except.error cause => Except.error (cause) | Except.ok array => (match (Nat.beq ((array).count) (10)) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.WrongType) | Bool.true => (match PrismPM.Foundation.Browser.Application.V1.EffectsWire.readEffectWireBytes (input) ((array).cursor) (65) with | Except.error cause => Except.error (cause) | Except.ok field0 => (match PrismPM.Foundation.Browser.Application.V1.EffectsWire.readEffectWireBytes (input) ((field0).cursor) (65) with | Except.error cause => Except.error (cause) | Except.ok field1 => (match PrismPM.Foundation.Browser.Application.V1.EffectsWire.readEffectWireBytes (input) ((field1).cursor) (65) with | Except.error cause => Except.error (cause) | Except.ok field2 => (match PrismPM.Foundation.Browser.Application.V1.EffectsWire.readEffectWireBytes (input) ((field2).cursor) (65) with | Except.error cause => Except.error (cause) | Except.ok field3 => (match PrismPM.Foundation.Browser.Application.V1.EffectsWire.readEffectWireBytes (input) ((field3).cursor) (65) with | Except.error cause => Except.error (cause) | Except.ok field4 => (match PrismPM.Foundation.Browser.Application.V1.EffectsWire.readEffectWireBytes (input) ((field4).cursor) (65) with | Except.error cause => Except.error (cause) | Except.ok field5 => (match PrismPM.Foundation.Browser.Application.V1.EffectsWire.readEffectWireText (input) ((field5).cursor) with | Except.error cause => Except.error (cause) | Except.ok field6 => (match PrismPM.Foundation.Browser.Application.V1.EffectsWire.readEffectWireText (input) ((field6).cursor) with | Except.error cause => Except.error (cause) | Except.ok field7 => (match PrismPM.Foundation.Browser.Application.V1.EffectsWire.readEffectWireText (input) ((field7).cursor) with | Except.error cause => Except.error (cause) | Except.ok field8 => (match PrismPM.Foundation.Browser.Application.V1.EffectsWire.readEffectWireNat (input) ((field8).cursor) with | Except.error cause => Except.error (cause) | Except.ok field9 => Except.ok (({ value := ({ application := (field0).value, manifest := (field1).value, artifacts := (field2).value, requestedPolicy := (field3).value, effectivePolicy := (field4).value, signingKey := (field5).value, «namespace» := (field6).value, head := (field7).value, stagingHead := (field8).value, maximumRecords := (field9).value } : PrismPM.Foundation.Browser.Application.V1.OperationJournal.JournalBinding), cursor := (field9).cursor } : JournalWireReadJournalBinding))))))))))))))

@[expose] public def writeJournalWireJournalBinding (value : PrismPM.Foundation.Browser.Application.V1.OperationJournal.JournalBinding) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray) := PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireJoin (PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireJoin (PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireJoin (PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireJoin (PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireJoin (PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireJoin (PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireJoin (PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireJoin (PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireJoin (PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireJoin (PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireJoin (Except.ok (ByteArray.mk #[])) (PrismPM.Foundation.Codec.Cbor.V1.Primitive.writeCborArrayHead (10) (PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireLimits))) (PrismPM.Foundation.Browser.Application.V1.EffectsWire.writeEffectWireBytes ((value).application))) (PrismPM.Foundation.Browser.Application.V1.EffectsWire.writeEffectWireBytes ((value).manifest))) (PrismPM.Foundation.Browser.Application.V1.EffectsWire.writeEffectWireBytes ((value).artifacts))) (PrismPM.Foundation.Browser.Application.V1.EffectsWire.writeEffectWireBytes ((value).requestedPolicy))) (PrismPM.Foundation.Browser.Application.V1.EffectsWire.writeEffectWireBytes ((value).effectivePolicy))) (PrismPM.Foundation.Browser.Application.V1.EffectsWire.writeEffectWireBytes ((value).signingKey))) (PrismPM.Foundation.Browser.Application.V1.EffectsWire.writeEffectWireText ((value).«namespace»))) (PrismPM.Foundation.Browser.Application.V1.EffectsWire.writeEffectWireText ((value).head))) (PrismPM.Foundation.Browser.Application.V1.EffectsWire.writeEffectWireText ((value).stagingHead))) (PrismPM.Foundation.Browser.Application.V1.EffectsWire.writeEffectWireNat ((value).maximumRecords))

public structure JournalWireReadJournalPayload where
  value : PrismPM.Foundation.Browser.Application.V1.OperationJournal.JournalPayload
  cursor : Nat

public structure JournalWireReadChunks where
  value : List (ByteArray)
  cursor : Nat

@[expose] public def readJournalChunkItems : (input : PrismPM.Foundation.Browser.Application.V1.EffectsWire.EffectWireInput) -> (cursor : Nat) -> (remaining : Nat) -> Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (JournalWireReadChunks)
  | _input, cursor, Nat.zero => Except.ok (({ value := List.nil, cursor := cursor } : JournalWireReadChunks))
  | input, cursor, Nat.succ rest => (match PrismPM.Foundation.Browser.Application.V1.EffectsWire.readEffectWireBytes (input) (cursor) (32) with | Except.error cause => Except.error (cause) | Except.ok head => (match readJournalChunkItems (input) ((head).cursor) (rest) with | Except.error cause => Except.error (cause) | Except.ok tail => Except.ok (({ value := List.cons ((head).value) ((tail).value), cursor := (tail).cursor } : JournalWireReadChunks))))

@[expose] public def readJournalWireChunks (input : PrismPM.Foundation.Browser.Application.V1.EffectsWire.EffectWireInput) (cursor : Nat) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (JournalWireReadChunks) := (match PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireReadArray (input) (cursor) (64) with | Except.error cause => Except.error (cause) | Except.ok array => readJournalChunkItems (input) ((array).cursor) ((array).count))

@[expose] public def writeJournalChunkItems : (value : List (ByteArray)) -> Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray)
  | List.nil => Except.ok (ByteArray.mk #[])
  | List.cons head tail => PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireJoin (PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireJoin (Except.ok (ByteArray.mk #[])) (PrismPM.Foundation.Browser.Application.V1.EffectsWire.writeEffectWireBytes (head))) (writeJournalChunkItems (tail))

@[expose] public def journalChunkCount : (value : List (ByteArray)) -> Nat
  | List.nil => 0
  | List.cons _ tail => (1 + journalChunkCount (tail))

@[expose] public def writeJournalWireChunks (value : List (ByteArray)) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray) := PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireJoin (PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireJoin (Except.ok (ByteArray.mk #[])) (PrismPM.Foundation.Codec.Cbor.V1.Primitive.writeCborArrayHead (journalChunkCount (value)) (PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireLimits))) (writeJournalChunkItems (value))

@[expose] public def readJournalWireJournalPayload (input : PrismPM.Foundation.Browser.Application.V1.EffectsWire.EffectWireInput) (cursor : Nat) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (JournalWireReadJournalPayload) := (match PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireReadArray (input) (cursor) (3) with | Except.error cause => Except.error (cause) | Except.ok array => (match (Nat.beq ((array).count) (3)) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.WrongType) | Bool.true => (match PrismPM.Foundation.Browser.Application.V1.EffectsWire.readEffectWireBytes (input) ((array).cursor) (65) with | Except.error cause => Except.error (cause) | Except.ok field0 => (match PrismPM.Foundation.Browser.Application.V1.EffectsWire.readEffectWireNat (input) ((field0).cursor) with | Except.error cause => Except.error (cause) | Except.ok field1 => (match readJournalWireChunks (input) ((field1).cursor) with | Except.error cause => Except.error (cause) | Except.ok field2 => Except.ok (({ value := ({ digest := (field0).value, length := (field1).value, chunks := (field2).value } : PrismPM.Foundation.Browser.Application.V1.OperationJournal.JournalPayload), cursor := (field2).cursor } : JournalWireReadJournalPayload)))))))

@[expose] public def writeJournalWireJournalPayload (value : PrismPM.Foundation.Browser.Application.V1.OperationJournal.JournalPayload) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray) := PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireJoin (PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireJoin (PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireJoin (PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireJoin (Except.ok (ByteArray.mk #[])) (PrismPM.Foundation.Codec.Cbor.V1.Primitive.writeCborArrayHead (3) (PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireLimits))) (PrismPM.Foundation.Browser.Application.V1.EffectsWire.writeEffectWireBytes ((value).digest))) (PrismPM.Foundation.Browser.Application.V1.EffectsWire.writeEffectWireNat ((value).length))) (writeJournalWireChunks ((value).chunks))

public structure JournalWireReadJournalRecord where
  value : PrismPM.Foundation.Browser.Application.V1.OperationJournal.JournalRecord
  cursor : Nat

public structure JournalWireReadJournalPayloadOption where
  value : Option (PrismPM.Foundation.Browser.Application.V1.OperationJournal.JournalPayload)
  cursor : Nat

@[expose] public def readJournalWireJournalPayloadOption (input : PrismPM.Foundation.Browser.Application.V1.EffectsWire.EffectWireInput) (cursor : Nat) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (JournalWireReadJournalPayloadOption) := (match PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireReadArray (input) (cursor) (2) with | Except.error cause => Except.error (cause) | Except.ok array => (match PrismPM.Foundation.Browser.Application.V1.EffectsWire.readEffectWireNat (input) ((array).cursor) with | Except.error cause => Except.error (cause) | Except.ok tag => (match (Nat.beq ((tag).value) (0)) with | Bool.false => (match (Nat.beq ((tag).value) (1)) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.WrongType) | Bool.true => (match (Nat.beq ((array).count) (2)) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.WrongType) | Bool.true => (match readJournalWireJournalPayload (input) ((tag).cursor) with | Except.error cause => Except.error (cause) | Except.ok child => Except.ok (({ value := Option.some ((child).value), cursor := (child).cursor } : JournalWireReadJournalPayloadOption))))) | Bool.true => (match (Nat.beq ((array).count) (1)) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.WrongType) | Bool.true => Except.ok (({ value := Option.none, cursor := (tag).cursor } : JournalWireReadJournalPayloadOption))))))

@[expose] public def writeJournalWireJournalPayloadOption (value : Option (PrismPM.Foundation.Browser.Application.V1.OperationJournal.JournalPayload)) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray) := (match value with | Option.none => PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireJoin (PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireJoin (Except.ok (ByteArray.mk #[])) (PrismPM.Foundation.Codec.Cbor.V1.Primitive.writeCborArrayHead (1) (PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireLimits))) (PrismPM.Foundation.Browser.Application.V1.EffectsWire.writeEffectWireNat (0)) | Option.some child => PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireJoin (PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireJoin (PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireJoin (Except.ok (ByteArray.mk #[])) (PrismPM.Foundation.Codec.Cbor.V1.Primitive.writeCborArrayHead (2) (PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireLimits))) (PrismPM.Foundation.Browser.Application.V1.EffectsWire.writeEffectWireNat (1))) (writeJournalWireJournalPayload (child)))

@[expose] public def readJournalWireJournalRecord (input : PrismPM.Foundation.Browser.Application.V1.EffectsWire.EffectWireInput) (cursor : Nat) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (JournalWireReadJournalRecord) := (match PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireReadArray (input) (cursor) (13) with | Except.error cause => Except.error (cause) | Except.ok array => (match (Nat.beq ((array).count) (13)) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.WrongType) | Bool.true => (match readJournalWireJournalBinding (input) ((array).cursor) with | Except.error cause => Except.error (cause) | Except.ok field0 => (match PrismPM.Foundation.Browser.Application.V1.EffectsWire.readEffectWireNat (input) ((field0).cursor) with | Except.error cause => Except.error (cause) | Except.ok field1 => (match PrismPM.Foundation.Browser.Application.V1.EffectsWire.readEffectWireBytes (input) ((field1).cursor) (65) with | Except.error cause => Except.error (cause) | Except.ok field2 => (match PrismPM.Foundation.Browser.Application.V1.EffectsWire.readEffectWireBytes (input) ((field2).cursor) (65) with | Except.error cause => Except.error (cause) | Except.ok field3 => (match PrismPM.Foundation.Browser.Application.V1.EffectsWire.readEffectWireNat (input) ((field3).cursor) with | Except.error cause => Except.error (cause) | Except.ok field4 => (match PrismPM.Foundation.Browser.Application.V1.EffectsWire.readEffectWireBytes (input) ((field4).cursor) (65) with | Except.error cause => Except.error (cause) | Except.ok field5 => (match PrismPM.Foundation.Browser.Application.V1.EffectsWire.readEffectWireNat (input) ((field5).cursor) with | Except.error cause => Except.error (cause) | Except.ok field6 => (match PrismPM.Foundation.Browser.Application.V1.EffectsWire.readEffectWireText (input) ((field6).cursor) with | Except.error cause => Except.error (cause) | Except.ok field7 => (match PrismPM.Foundation.Browser.Application.V1.EffectsWire.readEffectWireNat (input) ((field7).cursor) with | Except.error cause => Except.error (cause) | Except.ok field8 => (match PrismPM.Foundation.Browser.Application.V1.EffectsWire.readEffectWireNat (input) ((field8).cursor) with | Except.error cause => Except.error (cause) | Except.ok field9 => (match readJournalWireJournalPayload (input) ((field9).cursor) with | Except.error cause => Except.error (cause) | Except.ok field10 => (match PrismPM.Foundation.Browser.Application.V1.EffectsWire.readEffectWireNat (input) ((field10).cursor) with | Except.error cause => Except.error (cause) | Except.ok field11 => (match readJournalWireJournalPayloadOption (input) ((field11).cursor) with | Except.error cause => Except.error (cause) | Except.ok field12 => Except.ok (({ value := ({ binding := (field0).value, revision := (field1).value, previous := (field2).value, journalSession := (field3).value, operation := (field4).value, runtimeSession := (field5).value, runtimeOperation := (field6).value, resource := (field7).value, requestKind := (field8).value, phase := (field9).value, request := (field10).value, resultKind := (field11).value, response := (field12).value } : PrismPM.Foundation.Browser.Application.V1.OperationJournal.JournalRecord), cursor := (field12).cursor } : JournalWireReadJournalRecord)))))))))))))))))

@[expose] public def writeJournalWireJournalRecord (value : PrismPM.Foundation.Browser.Application.V1.OperationJournal.JournalRecord) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray) := PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireJoin (PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireJoin (PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireJoin (PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireJoin (PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireJoin (PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireJoin (PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireJoin (PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireJoin (PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireJoin (PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireJoin (PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireJoin (PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireJoin (PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireJoin (PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireJoin (Except.ok (ByteArray.mk #[])) (PrismPM.Foundation.Codec.Cbor.V1.Primitive.writeCborArrayHead (13) (PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireLimits))) (writeJournalWireJournalBinding ((value).binding))) (PrismPM.Foundation.Browser.Application.V1.EffectsWire.writeEffectWireNat ((value).revision))) (PrismPM.Foundation.Browser.Application.V1.EffectsWire.writeEffectWireBytes ((value).previous))) (PrismPM.Foundation.Browser.Application.V1.EffectsWire.writeEffectWireBytes ((value).journalSession))) (PrismPM.Foundation.Browser.Application.V1.EffectsWire.writeEffectWireNat ((value).operation))) (PrismPM.Foundation.Browser.Application.V1.EffectsWire.writeEffectWireBytes ((value).runtimeSession))) (PrismPM.Foundation.Browser.Application.V1.EffectsWire.writeEffectWireNat ((value).runtimeOperation))) (PrismPM.Foundation.Browser.Application.V1.EffectsWire.writeEffectWireText ((value).resource))) (PrismPM.Foundation.Browser.Application.V1.EffectsWire.writeEffectWireNat ((value).requestKind))) (PrismPM.Foundation.Browser.Application.V1.EffectsWire.writeEffectWireNat ((value).phase))) (writeJournalWireJournalPayload ((value).request))) (PrismPM.Foundation.Browser.Application.V1.EffectsWire.writeEffectWireNat ((value).resultKind))) (writeJournalWireJournalPayloadOption ((value).response))

public structure JournalWireReadJournalState where
  value : PrismPM.Foundation.Browser.Application.V1.OperationJournal.JournalState
  cursor : Nat

public structure JournalWireReadJournalRecordOption where
  value : Option (PrismPM.Foundation.Browser.Application.V1.OperationJournal.JournalRecord)
  cursor : Nat

@[expose] public def readJournalWireJournalRecordOption (input : PrismPM.Foundation.Browser.Application.V1.EffectsWire.EffectWireInput) (cursor : Nat) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (JournalWireReadJournalRecordOption) := (match PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireReadArray (input) (cursor) (2) with | Except.error cause => Except.error (cause) | Except.ok array => (match PrismPM.Foundation.Browser.Application.V1.EffectsWire.readEffectWireNat (input) ((array).cursor) with | Except.error cause => Except.error (cause) | Except.ok tag => (match (Nat.beq ((tag).value) (0)) with | Bool.false => (match (Nat.beq ((tag).value) (1)) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.WrongType) | Bool.true => (match (Nat.beq ((array).count) (2)) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.WrongType) | Bool.true => (match readJournalWireJournalRecord (input) ((tag).cursor) with | Except.error cause => Except.error (cause) | Except.ok child => Except.ok (({ value := Option.some ((child).value), cursor := (child).cursor } : JournalWireReadJournalRecordOption))))) | Bool.true => (match (Nat.beq ((array).count) (1)) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.WrongType) | Bool.true => Except.ok (({ value := Option.none, cursor := (tag).cursor } : JournalWireReadJournalRecordOption))))))

@[expose] public def writeJournalWireJournalRecordOption (value : Option (PrismPM.Foundation.Browser.Application.V1.OperationJournal.JournalRecord)) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray) := (match value with | Option.none => PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireJoin (PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireJoin (Except.ok (ByteArray.mk #[])) (PrismPM.Foundation.Codec.Cbor.V1.Primitive.writeCborArrayHead (1) (PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireLimits))) (PrismPM.Foundation.Browser.Application.V1.EffectsWire.writeEffectWireNat (0)) | Option.some child => PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireJoin (PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireJoin (PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireJoin (Except.ok (ByteArray.mk #[])) (PrismPM.Foundation.Codec.Cbor.V1.Primitive.writeCborArrayHead (2) (PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireLimits))) (PrismPM.Foundation.Browser.Application.V1.EffectsWire.writeEffectWireNat (1))) (writeJournalWireJournalRecord (child)))

@[expose] public def readJournalWireJournalState (input : PrismPM.Foundation.Browser.Application.V1.EffectsWire.EffectWireInput) (cursor : Nat) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (JournalWireReadJournalState) := (match PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireReadArray (input) (cursor) (5) with | Except.error cause => Except.error (cause) | Except.ok array => (match (Nat.beq ((array).count) (5)) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.WrongType) | Bool.true => (match readJournalWireJournalBinding (input) ((array).cursor) with | Except.error cause => Except.error (cause) | Except.ok field0 => (match PrismPM.Foundation.Browser.Application.V1.EffectsWire.readEffectWireNat (input) ((field0).cursor) with | Except.error cause => Except.error (cause) | Except.ok field1 => (match PrismPM.Foundation.Browser.Application.V1.EffectsWire.readEffectWireNat (input) ((field1).cursor) with | Except.error cause => Except.error (cause) | Except.ok field2 => (match PrismPM.Foundation.Browser.Application.V1.EffectsWire.readEffectWireBytes (input) ((field2).cursor) (65) with | Except.error cause => Except.error (cause) | Except.ok field3 => (match readJournalWireJournalRecordOption (input) ((field3).cursor) with | Except.error cause => Except.error (cause) | Except.ok field4 => Except.ok (({ value := ({ binding := (field0).value, records := (field1).value, nextOperation := (field2).value, head := (field3).value, pending := (field4).value } : PrismPM.Foundation.Browser.Application.V1.OperationJournal.JournalState), cursor := (field4).cursor } : JournalWireReadJournalState)))))))))

@[expose] public def writeJournalWireJournalState (value : PrismPM.Foundation.Browser.Application.V1.OperationJournal.JournalState) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray) := PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireJoin (PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireJoin (PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireJoin (PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireJoin (PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireJoin (PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireJoin (Except.ok (ByteArray.mk #[])) (PrismPM.Foundation.Codec.Cbor.V1.Primitive.writeCborArrayHead (5) (PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireLimits))) (writeJournalWireJournalBinding ((value).binding))) (PrismPM.Foundation.Browser.Application.V1.EffectsWire.writeEffectWireNat ((value).records))) (PrismPM.Foundation.Browser.Application.V1.EffectsWire.writeEffectWireNat ((value).nextOperation))) (PrismPM.Foundation.Browser.Application.V1.EffectsWire.writeEffectWireBytes ((value).head))) (writeJournalWireJournalRecordOption ((value).pending))

@[expose] public def journalErrorNumber (value : PrismPM.Foundation.Browser.Application.V1.OperationJournal.JournalError) : Nat := (match value with | PrismPM.Foundation.Browser.Application.V1.OperationJournal.JournalError.BadBinding => 0 | PrismPM.Foundation.Browser.Application.V1.OperationJournal.JournalError.BadRecord => 1 | PrismPM.Foundation.Browser.Application.V1.OperationJournal.JournalError.BadState => 2 | PrismPM.Foundation.Browser.Application.V1.OperationJournal.JournalError.BindingChanged => 3 | PrismPM.Foundation.Browser.Application.V1.OperationJournal.JournalError.RecordLimit => 4 | PrismPM.Foundation.Browser.Application.V1.OperationJournal.JournalError.RevisionMismatch => 5 | PrismPM.Foundation.Browser.Application.V1.OperationJournal.JournalError.PredecessorMismatch => 6 | PrismPM.Foundation.Browser.Application.V1.OperationJournal.JournalError.OperationOverflow => 7 | PrismPM.Foundation.Browser.Application.V1.OperationJournal.JournalError.OperationMismatch => 8 | PrismPM.Foundation.Browser.Application.V1.OperationJournal.JournalError.PendingOperation => 9 | PrismPM.Foundation.Browser.Application.V1.OperationJournal.JournalError.MissingPending => 10 | PrismPM.Foundation.Browser.Application.V1.OperationJournal.JournalError.TerminalMismatch => 11)

@[expose] public def dispatchJournalWire (input : PrismPM.Foundation.Browser.Application.V1.EffectsWire.EffectWireInput) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray) := (match PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireReadArray (input) (0) (6) with | Except.error cause => Except.error (cause) | Except.ok array => (match PrismPM.Foundation.Browser.Application.V1.EffectsWire.readEffectWireNat (input) ((array).cursor) with | Except.error cause => Except.error (cause) | Except.ok version => (match (Nat.beq ((version).value) (1)) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.WrongType) | Bool.true => (match PrismPM.Foundation.Browser.Application.V1.EffectsWire.readEffectWireNat (input) ((version).cursor) with | Except.error cause => Except.error (cause) | Except.ok operation => (match (Nat.beq ((operation).value) (0)) with | Bool.false => (match (Nat.beq ((operation).value) (1)) with | Bool.false => (match (Nat.beq ((operation).value) (2)) with | Bool.false => (match (Nat.beq ((operation).value) (3)) with | Bool.false => (match (Nat.beq ((operation).value) (4)) with | Bool.false => (match (Nat.beq ((operation).value) (5)) with | Bool.false => (match (Nat.beq ((operation).value) (6)) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.WrongType) | Bool.true => (match (Nat.beq ((array).count) (3)) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.WrongType) | Bool.true => (match readJournalWireJournalPayload (input) ((operation).cursor) with | Except.error cause => Except.error (cause) | Except.ok field0 => (match (Nat.beq ((field0).cursor) ((LexLeanRuntime.length ((input).bytes) : Nat))) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.TrailingInput) | Bool.true => (match PrismPM.Foundation.Browser.Application.V1.OperationJournal.journalPayloadValid ((field0).value) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.WrongType) | Bool.true => PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireJoin (PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireJoin (PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireJoin (PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireJoin (Except.ok (ByteArray.mk #[])) (PrismPM.Foundation.Codec.Cbor.V1.Primitive.writeCborArrayHead (3) (PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireLimits))) (PrismPM.Foundation.Browser.Application.V1.EffectsWire.writeEffectWireNat (1))) (PrismPM.Foundation.Browser.Application.V1.EffectsWire.writeEffectWireNat (0))) (writeJournalWireJournalPayload ((field0).value))))))) | Bool.true => (match (Nat.beq ((array).count) (6)) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.WrongType) | Bool.true => (match readJournalWireJournalRecord (input) ((operation).cursor) with | Except.error cause => Except.error (cause) | Except.ok field0 => (match PrismPM.Foundation.Browser.Application.V1.EffectsWire.readEffectWireEffectRequest (input) ((field0).cursor) with | Except.error cause => Except.error (cause) | Except.ok field1 => (match PrismPM.Foundation.Browser.Application.V1.EffectsWire.readEffectWireEffectResult (input) ((field1).cursor) with | Except.error cause => Except.error (cause) | Except.ok field2 => (match PrismPM.Foundation.Browser.Application.V1.EffectsWire.readEffectWireEffectManifest (input) ((field2).cursor) with | Except.error cause => Except.error (cause) | Except.ok field3 => (match (Nat.beq ((field3).cursor) ((LexLeanRuntime.length ((input).bytes) : Nat))) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.TrailingInput) | Bool.true => PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireJoin (PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireJoin (PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireJoin (PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireJoin (Except.ok (ByteArray.mk #[])) (PrismPM.Foundation.Codec.Cbor.V1.Primitive.writeCborArrayHead (3) (PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireLimits))) (PrismPM.Foundation.Browser.Application.V1.EffectsWire.writeEffectWireNat (1))) (PrismPM.Foundation.Browser.Application.V1.EffectsWire.writeEffectWireNat (0))) (PrismPM.Foundation.Browser.Application.V1.EffectsWire.writeEffectWireBool (PrismPM.Foundation.Browser.Application.V1.OperationJournal.journalResultMatches ((field0).value) ((field1).value) ((field2).value) ((field3).value)))))))))) | Bool.true => (match (Nat.beq ((array).count) (5)) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.WrongType) | Bool.true => (match readJournalWireJournalRecord (input) ((operation).cursor) with | Except.error cause => Except.error (cause) | Except.ok field0 => (match PrismPM.Foundation.Browser.Application.V1.EffectsWire.readEffectWireEffectRequest (input) ((field0).cursor) with | Except.error cause => Except.error (cause) | Except.ok field1 => (match PrismPM.Foundation.Browser.Application.V1.EffectsWire.readEffectWireEffectManifest (input) ((field1).cursor) with | Except.error cause => Except.error (cause) | Except.ok field2 => (match (Nat.beq ((field2).cursor) ((LexLeanRuntime.length ((input).bytes) : Nat))) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.TrailingInput) | Bool.true => PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireJoin (PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireJoin (PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireJoin (PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireJoin (Except.ok (ByteArray.mk #[])) (PrismPM.Foundation.Codec.Cbor.V1.Primitive.writeCborArrayHead (3) (PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireLimits))) (PrismPM.Foundation.Browser.Application.V1.EffectsWire.writeEffectWireNat (1))) (PrismPM.Foundation.Browser.Application.V1.EffectsWire.writeEffectWireNat (0))) (PrismPM.Foundation.Browser.Application.V1.EffectsWire.writeEffectWireBool (PrismPM.Foundation.Browser.Application.V1.OperationJournal.journalRequestMatches ((field0).value) ((field1).value) ((field2).value))))))))) | Bool.true => (match (Nat.beq ((array).count) (3)) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.WrongType) | Bool.true => (match readJournalWireJournalBinding (input) ((operation).cursor) with | Except.error cause => Except.error (cause) | Except.ok field0 => (match (Nat.beq ((field0).cursor) ((LexLeanRuntime.length ((input).bytes) : Nat))) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.TrailingInput) | Bool.true => (match PrismPM.Foundation.Browser.Application.V1.OperationJournal.journalBindingValid ((field0).value) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.WrongType) | Bool.true => PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireJoin (PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireJoin (PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireJoin (PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireJoin (Except.ok (ByteArray.mk #[])) (PrismPM.Foundation.Codec.Cbor.V1.Primitive.writeCborArrayHead (3) (PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireLimits))) (PrismPM.Foundation.Browser.Application.V1.EffectsWire.writeEffectWireNat (1))) (PrismPM.Foundation.Browser.Application.V1.EffectsWire.writeEffectWireNat (0))) (writeJournalWireJournalBinding ((field0).value))))))) | Bool.true => (match (Nat.beq ((array).count) (3)) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.WrongType) | Bool.true => (match readJournalWireJournalRecord (input) ((operation).cursor) with | Except.error cause => Except.error (cause) | Except.ok field0 => (match (Nat.beq ((field0).cursor) ((LexLeanRuntime.length ((input).bytes) : Nat))) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.TrailingInput) | Bool.true => (match PrismPM.Foundation.Browser.Application.V1.OperationJournal.journalRecordValid ((field0).value) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.WrongType) | Bool.true => PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireJoin (PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireJoin (PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireJoin (PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireJoin (Except.ok (ByteArray.mk #[])) (PrismPM.Foundation.Codec.Cbor.V1.Primitive.writeCborArrayHead (3) (PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireLimits))) (PrismPM.Foundation.Browser.Application.V1.EffectsWire.writeEffectWireNat (1))) (PrismPM.Foundation.Browser.Application.V1.EffectsWire.writeEffectWireNat (0))) (writeJournalWireJournalRecord ((field0).value))))))) | Bool.true => (match (Nat.beq ((array).count) (5)) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.WrongType) | Bool.true => (match readJournalWireJournalState (input) ((operation).cursor) with | Except.error cause => Except.error (cause) | Except.ok field0 => (match readJournalWireJournalRecord (input) ((field0).cursor) with | Except.error cause => Except.error (cause) | Except.ok field1 => (match PrismPM.Foundation.Browser.Application.V1.EffectsWire.readEffectWireBytes (input) ((field1).cursor) (32) with | Except.error cause => Except.error (cause) | Except.ok field2 => (match (Nat.beq ((field2).cursor) ((LexLeanRuntime.length ((input).bytes) : Nat))) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.TrailingInput) | Bool.true => (match PrismPM.Foundation.Browser.Application.V1.OperationJournal.appendOperationRecord ((field0).value) ((field1).value) ((field2).value) with | Except.error cause => PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireJoin (PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireJoin (PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireJoin (PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireJoin (Except.ok (ByteArray.mk #[])) (PrismPM.Foundation.Codec.Cbor.V1.Primitive.writeCborArrayHead (3) (PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireLimits))) (PrismPM.Foundation.Browser.Application.V1.EffectsWire.writeEffectWireNat (1))) (PrismPM.Foundation.Browser.Application.V1.EffectsWire.writeEffectWireNat (1))) (PrismPM.Foundation.Browser.Application.V1.EffectsWire.writeEffectWireNat (journalErrorNumber (cause))) | Except.ok state => PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireJoin (PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireJoin (PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireJoin (PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireJoin (Except.ok (ByteArray.mk #[])) (PrismPM.Foundation.Codec.Cbor.V1.Primitive.writeCborArrayHead (3) (PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireLimits))) (PrismPM.Foundation.Browser.Application.V1.EffectsWire.writeEffectWireNat (1))) (PrismPM.Foundation.Browser.Application.V1.EffectsWire.writeEffectWireNat (0))) (writeJournalWireJournalState (state))))))))) | Bool.true => (match (Nat.beq ((array).count) (4)) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.WrongType) | Bool.true => (match readJournalWireJournalBinding (input) ((operation).cursor) with | Except.error cause => Except.error (cause) | Except.ok field0 => (match PrismPM.Foundation.Browser.Application.V1.EffectsWire.readEffectWireBytes (input) ((field0).cursor) (32) with | Except.error cause => Except.error (cause) | Except.ok field1 => (match (Nat.beq ((field1).cursor) ((LexLeanRuntime.length ((input).bytes) : Nat))) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.TrailingInput) | Bool.true => (match PrismPM.Foundation.Browser.Application.V1.OperationJournal.beginOperationJournal ((field0).value) ((field1).value) with | Except.error cause => PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireJoin (PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireJoin (PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireJoin (PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireJoin (Except.ok (ByteArray.mk #[])) (PrismPM.Foundation.Codec.Cbor.V1.Primitive.writeCborArrayHead (3) (PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireLimits))) (PrismPM.Foundation.Browser.Application.V1.EffectsWire.writeEffectWireNat (1))) (PrismPM.Foundation.Browser.Application.V1.EffectsWire.writeEffectWireNat (1))) (PrismPM.Foundation.Browser.Application.V1.EffectsWire.writeEffectWireNat (journalErrorNumber (cause))) | Except.ok state => PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireJoin (PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireJoin (PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireJoin (PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireJoin (Except.ok (ByteArray.mk #[])) (PrismPM.Foundation.Codec.Cbor.V1.Primitive.writeCborArrayHead (3) (PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireLimits))) (PrismPM.Foundation.Browser.Application.V1.EffectsWire.writeEffectWireNat (1))) (PrismPM.Foundation.Browser.Application.V1.EffectsWire.writeEffectWireNat (0))) (writeJournalWireJournalState (state))))))))))))

@[expose] public def journalWireBytes (input : ByteArray) : ByteArray := (match (Nat.ble ((LexLeanRuntime.length (input) : Nat)) (67108864)) with | Bool.false => ByteArray.mk #[131, 1, 2, 6] | Bool.true => (match dispatchJournalWire (({ bytes := input } : PrismPM.Foundation.Browser.Application.V1.EffectsWire.EffectWireInput)) with | Except.error cause => PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireErrorBytes (cause) | Except.ok output => output))

@[expose] public def writeJournalPlanItems : (chunks : List (PrismPM.Foundation.Browser.Application.V1.OperationJournal.JournalChunk)) -> Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray)
  | List.nil => Except.ok (ByteArray.mk #[])
  | List.cons head tail => PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireJoin (PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireJoin (Except.ok (ByteArray.mk #[])) (PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireJoin (PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireJoin (PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireJoin (Except.ok (ByteArray.mk #[])) (PrismPM.Foundation.Codec.Cbor.V1.Primitive.writeCborArrayHead (2) (PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireLimits))) (PrismPM.Foundation.Browser.Application.V1.EffectsWire.writeEffectWireNat ((head).offset))) (PrismPM.Foundation.Browser.Application.V1.EffectsWire.writeEffectWireNat ((head).length)))) (writeJournalPlanItems (tail))

@[expose] public def journalPlanCount : (chunks : List (PrismPM.Foundation.Browser.Application.V1.OperationJournal.JournalChunk)) -> Nat
  | List.nil => 0
  | List.cons _ tail => (1 + journalPlanCount (tail))

@[expose] public def writeJournalPlan (chunks : List (PrismPM.Foundation.Browser.Application.V1.OperationJournal.JournalChunk)) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray) := PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireJoin (PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireJoin (PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireJoin (PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireJoin (Except.ok (ByteArray.mk #[])) (PrismPM.Foundation.Codec.Cbor.V1.Primitive.writeCborArrayHead (3) (PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireLimits))) (PrismPM.Foundation.Browser.Application.V1.EffectsWire.writeEffectWireNat (1))) (PrismPM.Foundation.Browser.Application.V1.EffectsWire.writeEffectWireNat (0))) (PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireJoin (PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireJoin (Except.ok (ByteArray.mk #[])) (PrismPM.Foundation.Codec.Cbor.V1.Primitive.writeCborArrayHead (journalPlanCount (chunks)) (PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireLimits))) (writeJournalPlanItems (chunks)))

@[expose] public def journalPartitionBytes (input : ByteArray) : ByteArray := (match ((Nat.blt (0) ((LexLeanRuntime.length (input) : Nat))) && (Nat.ble ((LexLeanRuntime.length (input) : Nat)) (67108864))) with | Bool.false => ByteArray.mk #[131, 1, 2, 6] | Bool.true => (match writeJournalPlan ((PrismPM.Foundation.Browser.Application.V1.OperationJournal.operationChunkPlan ((LexLeanRuntime.length (input) : Nat)) (0) (64)).chunks) with | Except.error cause => PrismPM.Foundation.Browser.Application.V1.EffectsWire.effectWireErrorBytes (cause) | Except.ok output => output))

end PrismPM.Foundation.Browser.Application.V1.OperationJournalWire
