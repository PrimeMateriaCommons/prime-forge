module
public import Init
public import PrismPM.Foundation.Bytes
public import PrismPM.Foundation.Codec
public import PrismPM.Foundation.Codec.Cbor.V1.Primitive
public import PrismPM.Foundation.View.Browser.V1.Model
set_option autoImplicit false
set_option maxRecDepth 100000
set_option maxHeartbeats 1000000000
namespace PrismPM.Foundation.View.Browser.V1.Wire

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

@[expose] public def viewWireLimits : PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborLimits := ({ maximumInput := 67108864, maximumOutput := 67108864, maximumBytes := 2097152, maximumText := 67108864, maximumArrayItems := 4096 } : PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborLimits)

public structure ViewWireInput where
  bytes : ByteArray

public structure ViewWireHeader where
  count : Nat
  cursor : Nat

public structure ViewWirePrimitive where
  value : PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborValue
  cursor : Nat

@[expose] public def viewWireWindow (input : ViewWireInput) (cursor : Nat) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray) := (match (Nat.ble (cursor) ((LexLeanRuntime.length ((input).bytes) : Nat))) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.BadCursor) | Bool.true => (match (LexLeanRuntime.slice ((input).bytes) (cursor) ((match (Nat.ble ((LexLeanRuntime.subtract ((LexLeanRuntime.length ((input).bytes) : Nat)) (cursor) : Nat)) (5)) with | Bool.false => 5 | Bool.true => (LexLeanRuntime.subtract ((LexLeanRuntime.length ((input).bytes) : Nat)) (cursor) : Nat))) : Option (ByteArray)) with | Option.none => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.Truncated) | Option.some window => Except.ok (window)))

@[expose] public def viewWireReadHeader (input : ViewWireInput) (cursor : Nat) (major : Nat) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ViewWireHeader) := (match viewWireWindow (input) (cursor) with | Except.error wireCause => Except.error (wireCause) | Except.ok window => (match PrismPM.Foundation.Codec.Cbor.V1.Primitive.cborReadHead (({ bytes := window, offset := 0, limit := (LexLeanRuntime.length (window) : Nat) } : PrismPM.Foundation.Codec.BoundedCursor)) (viewWireLimits) (major) with | Except.error wireCause => Except.error (wireCause) | Except.ok header => Except.ok (({ count := (header).argument, cursor := (cursor + ((header).cursor).offset) } : ViewWireHeader))))

@[expose] public def viewWireReadArray (input : ViewWireInput) (cursor : Nat) (maximum : Nat) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ViewWireHeader) := (match viewWireReadHeader (input) (cursor) (4) with | Except.error wireCause => Except.error (wireCause) | Except.ok header => (match (Nat.ble ((header).count) (maximum)) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.ValueLimit) | Bool.true => Except.ok (header)))

@[expose] public def viewWireReadAtom (input : ViewWireInput) (cursor : Nat) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ViewWirePrimitive) := (match viewWireWindow (input) (cursor) with | Except.error wireCause => Except.error (wireCause) | Except.ok window => (match PrismPM.Foundation.Codec.Cbor.V1.Primitive.readCborPrimitive (({ bytes := window, offset := 0, limit := (LexLeanRuntime.length (window) : Nat) } : PrismPM.Foundation.Codec.BoundedCursor)) (({ maximumInput := 67108864, maximumOutput := 67108864, maximumBytes := 0, maximumText := 67108864, maximumArrayItems := 4096 } : PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborLimits)) with | Except.error wireCause => Except.error (wireCause) | Except.ok decoded => Except.ok (({ value := (decoded).value, cursor := (cursor + ((decoded).cursor).offset) } : ViewWirePrimitive))))

public structure ViewWireReadNat where
  value : Nat
  cursor : Nat

@[expose] public def readViewWireNat (input : ViewWireInput) (cursor : Nat) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ViewWireReadNat) := (match viewWireReadAtom (input) (cursor) with | Except.error wireCause => Except.error (wireCause) | Except.ok decoded => (match (decoded).value with | PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborValue.Unsigned scalar => Except.ok (({ value := scalar, cursor := (decoded).cursor } : ViewWireReadNat)) | PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborValue.ByteString _ => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.WrongType) | PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborValue.TextString _ => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.WrongType) | PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborValue.Boolean _ => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.WrongType) | PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborValue.Null => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.WrongType)))

public structure ViewWireReadBool where
  value : Bool
  cursor : Nat

@[expose] public def readViewWireBool (input : ViewWireInput) (cursor : Nat) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ViewWireReadBool) := (match viewWireReadAtom (input) (cursor) with | Except.error wireCause => Except.error (wireCause) | Except.ok decoded => (match (decoded).value with | PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborValue.Unsigned _ => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.WrongType) | PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborValue.ByteString _ => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.WrongType) | PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborValue.TextString _ => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.WrongType) | PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborValue.Boolean scalar => Except.ok (({ value := scalar, cursor := (decoded).cursor } : ViewWireReadBool)) | PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborValue.Null => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.WrongType)))

public structure ViewWireReadText where
  value : String
  cursor : Nat

@[expose] public def viewWireReadString (input : ViewWireInput) (cursor : Nat) (maximum : Nat) (textMode : Bool) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ViewWirePrimitive) := (match viewWireReadHeader (input) (cursor) ((match textMode with | Bool.false => 2 | Bool.true => 3)) with | Except.error wireCause => Except.error (wireCause) | Except.ok header => (match (Nat.ble ((header).count) (maximum)) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.ValueLimit) | Bool.true => (match (LexLeanRuntime.slice ((input).bytes) ((header).cursor) ((header).count) : Option (ByteArray)) with | Option.none => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.Truncated) | Option.some payload => (match textMode with | Bool.false => Except.ok (({ value := PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborValue.ByteString (payload), cursor := ((header).cursor + (header).count) } : ViewWirePrimitive)) | Bool.true => (match (LexLeanRuntime.utf8Decode (payload) : Option (String)) with | Option.none => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.InvalidUtf8) | Option.some text => Except.ok (({ value := PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborValue.TextString (text), cursor := ((header).cursor + (header).count) } : ViewWirePrimitive)))))))

@[expose] public def readViewWireText (input : ViewWireInput) (cursor : Nat) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ViewWireReadText) := (match viewWireReadString (input) (cursor) (67108864) (true) with | Except.error wireCause => Except.error (wireCause) | Except.ok decoded => (match (decoded).value with | PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborValue.Unsigned _ => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.WrongType) | PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborValue.ByteString _ => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.WrongType) | PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborValue.TextString scalar => Except.ok (({ value := scalar, cursor := (decoded).cursor } : ViewWireReadText)) | PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborValue.Boolean _ => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.WrongType) | PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborValue.Null => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.WrongType)))

public structure ViewWireOutput where
  value : ByteArray
  cause : Option (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError)

@[expose] public def viewWireOutput (value : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray)) : ViewWireOutput := (match value with | Except.error cause => ({ value := ByteArray.mk #[], cause := Option.some (cause) } : ViewWireOutput) | Except.ok bytes => ({ value := bytes, cause := Option.none } : ViewWireOutput))

public structure ViewWireSizes where
  left : Nat
  right : Nat

@[expose] public def viewWireAppend (left : ByteArray) (right : ByteArray) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray) := (match ({ left := (LexLeanRuntime.length (left) : Nat), right := (LexLeanRuntime.length (right) : Nat) } : ViewWireSizes) with | ViewWireSizes.mk leftSize rightSize => (match (Nat.ble (leftSize) (67108864)) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.ValueLimit) | Bool.true => (match (Nat.ble (rightSize) (67108864)) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.ValueLimit) | Bool.true => (match (Nat.ble ((leftSize + rightSize)) (67108864)) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.ValueLimit) | Bool.true => Except.ok ((LexLeanRuntime.append (left) (right) : ByteArray))))))

@[expose] public def viewWireJoin (left : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray)) (right : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray)) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray) := (match viewWireOutput (left) with | ViewWireOutput.mk «prefix» leftCause => (match leftCause with | Option.some cause => Except.error (cause) | Option.none => (match viewWireOutput (right) with | ViewWireOutput.mk suffix rightCause => (match rightCause with | Option.some cause => Except.error (cause) | Option.none => viewWireAppend («prefix») (suffix)))))

@[expose] public def viewWireErrorBytes (cause : PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) : ByteArray := (match cause with | PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.BadLimits => ByteArray.mk #[131, 1, 1, 0] | PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.BadCursor => ByteArray.mk #[131, 1, 1, 1] | PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.Truncated => ByteArray.mk #[131, 1, 1, 2] | PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.WrongType => ByteArray.mk #[131, 1, 1, 3] | PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.UnsupportedHead => ByteArray.mk #[131, 1, 1, 4] | PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.NonCanonical => ByteArray.mk #[131, 1, 1, 5] | PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.ValueLimit => ByteArray.mk #[131, 1, 1, 6] | PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.InvalidUtf8 => ByteArray.mk #[131, 1, 1, 7] | PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.TrailingInput => ByteArray.mk #[131, 1, 1, 8])

public structure ViewReadPresentation where
  value : PrismPM.Foundation.View.Browser.V1.Model.Presentation
  cursor : Nat
  remaining : Nat

public structure ViewReadNat where
  value : Nat
  cursor : Nat
  remaining : Nat

public structure ViewReadNodeList where
  value : List (PrismPM.Foundation.View.Browser.V1.Model.Node)
  cursor : Nat
  remaining : Nat

public structure ViewReadNode where
  value : PrismPM.Foundation.View.Browser.V1.Model.Node
  cursor : Nat
  remaining : Nat

public structure ViewReadContent where
  value : PrismPM.Foundation.View.Browser.V1.Model.Content
  cursor : Nat
  remaining : Nat

public structure ViewReadText where
  value : String
  cursor : Nat
  remaining : Nat

public structure ViewReadBool where
  value : Bool
  cursor : Nat
  remaining : Nat

public structure ViewReadChoiceList where
  value : List (PrismPM.Foundation.View.Browser.V1.Model.Choice)
  cursor : Nat
  remaining : Nat

public structure ViewReadChoice where
  value : PrismPM.Foundation.View.Browser.V1.Model.Choice
  cursor : Nat
  remaining : Nat

public structure ViewReadNatList where
  value : List (Nat)
  cursor : Nat
  remaining : Nat

public structure ViewReadTableRowList where
  value : List (PrismPM.Foundation.View.Browser.V1.Model.TableRow)
  cursor : Nat
  remaining : Nat

public structure ViewReadTableRow where
  value : PrismPM.Foundation.View.Browser.V1.Model.TableRow
  cursor : Nat
  remaining : Nat

public structure ViewReadTextList where
  value : List (String)
  cursor : Nat
  remaining : Nat

public structure ViewReadIntent where
  value : PrismPM.Foundation.View.Browser.V1.Model.Intent
  cursor : Nat
  remaining : Nat

public structure ViewReadFieldValueList where
  value : List (PrismPM.Foundation.View.Browser.V1.Model.FieldValue)
  cursor : Nat
  remaining : Nat

public structure ViewReadFieldValue where
  value : PrismPM.Foundation.View.Browser.V1.Model.FieldValue
  cursor : Nat
  remaining : Nat

public structure ViewReadValue where
  value : PrismPM.Foundation.View.Browser.V1.Model.Value
  cursor : Nat
  remaining : Nat

@[expose] public def readViewNat (input : ViewWireInput) (cursor : Nat) (remaining : Nat) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ViewReadNat) := (match (Nat.blt (0) (remaining)) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.ValueLimit) | Bool.true => (match readViewWireNat (input) (cursor) with | Except.error cause => Except.error (cause) | Except.ok parsed => Except.ok (({ value := (parsed).value, cursor := (parsed).cursor, remaining := (LexLeanRuntime.subtract (remaining) (1) : Nat) } : ViewReadNat))))

@[expose] public def readViewText (input : ViewWireInput) (cursor : Nat) (remaining : Nat) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ViewReadText) := (match (Nat.blt (0) (remaining)) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.ValueLimit) | Bool.true => (match readViewWireText (input) (cursor) with | Except.error cause => Except.error (cause) | Except.ok parsed => Except.ok (({ value := (parsed).value, cursor := (parsed).cursor, remaining := (LexLeanRuntime.subtract (remaining) (1) : Nat) } : ViewReadText))))

@[expose] public def readViewBool (input : ViewWireInput) (cursor : Nat) (remaining : Nat) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ViewReadBool) := (match (Nat.blt (0) (remaining)) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.ValueLimit) | Bool.true => (match readViewWireBool (input) (cursor) with | Except.error cause => Except.error (cause) | Except.ok parsed => Except.ok (({ value := (parsed).value, cursor := (parsed).cursor, remaining := (LexLeanRuntime.subtract (remaining) (1) : Nat) } : ViewReadBool))))

@[expose] public def readViewChoice (input : ViewWireInput) (cursor : Nat) (remaining : Nat) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ViewReadChoice) := (match (Nat.blt (0) (remaining)) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.ValueLimit) | Bool.true => (match viewWireReadArray (input) (cursor) (2) with | Except.error cause => Except.error (cause) | Except.ok header => (match (Nat.beq ((header).count) (2)) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.WrongType) | Bool.true => (match readViewNat (input) ((header).cursor) ((LexLeanRuntime.subtract (remaining) (1) : Nat)) with | Except.error cause => Except.error (cause) | Except.ok field0 => (match readViewNat (input) ((field0).cursor) ((field0).remaining) with | Except.error cause => Except.error (cause) | Except.ok field1 => Except.ok (({ value := ({ id := (field0).value, label := (field1).value } : PrismPM.Foundation.View.Browser.V1.Model.Choice), cursor := (field1).cursor, remaining := (field1).remaining } : ViewReadChoice)))))))

public structure ViewReadChoiceListOutcome where
  value : ViewReadChoiceList
  cause : Option (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError)

@[expose] public def viewReadChoiceListOutcome (result : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ViewReadChoiceList)) : ViewReadChoiceListOutcome := (match result with | Except.error cause => ({ value := ({ value := List.nil, cursor := 0, remaining := 0 } : ViewReadChoiceList), cause := Option.some (cause) } : ViewReadChoiceListOutcome) | Except.ok value => ({ value := value, cause := Option.none } : ViewReadChoiceListOutcome))

@[expose] public def readViewChoiceListItems : (input : ViewWireInput) -> (cursor : Nat) -> (count : Nat) -> (remaining : Nat) -> Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ViewReadChoiceList)
  | _input, cursor, Nat.zero, remaining => Except.ok (({ value := List.nil, cursor := cursor, remaining := remaining } : ViewReadChoiceList))
  | input, cursor, Nat.succ restCount, remaining => (match readViewChoice (input) (cursor) (remaining) with | Except.error cause => Except.error (cause) | Except.ok item => (match viewReadChoiceListOutcome (readViewChoiceListItems (input) ((item).cursor) (restCount) ((item).remaining)) with | ViewReadChoiceListOutcome.mk rest readCause => (match readCause with | Option.some cause => Except.error (cause) | Option.none => Except.ok (({ value := List.cons ((item).value) ((rest).value), cursor := (rest).cursor, remaining := (rest).remaining } : ViewReadChoiceList)))))

@[expose] public def readViewChoiceList (input : ViewWireInput) (cursor : Nat) (remaining : Nat) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ViewReadChoiceList) := (match (Nat.blt (0) (remaining)) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.ValueLimit) | Bool.true => (match viewWireReadArray (input) (cursor) (256) with | Except.error cause => Except.error (cause) | Except.ok header => readViewChoiceListItems (input) ((header).cursor) ((header).count) ((LexLeanRuntime.subtract (remaining) (1) : Nat))))

public structure ViewReadNatListOutcome where
  value : ViewReadNatList
  cause : Option (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError)

@[expose] public def viewReadNatListOutcome (result : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ViewReadNatList)) : ViewReadNatListOutcome := (match result with | Except.error cause => ({ value := ({ value := List.nil, cursor := 0, remaining := 0 } : ViewReadNatList), cause := Option.some (cause) } : ViewReadNatListOutcome) | Except.ok value => ({ value := value, cause := Option.none } : ViewReadNatListOutcome))

@[expose] public def readViewNatListItems : (input : ViewWireInput) -> (cursor : Nat) -> (count : Nat) -> (remaining : Nat) -> Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ViewReadNatList)
  | _input, cursor, Nat.zero, remaining => Except.ok (({ value := List.nil, cursor := cursor, remaining := remaining } : ViewReadNatList))
  | input, cursor, Nat.succ restCount, remaining => (match readViewNat (input) (cursor) (remaining) with | Except.error cause => Except.error (cause) | Except.ok item => (match viewReadNatListOutcome (readViewNatListItems (input) ((item).cursor) (restCount) ((item).remaining)) with | ViewReadNatListOutcome.mk rest readCause => (match readCause with | Option.some cause => Except.error (cause) | Option.none => Except.ok (({ value := List.cons ((item).value) ((rest).value), cursor := (rest).cursor, remaining := (rest).remaining } : ViewReadNatList)))))

@[expose] public def readViewNatList (input : ViewWireInput) (cursor : Nat) (remaining : Nat) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ViewReadNatList) := (match (Nat.blt (0) (remaining)) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.ValueLimit) | Bool.true => (match viewWireReadArray (input) (cursor) (16) with | Except.error cause => Except.error (cause) | Except.ok header => readViewNatListItems (input) ((header).cursor) ((header).count) ((LexLeanRuntime.subtract (remaining) (1) : Nat))))

public structure ViewReadTableChunkList where
  value : List (PrismPM.Foundation.View.Browser.V1.Model.TableChunk)
  cursor : Nat
  remaining : Nat

public structure ViewReadTextListOutcome where
  value : ViewReadTextList
  cause : Option (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError)

@[expose] public def viewReadTextListOutcome (result : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ViewReadTextList)) : ViewReadTextListOutcome := (match result with | Except.error cause => ({ value := ({ value := List.nil, cursor := 0, remaining := 0 } : ViewReadTextList), cause := Option.some (cause) } : ViewReadTextListOutcome) | Except.ok value => ({ value := value, cause := Option.none } : ViewReadTextListOutcome))

@[expose] public def readViewTextListItems : (input : ViewWireInput) -> (cursor : Nat) -> (count : Nat) -> (remaining : Nat) -> Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ViewReadTextList)
  | _input, cursor, Nat.zero, remaining => Except.ok (({ value := List.nil, cursor := cursor, remaining := remaining } : ViewReadTextList))
  | input, cursor, Nat.succ restCount, remaining => (match readViewText (input) (cursor) (remaining) with | Except.error cause => Except.error (cause) | Except.ok item => (match viewReadTextListOutcome (readViewTextListItems (input) ((item).cursor) (restCount) ((item).remaining)) with | ViewReadTextListOutcome.mk rest readCause => (match readCause with | Option.some cause => Except.error (cause) | Option.none => Except.ok (({ value := List.cons ((item).value) ((rest).value), cursor := (rest).cursor, remaining := (rest).remaining } : ViewReadTextList)))))

@[expose] public def readViewTextList (input : ViewWireInput) (cursor : Nat) (remaining : Nat) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ViewReadTextList) := (match (Nat.blt (0) (remaining)) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.ValueLimit) | Bool.true => (match viewWireReadArray (input) (cursor) (16) with | Except.error cause => Except.error (cause) | Except.ok header => readViewTextListItems (input) ((header).cursor) ((header).count) ((LexLeanRuntime.subtract (remaining) (1) : Nat))))

@[expose] public def readViewTableRow (input : ViewWireInput) (cursor : Nat) (remaining : Nat) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ViewReadTableRow) := (match (Nat.blt (0) (remaining)) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.ValueLimit) | Bool.true => (match readViewTextList (input) (cursor) (remaining) with | Except.error cause => Except.error (cause) | Except.ok row => Except.ok (({ value := ({ cells := (row).value } : PrismPM.Foundation.View.Browser.V1.Model.TableRow), cursor := (row).cursor, remaining := (row).remaining } : ViewReadTableRow))))

public structure ViewReadTableRowListOutcome where
  value : ViewReadTableRowList
  cause : Option (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError)

@[expose] public def viewReadTableRowListOutcome (result : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ViewReadTableRowList)) : ViewReadTableRowListOutcome := (match result with | Except.error cause => ({ value := ({ value := List.nil, cursor := 0, remaining := 0 } : ViewReadTableRowList), cause := Option.some (cause) } : ViewReadTableRowListOutcome) | Except.ok value => ({ value := value, cause := Option.none } : ViewReadTableRowListOutcome))

@[expose] public def readViewTableRowListItems : (input : ViewWireInput) -> (cursor : Nat) -> (count : Nat) -> (remaining : Nat) -> Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ViewReadTableRowList)
  | _input, cursor, Nat.zero, remaining => Except.ok (({ value := List.nil, cursor := cursor, remaining := remaining } : ViewReadTableRowList))
  | input, cursor, Nat.succ restCount, remaining => (match readViewTableRow (input) (cursor) (remaining) with | Except.error cause => Except.error (cause) | Except.ok item => (match viewReadTableRowListOutcome (readViewTableRowListItems (input) ((item).cursor) (restCount) ((item).remaining)) with | ViewReadTableRowListOutcome.mk tailRows readCause => (match readCause with | Option.some cause => Except.error (cause) | Option.none => Except.ok (({ value := List.cons ((item).value) ((tailRows).value), cursor := (tailRows).cursor, remaining := (tailRows).remaining } : ViewReadTableRowList)))))

public structure ViewReadTableChunkListOutcome where
  value : ViewReadTableChunkList
  cause : Option (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError)

@[expose] public def viewReadTableChunkListOutcome (result : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ViewReadTableChunkList)) : ViewReadTableChunkListOutcome := (match result with | Except.error cause => ({ value := ({ value := List.nil, cursor := 0, remaining := 0 } : ViewReadTableChunkList), cause := Option.some (cause) } : ViewReadTableChunkListOutcome) | Except.ok value => ({ value := value, cause := Option.none } : ViewReadTableChunkListOutcome))

@[expose] public def readViewTableGroups : (input : ViewWireInput) -> (cursor : Nat) -> (groups : Nat) -> (rowsLeft : Nat) -> (remaining : Nat) -> Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ViewReadTableChunkList)
  | _input, cursor, Nat.zero, rowsLeft, remaining => (match (Nat.beq (rowsLeft) (0)) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.ValueLimit) | Bool.true => Except.ok (({ value := List.nil, cursor := cursor, remaining := remaining } : ViewReadTableChunkList)))
  | input, cursor, Nat.succ restGroups, rowsLeft, remaining => (match (Nat.blt (0) (rowsLeft)) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.ValueLimit) | Bool.true => (match readViewTableRowListItems (input) (cursor) ((match (Nat.ble (rowsLeft) (16)) with | Bool.false => 16 | Bool.true => rowsLeft)) (remaining) with | Except.error cause => Except.error (cause) | Except.ok batch => (match viewReadTableChunkListOutcome (readViewTableGroups (input) ((batch).cursor) (restGroups) ((LexLeanRuntime.subtract (rowsLeft) ((match (Nat.ble (rowsLeft) (16)) with | Bool.false => 16 | Bool.true => rowsLeft)) : Nat)) ((batch).remaining)) with | ViewReadTableChunkListOutcome.mk tailGroups readCause => (match readCause with | Option.some cause => Except.error (cause) | Option.none => Except.ok (({ value := List.cons (({ rows := (batch).value } : PrismPM.Foundation.View.Browser.V1.Model.TableChunk)) ((tailGroups).value), cursor := (tailGroups).cursor, remaining := (tailGroups).remaining } : ViewReadTableChunkList))))))

@[expose] public def readViewTableChunkList (input : ViewWireInput) (cursor : Nat) (remaining : Nat) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ViewReadTableChunkList) := (match (Nat.blt (0) (remaining)) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.ValueLimit) | Bool.true => (match viewWireReadArray (input) (cursor) (4096) with | Except.error cause => Except.error (cause) | Except.ok header => readViewTableGroups (input) ((header).cursor) ((LexLeanRuntime.quotient (((header).count + 15)) (16) (0) : Nat)) ((header).count) ((LexLeanRuntime.subtract (remaining) (1) : Nat))))

@[expose] public def readViewContent (input : ViewWireInput) (cursor : Nat) (remaining : Nat) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ViewReadContent) := (match (Nat.blt (0) (remaining)) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.ValueLimit) | Bool.true => (match viewWireReadArray (input) (cursor) (8) with | Except.error cause => Except.error (cause) | Except.ok header => (match readViewNat (input) ((header).cursor) ((LexLeanRuntime.subtract (remaining) (1) : Nat)) with | Except.error cause => Except.error (cause) | Except.ok tag => (match (Nat.beq ((tag).value) (10)) with | Bool.false => (match (Nat.beq ((tag).value) (9)) with | Bool.false => (match (Nat.beq ((tag).value) (8)) with | Bool.false => (match (Nat.beq ((tag).value) (7)) with | Bool.false => (match (Nat.beq ((tag).value) (6)) with | Bool.false => (match (Nat.beq ((tag).value) (5)) with | Bool.false => (match (Nat.beq ((tag).value) (4)) with | Bool.false => (match (Nat.beq ((tag).value) (3)) with | Bool.false => (match (Nat.beq ((tag).value) (2)) with | Bool.false => (match (Nat.beq ((tag).value) (1)) with | Bool.false => (match (Nat.beq ((tag).value) (0)) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.WrongType) | Bool.true => (match (Nat.beq ((header).count) (2)) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.WrongType) | Bool.true => (match readViewNat (input) ((tag).cursor) ((tag).remaining) with | Except.error cause => Except.error (cause) | Except.ok field0 => Except.ok (({ value := PrismPM.Foundation.View.Browser.V1.Model.Content.Section ((field0).value), cursor := (field0).cursor, remaining := (field0).remaining } : ViewReadContent))))) | Bool.true => (match (Nat.beq ((header).count) (2)) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.WrongType) | Bool.true => (match readViewNat (input) ((tag).cursor) ((tag).remaining) with | Except.error cause => Except.error (cause) | Except.ok field0 => Except.ok (({ value := PrismPM.Foundation.View.Browser.V1.Model.Content.Navigation ((field0).value), cursor := (field0).cursor, remaining := (field0).remaining } : ViewReadContent))))) | Bool.true => (match (Nat.beq ((header).count) (2)) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.WrongType) | Bool.true => (match readViewNat (input) ((tag).cursor) ((tag).remaining) with | Except.error cause => Except.error (cause) | Except.ok field0 => Except.ok (({ value := PrismPM.Foundation.View.Browser.V1.Model.Content.Form ((field0).value), cursor := (field0).cursor, remaining := (field0).remaining } : ViewReadContent))))) | Bool.true => (match (Nat.beq ((header).count) (3)) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.WrongType) | Bool.true => (match readViewNat (input) ((tag).cursor) ((tag).remaining) with | Except.error cause => Except.error (cause) | Except.ok field0 => (match readViewNat (input) ((field0).cursor) ((field0).remaining) with | Except.error cause => Except.error (cause) | Except.ok field1 => Except.ok (({ value := PrismPM.Foundation.View.Browser.V1.Model.Content.Heading ((field0).value) ((field1).value), cursor := (field1).cursor, remaining := (field1).remaining } : ViewReadContent)))))) | Bool.true => (match (Nat.beq ((header).count) (2)) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.WrongType) | Bool.true => (match readViewText (input) ((tag).cursor) ((tag).remaining) with | Except.error cause => Except.error (cause) | Except.ok field0 => Except.ok (({ value := PrismPM.Foundation.View.Browser.V1.Model.Content.Text ((field0).value), cursor := (field0).cursor, remaining := (field0).remaining } : ViewReadContent))))) | Bool.true => (match (Nat.beq ((header).count) (7)) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.WrongType) | Bool.true => (match readViewNat (input) ((tag).cursor) ((tag).remaining) with | Except.error cause => Except.error (cause) | Except.ok field0 => (match readViewBool (input) ((field0).cursor) ((field0).remaining) with | Except.error cause => Except.error (cause) | Except.ok field1 => (match readViewBool (input) ((field1).cursor) ((field1).remaining) with | Except.error cause => Except.error (cause) | Except.ok field2 => (match readViewNat (input) ((field2).cursor) ((field2).remaining) with | Except.error cause => Except.error (cause) | Except.ok field3 => (match readViewText (input) ((field3).cursor) ((field3).remaining) with | Except.error cause => Except.error (cause) | Except.ok field4 => (match readViewNat (input) ((field4).cursor) ((field4).remaining) with | Except.error cause => Except.error (cause) | Except.ok field5 => Except.ok (({ value := PrismPM.Foundation.View.Browser.V1.Model.Content.Input ((field0).value) ((field1).value) ((field2).value) ((field3).value) ((field4).value) ((field5).value), cursor := (field5).cursor, remaining := (field5).remaining } : ViewReadContent)))))))))) | Bool.true => (match (Nat.beq ((header).count) (7)) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.WrongType) | Bool.true => (match readViewNat (input) ((tag).cursor) ((tag).remaining) with | Except.error cause => Except.error (cause) | Except.ok field0 => (match readViewBool (input) ((field0).cursor) ((field0).remaining) with | Except.error cause => Except.error (cause) | Except.ok field1 => (match readViewBool (input) ((field1).cursor) ((field1).remaining) with | Except.error cause => Except.error (cause) | Except.ok field2 => (match readViewNat (input) ((field2).cursor) ((field2).remaining) with | Except.error cause => Except.error (cause) | Except.ok field3 => (match readViewText (input) ((field3).cursor) ((field3).remaining) with | Except.error cause => Except.error (cause) | Except.ok field4 => (match readViewNat (input) ((field4).cursor) ((field4).remaining) with | Except.error cause => Except.error (cause) | Except.ok field5 => Except.ok (({ value := PrismPM.Foundation.View.Browser.V1.Model.Content.Multiline ((field0).value) ((field1).value) ((field2).value) ((field3).value) ((field4).value) ((field5).value), cursor := (field5).cursor, remaining := (field5).remaining } : ViewReadContent)))))))))) | Bool.true => (match (Nat.beq ((header).count) (7)) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.WrongType) | Bool.true => (match readViewNat (input) ((tag).cursor) ((tag).remaining) with | Except.error cause => Except.error (cause) | Except.ok field0 => (match readViewBool (input) ((field0).cursor) ((field0).remaining) with | Except.error cause => Except.error (cause) | Except.ok field1 => (match readViewBool (input) ((field1).cursor) ((field1).remaining) with | Except.error cause => Except.error (cause) | Except.ok field2 => (match readViewNat (input) ((field2).cursor) ((field2).remaining) with | Except.error cause => Except.error (cause) | Except.ok field3 => (match readViewChoiceList (input) ((field3).cursor) ((field3).remaining) with | Except.error cause => Except.error (cause) | Except.ok field4 => (match readViewNat (input) ((field4).cursor) ((field4).remaining) with | Except.error cause => Except.error (cause) | Except.ok field5 => Except.ok (({ value := PrismPM.Foundation.View.Browser.V1.Model.Content.Select ((field0).value) ((field1).value) ((field2).value) ((field3).value) ((field4).value) ((field5).value), cursor := (field5).cursor, remaining := (field5).remaining } : ViewReadContent)))))))))) | Bool.true => (match (Nat.beq ((header).count) (6)) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.WrongType) | Bool.true => (match readViewNat (input) ((tag).cursor) ((tag).remaining) with | Except.error cause => Except.error (cause) | Except.ok field0 => (match readViewNat (input) ((field0).cursor) ((field0).remaining) with | Except.error cause => Except.error (cause) | Except.ok field1 => (match readViewBool (input) ((field1).cursor) ((field1).remaining) with | Except.error cause => Except.error (cause) | Except.ok field2 => (match readViewBool (input) ((field2).cursor) ((field2).remaining) with | Except.error cause => Except.error (cause) | Except.ok field3 => (match readViewNatList (input) ((field3).cursor) ((field3).remaining) with | Except.error cause => Except.error (cause) | Except.ok field4 => Except.ok (({ value := PrismPM.Foundation.View.Browser.V1.Model.Content.Action ((field0).value) ((field1).value) ((field2).value) ((field3).value) ((field4).value), cursor := (field4).cursor, remaining := (field4).remaining } : ViewReadContent))))))))) | Bool.true => (match (Nat.beq ((header).count) (4)) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.WrongType) | Bool.true => (match readViewNat (input) ((tag).cursor) ((tag).remaining) with | Except.error cause => Except.error (cause) | Except.ok field0 => (match readViewNatList (input) ((field0).cursor) ((field0).remaining) with | Except.error cause => Except.error (cause) | Except.ok field1 => (match readViewTableChunkList (input) ((field1).cursor) ((field1).remaining) with | Except.error cause => Except.error (cause) | Except.ok field2 => Except.ok (({ value := PrismPM.Foundation.View.Browser.V1.Model.Content.Table ((field0).value) ((field1).value) ((field2).value), cursor := (field2).cursor, remaining := (field2).remaining } : ViewReadContent))))))) | Bool.true => (match (Nat.beq ((header).count) (6)) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.WrongType) | Bool.true => (match readViewNat (input) ((tag).cursor) ((tag).remaining) with | Except.error cause => Except.error (cause) | Except.ok field0 => (match readViewBool (input) ((field0).cursor) ((field0).remaining) with | Except.error cause => Except.error (cause) | Except.ok field1 => (match readViewBool (input) ((field1).cursor) ((field1).remaining) with | Except.error cause => Except.error (cause) | Except.ok field2 => (match readViewNat (input) ((field2).cursor) ((field2).remaining) with | Except.error cause => Except.error (cause) | Except.ok field3 => (match readViewNat (input) ((field3).cursor) ((field3).remaining) with | Except.error cause => Except.error (cause) | Except.ok field4 => Except.ok (({ value := PrismPM.Foundation.View.Browser.V1.Model.Content.SecretInput ((field0).value) ((field1).value) ((field2).value) ((field3).value) ((field4).value), cursor := (field4).cursor, remaining := (field4).remaining } : ViewReadContent))))))))))))

@[expose] public def readViewNode (input : ViewWireInput) (cursor : Nat) (remaining : Nat) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ViewReadNode) := (match (Nat.blt (0) (remaining)) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.ValueLimit) | Bool.true => (match viewWireReadArray (input) (cursor) (2) with | Except.error cause => Except.error (cause) | Except.ok header => (match (Nat.beq ((header).count) (2)) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.WrongType) | Bool.true => (match readViewNat (input) ((header).cursor) ((LexLeanRuntime.subtract (remaining) (1) : Nat)) with | Except.error cause => Except.error (cause) | Except.ok field0 => (match readViewContent (input) ((field0).cursor) ((field0).remaining) with | Except.error cause => Except.error (cause) | Except.ok field1 => Except.ok (({ value := ({ parent := (field0).value, content := (field1).value } : PrismPM.Foundation.View.Browser.V1.Model.Node), cursor := (field1).cursor, remaining := (field1).remaining } : ViewReadNode)))))))

public structure ViewReadNodeListOutcome where
  value : ViewReadNodeList
  cause : Option (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError)

@[expose] public def viewReadNodeListOutcome (result : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ViewReadNodeList)) : ViewReadNodeListOutcome := (match result with | Except.error cause => ({ value := ({ value := List.nil, cursor := 0, remaining := 0 } : ViewReadNodeList), cause := Option.some (cause) } : ViewReadNodeListOutcome) | Except.ok value => ({ value := value, cause := Option.none } : ViewReadNodeListOutcome))

@[expose] public def readViewNodeListItems : (input : ViewWireInput) -> (cursor : Nat) -> (count : Nat) -> (remaining : Nat) -> Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ViewReadNodeList)
  | _input, cursor, Nat.zero, remaining => Except.ok (({ value := List.nil, cursor := cursor, remaining := remaining } : ViewReadNodeList))
  | input, cursor, Nat.succ restCount, remaining => (match readViewNode (input) (cursor) (remaining) with | Except.error cause => Except.error (cause) | Except.ok item => (match viewReadNodeListOutcome (readViewNodeListItems (input) ((item).cursor) (restCount) ((item).remaining)) with | ViewReadNodeListOutcome.mk rest readCause => (match readCause with | Option.some cause => Except.error (cause) | Option.none => Except.ok (({ value := List.cons ((item).value) ((rest).value), cursor := (rest).cursor, remaining := (rest).remaining } : ViewReadNodeList)))))

@[expose] public def readViewNodeList (input : ViewWireInput) (cursor : Nat) (remaining : Nat) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ViewReadNodeList) := (match (Nat.blt (0) (remaining)) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.ValueLimit) | Bool.true => (match viewWireReadArray (input) (cursor) (256) with | Except.error cause => Except.error (cause) | Except.ok header => readViewNodeListItems (input) ((header).cursor) ((header).count) ((LexLeanRuntime.subtract (remaining) (1) : Nat))))

@[expose] public def readViewPresentation (input : ViewWireInput) (cursor : Nat) (remaining : Nat) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ViewReadPresentation) := (match (Nat.blt (0) (remaining)) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.ValueLimit) | Bool.true => (match viewWireReadArray (input) (cursor) (7) with | Except.error cause => Except.error (cause) | Except.ok header => (match (Nat.beq ((header).count) (7)) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.WrongType) | Bool.true => (match readViewNat (input) ((header).cursor) ((LexLeanRuntime.subtract (remaining) (1) : Nat)) with | Except.error cause => Except.error (cause) | Except.ok version => (match (Nat.beq ((version).value) (1)) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.WrongType) | Bool.true => (match readViewNat (input) ((version).cursor) ((version).remaining) with | Except.error cause => Except.error (cause) | Except.ok field0 => (match readViewNat (input) ((field0).cursor) ((field0).remaining) with | Except.error cause => Except.error (cause) | Except.ok field1 => (match readViewNat (input) ((field1).cursor) ((field1).remaining) with | Except.error cause => Except.error (cause) | Except.ok field2 => (match readViewNat (input) ((field2).cursor) ((field2).remaining) with | Except.error cause => Except.error (cause) | Except.ok field3 => (match readViewNat (input) ((field3).cursor) ((field3).remaining) with | Except.error cause => Except.error (cause) | Except.ok field4 => (match readViewNodeList (input) ((field4).cursor) ((field4).remaining) with | Except.error cause => Except.error (cause) | Except.ok field5 => Except.ok (({ value := ({ revision := (field0).value, phase := (field1).value, status := (field2).value, live := (field3).value, focus := (field4).value, nodes := (field5).value } : PrismPM.Foundation.View.Browser.V1.Model.Presentation), cursor := (field5).cursor, remaining := (field5).remaining } : ViewReadPresentation)))))))))))))

@[expose] public def viewCountNodeList : (items : List (PrismPM.Foundation.View.Browser.V1.Model.Node)) -> Nat
  | List.nil => 0
  | List.cons _ tail => (1 + viewCountNodeList (tail))

@[expose] public def viewCountChoiceList : (items : List (PrismPM.Foundation.View.Browser.V1.Model.Choice)) -> Nat
  | List.nil => 0
  | List.cons _ tail => (1 + viewCountChoiceList (tail))

@[expose] public def viewCountNatList : (items : List (Nat)) -> Nat
  | List.nil => 0
  | List.cons _ tail => (1 + viewCountNatList (tail))

@[expose] public def readViewTableRowList (input : ViewWireInput) (cursor : Nat) (remaining : Nat) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ViewReadTableRowList) := (match (Nat.blt (0) (remaining)) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.ValueLimit) | Bool.true => (match viewWireReadArray (input) (cursor) (16) with | Except.error cause => Except.error (cause) | Except.ok header => readViewTableRowListItems (input) ((header).cursor) ((header).count) ((LexLeanRuntime.subtract (remaining) (1) : Nat))))

@[expose] public def viewCountTableRowList : (items : List (PrismPM.Foundation.View.Browser.V1.Model.TableRow)) -> Nat
  | List.nil => 0
  | List.cons _ tail => (1 + viewCountTableRowList (tail))

@[expose] public def viewCountTextList : (items : List (String)) -> Nat
  | List.nil => 0
  | List.cons _ tail => (1 + viewCountTextList (tail))

@[expose] public def readViewValue (input : ViewWireInput) (cursor : Nat) (remaining : Nat) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ViewReadValue) := (match (Nat.blt (0) (remaining)) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.ValueLimit) | Bool.true => (match viewWireReadHeader (input) (cursor) (3) with | Except.error peekCause => (match peekCause with | PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.BadLimits => Except.error (peekCause) | PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.BadCursor => Except.error (peekCause) | PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.Truncated => Except.error (peekCause) | PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.WrongType => (match readViewNat (input) (cursor) (remaining) with | Except.error cause => Except.error (cause) | Except.ok number => Except.ok (({ value := PrismPM.Foundation.View.Browser.V1.Model.Value.Choice ((number).value), cursor := (number).cursor, remaining := (number).remaining } : ViewReadValue))) | PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.UnsupportedHead => Except.error (peekCause) | PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.NonCanonical => Except.error (peekCause) | PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.ValueLimit => Except.error (peekCause) | PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.InvalidUtf8 => Except.error (peekCause) | PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.TrailingInput => Except.error (peekCause)) | Except.ok _ => (match readViewText (input) (cursor) (remaining) with | Except.error cause => Except.error (cause) | Except.ok text => Except.ok (({ value := PrismPM.Foundation.View.Browser.V1.Model.Value.Text ((text).value), cursor := (text).cursor, remaining := (text).remaining } : ViewReadValue)))))

@[expose] public def readViewFieldValue (input : ViewWireInput) (cursor : Nat) (remaining : Nat) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ViewReadFieldValue) := (match (Nat.blt (0) (remaining)) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.ValueLimit) | Bool.true => (match viewWireReadArray (input) (cursor) (2) with | Except.error cause => Except.error (cause) | Except.ok header => (match (Nat.beq ((header).count) (2)) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.WrongType) | Bool.true => (match readViewNat (input) ((header).cursor) ((LexLeanRuntime.subtract (remaining) (1) : Nat)) with | Except.error cause => Except.error (cause) | Except.ok field0 => (match readViewValue (input) ((field0).cursor) ((field0).remaining) with | Except.error cause => Except.error (cause) | Except.ok field1 => Except.ok (({ value := ({ node := (field0).value, value := (field1).value } : PrismPM.Foundation.View.Browser.V1.Model.FieldValue), cursor := (field1).cursor, remaining := (field1).remaining } : ViewReadFieldValue)))))))

public structure ViewReadFieldValueListOutcome where
  value : ViewReadFieldValueList
  cause : Option (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError)

@[expose] public def viewReadFieldValueListOutcome (result : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ViewReadFieldValueList)) : ViewReadFieldValueListOutcome := (match result with | Except.error cause => ({ value := ({ value := List.nil, cursor := 0, remaining := 0 } : ViewReadFieldValueList), cause := Option.some (cause) } : ViewReadFieldValueListOutcome) | Except.ok value => ({ value := value, cause := Option.none } : ViewReadFieldValueListOutcome))

@[expose] public def readViewFieldValueListItems : (input : ViewWireInput) -> (cursor : Nat) -> (count : Nat) -> (remaining : Nat) -> Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ViewReadFieldValueList)
  | _input, cursor, Nat.zero, remaining => Except.ok (({ value := List.nil, cursor := cursor, remaining := remaining } : ViewReadFieldValueList))
  | input, cursor, Nat.succ restCount, remaining => (match readViewFieldValue (input) (cursor) (remaining) with | Except.error cause => Except.error (cause) | Except.ok item => (match viewReadFieldValueListOutcome (readViewFieldValueListItems (input) ((item).cursor) (restCount) ((item).remaining)) with | ViewReadFieldValueListOutcome.mk rest readCause => (match readCause with | Option.some cause => Except.error (cause) | Option.none => Except.ok (({ value := List.cons ((item).value) ((rest).value), cursor := (rest).cursor, remaining := (rest).remaining } : ViewReadFieldValueList)))))

@[expose] public def readViewFieldValueList (input : ViewWireInput) (cursor : Nat) (remaining : Nat) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ViewReadFieldValueList) := (match (Nat.blt (0) (remaining)) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.ValueLimit) | Bool.true => (match viewWireReadArray (input) (cursor) (16) with | Except.error cause => Except.error (cause) | Except.ok header => readViewFieldValueListItems (input) ((header).cursor) ((header).count) ((LexLeanRuntime.subtract (remaining) (1) : Nat))))

@[expose] public def readViewIntent (input : ViewWireInput) (cursor : Nat) (remaining : Nat) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ViewReadIntent) := (match (Nat.blt (0) (remaining)) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.ValueLimit) | Bool.true => (match viewWireReadArray (input) (cursor) (4) with | Except.error cause => Except.error (cause) | Except.ok header => (match (Nat.beq ((header).count) (4)) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.WrongType) | Bool.true => (match readViewNat (input) ((header).cursor) ((LexLeanRuntime.subtract (remaining) (1) : Nat)) with | Except.error cause => Except.error (cause) | Except.ok version => (match (Nat.beq ((version).value) (1)) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.WrongType) | Bool.true => (match readViewNat (input) ((version).cursor) ((version).remaining) with | Except.error cause => Except.error (cause) | Except.ok field0 => (match readViewNat (input) ((field0).cursor) ((field0).remaining) with | Except.error cause => Except.error (cause) | Except.ok field1 => (match readViewFieldValueList (input) ((field1).cursor) ((field1).remaining) with | Except.error cause => Except.error (cause) | Except.ok field2 => Except.ok (({ value := ({ revision := (field0).value, action := (field1).value, fields := (field2).value } : PrismPM.Foundation.View.Browser.V1.Model.Intent), cursor := (field2).cursor, remaining := (field2).remaining } : ViewReadIntent))))))))))

@[expose] public def viewCountFieldValueList : (items : List (PrismPM.Foundation.View.Browser.V1.Model.FieldValue)) -> Nat
  | List.nil => 0
  | List.cons _ tail => (1 + viewCountFieldValueList (tail))

@[expose] public def writeViewNat (value : Nat) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray) := PrismPM.Foundation.Codec.Cbor.V1.Primitive.writeCborPrimitive (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborValue.Unsigned (value)) (viewWireLimits)

@[expose] public def writeViewText (value : String) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray) := PrismPM.Foundation.Codec.Cbor.V1.Primitive.writeCborPrimitive (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborValue.TextString (value)) (viewWireLimits)

@[expose] public def writeViewBool (value : Bool) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray) := PrismPM.Foundation.Codec.Cbor.V1.Primitive.writeCborPrimitive (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborValue.Boolean (value)) (viewWireLimits)

@[expose] public def writeViewChoiceInto (value : PrismPM.Foundation.View.Browser.V1.Model.Choice) (accumulated : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray)) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray) := viewWireJoin (viewWireJoin (viewWireJoin (accumulated) (PrismPM.Foundation.Codec.Cbor.V1.Primitive.writeCborArrayHead (2) (viewWireLimits))) (writeViewNat ((value).id))) (writeViewNat ((value).label))

@[expose] public def writeViewChoiceListItemsInto : (value : List (PrismPM.Foundation.View.Browser.V1.Model.Choice)) -> (accumulated : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray)) -> Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray)
  | List.nil, accumulated => accumulated
  | List.cons head tail, accumulated => writeViewChoiceListItemsInto (tail) (writeViewChoiceInto (head) (accumulated))

@[expose] public def writeViewChoiceListInto (value : List (PrismPM.Foundation.View.Browser.V1.Model.Choice)) (accumulated : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray)) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray) := (match (Nat.ble (viewCountChoiceList (value)) (256)) with | Bool.false => viewWireJoin (accumulated) (Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.ValueLimit)) | Bool.true => writeViewChoiceListItemsInto (value) (viewWireJoin (accumulated) (PrismPM.Foundation.Codec.Cbor.V1.Primitive.writeCborArrayHead (viewCountChoiceList (value)) (viewWireLimits))))

@[expose] public def writeViewNatListItemsInto : (value : List (Nat)) -> (accumulated : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray)) -> Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray)
  | List.nil, accumulated => accumulated
  | List.cons head tail, accumulated => writeViewNatListItemsInto (tail) (viewWireJoin (accumulated) (writeViewNat (head)))

@[expose] public def writeViewNatListInto (value : List (Nat)) (accumulated : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray)) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray) := (match (Nat.ble (viewCountNatList (value)) (16)) with | Bool.false => viewWireJoin (accumulated) (Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.ValueLimit)) | Bool.true => writeViewNatListItemsInto (value) (viewWireJoin (accumulated) (PrismPM.Foundation.Codec.Cbor.V1.Primitive.writeCborArrayHead (viewCountNatList (value)) (viewWireLimits))))

@[expose] public def viewChunkRowCount : (items : List (PrismPM.Foundation.View.Browser.V1.Model.TableChunk)) -> Nat
  | List.nil => 0
  | List.cons head tail => (viewCountTableRowList ((head).rows) + viewChunkRowCount (tail))

@[expose] public def writeViewTextListItemsInto : (value : List (String)) -> (accumulated : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray)) -> Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray)
  | List.nil, accumulated => accumulated
  | List.cons head tail, accumulated => writeViewTextListItemsInto (tail) (viewWireJoin (accumulated) (writeViewText (head)))

@[expose] public def writeViewTextListInto (value : List (String)) (accumulated : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray)) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray) := (match (Nat.ble (viewCountTextList (value)) (16)) with | Bool.false => viewWireJoin (accumulated) (Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.ValueLimit)) | Bool.true => writeViewTextListItemsInto (value) (viewWireJoin (accumulated) (PrismPM.Foundation.Codec.Cbor.V1.Primitive.writeCborArrayHead (viewCountTextList (value)) (viewWireLimits))))

@[expose] public def writeViewTableRowInto (value : PrismPM.Foundation.View.Browser.V1.Model.TableRow) (accumulated : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray)) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray) := writeViewTextListInto ((value).cells) (accumulated)

@[expose] public def writeViewTableRowListItemsInto : (value : List (PrismPM.Foundation.View.Browser.V1.Model.TableRow)) -> (accumulated : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray)) -> Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray)
  | List.nil, accumulated => accumulated
  | List.cons head tail, accumulated => writeViewTableRowListItemsInto (tail) (writeViewTableRowInto (head) (accumulated))

@[expose] public def writeViewTableChunkListItemsInto : (value : List (PrismPM.Foundation.View.Browser.V1.Model.TableChunk)) -> (accumulated : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray)) -> Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray)
  | List.nil, accumulated => accumulated
  | List.cons head tail, accumulated => writeViewTableChunkListItemsInto (tail) (writeViewTableRowListItemsInto ((head).rows) (accumulated))

@[expose] public def writeViewTableChunkListInto (value : List (PrismPM.Foundation.View.Browser.V1.Model.TableChunk)) (accumulated : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray)) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray) := (match (Nat.ble (viewChunkRowCount (value)) (4096)) with | Bool.false => viewWireJoin (accumulated) (Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.ValueLimit)) | Bool.true => writeViewTableChunkListItemsInto (value) (viewWireJoin (accumulated) (PrismPM.Foundation.Codec.Cbor.V1.Primitive.writeCborArrayHead (viewChunkRowCount (value)) (viewWireLimits))))

@[expose] public def writeViewContentInto (value : PrismPM.Foundation.View.Browser.V1.Model.Content) (accumulated : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray)) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray) := (match value with | PrismPM.Foundation.View.Browser.V1.Model.Content.Section x0 => viewWireJoin (viewWireJoin (viewWireJoin (accumulated) (PrismPM.Foundation.Codec.Cbor.V1.Primitive.writeCborArrayHead (2) (viewWireLimits))) (writeViewNat (0))) (writeViewNat (x0)) | PrismPM.Foundation.View.Browser.V1.Model.Content.Navigation x0 => viewWireJoin (viewWireJoin (viewWireJoin (accumulated) (PrismPM.Foundation.Codec.Cbor.V1.Primitive.writeCborArrayHead (2) (viewWireLimits))) (writeViewNat (1))) (writeViewNat (x0)) | PrismPM.Foundation.View.Browser.V1.Model.Content.Form x0 => viewWireJoin (viewWireJoin (viewWireJoin (accumulated) (PrismPM.Foundation.Codec.Cbor.V1.Primitive.writeCborArrayHead (2) (viewWireLimits))) (writeViewNat (2))) (writeViewNat (x0)) | PrismPM.Foundation.View.Browser.V1.Model.Content.Heading x0 x1 => viewWireJoin (viewWireJoin (viewWireJoin (viewWireJoin (accumulated) (PrismPM.Foundation.Codec.Cbor.V1.Primitive.writeCborArrayHead (3) (viewWireLimits))) (writeViewNat (3))) (writeViewNat (x0))) (writeViewNat (x1)) | PrismPM.Foundation.View.Browser.V1.Model.Content.Text x0 => viewWireJoin (viewWireJoin (viewWireJoin (accumulated) (PrismPM.Foundation.Codec.Cbor.V1.Primitive.writeCborArrayHead (2) (viewWireLimits))) (writeViewNat (4))) (writeViewText (x0)) | PrismPM.Foundation.View.Browser.V1.Model.Content.Input x0 x1 x2 x3 x4 x5 => viewWireJoin (viewWireJoin (viewWireJoin (viewWireJoin (viewWireJoin (viewWireJoin (viewWireJoin (viewWireJoin (accumulated) (PrismPM.Foundation.Codec.Cbor.V1.Primitive.writeCborArrayHead (7) (viewWireLimits))) (writeViewNat (5))) (writeViewNat (x0))) (writeViewBool (x1))) (writeViewBool (x2))) (writeViewNat (x3))) (writeViewText (x4))) (writeViewNat (x5)) | PrismPM.Foundation.View.Browser.V1.Model.Content.Multiline x0 x1 x2 x3 x4 x5 => viewWireJoin (viewWireJoin (viewWireJoin (viewWireJoin (viewWireJoin (viewWireJoin (viewWireJoin (viewWireJoin (accumulated) (PrismPM.Foundation.Codec.Cbor.V1.Primitive.writeCborArrayHead (7) (viewWireLimits))) (writeViewNat (6))) (writeViewNat (x0))) (writeViewBool (x1))) (writeViewBool (x2))) (writeViewNat (x3))) (writeViewText (x4))) (writeViewNat (x5)) | PrismPM.Foundation.View.Browser.V1.Model.Content.Select x0 x1 x2 x3 x4 x5 => viewWireJoin (writeViewChoiceListInto (x4) (viewWireJoin (viewWireJoin (viewWireJoin (viewWireJoin (viewWireJoin (viewWireJoin (accumulated) (PrismPM.Foundation.Codec.Cbor.V1.Primitive.writeCborArrayHead (7) (viewWireLimits))) (writeViewNat (7))) (writeViewNat (x0))) (writeViewBool (x1))) (writeViewBool (x2))) (writeViewNat (x3)))) (writeViewNat (x5)) | PrismPM.Foundation.View.Browser.V1.Model.Content.Action x0 x1 x2 x3 x4 => writeViewNatListInto (x4) (viewWireJoin (viewWireJoin (viewWireJoin (viewWireJoin (viewWireJoin (viewWireJoin (accumulated) (PrismPM.Foundation.Codec.Cbor.V1.Primitive.writeCborArrayHead (6) (viewWireLimits))) (writeViewNat (8))) (writeViewNat (x0))) (writeViewNat (x1))) (writeViewBool (x2))) (writeViewBool (x3))) | PrismPM.Foundation.View.Browser.V1.Model.Content.Table x0 x1 x2 => writeViewTableChunkListInto (x2) (writeViewNatListInto (x1) (viewWireJoin (viewWireJoin (viewWireJoin (accumulated) (PrismPM.Foundation.Codec.Cbor.V1.Primitive.writeCborArrayHead (4) (viewWireLimits))) (writeViewNat (9))) (writeViewNat (x0)))) | PrismPM.Foundation.View.Browser.V1.Model.Content.SecretInput x0 x1 x2 x3 x4 => viewWireJoin (viewWireJoin (viewWireJoin (viewWireJoin (viewWireJoin (viewWireJoin (viewWireJoin (accumulated) (PrismPM.Foundation.Codec.Cbor.V1.Primitive.writeCborArrayHead (6) (viewWireLimits))) (writeViewNat (10))) (writeViewNat (x0))) (writeViewBool (x1))) (writeViewBool (x2))) (writeViewNat (x3))) (writeViewNat (x4)))

@[expose] public def writeViewNodeInto (value : PrismPM.Foundation.View.Browser.V1.Model.Node) (accumulated : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray)) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray) := writeViewContentInto ((value).content) (viewWireJoin (viewWireJoin (accumulated) (PrismPM.Foundation.Codec.Cbor.V1.Primitive.writeCborArrayHead (2) (viewWireLimits))) (writeViewNat ((value).parent)))

@[expose] public def writeViewNodeListItemsInto : (value : List (PrismPM.Foundation.View.Browser.V1.Model.Node)) -> (accumulated : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray)) -> Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray)
  | List.nil, accumulated => accumulated
  | List.cons head tail, accumulated => writeViewNodeListItemsInto (tail) (writeViewNodeInto (head) (accumulated))

@[expose] public def writeViewNodeListInto (value : List (PrismPM.Foundation.View.Browser.V1.Model.Node)) (accumulated : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray)) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray) := (match (Nat.ble (viewCountNodeList (value)) (256)) with | Bool.false => viewWireJoin (accumulated) (Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.ValueLimit)) | Bool.true => writeViewNodeListItemsInto (value) (viewWireJoin (accumulated) (PrismPM.Foundation.Codec.Cbor.V1.Primitive.writeCborArrayHead (viewCountNodeList (value)) (viewWireLimits))))

@[expose] public def writeViewPresentationInto (value : PrismPM.Foundation.View.Browser.V1.Model.Presentation) (accumulated : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray)) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray) := writeViewNodeListInto ((value).nodes) (viewWireJoin (viewWireJoin (viewWireJoin (viewWireJoin (viewWireJoin (viewWireJoin (viewWireJoin (accumulated) (PrismPM.Foundation.Codec.Cbor.V1.Primitive.writeCborArrayHead (7) (viewWireLimits))) (writeViewNat (1))) (writeViewNat ((value).revision))) (writeViewNat ((value).phase))) (writeViewNat ((value).status))) (writeViewNat ((value).live))) (writeViewNat ((value).focus)))

@[expose] public def writeViewPresentation (value : PrismPM.Foundation.View.Browser.V1.Model.Presentation) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray) := writeViewPresentationInto (value) (Except.ok (ByteArray.mk #[]))

@[expose] public def writeViewValueInto (value : PrismPM.Foundation.View.Browser.V1.Model.Value) (accumulated : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray)) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray) := (match value with | PrismPM.Foundation.View.Browser.V1.Model.Value.Text text => viewWireJoin (accumulated) (writeViewText (text)) | PrismPM.Foundation.View.Browser.V1.Model.Value.Choice id => viewWireJoin (accumulated) (writeViewNat (id)))

@[expose] public def writeViewFieldValueInto (value : PrismPM.Foundation.View.Browser.V1.Model.FieldValue) (accumulated : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray)) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray) := writeViewValueInto ((value).value) (viewWireJoin (viewWireJoin (accumulated) (PrismPM.Foundation.Codec.Cbor.V1.Primitive.writeCborArrayHead (2) (viewWireLimits))) (writeViewNat ((value).node)))

@[expose] public def writeViewFieldValueListItemsInto : (value : List (PrismPM.Foundation.View.Browser.V1.Model.FieldValue)) -> (accumulated : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray)) -> Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray)
  | List.nil, accumulated => accumulated
  | List.cons head tail, accumulated => writeViewFieldValueListItemsInto (tail) (writeViewFieldValueInto (head) (accumulated))

@[expose] public def writeViewFieldValueListInto (value : List (PrismPM.Foundation.View.Browser.V1.Model.FieldValue)) (accumulated : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray)) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray) := (match (Nat.ble (viewCountFieldValueList (value)) (16)) with | Bool.false => viewWireJoin (accumulated) (Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.ValueLimit)) | Bool.true => writeViewFieldValueListItemsInto (value) (viewWireJoin (accumulated) (PrismPM.Foundation.Codec.Cbor.V1.Primitive.writeCborArrayHead (viewCountFieldValueList (value)) (viewWireLimits))))

@[expose] public def writeViewIntentInto (value : PrismPM.Foundation.View.Browser.V1.Model.Intent) (accumulated : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray)) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray) := writeViewFieldValueListInto ((value).fields) (viewWireJoin (viewWireJoin (viewWireJoin (viewWireJoin (accumulated) (PrismPM.Foundation.Codec.Cbor.V1.Primitive.writeCborArrayHead (4) (viewWireLimits))) (writeViewNat (1))) (writeViewNat ((value).revision))) (writeViewNat ((value).action)))

@[expose] public def writeViewIntent (value : PrismPM.Foundation.View.Browser.V1.Model.Intent) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray) := writeViewIntentInto (value) (Except.ok (ByteArray.mk #[]))

@[expose] public def viewWireParse (input : ViewWireInput) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray) := (match viewWireReadArray (input) (0) (7) with | Except.error cause => Except.error (cause) | Except.ok header => (match (Nat.beq ((header).count) (4)) with | Bool.false => (match (Nat.beq ((header).count) (7)) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.WrongType) | Bool.true => (match readViewPresentation (input) (0) (20000) with | Except.error cause => Except.error (cause) | Except.ok parsed => (match (Nat.beq ((parsed).cursor) ((LexLeanRuntime.length ((input).bytes) : Nat))) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.TrailingInput) | Bool.true => (match PrismPM.Foundation.View.Browser.V1.Model.presentationValid ((parsed).value) with | Bool.false => Except.ok (ByteArray.mk #[131, 1, 1, 9]) | Bool.true => writeViewPresentation ((parsed).value))))) | Bool.true => (match readViewIntent (input) (0) (20000) with | Except.error cause => Except.error (cause) | Except.ok parsed => (match (Nat.beq ((parsed).cursor) ((LexLeanRuntime.length ((input).bytes) : Nat))) with | Bool.false => Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.TrailingInput) | Bool.true => (match PrismPM.Foundation.View.Browser.V1.Model.intentValid ((parsed).value) with | Bool.false => Except.ok (ByteArray.mk #[131, 1, 1, 9]) | Bool.true => writeViewIntent ((parsed).value))))))

@[expose] public def viewWireBytes (bytes : ByteArray) : ByteArray := (match (Nat.ble ((LexLeanRuntime.length (bytes) : Nat)) (67108864)) with | Bool.false => ByteArray.mk #[131, 1, 1, 6] | Bool.true => (match viewWireParse (({ bytes := bytes } : ViewWireInput)) with | Except.error cause => viewWireErrorBytes (cause) | Except.ok output => output))

@[expose] public def writeViewNodeListItems (value : List (PrismPM.Foundation.View.Browser.V1.Model.Node)) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray) := writeViewNodeListItemsInto (value) (Except.ok (ByteArray.mk #[]))

@[expose] public def writeViewNodeList (value : List (PrismPM.Foundation.View.Browser.V1.Model.Node)) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray) := writeViewNodeListInto (value) (Except.ok (ByteArray.mk #[]))

@[expose] public def writeViewNode (value : PrismPM.Foundation.View.Browser.V1.Model.Node) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray) := writeViewNodeInto (value) (Except.ok (ByteArray.mk #[]))

@[expose] public def writeViewContent (value : PrismPM.Foundation.View.Browser.V1.Model.Content) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray) := writeViewContentInto (value) (Except.ok (ByteArray.mk #[]))

@[expose] public def writeViewChoiceListItems (value : List (PrismPM.Foundation.View.Browser.V1.Model.Choice)) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray) := writeViewChoiceListItemsInto (value) (Except.ok (ByteArray.mk #[]))

@[expose] public def writeViewChoiceList (value : List (PrismPM.Foundation.View.Browser.V1.Model.Choice)) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray) := writeViewChoiceListInto (value) (Except.ok (ByteArray.mk #[]))

@[expose] public def writeViewChoice (value : PrismPM.Foundation.View.Browser.V1.Model.Choice) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray) := writeViewChoiceInto (value) (Except.ok (ByteArray.mk #[]))

@[expose] public def writeViewNatListItems (value : List (Nat)) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray) := writeViewNatListItemsInto (value) (Except.ok (ByteArray.mk #[]))

@[expose] public def writeViewNatList (value : List (Nat)) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray) := writeViewNatListInto (value) (Except.ok (ByteArray.mk #[]))

@[expose] public def writeViewTableRowListItems (value : List (PrismPM.Foundation.View.Browser.V1.Model.TableRow)) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray) := writeViewTableRowListItemsInto (value) (Except.ok (ByteArray.mk #[]))

@[expose] public def writeViewTableRowListInto (value : List (PrismPM.Foundation.View.Browser.V1.Model.TableRow)) (accumulated : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray)) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray) := (match (Nat.ble (viewCountTableRowList (value)) (4096)) with | Bool.false => viewWireJoin (accumulated) (Except.error (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError.ValueLimit)) | Bool.true => writeViewTableRowListItemsInto (value) (viewWireJoin (accumulated) (PrismPM.Foundation.Codec.Cbor.V1.Primitive.writeCborArrayHead (viewCountTableRowList (value)) (viewWireLimits))))

@[expose] public def writeViewTableRowList (value : List (PrismPM.Foundation.View.Browser.V1.Model.TableRow)) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray) := writeViewTableRowListInto (value) (Except.ok (ByteArray.mk #[]))

@[expose] public def writeViewTableRow (value : PrismPM.Foundation.View.Browser.V1.Model.TableRow) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray) := writeViewTableRowInto (value) (Except.ok (ByteArray.mk #[]))

@[expose] public def writeViewTextListItems (value : List (String)) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray) := writeViewTextListItemsInto (value) (Except.ok (ByteArray.mk #[]))

@[expose] public def writeViewTextList (value : List (String)) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray) := writeViewTextListInto (value) (Except.ok (ByteArray.mk #[]))

@[expose] public def writeViewFieldValueListItems (value : List (PrismPM.Foundation.View.Browser.V1.Model.FieldValue)) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray) := writeViewFieldValueListItemsInto (value) (Except.ok (ByteArray.mk #[]))

@[expose] public def writeViewFieldValueList (value : List (PrismPM.Foundation.View.Browser.V1.Model.FieldValue)) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray) := writeViewFieldValueListInto (value) (Except.ok (ByteArray.mk #[]))

@[expose] public def writeViewFieldValue (value : PrismPM.Foundation.View.Browser.V1.Model.FieldValue) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray) := writeViewFieldValueInto (value) (Except.ok (ByteArray.mk #[]))

@[expose] public def writeViewValue (value : PrismPM.Foundation.View.Browser.V1.Model.Value) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray) := writeViewValueInto (value) (Except.ok (ByteArray.mk #[]))

@[expose] public def writeViewTableChunkListItems (value : List (PrismPM.Foundation.View.Browser.V1.Model.TableChunk)) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray) := writeViewTableChunkListItemsInto (value) (Except.ok (ByteArray.mk #[]))

@[expose] public def writeViewTableChunkList (value : List (PrismPM.Foundation.View.Browser.V1.Model.TableChunk)) : Except (PrismPM.Foundation.Codec.Cbor.V1.Primitive.CborError) (ByteArray) := writeViewTableChunkListInto (value) (Except.ok (ByteArray.mk #[]))

end PrismPM.Foundation.View.Browser.V1.Wire
