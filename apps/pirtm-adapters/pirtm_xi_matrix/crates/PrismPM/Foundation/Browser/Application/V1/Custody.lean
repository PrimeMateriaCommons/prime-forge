module
public import Init
public import PrismPM.Foundation.Browser.Application.V1.Effects
set_option autoImplicit false
set_option maxRecDepth 100000
set_option maxHeartbeats 1000000000
namespace PrismPM.Foundation.Browser.Application.V1.Custody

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

public structure CustodyResource where
  resource : String
  slot : String
  context : String
  maximum : Nat

public structure CustodyPolicy where
  application : ByteArray
  policy : ByteArray
  slots : List (String)
  resources : List (CustodyResource)

public structure CredentialBinding where
  application : ByteArray
  policy : ByteArray
  slot : String
  publicKey : ByteArray
  principal : String

public structure CustodySnapshot where
  policy : CustodyPolicy
  bindings : List (CredentialBinding)

public structure CustodyAuthorization where
  resource : String
  slot : String
  context : String
  maximum : Nat
  publicKey : ByteArray
  principal : String

public inductive CustodyReply where
  | Policy (_ : CustodyPolicy)
  | Snapshot (_ : CustodySnapshot)
  | Authorization (_ : CustodyAuthorization)

public inductive CustodyError where
  | BadPolicy
  | BadSnapshot
  | AlreadyInitialized
  | MissingCustody
  | PolicyMismatch
  | BadBindings
  | UnknownResource
  | PayloadLimit

@[expose] public def custodySlugOctetNat0 (value : UInt8) : Nat := (match (LexLeanRuntime.equal (value) ((68 : UInt8)) : Bool) with | Bool.false => (match (LexLeanRuntime.equal (value) ((67 : UInt8)) : Bool) with | Bool.false => (match (LexLeanRuntime.equal (value) ((66 : UInt8)) : Bool) with | Bool.false => (match (LexLeanRuntime.equal (value) ((65 : UInt8)) : Bool) with | Bool.false => (match (LexLeanRuntime.equal (value) ((57 : UInt8)) : Bool) with | Bool.false => (match (LexLeanRuntime.equal (value) ((56 : UInt8)) : Bool) with | Bool.false => (match (LexLeanRuntime.equal (value) ((55 : UInt8)) : Bool) with | Bool.false => (match (LexLeanRuntime.equal (value) ((54 : UInt8)) : Bool) with | Bool.false => (match (LexLeanRuntime.equal (value) ((53 : UInt8)) : Bool) with | Bool.false => (match (LexLeanRuntime.equal (value) ((52 : UInt8)) : Bool) with | Bool.false => (match (LexLeanRuntime.equal (value) ((51 : UInt8)) : Bool) with | Bool.false => (match (LexLeanRuntime.equal (value) ((50 : UInt8)) : Bool) with | Bool.false => (match (LexLeanRuntime.equal (value) ((49 : UInt8)) : Bool) with | Bool.false => (match (LexLeanRuntime.equal (value) ((48 : UInt8)) : Bool) with | Bool.false => (match (LexLeanRuntime.equal (value) ((46 : UInt8)) : Bool) with | Bool.false => (match (LexLeanRuntime.equal (value) ((45 : UInt8)) : Bool) with | Bool.false => 256 | Bool.true => 45) | Bool.true => 46) | Bool.true => 48) | Bool.true => 49) | Bool.true => 50) | Bool.true => 51) | Bool.true => 52) | Bool.true => 53) | Bool.true => 54) | Bool.true => 55) | Bool.true => 56) | Bool.true => 57) | Bool.true => 65) | Bool.true => 66) | Bool.true => 67) | Bool.true => 68)

@[expose] public def custodySlugOctetNat1 (value : UInt8) : Nat := (match (LexLeanRuntime.equal (value) ((84 : UInt8)) : Bool) with | Bool.false => (match (LexLeanRuntime.equal (value) ((83 : UInt8)) : Bool) with | Bool.false => (match (LexLeanRuntime.equal (value) ((82 : UInt8)) : Bool) with | Bool.false => (match (LexLeanRuntime.equal (value) ((81 : UInt8)) : Bool) with | Bool.false => (match (LexLeanRuntime.equal (value) ((80 : UInt8)) : Bool) with | Bool.false => (match (LexLeanRuntime.equal (value) ((79 : UInt8)) : Bool) with | Bool.false => (match (LexLeanRuntime.equal (value) ((78 : UInt8)) : Bool) with | Bool.false => (match (LexLeanRuntime.equal (value) ((77 : UInt8)) : Bool) with | Bool.false => (match (LexLeanRuntime.equal (value) ((76 : UInt8)) : Bool) with | Bool.false => (match (LexLeanRuntime.equal (value) ((75 : UInt8)) : Bool) with | Bool.false => (match (LexLeanRuntime.equal (value) ((74 : UInt8)) : Bool) with | Bool.false => (match (LexLeanRuntime.equal (value) ((73 : UInt8)) : Bool) with | Bool.false => (match (LexLeanRuntime.equal (value) ((72 : UInt8)) : Bool) with | Bool.false => (match (LexLeanRuntime.equal (value) ((71 : UInt8)) : Bool) with | Bool.false => (match (LexLeanRuntime.equal (value) ((70 : UInt8)) : Bool) with | Bool.false => (match (LexLeanRuntime.equal (value) ((69 : UInt8)) : Bool) with | Bool.false => custodySlugOctetNat0 (value) | Bool.true => 69) | Bool.true => 70) | Bool.true => 71) | Bool.true => 72) | Bool.true => 73) | Bool.true => 74) | Bool.true => 75) | Bool.true => 76) | Bool.true => 77) | Bool.true => 78) | Bool.true => 79) | Bool.true => 80) | Bool.true => 81) | Bool.true => 82) | Bool.true => 83) | Bool.true => 84)

@[expose] public def custodySlugOctetNat2 (value : UInt8) : Nat := (match (LexLeanRuntime.equal (value) ((105 : UInt8)) : Bool) with | Bool.false => (match (LexLeanRuntime.equal (value) ((104 : UInt8)) : Bool) with | Bool.false => (match (LexLeanRuntime.equal (value) ((103 : UInt8)) : Bool) with | Bool.false => (match (LexLeanRuntime.equal (value) ((102 : UInt8)) : Bool) with | Bool.false => (match (LexLeanRuntime.equal (value) ((101 : UInt8)) : Bool) with | Bool.false => (match (LexLeanRuntime.equal (value) ((100 : UInt8)) : Bool) with | Bool.false => (match (LexLeanRuntime.equal (value) ((99 : UInt8)) : Bool) with | Bool.false => (match (LexLeanRuntime.equal (value) ((98 : UInt8)) : Bool) with | Bool.false => (match (LexLeanRuntime.equal (value) ((97 : UInt8)) : Bool) with | Bool.false => (match (LexLeanRuntime.equal (value) ((95 : UInt8)) : Bool) with | Bool.false => (match (LexLeanRuntime.equal (value) ((90 : UInt8)) : Bool) with | Bool.false => (match (LexLeanRuntime.equal (value) ((89 : UInt8)) : Bool) with | Bool.false => (match (LexLeanRuntime.equal (value) ((88 : UInt8)) : Bool) with | Bool.false => (match (LexLeanRuntime.equal (value) ((87 : UInt8)) : Bool) with | Bool.false => (match (LexLeanRuntime.equal (value) ((86 : UInt8)) : Bool) with | Bool.false => (match (LexLeanRuntime.equal (value) ((85 : UInt8)) : Bool) with | Bool.false => custodySlugOctetNat1 (value) | Bool.true => 85) | Bool.true => 86) | Bool.true => 87) | Bool.true => 88) | Bool.true => 89) | Bool.true => 90) | Bool.true => 95) | Bool.true => 97) | Bool.true => 98) | Bool.true => 99) | Bool.true => 100) | Bool.true => 101) | Bool.true => 102) | Bool.true => 103) | Bool.true => 104) | Bool.true => 105)

@[expose] public def custodySlugOctetNat3 (value : UInt8) : Nat := (match (LexLeanRuntime.equal (value) ((121 : UInt8)) : Bool) with | Bool.false => (match (LexLeanRuntime.equal (value) ((120 : UInt8)) : Bool) with | Bool.false => (match (LexLeanRuntime.equal (value) ((119 : UInt8)) : Bool) with | Bool.false => (match (LexLeanRuntime.equal (value) ((118 : UInt8)) : Bool) with | Bool.false => (match (LexLeanRuntime.equal (value) ((117 : UInt8)) : Bool) with | Bool.false => (match (LexLeanRuntime.equal (value) ((116 : UInt8)) : Bool) with | Bool.false => (match (LexLeanRuntime.equal (value) ((115 : UInt8)) : Bool) with | Bool.false => (match (LexLeanRuntime.equal (value) ((114 : UInt8)) : Bool) with | Bool.false => (match (LexLeanRuntime.equal (value) ((113 : UInt8)) : Bool) with | Bool.false => (match (LexLeanRuntime.equal (value) ((112 : UInt8)) : Bool) with | Bool.false => (match (LexLeanRuntime.equal (value) ((111 : UInt8)) : Bool) with | Bool.false => (match (LexLeanRuntime.equal (value) ((110 : UInt8)) : Bool) with | Bool.false => (match (LexLeanRuntime.equal (value) ((109 : UInt8)) : Bool) with | Bool.false => (match (LexLeanRuntime.equal (value) ((108 : UInt8)) : Bool) with | Bool.false => (match (LexLeanRuntime.equal (value) ((107 : UInt8)) : Bool) with | Bool.false => (match (LexLeanRuntime.equal (value) ((106 : UInt8)) : Bool) with | Bool.false => custodySlugOctetNat2 (value) | Bool.true => 106) | Bool.true => 107) | Bool.true => 108) | Bool.true => 109) | Bool.true => 110) | Bool.true => 111) | Bool.true => 112) | Bool.true => 113) | Bool.true => 114) | Bool.true => 115) | Bool.true => 116) | Bool.true => 117) | Bool.true => 118) | Bool.true => 119) | Bool.true => 120) | Bool.true => 121)

@[expose] public def custodySlugOctetNat4 (value : UInt8) : Nat := (match (LexLeanRuntime.equal (value) ((122 : UInt8)) : Bool) with | Bool.false => custodySlugOctetNat3 (value) | Bool.true => 122)

@[expose] public def custodySlugOctetNat (value : UInt8) : Nat := custodySlugOctetNat4 (value)

@[expose] public def custodyBytesLess : (left : ByteArray) -> (right : ByteArray) -> (offset : Nat) -> (fuel : Nat) -> Bool
  | left, right, offset, Nat.zero => ((Nat.ble ((LexLeanRuntime.length (left) : Nat)) (offset)) && ((Nat.blt (offset) ((LexLeanRuntime.length (right) : Nat))) && true))
  | left, right, offset, Nat.succ rest => (match (Nat.ble ((LexLeanRuntime.length (left) : Nat)) (offset)) with | Bool.false => (match (Nat.ble ((LexLeanRuntime.length (right) : Nat)) (offset)) with | Bool.false => (match (LexLeanRuntime.index (left) (offset) : Option (UInt8)) with | Option.none => false | Option.some leftByte => (match (LexLeanRuntime.index (right) (offset) : Option (UInt8)) with | Option.none => false | Option.some rightByte => (match (LexLeanRuntime.equal (leftByte) (rightByte) : Bool) with | Bool.false => (Nat.blt (custodySlugOctetNat (leftByte)) (custodySlugOctetNat (rightByte))) | Bool.true => custodyBytesLess (left) (right) ((offset + 1)) (rest)))) | Bool.true => false) | Bool.true => (Nat.blt (offset) ((LexLeanRuntime.length (right) : Nat))))

@[expose] public def custodyTextLess (left : String) (right : String) : Bool := ((Nat.ble ((LexLeanRuntime.length ((LexLeanRuntime.utf8Encode (left) : ByteArray)) : Nat)) (128)) && ((Nat.ble ((LexLeanRuntime.length ((LexLeanRuntime.utf8Encode (right) : ByteArray)) : Nat)) (128)) && (custodyBytesLess ((LexLeanRuntime.utf8Encode (left) : ByteArray)) ((LexLeanRuntime.utf8Encode (right) : ByteArray)) (0) (128) && true)))

@[expose] public def custodyHasSlot : (slots : List (String)) -> (slot : String) -> (fuel : Nat) -> Bool
  | slots, _slot, Nat.zero => (match slots with | List.nil => false | List.cons _ _ => false)
  | slots, slot, Nat.succ rest => (match slots with | List.nil => false | List.cons head tail => ((LexLeanRuntime.equal (head) (slot) : Bool) || (custodyHasSlot (tail) (slot) (rest) || false)))

@[expose] public def custodySlotUsed : (resources : List (CustodyResource)) -> (slot : String) -> (fuel : Nat) -> Bool
  | resources, _slot, Nat.zero => (match resources with | List.nil => false | List.cons _ _ => false)
  | resources, slot, Nat.succ rest => (match resources with | List.nil => false | List.cons head tail => ((LexLeanRuntime.equal ((head).slot) (slot) : Bool) || (custodySlotUsed (tail) (slot) (rest) || false)))

@[expose] public def custodySlotsValid : (slots : List (String)) -> (resources : List (CustodyResource)) -> (previous : String) -> (fuel : Nat) -> Bool
  | slots, _resources, _previous, Nat.zero => (match slots with | List.nil => true | List.cons _ _ => false)
  | slots, resources, previous, Nat.succ rest => (match slots with | List.nil => true | List.cons head tail => (PrismPM.Foundation.Browser.Application.V1.Effects.effectNameValid (head) (0) && (custodyTextLess (previous) (head) && (custodySlotUsed (resources) (head) (64) && (custodySlotsValid (tail) (resources) (head) (rest) && true)))))

@[expose] public def custodyResourcesValid : (resources : List (CustodyResource)) -> (slots : List (String)) -> (previous : String) -> (fuel : Nat) -> Bool
  | resources, _slots, _previous, Nat.zero => (match resources with | List.nil => true | List.cons _ _ => false)
  | resources, slots, previous, Nat.succ rest => (match resources with | List.nil => true | List.cons head tail => (PrismPM.Foundation.Browser.Application.V1.Effects.effectNameValid ((head).resource) (0) && (PrismPM.Foundation.Browser.Application.V1.Effects.effectNameValid ((head).slot) (0) && (custodyTextLess (previous) ((head).resource) && (custodyHasSlot (slots) ((head).slot) (64) && (PrismPM.Foundation.Browser.Application.V1.Effects.effectNameValid ((head).context) (1) && ((Nat.blt (0) ((head).maximum)) && ((Nat.ble ((head).maximum) (1048576)) && (custodyResourcesValid (tail) (slots) ((head).resource) (rest) && true)))))))))

@[expose] public def custodySlotsPresent (items : List (String)) : Bool := (match items with | List.nil => false | List.cons _ _ => true)

@[expose] public def custodyResourcesPresent (items : List (CustodyResource)) : Bool := (match items with | List.nil => false | List.cons _ _ => true)

@[expose] public def custodyPolicyValid (policy : CustodyPolicy) : Bool := ((Nat.beq ((LexLeanRuntime.length ((policy).application) : Nat)) (32)) && ((Nat.beq ((LexLeanRuntime.length ((policy).policy) : Nat)) (32)) && (custodySlotsPresent ((policy).slots) && (custodyResourcesPresent ((policy).resources) && (custodySlotsValid ((policy).slots) ((policy).resources) ("") (64) && (custodyResourcesValid ((policy).resources) ((policy).slots) ("") (64) && true))))))

@[expose] public def custodySlotsEqual : (left : List (String)) -> (right : List (String)) -> (fuel : Nat) -> Bool
  | left, right, Nat.zero => ((!(match left with | List.nil => false | List.cons _ _ => true)) && ((!(match right with | List.nil => false | List.cons _ _ => true)) && true))
  | left, right, Nat.succ rest => (match left with | List.nil => (!(match right with | List.nil => false | List.cons _ _ => true)) | List.cons leftHead leftTail => (match right with | List.nil => false | List.cons rightHead rightTail => ((LexLeanRuntime.equal (leftHead) (rightHead) : Bool) && (custodySlotsEqual (leftTail) (rightTail) (rest) && true))))

@[expose] public def custodyResourcesEqual : (left : List (CustodyResource)) -> (right : List (CustodyResource)) -> (fuel : Nat) -> Bool
  | left, right, Nat.zero => ((!(match left with | List.nil => false | List.cons _ _ => true)) && ((!(match right with | List.nil => false | List.cons _ _ => true)) && true))
  | left, right, Nat.succ rest => (match left with | List.nil => (!(match right with | List.nil => false | List.cons _ _ => true)) | List.cons leftHead leftTail => (match right with | List.nil => false | List.cons rightHead rightTail => (((LexLeanRuntime.equal ((leftHead).resource) ((rightHead).resource) : Bool) && ((LexLeanRuntime.equal ((leftHead).slot) ((rightHead).slot) : Bool) && ((LexLeanRuntime.equal ((leftHead).context) ((rightHead).context) : Bool) && ((Nat.beq ((leftHead).maximum) ((rightHead).maximum)) && true)))) && (custodyResourcesEqual (leftTail) (rightTail) (rest) && true))))

@[expose] public def custodyPolicyEqual (left : CustodyPolicy) (right : CustodyPolicy) : Bool := ((LexLeanRuntime.equal ((left).application) ((right).application) : Bool) && ((LexLeanRuntime.equal ((left).policy) ((right).policy) : Bool) && (custodySlotsEqual ((left).slots) ((right).slots) (64) && (custodyResourcesEqual ((left).resources) ((right).resources) (64) && true))))

@[expose] public def custodyDuplicateBinding : (bindings : List (CredentialBinding)) -> (binding : CredentialBinding) -> (fuel : Nat) -> Bool
  | bindings, _binding, Nat.zero => (match bindings with | List.nil => false | List.cons _ _ => false)
  | bindings, binding, Nat.succ rest => (match bindings with | List.nil => false | List.cons head tail => ((LexLeanRuntime.equal ((head).publicKey) ((binding).publicKey) : Bool) || ((LexLeanRuntime.equal ((head).principal) ((binding).principal) : Bool) || (custodyDuplicateBinding (tail) (binding) (rest) || false))))

@[expose] public def custodyBindingsValid : (policy : CustodyPolicy) -> (slots : List (String)) -> (bindings : List (CredentialBinding)) -> (fuel : Nat) -> Bool
  | _policy, slots, bindings, Nat.zero => ((!(match slots with | List.nil => false | List.cons _ _ => true)) && ((!(match bindings with | List.nil => false | List.cons _ _ => true)) && true))
  | policy, slots, bindings, Nat.succ rest => (match slots with | List.nil => (!(match bindings with | List.nil => false | List.cons _ _ => true)) | List.cons slot remainingSlots => (match bindings with | List.nil => false | List.cons head tail => ((LexLeanRuntime.equal ((head).slot) (slot) : Bool) && ((LexLeanRuntime.equal ((head).application) ((policy).application) : Bool) && ((LexLeanRuntime.equal ((head).policy) ((policy).policy) : Bool) && (((Nat.beq ((LexLeanRuntime.length ((head).publicKey) : Nat)) (65)) && ((match (LexLeanRuntime.index ((head).publicKey) (0) : Option (UInt8)) with | Option.none => false | Option.some first => (LexLeanRuntime.equal (first) ((4 : UInt8)) : Bool)) && true)) && (PrismPM.Foundation.Browser.Application.V1.Effects.effectDigestValid ((head).principal) && ((!custodyDuplicateBinding (tail) (head) (64)) && (custodyBindingsValid (policy) (remainingSlots) (tail) (rest) && true)))))))))

@[expose] public def custodySnapshotValid (snapshot : CustodySnapshot) : Bool := (custodyPolicyValid ((snapshot).policy) && (custodyBindingsValid ((snapshot).policy) (((snapshot).policy).slots) ((snapshot).bindings) (64) && true))

@[expose] public def inspectCustodyPolicy (policy : CustodyPolicy) : Except (CustodyError) (CustodyReply) := (match custodyPolicyValid (policy) with | Bool.false => Except.error (CustodyError.BadPolicy) | Bool.true => Except.ok (CustodyReply.Policy (policy)))

@[expose] public def initializeCustody (policy : CustodyPolicy) (existing : Option (CustodySnapshot)) (candidates : List (CredentialBinding)) : Except (CustodyError) (CustodyReply) := (match custodyPolicyValid (policy) with | Bool.false => Except.error (CustodyError.BadPolicy) | Bool.true => (match existing with | Option.some current => (match custodySnapshotValid (current) with | Bool.false => Except.error (CustodyError.BadSnapshot) | Bool.true => Except.error (CustodyError.AlreadyInitialized)) | Option.none => (match custodyBindingsValid (policy) ((policy).slots) (candidates) (64) with | Bool.false => Except.error (CustodyError.BadBindings) | Bool.true => Except.ok (CustodyReply.Snapshot (({ policy := policy, bindings := candidates } : CustodySnapshot))))))

@[expose] public def openCustody (policy : CustodyPolicy) (existing : Option (CustodySnapshot)) : Except (CustodyError) (CustodyReply) := (match custodyPolicyValid (policy) with | Bool.false => Except.error (CustodyError.BadPolicy) | Bool.true => (match existing with | Option.none => Except.error (CustodyError.MissingCustody) | Option.some current => (match custodySnapshotValid (current) with | Bool.false => Except.error (CustodyError.BadSnapshot) | Bool.true => (match custodyPolicyEqual (policy) ((current).policy) with | Bool.false => Except.error (CustodyError.PolicyMismatch) | Bool.true => Except.ok (CustodyReply.Snapshot (current))))))

@[expose] public def custodyFindResource : (items : List (CustodyResource)) -> (reference : String) -> (fuel : Nat) -> Option (CustodyResource)
  | _items, _reference, Nat.zero => Option.none
  | items, reference, Nat.succ rest => (match items with | List.nil => Option.none | List.cons head tail => (match (LexLeanRuntime.equal ((head).resource) (reference) : Bool) with | Bool.false => custodyFindResource (tail) (reference) (rest) | Bool.true => Option.some (head)))

@[expose] public def custodyFindBinding : (items : List (CredentialBinding)) -> (reference : String) -> (fuel : Nat) -> Option (CredentialBinding)
  | _items, _reference, Nat.zero => Option.none
  | items, reference, Nat.succ rest => (match items with | List.nil => Option.none | List.cons head tail => (match (LexLeanRuntime.equal ((head).slot) (reference) : Bool) with | Bool.false => custodyFindBinding (tail) (reference) (rest) | Bool.true => Option.some (head)))

@[expose] public def admitCustodySign (snapshot : CustodySnapshot) (application : ByteArray) (policy : ByteArray) (resource : String) (payload : ByteArray) : Except (CustodyError) (CustodyReply) := (match custodySnapshotValid (snapshot) with | Bool.false => Except.error (CustodyError.BadSnapshot) | Bool.true => (match ((LexLeanRuntime.equal (((snapshot).policy).application) (application) : Bool) && ((LexLeanRuntime.equal (((snapshot).policy).policy) (policy) : Bool) && true)) with | Bool.false => Except.error (CustodyError.PolicyMismatch) | Bool.true => (match custodyFindResource (((snapshot).policy).resources) (resource) (64) with | Option.none => Except.error (CustodyError.UnknownResource) | Option.some selected => (match (Nat.ble ((LexLeanRuntime.length (payload) : Nat)) ((selected).maximum)) with | Bool.false => Except.error (CustodyError.PayloadLimit) | Bool.true => (match custodyFindBinding ((snapshot).bindings) ((selected).slot) (64) with | Option.none => Except.error (CustodyError.BadBindings) | Option.some binding => Except.ok (CustodyReply.Authorization (({ resource := (selected).resource, slot := (selected).slot, context := (selected).context, maximum := (selected).maximum, publicKey := (binding).publicKey, principal := (binding).principal } : CustodyAuthorization))))))))

end PrismPM.Foundation.Browser.Application.V1.Custody
