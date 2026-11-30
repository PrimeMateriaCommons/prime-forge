module
public import Init
public import PrismPM.Foundation.Bytes
public import PrismPM.Foundation.Codec
set_option autoImplicit false
set_option maxRecDepth 100000
set_option maxHeartbeats 1000000000
namespace PrismPM.Foundation.Codec.Cbor.V1.Primitive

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

public inductive CborError where
  | BadLimits
  | BadCursor
  | Truncated
  | WrongType
  | UnsupportedHead
  | NonCanonical
  | ValueLimit
  | InvalidUtf8
  | TrailingInput

public structure CborLimits where
  maximumInput : Nat
  maximumOutput : Nat
  maximumBytes : Nat
  maximumText : Nat
  maximumArrayItems : Nat

public inductive CborValue where
  | Unsigned (_ : Nat)
  | ByteString (_ : ByteArray)
  | TextString (_ : String)
  | Boolean (_ : Bool)
  | Null

public structure CborHead where
  argument : Nat
  cursor : PrismPM.Foundation.Codec.BoundedCursor

public structure CborPayload where
  bytes : ByteArray
  cursor : PrismPM.Foundation.Codec.BoundedCursor

public structure CborDecoded where
  value : CborValue
  cursor : PrismPM.Foundation.Codec.BoundedCursor

public structure CborArrayHead where
  count : Nat
  cursor : PrismPM.Foundation.Codec.BoundedCursor

@[expose] public def cborLimitsValid (limits : CborLimits) : Bool := ((Nat.ble ((limits).maximumInput) (4294967295)) && ((Nat.ble ((limits).maximumOutput) (4294967295)) && ((Nat.ble ((limits).maximumBytes) (4294967295)) && ((Nat.ble ((limits).maximumText) (4294967295)) && ((Nat.ble ((limits).maximumArrayItems) (4294967295)) && true)))))

@[expose] public def cborCursorValid (cursor : PrismPM.Foundation.Codec.BoundedCursor) (limits : CborLimits) : Bool := ((Nat.ble ((LexLeanRuntime.length ((cursor).bytes) : Nat)) ((limits).maximumInput)) && ((Nat.ble ((cursor).limit) ((LexLeanRuntime.length ((cursor).bytes) : Nat))) && ((Nat.ble ((cursor).offset) ((cursor).limit)) && true)))

@[expose] public def cborOctetNat (value : UInt8) : Nat := ((((((((0 + (match (LexLeanRuntime.equal ((LexLeanRuntime.bitAnd (value) ((1 : UInt8)) : UInt8)) ((1 : UInt8)) : Bool) with | Bool.false => 0 | Bool.true => 1)) + (match (LexLeanRuntime.equal ((LexLeanRuntime.bitAnd (value) ((2 : UInt8)) : UInt8)) ((2 : UInt8)) : Bool) with | Bool.false => 0 | Bool.true => 2)) + (match (LexLeanRuntime.equal ((LexLeanRuntime.bitAnd (value) ((4 : UInt8)) : UInt8)) ((4 : UInt8)) : Bool) with | Bool.false => 0 | Bool.true => 4)) + (match (LexLeanRuntime.equal ((LexLeanRuntime.bitAnd (value) ((8 : UInt8)) : UInt8)) ((8 : UInt8)) : Bool) with | Bool.false => 0 | Bool.true => 8)) + (match (LexLeanRuntime.equal ((LexLeanRuntime.bitAnd (value) ((16 : UInt8)) : UInt8)) ((16 : UInt8)) : Bool) with | Bool.false => 0 | Bool.true => 16)) + (match (LexLeanRuntime.equal ((LexLeanRuntime.bitAnd (value) ((32 : UInt8)) : UInt8)) ((32 : UInt8)) : Bool) with | Bool.false => 0 | Bool.true => 32)) + (match (LexLeanRuntime.equal ((LexLeanRuntime.bitAnd (value) ((64 : UInt8)) : UInt8)) ((64 : UInt8)) : Bool) with | Bool.false => 0 | Bool.true => 64)) + (match (LexLeanRuntime.equal ((LexLeanRuntime.bitAnd (value) ((128 : UInt8)) : UInt8)) ((128 : UInt8)) : Bool) with | Bool.false => 0 | Bool.true => 128))

@[expose] public def cborOctetTable0 : ByteArray := ByteArray.mk #[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]

@[expose] public def cborOctetTable1 : ByteArray := ByteArray.mk #[16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31]

@[expose] public def cborOctetTable2 : ByteArray := ByteArray.mk #[32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47]

@[expose] public def cborOctetTable3 : ByteArray := ByteArray.mk #[48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63]

@[expose] public def cborOctetTable4 : ByteArray := ByteArray.mk #[64, 65, 66, 67, 68, 69, 70, 71, 72, 73, 74, 75, 76, 77, 78, 79]

@[expose] public def cborOctetTable5 : ByteArray := ByteArray.mk #[80, 81, 82, 83, 84, 85, 86, 87, 88, 89, 90, 91, 92, 93, 94, 95]

@[expose] public def cborOctetTable6 : ByteArray := ByteArray.mk #[96, 97, 98, 99, 100, 101, 102, 103, 104, 105, 106, 107, 108, 109, 110, 111]

@[expose] public def cborOctetTable7 : ByteArray := ByteArray.mk #[112, 113, 114, 115, 116, 117, 118, 119, 120, 121, 122, 123, 124, 125, 126, 127]

@[expose] public def cborOctetTable8 : ByteArray := ByteArray.mk #[128, 129, 130, 131, 132, 133, 134, 135, 136, 137, 138, 139, 140, 141, 142, 143]

@[expose] public def cborOctetTable9 : ByteArray := ByteArray.mk #[144, 145, 146, 147, 148, 149, 150, 151, 152, 153, 154, 155, 156, 157, 158, 159]

@[expose] public def cborOctetTable10 : ByteArray := ByteArray.mk #[160, 161, 162, 163, 164, 165, 166, 167, 168, 169, 170, 171, 172, 173, 174, 175]

@[expose] public def cborOctetTable11 : ByteArray := ByteArray.mk #[176, 177, 178, 179, 180, 181, 182, 183, 184, 185, 186, 187, 188, 189, 190, 191]

@[expose] public def cborOctetTable12 : ByteArray := ByteArray.mk #[192, 193, 194, 195, 196, 197, 198, 199, 200, 201, 202, 203, 204, 205, 206, 207]

@[expose] public def cborOctetTable13 : ByteArray := ByteArray.mk #[208, 209, 210, 211, 212, 213, 214, 215, 216, 217, 218, 219, 220, 221, 222, 223]

@[expose] public def cborOctetTable14 : ByteArray := ByteArray.mk #[224, 225, 226, 227, 228, 229, 230, 231, 232, 233, 234, 235, 236, 237, 238, 239]

@[expose] public def cborOctetTable15 : ByteArray := ByteArray.mk #[240, 241, 242, 243, 244, 245, 246, 247, 248, 249, 250, 251, 252, 253, 254, 255]

@[expose] public def cborOctetBytes (value : Nat) : ByteArray := (match (LexLeanRuntime.slice ((LexLeanRuntime.append ((LexLeanRuntime.append ((LexLeanRuntime.append ((LexLeanRuntime.append (cborOctetTable0) (cborOctetTable1) : ByteArray)) ((LexLeanRuntime.append (cborOctetTable2) (cborOctetTable3) : ByteArray)) : ByteArray)) ((LexLeanRuntime.append ((LexLeanRuntime.append (cborOctetTable4) (cborOctetTable5) : ByteArray)) ((LexLeanRuntime.append (cborOctetTable6) (cborOctetTable7) : ByteArray)) : ByteArray)) : ByteArray)) ((LexLeanRuntime.append ((LexLeanRuntime.append ((LexLeanRuntime.append (cborOctetTable8) (cborOctetTable9) : ByteArray)) ((LexLeanRuntime.append (cborOctetTable10) (cborOctetTable11) : ByteArray)) : ByteArray)) ((LexLeanRuntime.append ((LexLeanRuntime.append (cborOctetTable12) (cborOctetTable13) : ByteArray)) ((LexLeanRuntime.append (cborOctetTable14) (cborOctetTable15) : ByteArray)) : ByteArray)) : ByteArray)) : ByteArray)) (value) (1) : Option (ByteArray)) with | Option.none => ByteArray.mk #[] | Option.some octetBytes => octetBytes)

@[expose] public def cborRead1 (cursor : PrismPM.Foundation.Codec.BoundedCursor) : Except (CborError) (CborHead) := (match (Nat.ble (1) ((LexLeanRuntime.subtract ((cursor).limit) ((cursor).offset) : Nat))) with | Bool.false => Except.error (CborError.Truncated) | Bool.true => (match PrismPM.Foundation.Bytes.byteAt ((cursor).bytes) (((cursor).offset + 0)) with | Option.none => Except.error (CborError.Truncated) | Option.some octet0 => Except.ok (({ argument := (0 + (LexLeanRuntime.multiply (cborOctetNat (octet0)) (1) : Nat)), cursor := ({ bytes := (cursor).bytes, offset := ((cursor).offset + 1), limit := (cursor).limit } : PrismPM.Foundation.Codec.BoundedCursor) } : CborHead))))

@[expose] public def cborRead2 (cursor : PrismPM.Foundation.Codec.BoundedCursor) : Except (CborError) (CborHead) := (match (Nat.ble (2) ((LexLeanRuntime.subtract ((cursor).limit) ((cursor).offset) : Nat))) with | Bool.false => Except.error (CborError.Truncated) | Bool.true => (match PrismPM.Foundation.Bytes.byteAt ((cursor).bytes) (((cursor).offset + 0)) with | Option.none => Except.error (CborError.Truncated) | Option.some octet0 => (match PrismPM.Foundation.Bytes.byteAt ((cursor).bytes) (((cursor).offset + 1)) with | Option.none => Except.error (CborError.Truncated) | Option.some octet1 => Except.ok (({ argument := ((0 + (LexLeanRuntime.multiply (cborOctetNat (octet0)) (256) : Nat)) + (LexLeanRuntime.multiply (cborOctetNat (octet1)) (1) : Nat)), cursor := ({ bytes := (cursor).bytes, offset := ((cursor).offset + 2), limit := (cursor).limit } : PrismPM.Foundation.Codec.BoundedCursor) } : CborHead)))))

@[expose] public def cborRead4 (cursor : PrismPM.Foundation.Codec.BoundedCursor) : Except (CborError) (CborHead) := (match (Nat.ble (4) ((LexLeanRuntime.subtract ((cursor).limit) ((cursor).offset) : Nat))) with | Bool.false => Except.error (CborError.Truncated) | Bool.true => (match PrismPM.Foundation.Bytes.byteAt ((cursor).bytes) (((cursor).offset + 0)) with | Option.none => Except.error (CborError.Truncated) | Option.some octet0 => (match PrismPM.Foundation.Bytes.byteAt ((cursor).bytes) (((cursor).offset + 1)) with | Option.none => Except.error (CborError.Truncated) | Option.some octet1 => (match PrismPM.Foundation.Bytes.byteAt ((cursor).bytes) (((cursor).offset + 2)) with | Option.none => Except.error (CborError.Truncated) | Option.some octet2 => (match PrismPM.Foundation.Bytes.byteAt ((cursor).bytes) (((cursor).offset + 3)) with | Option.none => Except.error (CborError.Truncated) | Option.some octet3 => Except.ok (({ argument := ((((0 + (LexLeanRuntime.multiply (cborOctetNat (octet0)) (16777216) : Nat)) + (LexLeanRuntime.multiply (cborOctetNat (octet1)) (65536) : Nat)) + (LexLeanRuntime.multiply (cborOctetNat (octet2)) (256) : Nat)) + (LexLeanRuntime.multiply (cborOctetNat (octet3)) (1) : Nat)), cursor := ({ bytes := (cursor).bytes, offset := ((cursor).offset + 4), limit := (cursor).limit } : PrismPM.Foundation.Codec.BoundedCursor) } : CborHead)))))))

@[expose] public def cborReadHeadArgument (cursor : PrismPM.Foundation.Codec.BoundedCursor) (additional : Nat) : Except (CborError) (CborHead) := (match (Nat.blt (additional) (24)) with | Bool.false => (match (Nat.beq (additional) (24)) with | Bool.false => (match (Nat.beq (additional) (25)) with | Bool.false => (match (Nat.beq (additional) (26)) with | Bool.false => Except.error (CborError.UnsupportedHead) | Bool.true => (match cborRead4 (cursor) with | Except.error cause => Except.error (cause) | Except.ok read => (match (Nat.ble (65536) ((read).argument)) with | Bool.false => Except.error (CborError.NonCanonical) | Bool.true => Except.ok (read)))) | Bool.true => (match cborRead2 (cursor) with | Except.error cause => Except.error (cause) | Except.ok read => (match (Nat.ble (256) ((read).argument)) with | Bool.false => Except.error (CborError.NonCanonical) | Bool.true => Except.ok (read)))) | Bool.true => (match cborRead1 (cursor) with | Except.error cause => Except.error (cause) | Except.ok read => (match (Nat.ble (24) ((read).argument)) with | Bool.false => Except.error (CborError.NonCanonical) | Bool.true => Except.ok (read)))) | Bool.true => Except.ok (({ argument := additional, cursor := cursor } : CborHead)))

@[expose] public def cborReadHeadInitial (cursor : PrismPM.Foundation.Codec.BoundedCursor) (major : Nat) (initial : Nat) : Except (CborError) (CborHead) := (match (Nat.beq ((LexLeanRuntime.quotient (initial) (32) (0) : Nat)) (major)) with | Bool.false => Except.error (CborError.WrongType) | Bool.true => cborReadHeadArgument (({ bytes := (cursor).bytes, offset := ((cursor).offset + 1), limit := (cursor).limit } : PrismPM.Foundation.Codec.BoundedCursor)) ((LexLeanRuntime.remainder (initial) (32) (0) : Nat)))

@[expose] public def cborReadHead (cursor : PrismPM.Foundation.Codec.BoundedCursor) (limits : CborLimits) (major : Nat) : Except (CborError) (CborHead) := (match cborLimitsValid (limits) with | Bool.false => Except.error (CborError.BadLimits) | Bool.true => (match cborCursorValid (cursor) (limits) with | Bool.false => Except.error (CborError.BadCursor) | Bool.true => (match (Nat.blt ((cursor).offset) ((cursor).limit)) with | Bool.false => Except.error (CborError.Truncated) | Bool.true => (match PrismPM.Foundation.Bytes.byteAt ((cursor).bytes) ((cursor).offset) with | Option.none => Except.error (CborError.Truncated) | Option.some initialByte => cborReadHeadInitial (cursor) (major) (cborOctetNat (initialByte))))))

@[expose] public def cborReadPayload (head : CborHead) (maximum : Nat) : Except (CborError) (CborPayload) := (match (Nat.ble ((head).argument) (maximum)) with | Bool.false => Except.error (CborError.ValueLimit) | Bool.true => (match (Nat.ble ((head).argument) ((LexLeanRuntime.subtract (((head).cursor).limit) (((head).cursor).offset) : Nat))) with | Bool.false => Except.error (CborError.Truncated) | Bool.true => (match PrismPM.Foundation.Bytes.sliceBytes (((head).cursor).bytes) (((head).cursor).offset) ((head).argument) with | Option.none => Except.error (CborError.Truncated) | Option.some payload => Except.ok (({ bytes := payload, cursor := ({ bytes := ((head).cursor).bytes, offset := (((head).cursor).offset + (head).argument), limit := ((head).cursor).limit } : PrismPM.Foundation.Codec.BoundedCursor) } : CborPayload)))))

@[expose] public def cborReadString (cursor : PrismPM.Foundation.Codec.BoundedCursor) (limits : CborLimits) (textMode : Bool) : Except (CborError) (CborDecoded) := (match cborReadHead (cursor) (limits) ((match textMode with | Bool.false => 2 | Bool.true => 3)) with | Except.error cause => Except.error (cause) | Except.ok head => (match cborReadPayload (head) ((match textMode with | Bool.false => (limits).maximumBytes | Bool.true => (limits).maximumText)) with | Except.error cause => Except.error (cause) | Except.ok payload => (match textMode with | Bool.false => Except.ok (({ value := CborValue.ByteString ((payload).bytes), cursor := (payload).cursor } : CborDecoded)) | Bool.true => (match (LexLeanRuntime.utf8Decode ((payload).bytes) : Option (String)) with | Option.none => Except.error (CborError.InvalidUtf8) | Option.some textValue => Except.ok (({ value := CborValue.TextString (textValue), cursor := (payload).cursor } : CborDecoded))))))

@[expose] public def cborReadPrimitiveInitial (cursor : PrismPM.Foundation.Codec.BoundedCursor) (limits : CborLimits) (initial : Nat) : Except (CborError) (CborDecoded) := (match (Nat.beq ((LexLeanRuntime.quotient (initial) (32) (0) : Nat)) (0)) with | Bool.false => (match (Nat.beq ((LexLeanRuntime.quotient (initial) (32) (0) : Nat)) (2)) with | Bool.false => (match (Nat.beq ((LexLeanRuntime.quotient (initial) (32) (0) : Nat)) (3)) with | Bool.false => (match (Nat.beq (initial) (244)) with | Bool.false => (match (Nat.beq (initial) (245)) with | Bool.false => (match (Nat.beq (initial) (246)) with | Bool.false => Except.error (CborError.WrongType) | Bool.true => Except.ok (({ value := CborValue.Null, cursor := ({ bytes := (cursor).bytes, offset := ((cursor).offset + 1), limit := (cursor).limit } : PrismPM.Foundation.Codec.BoundedCursor) } : CborDecoded))) | Bool.true => Except.ok (({ value := CborValue.Boolean (true), cursor := ({ bytes := (cursor).bytes, offset := ((cursor).offset + 1), limit := (cursor).limit } : PrismPM.Foundation.Codec.BoundedCursor) } : CborDecoded))) | Bool.true => Except.ok (({ value := CborValue.Boolean (false), cursor := ({ bytes := (cursor).bytes, offset := ((cursor).offset + 1), limit := (cursor).limit } : PrismPM.Foundation.Codec.BoundedCursor) } : CborDecoded))) | Bool.true => cborReadString (cursor) (limits) (true)) | Bool.true => cborReadString (cursor) (limits) (false)) | Bool.true => (match cborReadHead (cursor) (limits) (0) with | Except.error cause => Except.error (cause) | Except.ok head => Except.ok (({ value := CborValue.Unsigned ((head).argument), cursor := (head).cursor } : CborDecoded))))

@[expose] public def readCborPrimitive (cursor : PrismPM.Foundation.Codec.BoundedCursor) (limits : CborLimits) : Except (CborError) (CborDecoded) := (match cborLimitsValid (limits) with | Bool.false => Except.error (CborError.BadLimits) | Bool.true => (match cborCursorValid (cursor) (limits) with | Bool.false => Except.error (CborError.BadCursor) | Bool.true => (match (Nat.blt ((cursor).offset) ((cursor).limit)) with | Bool.false => Except.error (CborError.Truncated) | Bool.true => (match PrismPM.Foundation.Bytes.byteAt ((cursor).bytes) ((cursor).offset) with | Option.none => Except.error (CborError.Truncated) | Option.some initialByte => cborReadPrimitiveInitial (cursor) (limits) (cborOctetNat (initialByte))))))

@[expose] public def readCborArrayHead (cursor : PrismPM.Foundation.Codec.BoundedCursor) (limits : CborLimits) : Except (CborError) (CborArrayHead) := (match cborReadHead (cursor) (limits) (4) with | Except.error cause => Except.error (cause) | Except.ok head => (match (Nat.ble ((head).argument) ((limits).maximumArrayItems)) with | Bool.false => Except.error (CborError.ValueLimit) | Bool.true => Except.ok (({ count := (head).argument, cursor := (head).cursor } : CborArrayHead))))

@[expose] public def finishCborCursor (cursor : PrismPM.Foundation.Codec.BoundedCursor) (limits : CborLimits) : Except (CborError) (Bool) := (match cborLimitsValid (limits) with | Bool.false => Except.error (CborError.BadLimits) | Bool.true => (match cborCursorValid (cursor) (limits) with | Bool.false => Except.error (CborError.BadCursor) | Bool.true => (match (Nat.beq ((cursor).offset) ((cursor).limit)) with | Bool.false => Except.error (CborError.TrailingInput) | Bool.true => Except.ok (true))))

@[expose] public def cborHeadWidth (value : Nat) : Nat := (match (Nat.blt (value) (24)) with | Bool.false => (match (Nat.ble (value) (255)) with | Bool.false => (match (Nat.ble (value) (65535)) with | Bool.false => 5 | Bool.true => 3) | Bool.true => 2) | Bool.true => 1)

@[expose] public def cborWriteHeadUnchecked (value : Nat) (major : Nat) : ByteArray := (match (Nat.blt (value) (24)) with | Bool.false => (match (Nat.ble (value) (255)) with | Bool.false => (match (Nat.ble (value) (65535)) with | Bool.false => (LexLeanRuntime.append (cborOctetBytes (((LexLeanRuntime.multiply (major) (32) : Nat) + 26))) ((LexLeanRuntime.append ((LexLeanRuntime.append ((LexLeanRuntime.append ((LexLeanRuntime.append (ByteArray.mk #[]) (cborOctetBytes ((LexLeanRuntime.remainder ((LexLeanRuntime.quotient (value) (16777216) (0) : Nat)) (256) (0) : Nat))) : ByteArray)) (cborOctetBytes ((LexLeanRuntime.remainder ((LexLeanRuntime.quotient (value) (65536) (0) : Nat)) (256) (0) : Nat))) : ByteArray)) (cborOctetBytes ((LexLeanRuntime.remainder ((LexLeanRuntime.quotient (value) (256) (0) : Nat)) (256) (0) : Nat))) : ByteArray)) (cborOctetBytes ((LexLeanRuntime.remainder ((LexLeanRuntime.quotient (value) (1) (0) : Nat)) (256) (0) : Nat))) : ByteArray)) : ByteArray) | Bool.true => (LexLeanRuntime.append (cborOctetBytes (((LexLeanRuntime.multiply (major) (32) : Nat) + 25))) ((LexLeanRuntime.append (cborOctetBytes ((LexLeanRuntime.quotient (value) (256) (0) : Nat))) (cborOctetBytes ((LexLeanRuntime.remainder (value) (256) (0) : Nat))) : ByteArray)) : ByteArray)) | Bool.true => (LexLeanRuntime.append (cborOctetBytes (((LexLeanRuntime.multiply (major) (32) : Nat) + 24))) (cborOctetBytes (value)) : ByteArray)) | Bool.true => cborOctetBytes (((LexLeanRuntime.multiply (major) (32) : Nat) + value)))

@[expose] public def cborWriteHead (value : Nat) (major : Nat) (limits : CborLimits) : Except (CborError) (ByteArray) := (match cborLimitsValid (limits) with | Bool.false => Except.error (CborError.BadLimits) | Bool.true => (match (Nat.ble (value) (4294967295)) with | Bool.false => Except.error (CborError.ValueLimit) | Bool.true => (match (Nat.ble (cborHeadWidth (value)) ((limits).maximumOutput)) with | Bool.false => Except.error (CborError.ValueLimit) | Bool.true => Except.ok (cborWriteHeadUnchecked (value) (major)))))

@[expose] public def cborWritePayload (bytes : ByteArray) (major : Nat) (maximum : Nat) (limits : CborLimits) : Except (CborError) (ByteArray) := (match (Nat.ble ((LexLeanRuntime.length (bytes) : Nat)) (maximum)) with | Bool.false => Except.error (CborError.ValueLimit) | Bool.true => (match (Nat.ble (((LexLeanRuntime.length (bytes) : Nat) + cborHeadWidth ((LexLeanRuntime.length (bytes) : Nat)))) ((limits).maximumOutput)) with | Bool.false => Except.error (CborError.ValueLimit) | Bool.true => (match cborWriteHead ((LexLeanRuntime.length (bytes) : Nat)) (major) (limits) with | Except.error cause => Except.error (cause) | Except.ok headBytes => Except.ok (PrismPM.Foundation.Bytes.appendBytes (headBytes) (bytes)))))

@[expose] public def cborTextLength (value : String) : Nat := (LexLeanRuntime.length (value) : Nat)

@[expose] public def cborWritePrimitiveChecked (value : CborValue) (limits : CborLimits) : Except (CborError) (ByteArray) := (match value with | CborValue.Unsigned integer => cborWriteHead (integer) (0) (limits) | CborValue.ByteString payload => cborWritePayload (payload) (2) ((limits).maximumBytes) (limits) | CborValue.TextString textValue => (match (Nat.ble (cborTextLength (textValue)) ((limits).maximumText)) with | Bool.false => Except.error (CborError.ValueLimit) | Bool.true => cborWritePayload ((LexLeanRuntime.utf8Encode (textValue) : ByteArray)) (3) ((limits).maximumText) (limits)) | CborValue.Boolean boolean => (match (Nat.ble (1) ((limits).maximumOutput)) with | Bool.false => Except.error (CborError.ValueLimit) | Bool.true => Except.ok ((match boolean with | Bool.false => ByteArray.mk #[244] | Bool.true => ByteArray.mk #[245]))) | CborValue.Null => (match (Nat.ble (1) ((limits).maximumOutput)) with | Bool.false => Except.error (CborError.ValueLimit) | Bool.true => Except.ok (ByteArray.mk #[246])))

@[expose] public def writeCborPrimitive (value : CborValue) (limits : CborLimits) : Except (CborError) (ByteArray) := (match cborLimitsValid (limits) with | Bool.false => Except.error (CborError.BadLimits) | Bool.true => cborWritePrimitiveChecked (value) (limits))

@[expose] public def writeCborArrayHead (count : Nat) (limits : CborLimits) : Except (CborError) (ByteArray) := (match cborLimitsValid (limits) with | Bool.false => Except.error (CborError.BadLimits) | Bool.true => (match (Nat.ble (count) ((limits).maximumArrayItems)) with | Bool.false => Except.error (CborError.ValueLimit) | Bool.true => cborWriteHead (count) (4) (limits)))

@[expose] public def cborInvocationLimits : CborLimits := ({ maximumInput := 4202618, maximumOutput := 4202617, maximumBytes := 4202612, maximumText := 4202612, maximumArrayItems := 4294967295 } : CborLimits)

@[expose] public def cborCanonicalResult (decoded : CborDecoded) : ByteArray := (match finishCborCursor ((decoded).cursor) (cborInvocationLimits) with | Except.error _ => ByteArray.mk #[] | Except.ok _ => (match writeCborPrimitive ((decoded).value) (cborInvocationLimits) with | Except.error _ => ByteArray.mk #[] | Except.ok encoded => encoded))

@[expose] public def canonicalCborPrimitiveBytes (input : ByteArray) : ByteArray := (match readCborPrimitive (({ bytes := input, offset := 0, limit := (LexLeanRuntime.length (input) : Nat) } : PrismPM.Foundation.Codec.BoundedCursor)) (cborInvocationLimits) with | Except.error _ => ByteArray.mk #[] | Except.ok decoded => cborCanonicalResult (decoded))

end PrismPM.Foundation.Codec.Cbor.V1.Primitive
