module
public import Init
public import PrismPM.Foundation.Browser.Application.V1.Custody
public import PrismPM.Foundation.Codec
public import PrismPM.Foundation.Codec.Cbor.V1.Primitive
set_option autoImplicit false
set_option maxRecDepth 100000
set_option maxHeartbeats 1000000000
namespace PrismPM.Foundation.Browser.Application.V1.CustodyWire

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

@[expose] public def custodyWireLimits : PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborLimits := ({ maximumInput := 2097152, maximumOutput := 2097152, maximumBytes := 1048576, maximumText := 128, maximumArrayItems := 64 } : PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborLimits)

public structure CustodyWireOutput where
  value : ByteArray
  cause : Option (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError)

@[expose] public def custodyWireOutput (value : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray)) : CustodyWireOutput := (match value with | Except.error cause => ({ value := ByteArray.mk #[], cause := Option.some (cause) } : CustodyWireOutput) | Except.ok bytes => ({ value := bytes, cause := Option.none } : CustodyWireOutput))

@[expose] public def custodyWireAppend (left : ByteArray) (right : ByteArray) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray) := (match (Nat.ble ((LexLeanRuntime.length (left) : Nat)) (2097152)) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.ValueLimit) | Bool.true => (match (Nat.ble ((LexLeanRuntime.length (right) : Nat)) (2097152)) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.ValueLimit) | Bool.true => (match (Nat.ble (((LexLeanRuntime.length (left) : Nat) + (LexLeanRuntime.length (right) : Nat))) (2097152)) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.ValueLimit) | Bool.true => Except.ok ((LexLeanRuntime.append (left) (right) : ByteArray)))))

@[expose] public def custodyWireJoin (left : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray)) (right : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray)) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray) := (match custodyWireOutput (left) with | CustodyWireOutput.mk «prefix» leftCause => (match leftCause with | Option.some cause => Except.error (cause) | Option.none => (match custodyWireOutput (right) with | CustodyWireOutput.mk suffix rightCause => (match rightCause with | Option.some cause => Except.error (cause) | Option.none => custodyWireAppend («prefix») (suffix)))))

public structure CustodyWireInput where
  bytes : ByteArray

public structure CustodyWireHeader where
  count : Nat
  cursor : Nat

public structure CustodyWirePrimitive where
  value : PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborValue
  cursor : Nat

@[expose] public def custodyWireWindow (input : CustodyWireInput) (cursor : Nat) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray) := (match (Nat.ble (cursor) ((LexLeanRuntime.length ((input).bytes) : Nat))) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.BadCursor) | Bool.true => (match (LexLeanRuntime.slice ((input).bytes) (cursor) ((match (Nat.ble ((LexLeanRuntime.subtract ((LexLeanRuntime.length ((input).bytes) : Nat)) (cursor) : Nat)) (5)) with | Bool.false => 5 | Bool.true => (LexLeanRuntime.subtract ((LexLeanRuntime.length ((input).bytes) : Nat)) (cursor) : Nat))) : Option (ByteArray)) with | Option.none => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.Truncated) | Option.some window => Except.ok (window)))

@[expose] public def custodyWireReadHeader (input : CustodyWireInput) (cursor : Nat) (major : Nat) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (CustodyWireHeader) := (match custodyWireWindow (input) (cursor) with | Except.error wireCause => Except.error (wireCause) | Except.ok window => (match PrismPM.Foundation.Codec.Cbor.V1.Primitive.cborReadHead (({ bytes := window, offset := 0, limit := (LexLeanRuntime.length (window) : Nat) } : PrismPM.Foundation.Codec.BoundedCursor)) (custodyWireLimits) (major) with | Except.error wireCause => Except.error (wireCause) | Except.ok header => Except.ok (({ count := (header).argument, cursor := (cursor + ((header).cursor).offset) } : CustodyWireHeader))))

@[expose] public def custodyWireReadArray (input : CustodyWireInput) (cursor : Nat) (maximum : Nat) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (CustodyWireHeader) := (match custodyWireReadHeader (input) (cursor) (4) with | Except.error wireCause => Except.error (wireCause) | Except.ok header => (match (Nat.ble ((header).count) (maximum)) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.ValueLimit) | Bool.true => Except.ok (header)))

@[expose] public def custodyWireReadAtom (input : CustodyWireInput) (cursor : Nat) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (CustodyWirePrimitive) := (match custodyWireWindow (input) (cursor) with | Except.error wireCause => Except.error (wireCause) | Except.ok window => (match PrismPM.Foundation.Codec.Cbor.V1.Primitive.readCborPrimitive (({ bytes := window, offset := 0, limit := (LexLeanRuntime.length (window) : Nat) } : PrismPM.Foundation.Codec.BoundedCursor)) (({ maximumInput := 2097152, maximumOutput := 2097152, maximumBytes := 0, maximumText := 128, maximumArrayItems := 64 } : PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborLimits)) with | Except.error wireCause => Except.error (wireCause) | Except.ok decoded => Except.ok (({ value := (decoded).value, cursor := (cursor + ((decoded).cursor).offset) } : CustodyWirePrimitive))))

@[expose] public def custodyWireReadString (input : CustodyWireInput) (cursor : Nat) (maximum : Nat) (textMode : Bool) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (CustodyWirePrimitive) := (match custodyWireReadHeader (input) (cursor) ((match textMode with | Bool.false => 2 | Bool.true => 3)) with | Except.error wireCause => Except.error (wireCause) | Except.ok header => (match (Nat.ble ((header).count) (maximum)) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.ValueLimit) | Bool.true => (match (LexLeanRuntime.slice ((input).bytes) ((header).cursor) ((header).count) : Option (ByteArray)) with | Option.none => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.Truncated) | Option.some payload => (match textMode with | Bool.false => Except.ok (({ value := PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborValue.ByteString (payload), cursor := ((header).cursor + (header).count) } : CustodyWirePrimitive)) | Bool.true => (match (LexLeanRuntime.utf8Decode (payload) : Option (String)) with | Option.none => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.InvalidUtf8) | Option.some text => Except.ok (({ value := PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborValue.TextString (text), cursor := ((header).cursor + (header).count) } : CustodyWirePrimitive)))))))

public structure CustodyWireReadNat where
  value : Nat
  cursor : Nat

@[expose] public def readCustodyWireNat (input : CustodyWireInput) (cursor : Nat) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (CustodyWireReadNat) := (match custodyWireReadAtom (input) (cursor) with | Except.error wireCause => Except.error (wireCause) | Except.ok decoded => (match (decoded).value with | PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborValue.Unsigned scalar => Except.ok (({ value := scalar, cursor := (decoded).cursor } : CustodyWireReadNat)) | PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborValue.ByteString _ => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.WrongType) | PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborValue.TextString _ => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.WrongType) | PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborValue.Boolean _ => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.WrongType) | PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborValue.Null => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.WrongType)))

@[expose] public def writeCustodyWireNat (value : Nat) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray) := PrismPM.Foundation.Codec.Cbor.V1.Primitive.writeCborPrimitive (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborValue.Unsigned (value)) (custodyWireLimits)

public structure CustodyWireReadBool where
  value : Bool
  cursor : Nat

@[expose] public def readCustodyWireBool (input : CustodyWireInput) (cursor : Nat) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (CustodyWireReadBool) := (match custodyWireReadAtom (input) (cursor) with | Except.error wireCause => Except.error (wireCause) | Except.ok decoded => (match (decoded).value with | PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborValue.Unsigned _ => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.WrongType) | PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborValue.ByteString _ => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.WrongType) | PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborValue.TextString _ => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.WrongType) | PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborValue.Boolean scalar => Except.ok (({ value := scalar, cursor := (decoded).cursor } : CustodyWireReadBool)) | PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborValue.Null => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.WrongType)))

@[expose] public def writeCustodyWireBool (value : Bool) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray) := PrismPM.Foundation.Codec.Cbor.V1.Primitive.writeCborPrimitive (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborValue.Boolean (value)) (custodyWireLimits)

public structure CustodyWireReadText where
  value : String
  cursor : Nat

@[expose] public def readCustodyWireText (input : CustodyWireInput) (cursor : Nat) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (CustodyWireReadText) := (match custodyWireReadString (input) (cursor) (128) (true) with | Except.error wireCause => Except.error (wireCause) | Except.ok decoded => (match (decoded).value with | PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborValue.Unsigned _ => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.WrongType) | PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborValue.ByteString _ => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.WrongType) | PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborValue.TextString scalar => Except.ok (({ value := scalar, cursor := (decoded).cursor } : CustodyWireReadText)) | PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborValue.Boolean _ => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.WrongType) | PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborValue.Null => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.WrongType)))

@[expose] public def writeCustodyWireText (value : String) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray) := PrismPM.Foundation.Codec.Cbor.V1.Primitive.writeCborPrimitive (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborValue.TextString (value)) (custodyWireLimits)

public structure CustodyWireReadBytes where
  value : ByteArray
  cursor : Nat

@[expose] public def readCustodyWireBytes (input : CustodyWireInput) (cursor : Nat) (maximum : Nat) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (CustodyWireReadBytes) := (match custodyWireReadString (input) (cursor) (maximum) (false) with | Except.error wireCause => Except.error (wireCause) | Except.ok decoded => (match (decoded).value with | PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborValue.Unsigned _ => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.WrongType) | PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborValue.ByteString scalar => Except.ok (({ value := scalar, cursor := (decoded).cursor } : CustodyWireReadBytes)) | PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborValue.TextString _ => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.WrongType) | PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborValue.Boolean _ => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.WrongType) | PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborValue.Null => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.WrongType)))

@[expose] public def writeCustodyWireBytes (value : ByteArray) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray) := PrismPM.Foundation.Codec.Cbor.V1.Primitive.writeCborPrimitive (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborValue.ByteString (value)) (custodyWireLimits)

public structure CustodyWireReadCustodyResource where
  value : PrismPM.Foundation.Browser.Application.V1.Custody.CustodyResource
  cursor : Nat

@[expose] public def readCustodyWireCustodyResource (input : CustodyWireInput) (cursor : Nat) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (CustodyWireReadCustodyResource) := (match custodyWireReadArray (input) (cursor) (64) with | Except.error wireCause => Except.error (wireCause) | Except.ok array => (match (Nat.beq ((array).count) (4)) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.WrongType) | Bool.true => (match readCustodyWireText (input) ((array).cursor) with | Except.error wireCause => Except.error (wireCause) | Except.ok wireField0 => (match readCustodyWireText (input) ((wireField0).cursor) with | Except.error wireCause => Except.error (wireCause) | Except.ok wireField1 => (match readCustodyWireText (input) ((wireField1).cursor) with | Except.error wireCause => Except.error (wireCause) | Except.ok wireField2 => (match readCustodyWireNat (input) ((wireField2).cursor) with | Except.error wireCause => Except.error (wireCause) | Except.ok wireField3 => Except.ok (({ value := ({ resource := (wireField0).value, slot := (wireField1).value, context := (wireField2).value, maximum := (wireField3).value } : PrismPM.Foundation.Browser.Application.V1.Custody.CustodyResource), cursor := (wireField3).cursor } : CustodyWireReadCustodyResource))))))))

@[expose] public def writeCustodyWireCustodyResource (value : PrismPM.Foundation.Browser.Application.V1.Custody.CustodyResource) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray) := custodyWireJoin (custodyWireJoin (custodyWireJoin (custodyWireJoin (custodyWireJoin (Except.ok (ByteArray.mk #[])) (PrismPM.Foundation.Codec.Cbor.V1.Primitive.writeCborArrayHead (4) (custodyWireLimits))) (writeCustodyWireText ((value).resource))) (writeCustodyWireText ((value).slot))) (writeCustodyWireText ((value).context))) (writeCustodyWireNat ((value).maximum))

public structure CustodyWireReadCustodyPolicy where
  value : PrismPM.Foundation.Browser.Application.V1.Custody.CustodyPolicy
  cursor : Nat

public structure CustodyWireReadListText where
  value : List (String)
  cursor : Nat

public structure CustodyWireListOutcomeListText where
  value : List (String)
  cursor : Nat
  cause : Option (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError)

@[expose] public def readCustodyWireListTextItems : (input : CustodyWireInput) -> (cursor : Nat) -> (remaining : Nat) -> CustodyWireListOutcomeListText
  | _input, cursor, Nat.zero => ({ value := ([] : List (String)), cursor := cursor, cause := Option.none } : CustodyWireListOutcomeListText)
  | input, cursor, Nat.succ rest => (match readCustodyWireText (input) (cursor) with | Except.error cause => ({ value := ([] : List (String)), cursor := cursor, cause := Option.some (cause) } : CustodyWireListOutcomeListText) | Except.ok item => (match readCustodyWireListTextItems (input) ((item).cursor) (rest) with | CustodyWireListOutcomeListText.mk tailValue tailCursor tailCause => (match tailCause with | Option.some cause => ({ value := ([] : List (String)), cursor := tailCursor, cause := Option.some (cause) } : CustodyWireListOutcomeListText) | Option.none => ({ value := ((item).value :: tailValue), cursor := tailCursor, cause := Option.none } : CustodyWireListOutcomeListText))))

@[expose] public def readCustodyWireListText (input : CustodyWireInput) (cursor : Nat) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (CustodyWireReadListText) := (match custodyWireReadArray (input) (cursor) (64) with | Except.error wireCause => Except.error (wireCause) | Except.ok array => (match readCustodyWireListTextItems (input) ((array).cursor) ((array).count) with | CustodyWireListOutcomeListText.mk value endCursor endCause => (match endCause with | Option.some cause => Except.error (cause) | Option.none => Except.ok (({ value := value, cursor := endCursor } : CustodyWireReadListText)))))

@[expose] public def writeCustodyWireListTextCount : (value : List (String)) -> (fuel : Nat) -> Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (Nat)
  | value, Nat.zero => (match value with | List.nil => Except.ok (0) | List.cons _ _ => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.ValueLimit))
  | value, Nat.succ rest => (match value with | List.nil => Except.ok (0) | List.cons _ tail => (match writeCustodyWireListTextCount (tail) (rest) with | Except.error wireCause => Except.error (wireCause) | Except.ok count => Except.ok ((count + 1))))

@[expose] public def writeCustodyWireListTextItems : (value : List (String)) -> Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray)
  | List.nil => Except.ok (ByteArray.mk #[])
  | List.cons item tail => custodyWireJoin (custodyWireJoin (Except.ok (ByteArray.mk #[])) (writeCustodyWireText (item))) (writeCustodyWireListTextItems (tail))

@[expose] public def writeCustodyWireListText (value : List (String)) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray) := (match writeCustodyWireListTextCount (value) (64) with | Except.error wireCause => Except.error (wireCause) | Except.ok count => custodyWireJoin (custodyWireJoin (Except.ok (ByteArray.mk #[])) (PrismPM.Foundation.Codec.Cbor.V1.Primitive.writeCborArrayHead (count) (custodyWireLimits))) (writeCustodyWireListTextItems (value)))

public structure CustodyWireReadListCustodyResource where
  value : List (PrismPM.Foundation.Browser.Application.V1.Custody.CustodyResource)
  cursor : Nat

public structure CustodyWireListOutcomeListCustodyResource where
  value : List (PrismPM.Foundation.Browser.Application.V1.Custody.CustodyResource)
  cursor : Nat
  cause : Option (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError)

@[expose] public def readCustodyWireListCustodyResourceItems : (input : CustodyWireInput) -> (cursor : Nat) -> (remaining : Nat) -> CustodyWireListOutcomeListCustodyResource
  | _input, cursor, Nat.zero => ({ value := ([] : List (PrismPM.Foundation.Browser.Application.V1.Custody.CustodyResource)), cursor := cursor, cause := Option.none } : CustodyWireListOutcomeListCustodyResource)
  | input, cursor, Nat.succ rest => (match readCustodyWireCustodyResource (input) (cursor) with | Except.error cause => ({ value := ([] : List (PrismPM.Foundation.Browser.Application.V1.Custody.CustodyResource)), cursor := cursor, cause := Option.some (cause) } : CustodyWireListOutcomeListCustodyResource) | Except.ok item => (match readCustodyWireListCustodyResourceItems (input) ((item).cursor) (rest) with | CustodyWireListOutcomeListCustodyResource.mk tailValue tailCursor tailCause => (match tailCause with | Option.some cause => ({ value := ([] : List (PrismPM.Foundation.Browser.Application.V1.Custody.CustodyResource)), cursor := tailCursor, cause := Option.some (cause) } : CustodyWireListOutcomeListCustodyResource) | Option.none => ({ value := ((item).value :: tailValue), cursor := tailCursor, cause := Option.none } : CustodyWireListOutcomeListCustodyResource))))

@[expose] public def readCustodyWireListCustodyResource (input : CustodyWireInput) (cursor : Nat) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (CustodyWireReadListCustodyResource) := (match custodyWireReadArray (input) (cursor) (64) with | Except.error wireCause => Except.error (wireCause) | Except.ok array => (match readCustodyWireListCustodyResourceItems (input) ((array).cursor) ((array).count) with | CustodyWireListOutcomeListCustodyResource.mk value endCursor endCause => (match endCause with | Option.some cause => Except.error (cause) | Option.none => Except.ok (({ value := value, cursor := endCursor } : CustodyWireReadListCustodyResource)))))

@[expose] public def writeCustodyWireListCustodyResourceCount : (value : List (PrismPM.Foundation.Browser.Application.V1.Custody.CustodyResource)) -> (fuel : Nat) -> Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (Nat)
  | value, Nat.zero => (match value with | List.nil => Except.ok (0) | List.cons _ _ => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.ValueLimit))
  | value, Nat.succ rest => (match value with | List.nil => Except.ok (0) | List.cons _ tail => (match writeCustodyWireListCustodyResourceCount (tail) (rest) with | Except.error wireCause => Except.error (wireCause) | Except.ok count => Except.ok ((count + 1))))

@[expose] public def writeCustodyWireListCustodyResourceItems : (value : List (PrismPM.Foundation.Browser.Application.V1.Custody.CustodyResource)) -> Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray)
  | List.nil => Except.ok (ByteArray.mk #[])
  | List.cons item tail => custodyWireJoin (custodyWireJoin (Except.ok (ByteArray.mk #[])) (writeCustodyWireCustodyResource (item))) (writeCustodyWireListCustodyResourceItems (tail))

@[expose] public def writeCustodyWireListCustodyResource (value : List (PrismPM.Foundation.Browser.Application.V1.Custody.CustodyResource)) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray) := (match writeCustodyWireListCustodyResourceCount (value) (64) with | Except.error wireCause => Except.error (wireCause) | Except.ok count => custodyWireJoin (custodyWireJoin (Except.ok (ByteArray.mk #[])) (PrismPM.Foundation.Codec.Cbor.V1.Primitive.writeCborArrayHead (count) (custodyWireLimits))) (writeCustodyWireListCustodyResourceItems (value)))

@[expose] public def readCustodyWireCustodyPolicy (input : CustodyWireInput) (cursor : Nat) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (CustodyWireReadCustodyPolicy) := (match custodyWireReadArray (input) (cursor) (64) with | Except.error wireCause => Except.error (wireCause) | Except.ok array => (match (Nat.beq ((array).count) (4)) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.WrongType) | Bool.true => (match readCustodyWireBytes (input) ((array).cursor) (32) with | Except.error wireCause => Except.error (wireCause) | Except.ok wireField0 => (match readCustodyWireBytes (input) ((wireField0).cursor) (32) with | Except.error wireCause => Except.error (wireCause) | Except.ok wireField1 => (match readCustodyWireListText (input) ((wireField1).cursor) with | Except.error wireCause => Except.error (wireCause) | Except.ok wireField2 => (match readCustodyWireListCustodyResource (input) ((wireField2).cursor) with | Except.error wireCause => Except.error (wireCause) | Except.ok wireField3 => Except.ok (({ value := ({ application := (wireField0).value, policy := (wireField1).value, slots := (wireField2).value, resources := (wireField3).value } : PrismPM.Foundation.Browser.Application.V1.Custody.CustodyPolicy), cursor := (wireField3).cursor } : CustodyWireReadCustodyPolicy))))))))

@[expose] public def writeCustodyWireCustodyPolicy (value : PrismPM.Foundation.Browser.Application.V1.Custody.CustodyPolicy) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray) := custodyWireJoin (custodyWireJoin (custodyWireJoin (custodyWireJoin (custodyWireJoin (Except.ok (ByteArray.mk #[])) (PrismPM.Foundation.Codec.Cbor.V1.Primitive.writeCborArrayHead (4) (custodyWireLimits))) (writeCustodyWireBytes ((value).application))) (writeCustodyWireBytes ((value).policy))) (writeCustodyWireListText ((value).slots))) (writeCustodyWireListCustodyResource ((value).resources))

public structure CustodyWireReadCredentialBinding where
  value : PrismPM.Foundation.Browser.Application.V1.Custody.CredentialBinding
  cursor : Nat

@[expose] public def readCustodyWireCredentialBinding (input : CustodyWireInput) (cursor : Nat) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (CustodyWireReadCredentialBinding) := (match custodyWireReadArray (input) (cursor) (64) with | Except.error wireCause => Except.error (wireCause) | Except.ok array => (match (Nat.beq ((array).count) (5)) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.WrongType) | Bool.true => (match readCustodyWireBytes (input) ((array).cursor) (32) with | Except.error wireCause => Except.error (wireCause) | Except.ok wireField0 => (match readCustodyWireBytes (input) ((wireField0).cursor) (32) with | Except.error wireCause => Except.error (wireCause) | Except.ok wireField1 => (match readCustodyWireText (input) ((wireField1).cursor) with | Except.error wireCause => Except.error (wireCause) | Except.ok wireField2 => (match readCustodyWireBytes (input) ((wireField2).cursor) (65) with | Except.error wireCause => Except.error (wireCause) | Except.ok wireField3 => (match readCustodyWireText (input) ((wireField3).cursor) with | Except.error wireCause => Except.error (wireCause) | Except.ok wireField4 => Except.ok (({ value := ({ application := (wireField0).value, policy := (wireField1).value, slot := (wireField2).value, publicKey := (wireField3).value, principal := (wireField4).value } : PrismPM.Foundation.Browser.Application.V1.Custody.CredentialBinding), cursor := (wireField4).cursor } : CustodyWireReadCredentialBinding)))))))))

@[expose] public def writeCustodyWireCredentialBinding (value : PrismPM.Foundation.Browser.Application.V1.Custody.CredentialBinding) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray) := custodyWireJoin (custodyWireJoin (custodyWireJoin (custodyWireJoin (custodyWireJoin (custodyWireJoin (Except.ok (ByteArray.mk #[])) (PrismPM.Foundation.Codec.Cbor.V1.Primitive.writeCborArrayHead (5) (custodyWireLimits))) (writeCustodyWireBytes ((value).application))) (writeCustodyWireBytes ((value).policy))) (writeCustodyWireText ((value).slot))) (writeCustodyWireBytes ((value).publicKey))) (writeCustodyWireText ((value).principal))

public structure CustodyWireReadCustodySnapshot where
  value : PrismPM.Foundation.Browser.Application.V1.Custody.CustodySnapshot
  cursor : Nat

public structure CustodyWireReadListCredentialBinding where
  value : List (PrismPM.Foundation.Browser.Application.V1.Custody.CredentialBinding)
  cursor : Nat

public structure CustodyWireListOutcomeListCredentialBinding where
  value : List (PrismPM.Foundation.Browser.Application.V1.Custody.CredentialBinding)
  cursor : Nat
  cause : Option (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError)

@[expose] public def readCustodyWireListCredentialBindingItems : (input : CustodyWireInput) -> (cursor : Nat) -> (remaining : Nat) -> CustodyWireListOutcomeListCredentialBinding
  | _input, cursor, Nat.zero => ({ value := ([] : List (PrismPM.Foundation.Browser.Application.V1.Custody.CredentialBinding)), cursor := cursor, cause := Option.none } : CustodyWireListOutcomeListCredentialBinding)
  | input, cursor, Nat.succ rest => (match readCustodyWireCredentialBinding (input) (cursor) with | Except.error cause => ({ value := ([] : List (PrismPM.Foundation.Browser.Application.V1.Custody.CredentialBinding)), cursor := cursor, cause := Option.some (cause) } : CustodyWireListOutcomeListCredentialBinding) | Except.ok item => (match readCustodyWireListCredentialBindingItems (input) ((item).cursor) (rest) with | CustodyWireListOutcomeListCredentialBinding.mk tailValue tailCursor tailCause => (match tailCause with | Option.some cause => ({ value := ([] : List (PrismPM.Foundation.Browser.Application.V1.Custody.CredentialBinding)), cursor := tailCursor, cause := Option.some (cause) } : CustodyWireListOutcomeListCredentialBinding) | Option.none => ({ value := ((item).value :: tailValue), cursor := tailCursor, cause := Option.none } : CustodyWireListOutcomeListCredentialBinding))))

@[expose] public def readCustodyWireListCredentialBinding (input : CustodyWireInput) (cursor : Nat) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (CustodyWireReadListCredentialBinding) := (match custodyWireReadArray (input) (cursor) (64) with | Except.error wireCause => Except.error (wireCause) | Except.ok array => (match readCustodyWireListCredentialBindingItems (input) ((array).cursor) ((array).count) with | CustodyWireListOutcomeListCredentialBinding.mk value endCursor endCause => (match endCause with | Option.some cause => Except.error (cause) | Option.none => Except.ok (({ value := value, cursor := endCursor } : CustodyWireReadListCredentialBinding)))))

@[expose] public def writeCustodyWireListCredentialBindingCount : (value : List (PrismPM.Foundation.Browser.Application.V1.Custody.CredentialBinding)) -> (fuel : Nat) -> Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (Nat)
  | value, Nat.zero => (match value with | List.nil => Except.ok (0) | List.cons _ _ => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.ValueLimit))
  | value, Nat.succ rest => (match value with | List.nil => Except.ok (0) | List.cons _ tail => (match writeCustodyWireListCredentialBindingCount (tail) (rest) with | Except.error wireCause => Except.error (wireCause) | Except.ok count => Except.ok ((count + 1))))

@[expose] public def writeCustodyWireListCredentialBindingItems : (value : List (PrismPM.Foundation.Browser.Application.V1.Custody.CredentialBinding)) -> Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray)
  | List.nil => Except.ok (ByteArray.mk #[])
  | List.cons item tail => custodyWireJoin (custodyWireJoin (Except.ok (ByteArray.mk #[])) (writeCustodyWireCredentialBinding (item))) (writeCustodyWireListCredentialBindingItems (tail))

@[expose] public def writeCustodyWireListCredentialBinding (value : List (PrismPM.Foundation.Browser.Application.V1.Custody.CredentialBinding)) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray) := (match writeCustodyWireListCredentialBindingCount (value) (64) with | Except.error wireCause => Except.error (wireCause) | Except.ok count => custodyWireJoin (custodyWireJoin (Except.ok (ByteArray.mk #[])) (PrismPM.Foundation.Codec.Cbor.V1.Primitive.writeCborArrayHead (count) (custodyWireLimits))) (writeCustodyWireListCredentialBindingItems (value)))

@[expose] public def readCustodyWireCustodySnapshot (input : CustodyWireInput) (cursor : Nat) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (CustodyWireReadCustodySnapshot) := (match custodyWireReadArray (input) (cursor) (64) with | Except.error wireCause => Except.error (wireCause) | Except.ok array => (match (Nat.beq ((array).count) (2)) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.WrongType) | Bool.true => (match readCustodyWireCustodyPolicy (input) ((array).cursor) with | Except.error wireCause => Except.error (wireCause) | Except.ok wireField0 => (match readCustodyWireListCredentialBinding (input) ((wireField0).cursor) with | Except.error wireCause => Except.error (wireCause) | Except.ok wireField1 => Except.ok (({ value := ({ policy := (wireField0).value, bindings := (wireField1).value } : PrismPM.Foundation.Browser.Application.V1.Custody.CustodySnapshot), cursor := (wireField1).cursor } : CustodyWireReadCustodySnapshot))))))

@[expose] public def writeCustodyWireCustodySnapshot (value : PrismPM.Foundation.Browser.Application.V1.Custody.CustodySnapshot) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray) := custodyWireJoin (custodyWireJoin (custodyWireJoin (Except.ok (ByteArray.mk #[])) (PrismPM.Foundation.Codec.Cbor.V1.Primitive.writeCborArrayHead (2) (custodyWireLimits))) (writeCustodyWireCustodyPolicy ((value).policy))) (writeCustodyWireListCredentialBinding ((value).bindings))

public structure CustodyWireReadCustodyAuthorization where
  value : PrismPM.Foundation.Browser.Application.V1.Custody.CustodyAuthorization
  cursor : Nat

@[expose] public def readCustodyWireCustodyAuthorization (input : CustodyWireInput) (cursor : Nat) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (CustodyWireReadCustodyAuthorization) := (match custodyWireReadArray (input) (cursor) (64) with | Except.error wireCause => Except.error (wireCause) | Except.ok array => (match (Nat.beq ((array).count) (6)) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.WrongType) | Bool.true => (match readCustodyWireText (input) ((array).cursor) with | Except.error wireCause => Except.error (wireCause) | Except.ok wireField0 => (match readCustodyWireText (input) ((wireField0).cursor) with | Except.error wireCause => Except.error (wireCause) | Except.ok wireField1 => (match readCustodyWireText (input) ((wireField1).cursor) with | Except.error wireCause => Except.error (wireCause) | Except.ok wireField2 => (match readCustodyWireNat (input) ((wireField2).cursor) with | Except.error wireCause => Except.error (wireCause) | Except.ok wireField3 => (match readCustodyWireBytes (input) ((wireField3).cursor) (65) with | Except.error wireCause => Except.error (wireCause) | Except.ok wireField4 => (match readCustodyWireText (input) ((wireField4).cursor) with | Except.error wireCause => Except.error (wireCause) | Except.ok wireField5 => Except.ok (({ value := ({ resource := (wireField0).value, slot := (wireField1).value, context := (wireField2).value, maximum := (wireField3).value, publicKey := (wireField4).value, principal := (wireField5).value } : PrismPM.Foundation.Browser.Application.V1.Custody.CustodyAuthorization), cursor := (wireField5).cursor } : CustodyWireReadCustodyAuthorization))))))))))

@[expose] public def writeCustodyWireCustodyAuthorization (value : PrismPM.Foundation.Browser.Application.V1.Custody.CustodyAuthorization) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray) := custodyWireJoin (custodyWireJoin (custodyWireJoin (custodyWireJoin (custodyWireJoin (custodyWireJoin (custodyWireJoin (Except.ok (ByteArray.mk #[])) (PrismPM.Foundation.Codec.Cbor.V1.Primitive.writeCborArrayHead (6) (custodyWireLimits))) (writeCustodyWireText ((value).resource))) (writeCustodyWireText ((value).slot))) (writeCustodyWireText ((value).context))) (writeCustodyWireNat ((value).maximum))) (writeCustodyWireBytes ((value).publicKey))) (writeCustodyWireText ((value).principal))

public structure CustodyWireReadCustodyReply where
  value : PrismPM.Foundation.Browser.Application.V1.Custody.CustodyReply
  cursor : Nat

@[expose] public def readCustodyWireCustodyReply (input : CustodyWireInput) (cursor : Nat) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (CustodyWireReadCustodyReply) := (match custodyWireReadArray (input) (cursor) (64) with | Except.error wireCause => Except.error (wireCause) | Except.ok array => (match readCustodyWireNat (input) ((array).cursor) with | Except.error wireCause => Except.error (wireCause) | Except.ok tag => (match (Nat.beq ((tag).value) (0)) with | Bool.false => (match (Nat.beq ((tag).value) (1)) with | Bool.false => (match (Nat.beq ((tag).value) (2)) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.WrongType) | Bool.true => (match (Nat.beq ((array).count) (2)) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.WrongType) | Bool.true => (match readCustodyWireCustodyAuthorization (input) ((tag).cursor) with | Except.error wireCause => Except.error (wireCause) | Except.ok wireField0 => Except.ok (({ value := PrismPM.Foundation.Browser.Application.V1.Custody.CustodyReply.Authorization ((wireField0).value), cursor := (wireField0).cursor } : CustodyWireReadCustodyReply))))) | Bool.true => (match (Nat.beq ((array).count) (2)) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.WrongType) | Bool.true => (match readCustodyWireCustodySnapshot (input) ((tag).cursor) with | Except.error wireCause => Except.error (wireCause) | Except.ok wireField0 => Except.ok (({ value := PrismPM.Foundation.Browser.Application.V1.Custody.CustodyReply.Snapshot ((wireField0).value), cursor := (wireField0).cursor } : CustodyWireReadCustodyReply))))) | Bool.true => (match (Nat.beq ((array).count) (2)) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.WrongType) | Bool.true => (match readCustodyWireCustodyPolicy (input) ((tag).cursor) with | Except.error wireCause => Except.error (wireCause) | Except.ok wireField0 => Except.ok (({ value := PrismPM.Foundation.Browser.Application.V1.Custody.CustodyReply.Policy ((wireField0).value), cursor := (wireField0).cursor } : CustodyWireReadCustodyReply)))))))

@[expose] public def writeCustodyWireCustodyReply (value : PrismPM.Foundation.Browser.Application.V1.Custody.CustodyReply) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray) := (match value with | PrismPM.Foundation.Browser.Application.V1.Custody.CustodyReply.Policy item0 => custodyWireJoin (custodyWireJoin (custodyWireJoin (Except.ok (ByteArray.mk #[])) (PrismPM.Foundation.Codec.Cbor.V1.Primitive.writeCborArrayHead (2) (custodyWireLimits))) (PrismPM.Foundation.Codec.Cbor.V1.Primitive.writeCborPrimitive (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborValue.Unsigned (0)) (custodyWireLimits))) (writeCustodyWireCustodyPolicy (item0)) | PrismPM.Foundation.Browser.Application.V1.Custody.CustodyReply.Snapshot item0 => custodyWireJoin (custodyWireJoin (custodyWireJoin (Except.ok (ByteArray.mk #[])) (PrismPM.Foundation.Codec.Cbor.V1.Primitive.writeCborArrayHead (2) (custodyWireLimits))) (PrismPM.Foundation.Codec.Cbor.V1.Primitive.writeCborPrimitive (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborValue.Unsigned (1)) (custodyWireLimits))) (writeCustodyWireCustodySnapshot (item0)) | PrismPM.Foundation.Browser.Application.V1.Custody.CustodyReply.Authorization item0 => custodyWireJoin (custodyWireJoin (custodyWireJoin (Except.ok (ByteArray.mk #[])) (PrismPM.Foundation.Codec.Cbor.V1.Primitive.writeCborArrayHead (2) (custodyWireLimits))) (PrismPM.Foundation.Codec.Cbor.V1.Primitive.writeCborPrimitive (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborValue.Unsigned (2)) (custodyWireLimits))) (writeCustodyWireCustodyAuthorization (item0)))

public structure CustodyWireReadCustodyError where
  value : PrismPM.Foundation.Browser.Application.V1.Custody.CustodyError
  cursor : Nat

@[expose] public def readCustodyWireCustodyError (input : CustodyWireInput) (cursor : Nat) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (CustodyWireReadCustodyError) := (match custodyWireReadArray (input) (cursor) (64) with | Except.error wireCause => Except.error (wireCause) | Except.ok array => (match readCustodyWireNat (input) ((array).cursor) with | Except.error wireCause => Except.error (wireCause) | Except.ok tag => (match (Nat.beq ((tag).value) (0)) with | Bool.false => (match (Nat.beq ((tag).value) (1)) with | Bool.false => (match (Nat.beq ((tag).value) (2)) with | Bool.false => (match (Nat.beq ((tag).value) (3)) with | Bool.false => (match (Nat.beq ((tag).value) (4)) with | Bool.false => (match (Nat.beq ((tag).value) (5)) with | Bool.false => (match (Nat.beq ((tag).value) (6)) with | Bool.false => (match (Nat.beq ((tag).value) (7)) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.WrongType) | Bool.true => (match (Nat.beq ((array).count) (1)) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.WrongType) | Bool.true => Except.ok (({ value := PrismPM.Foundation.Browser.Application.V1.Custody.CustodyError.PayloadLimit, cursor := (tag).cursor } : CustodyWireReadCustodyError)))) | Bool.true => (match (Nat.beq ((array).count) (1)) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.WrongType) | Bool.true => Except.ok (({ value := PrismPM.Foundation.Browser.Application.V1.Custody.CustodyError.UnknownResource, cursor := (tag).cursor } : CustodyWireReadCustodyError)))) | Bool.true => (match (Nat.beq ((array).count) (1)) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.WrongType) | Bool.true => Except.ok (({ value := PrismPM.Foundation.Browser.Application.V1.Custody.CustodyError.BadBindings, cursor := (tag).cursor } : CustodyWireReadCustodyError)))) | Bool.true => (match (Nat.beq ((array).count) (1)) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.WrongType) | Bool.true => Except.ok (({ value := PrismPM.Foundation.Browser.Application.V1.Custody.CustodyError.PolicyMismatch, cursor := (tag).cursor } : CustodyWireReadCustodyError)))) | Bool.true => (match (Nat.beq ((array).count) (1)) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.WrongType) | Bool.true => Except.ok (({ value := PrismPM.Foundation.Browser.Application.V1.Custody.CustodyError.MissingCustody, cursor := (tag).cursor } : CustodyWireReadCustodyError)))) | Bool.true => (match (Nat.beq ((array).count) (1)) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.WrongType) | Bool.true => Except.ok (({ value := PrismPM.Foundation.Browser.Application.V1.Custody.CustodyError.AlreadyInitialized, cursor := (tag).cursor } : CustodyWireReadCustodyError)))) | Bool.true => (match (Nat.beq ((array).count) (1)) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.WrongType) | Bool.true => Except.ok (({ value := PrismPM.Foundation.Browser.Application.V1.Custody.CustodyError.BadSnapshot, cursor := (tag).cursor } : CustodyWireReadCustodyError)))) | Bool.true => (match (Nat.beq ((array).count) (1)) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.WrongType) | Bool.true => Except.ok (({ value := PrismPM.Foundation.Browser.Application.V1.Custody.CustodyError.BadPolicy, cursor := (tag).cursor } : CustodyWireReadCustodyError))))))

@[expose] public def writeCustodyWireCustodyError (value : PrismPM.Foundation.Browser.Application.V1.Custody.CustodyError) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray) := (match value with | PrismPM.Foundation.Browser.Application.V1.Custody.CustodyError.BadPolicy => custodyWireJoin (custodyWireJoin (Except.ok (ByteArray.mk #[])) (PrismPM.Foundation.Codec.Cbor.V1.Primitive.writeCborArrayHead (1) (custodyWireLimits))) (PrismPM.Foundation.Codec.Cbor.V1.Primitive.writeCborPrimitive (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborValue.Unsigned (0)) (custodyWireLimits)) | PrismPM.Foundation.Browser.Application.V1.Custody.CustodyError.BadSnapshot => custodyWireJoin (custodyWireJoin (Except.ok (ByteArray.mk #[])) (PrismPM.Foundation.Codec.Cbor.V1.Primitive.writeCborArrayHead (1) (custodyWireLimits))) (PrismPM.Foundation.Codec.Cbor.V1.Primitive.writeCborPrimitive (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborValue.Unsigned (1)) (custodyWireLimits)) | PrismPM.Foundation.Browser.Application.V1.Custody.CustodyError.AlreadyInitialized => custodyWireJoin (custodyWireJoin (Except.ok (ByteArray.mk #[])) (PrismPM.Foundation.Codec.Cbor.V1.Primitive.writeCborArrayHead (1) (custodyWireLimits))) (PrismPM.Foundation.Codec.Cbor.V1.Primitive.writeCborPrimitive (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborValue.Unsigned (2)) (custodyWireLimits)) | PrismPM.Foundation.Browser.Application.V1.Custody.CustodyError.MissingCustody => custodyWireJoin (custodyWireJoin (Except.ok (ByteArray.mk #[])) (PrismPM.Foundation.Codec.Cbor.V1.Primitive.writeCborArrayHead (1) (custodyWireLimits))) (PrismPM.Foundation.Codec.Cbor.V1.Primitive.writeCborPrimitive (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborValue.Unsigned (3)) (custodyWireLimits)) | PrismPM.Foundation.Browser.Application.V1.Custody.CustodyError.PolicyMismatch => custodyWireJoin (custodyWireJoin (Except.ok (ByteArray.mk #[])) (PrismPM.Foundation.Codec.Cbor.V1.Primitive.writeCborArrayHead (1) (custodyWireLimits))) (PrismPM.Foundation.Codec.Cbor.V1.Primitive.writeCborPrimitive (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborValue.Unsigned (4)) (custodyWireLimits)) | PrismPM.Foundation.Browser.Application.V1.Custody.CustodyError.BadBindings => custodyWireJoin (custodyWireJoin (Except.ok (ByteArray.mk #[])) (PrismPM.Foundation.Codec.Cbor.V1.Primitive.writeCborArrayHead (1) (custodyWireLimits))) (PrismPM.Foundation.Codec.Cbor.V1.Primitive.writeCborPrimitive (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborValue.Unsigned (5)) (custodyWireLimits)) | PrismPM.Foundation.Browser.Application.V1.Custody.CustodyError.UnknownResource => custodyWireJoin (custodyWireJoin (Except.ok (ByteArray.mk #[])) (PrismPM.Foundation.Codec.Cbor.V1.Primitive.writeCborArrayHead (1) (custodyWireLimits))) (PrismPM.Foundation.Codec.Cbor.V1.Primitive.writeCborPrimitive (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborValue.Unsigned (6)) (custodyWireLimits)) | PrismPM.Foundation.Browser.Application.V1.Custody.CustodyError.PayloadLimit => custodyWireJoin (custodyWireJoin (Except.ok (ByteArray.mk #[])) (PrismPM.Foundation.Codec.Cbor.V1.Primitive.writeCborArrayHead (1) (custodyWireLimits))) (PrismPM.Foundation.Codec.Cbor.V1.Primitive.writeCborPrimitive (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborValue.Unsigned (7)) (custodyWireLimits)))

@[expose] public def custodyWireProtocolResult (value : Except (PrismPM.Foundation.Browser.Application.V1.Custody.CustodyError) (PrismPM.Foundation.Browser.Application.V1.Custody.CustodyReply)) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray) := (match value with | Except.error cause => custodyWireJoin (custodyWireJoin (Except.ok (ByteArray.mk #[])) (Except.ok (ByteArray.mk #[131, 1, 1]))) (writeCustodyWireCustodyError (cause)) | Except.ok reply => custodyWireJoin (custodyWireJoin (Except.ok (ByteArray.mk #[])) (Except.ok (ByteArray.mk #[131, 1, 0]))) (writeCustodyWireCustodyReply (reply)))

public structure CustodyWireReadOptionCustodySnapshot where
  value : Option (PrismPM.Foundation.Browser.Application.V1.Custody.CustodySnapshot)
  cursor : Nat

@[expose] public def readCustodyWireOptionCustodySnapshot (input : CustodyWireInput) (cursor : Nat) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (CustodyWireReadOptionCustodySnapshot) := (match custodyWireReadArray (input) (cursor) (2) with | Except.error wireCause => Except.error (wireCause) | Except.ok array => (match readCustodyWireNat (input) ((array).cursor) with | Except.error wireCause => Except.error (wireCause) | Except.ok tag => (match ((Nat.beq ((array).count) (1)) && ((Nat.beq ((tag).value) (0)) && true)) with | Bool.false => (match ((Nat.beq ((array).count) (2)) && ((Nat.beq ((tag).value) (1)) && true)) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.WrongType) | Bool.true => (match readCustodyWireCustodySnapshot (input) ((tag).cursor) with | Except.error wireCause => Except.error (wireCause) | Except.ok item => Except.ok (({ value := Option.some ((item).value), cursor := (item).cursor } : CustodyWireReadOptionCustodySnapshot)))) | Bool.true => Except.ok (({ value := Option.none, cursor := (tag).cursor } : CustodyWireReadOptionCustodySnapshot)))))

@[expose] public def writeCustodyWireOptionCustodySnapshot (value : Option (PrismPM.Foundation.Browser.Application.V1.Custody.CustodySnapshot)) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray) := (match value with | Option.none => Except.ok (ByteArray.mk #[129, 0]) | Option.some item => custodyWireJoin (custodyWireJoin (Except.ok (ByteArray.mk #[])) (Except.ok (ByteArray.mk #[130, 1]))) (writeCustodyWireCustodySnapshot (item)))

@[expose] public def dispatchCustodyWire (input : CustodyWireInput) (cursor : Nat) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray) := (match custodyWireReadArray (input) (cursor) (64) with | Except.error wireCause => Except.error (wireCause) | Except.ok array => (match readCustodyWireNat (input) ((array).cursor) with | Except.error wireCause => Except.error (wireCause) | Except.ok version => (match (Nat.beq ((version).value) (1)) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.WrongType) | Bool.true => (match readCustodyWireNat (input) ((version).cursor) with | Except.error wireCause => Except.error (wireCause) | Except.ok operation => (match (Nat.beq ((operation).value) (0)) with | Bool.false => (match (Nat.beq ((operation).value) (1)) with | Bool.false => (match (Nat.beq ((operation).value) (2)) with | Bool.false => (match (Nat.beq ((operation).value) (3)) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.WrongType) | Bool.true => (match (Nat.beq ((array).count) (7)) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.WrongType) | Bool.true => (match readCustodyWireCustodySnapshot (input) ((operation).cursor) with | Except.error wireCause => Except.error (wireCause) | Except.ok wireField0 => (match readCustodyWireBytes (input) ((wireField0).cursor) (32) with | Except.error wireCause => Except.error (wireCause) | Except.ok wireField1 => (match readCustodyWireBytes (input) ((wireField1).cursor) (32) with | Except.error wireCause => Except.error (wireCause) | Except.ok wireField2 => (match readCustodyWireText (input) ((wireField2).cursor) with | Except.error wireCause => Except.error (wireCause) | Except.ok wireField3 => (match readCustodyWireBytes (input) ((wireField3).cursor) (1048576) with | Except.error wireCause => Except.error (wireCause) | Except.ok wireField4 => (match custodyWireWindow (input) ((wireField4).cursor) with | Except.error wireCause => Except.error (wireCause) | Except.ok finishWindow => (match PrismPM.Foundation.Codec.Cbor.V1.Primitive.finishCborCursor (({ bytes := finishWindow, offset := 0, limit := (LexLeanRuntime.length (finishWindow) : Nat) } : PrismPM.Foundation.Codec.BoundedCursor)) (custodyWireLimits) with | Except.error wireCause => Except.error (wireCause) | Except.ok _ => custodyWireProtocolResult (PrismPM.Foundation.Browser.Application.V1.Custody.admitCustodySign ((wireField0).value) ((wireField1).value) ((wireField2).value) ((wireField3).value) ((wireField4).value))))))))))) | Bool.true => (match (Nat.beq ((array).count) (4)) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.WrongType) | Bool.true => (match readCustodyWireCustodyPolicy (input) ((operation).cursor) with | Except.error wireCause => Except.error (wireCause) | Except.ok wireField0 => (match readCustodyWireOptionCustodySnapshot (input) ((wireField0).cursor) with | Except.error wireCause => Except.error (wireCause) | Except.ok wireField1 => (match custodyWireWindow (input) ((wireField1).cursor) with | Except.error wireCause => Except.error (wireCause) | Except.ok finishWindow => (match PrismPM.Foundation.Codec.Cbor.V1.Primitive.finishCborCursor (({ bytes := finishWindow, offset := 0, limit := (LexLeanRuntime.length (finishWindow) : Nat) } : PrismPM.Foundation.Codec.BoundedCursor)) (custodyWireLimits) with | Except.error wireCause => Except.error (wireCause) | Except.ok _ => custodyWireProtocolResult (PrismPM.Foundation.Browser.Application.V1.Custody.openCustody ((wireField0).value) ((wireField1).value)))))))) | Bool.true => (match (Nat.beq ((array).count) (5)) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.WrongType) | Bool.true => (match readCustodyWireCustodyPolicy (input) ((operation).cursor) with | Except.error wireCause => Except.error (wireCause) | Except.ok wireField0 => (match readCustodyWireOptionCustodySnapshot (input) ((wireField0).cursor) with | Except.error wireCause => Except.error (wireCause) | Except.ok wireField1 => (match readCustodyWireListCredentialBinding (input) ((wireField1).cursor) with | Except.error wireCause => Except.error (wireCause) | Except.ok wireField2 => (match custodyWireWindow (input) ((wireField2).cursor) with | Except.error wireCause => Except.error (wireCause) | Except.ok finishWindow => (match PrismPM.Foundation.Codec.Cbor.V1.Primitive.finishCborCursor (({ bytes := finishWindow, offset := 0, limit := (LexLeanRuntime.length (finishWindow) : Nat) } : PrismPM.Foundation.Codec.BoundedCursor)) (custodyWireLimits) with | Except.error wireCause => Except.error (wireCause) | Except.ok _ => custodyWireProtocolResult (PrismPM.Foundation.Browser.Application.V1.Custody.initializeCustody ((wireField0).value) ((wireField1).value) ((wireField2).value))))))))) | Bool.true => (match (Nat.beq ((array).count) (3)) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.WrongType) | Bool.true => (match readCustodyWireCustodyPolicy (input) ((operation).cursor) with | Except.error wireCause => Except.error (wireCause) | Except.ok wireField0 => (match custodyWireWindow (input) ((wireField0).cursor) with | Except.error wireCause => Except.error (wireCause) | Except.ok finishWindow => (match PrismPM.Foundation.Codec.Cbor.V1.Primitive.finishCborCursor (({ bytes := finishWindow, offset := 0, limit := (LexLeanRuntime.length (finishWindow) : Nat) } : PrismPM.Foundation.Codec.BoundedCursor)) (custodyWireLimits) with | Except.error wireCause => Except.error (wireCause) | Except.ok _ => custodyWireProtocolResult (PrismPM.Foundation.Browser.Application.V1.Custody.inspectCustodyPolicy ((wireField0).value)))))))))))

@[expose] public def custodyWireErrorBytes (cause : PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) : ByteArray := (match cause with | PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.BadLimits => ByteArray.mk #[131, 1, 2, 0] | PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.BadCursor => ByteArray.mk #[131, 1, 2, 1] | PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.Truncated => ByteArray.mk #[131, 1, 2, 2] | PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.WrongType => ByteArray.mk #[131, 1, 2, 3] | PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.UnsupportedHead => ByteArray.mk #[131, 1, 2, 4] | PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.NonCanonical => ByteArray.mk #[131, 1, 2, 5] | PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.ValueLimit => ByteArray.mk #[131, 1, 2, 6] | PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.InvalidUtf8 => ByteArray.mk #[131, 1, 2, 7] | PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.TrailingInput => ByteArray.mk #[131, 1, 2, 8])

@[expose] public def custodyWireBytes (input : ByteArray) : ByteArray := (match (Nat.ble ((LexLeanRuntime.length (input) : Nat)) (2097152)) with | Bool.false => ByteArray.mk #[131, 1, 2, 6] | Bool.true => (match dispatchCustodyWire (({ bytes := input } : CustodyWireInput)) (0) with | Except.error cause => custodyWireErrorBytes (cause) | Except.ok response => response))

end PrismPM.Foundation.Browser.Application.V1.CustodyWire
