module
public import Init
set_option autoImplicit false
set_option maxRecDepth 100000
set_option maxHeartbeats 1000000000
namespace PrismPM.Foundation.Browser.Application.V1.Effects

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

public structure EffectHostLimits where
  inputMaximum : Nat
  outputMaximum : Nat
  memoryPages : Nat

public structure EffectGuest where
  artifact : ByteArray
  entry : String
  protocol : String
  inputMaximum : Nat
  outputMaximum : Nat
  memoryPages : Nat

public structure EffectSigningGrant where
  publicKey : ByteArray
  context : String

public structure EffectStorageGrant where
  storeNamespace : String
  maxObjectBytes : Nat
  maxObjects : Nat
  maxHeads : Nat

public inductive EffectAdapter where
  | Guest (_ : EffectGuest)
  | Random
  | Digest
  | Signer (_ : EffectSigningGrant)
  | Verifier (_ : EffectSigningGrant)
  | Store (_ : EffectStorageGrant)

public structure EffectGrant where
  resource : String
  adapter : EffectAdapter

public structure EffectManifest where
  application : ByteArray
  manifest : ByteArray
  limits : EffectHostLimits
  grants : List (EffectGrant)

public structure EffectGuestInvocation where
  artifact : ByteArray
  entry : String
  protocol : String
  input : ByteArray

public structure EffectVerification where
  value : ByteArray
  signature : ByteArray

public structure EffectCommit where
  head : String
  expected : Option (String)
  next : String
  objects : List (ByteArray)

public structure EffectHead where
  id : String
  bytes : ByteArray

public inductive EffectOperation where
  | InvokeGuest (_ : EffectGuestInvocation)
  | RandomBytes (_ : Nat)
  | DigestBytes (_ : ByteArray)
  | SignBytes (_ : ByteArray)
  | VerifyBytes (_ : EffectVerification)
  | ReadObject (_ : String)
  | ReadHead (_ : String)
  | Commit (_ : EffectCommit)

public structure EffectRequest where
  application : ByteArray
  manifest : ByteArray
  session : ByteArray
  operation : Nat
  resource : String
  effect : EffectOperation

public inductive EffectFailure where
  | InvalidInput
  | IdentityCorrupt
  | CryptoUnavailable
  | HeadConflict
  | MissingObject
  | ObjectCorrupt
  | StoreLimit
  | StoreClosed
  | StorageQuota
  | StorageUnavailable
  | InvalidGeneratedModule
  | GeneratedExecutionFailed
  | InvalidGeneratedOutput

public inductive EffectResult where
  | GuestBytes (_ : ByteArray)
  | RandomBytes (_ : ByteArray)
  | Digest (_ : String)
  | Signature (_ : ByteArray)
  | Verification (_ : Bool)
  | Object (_ : Option (ByteArray))
  | Head (_ : Option (EffectHead))
  | Committed (_ : String)
  | Rejected (_ : EffectFailure)
  | Unknown

public structure EffectCompletion where
  request : EffectRequest
  result : EffectResult

public structure EffectSession where
  manifest : EffectManifest
  session : ByteArray
  nextOperation : Nat
  closed : Bool
  uncertain : Bool
  active : Option (EffectRequest)
  waiter : Option (EffectRequest)

public inductive EffectProtocolError where
  | BadManifest
  | BadSession
  | Closed
  | OutcomeUnknown
  | Busy
  | OperationExhausted
  | WrongApplication
  | WrongManifest
  | WrongSession
  | WrongOperation
  | UnknownResource
  | InvalidEffect
  | NoActiveOperation
  | CompletionMismatch
  | InvalidResult

@[expose] public def effectContainsOctet : (alphabet : ByteArray) -> (value : UInt8) -> (offset : Nat) -> (remaining : Nat) -> Bool
  | _alphabet, _value, _offset, Nat.zero => false
  | alphabet, value, offset, Nat.succ rest => (match (LexLeanRuntime.index (alphabet) (offset) : Option (UInt8)) with | Option.none => false | Option.some octet => ((LexLeanRuntime.equal (octet) (value) : Bool) || (effectContainsOctet (alphabet) (value) ((offset + 1)) (rest) || false)))

@[expose] public def effectOctetAllowed (value : UInt8) (grammar : Nat) : Bool := (match (Nat.beq (grammar) (2)) with | Bool.false => (match (Nat.beq (grammar) (3)) with | Bool.false => (match (Nat.beq (grammar) (1)) with | Bool.false => effectContainsOctet (ByteArray.mk #[65, 66, 67, 68, 69, 70, 71, 72, 73, 74, 75, 76, 77, 78, 79, 80, 81, 82, 83, 84, 85, 86, 87, 88, 89, 90, 97, 98, 99, 100, 101, 102, 103, 104, 105, 106, 107, 108, 109, 110, 111, 112, 113, 114, 115, 116, 117, 118, 119, 120, 121, 122, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 46, 95, 45]) (value) (0) (65) | Bool.true => effectContainsOctet (ByteArray.mk #[65, 66, 67, 68, 69, 70, 71, 72, 73, 74, 75, 76, 77, 78, 79, 80, 81, 82, 83, 84, 85, 86, 87, 88, 89, 90, 97, 98, 99, 100, 101, 102, 103, 104, 105, 106, 107, 108, 109, 110, 111, 112, 113, 114, 115, 116, 117, 118, 119, 120, 121, 122, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 46, 95, 45, 47]) (value) (0) (66)) | Bool.true => effectContainsOctet (ByteArray.mk #[65, 66, 67, 68, 69, 70, 71, 72, 73, 74, 75, 76, 77, 78, 79, 80, 81, 82, 83, 84, 85, 86, 87, 88, 89, 90, 97, 98, 99, 100, 101, 102, 103, 104, 105, 106, 107, 108, 109, 110, 111, 112, 113, 114, 115, 116, 117, 118, 119, 120, 121, 122, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57]) (value) (0) (62)) | Bool.true => effectContainsOctet (ByteArray.mk #[48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 97, 98, 99, 100, 101, 102]) (value) (0) (16))

@[expose] public def effectAsciiTail : (value : ByteArray) -> (offset : Nat) -> (remaining : Nat) -> (grammar : Nat) -> (previousDot : Bool) -> Bool
  | _value, _offset, Nat.zero, _grammar, _previousDot => true
  | value, offset, Nat.succ rest, grammar, previousDot => (match (LexLeanRuntime.index (value) (offset) : Option (UInt8)) with | Option.none => false | Option.some octet => (effectOctetAllowed (octet) (grammar) && ((!((Nat.beq (grammar) (1)) && (previousDot && ((LexLeanRuntime.equal (octet) ((46 : UInt8)) : Bool) && true)))) && (effectAsciiTail (value) ((offset + 1)) (rest) (grammar) ((LexLeanRuntime.equal (octet) ((46 : UInt8)) : Bool)) && true))))

@[expose] public def effectNameValid (value : String) (grammar : Nat) : Bool := (((Nat.blt (0) ((LexLeanRuntime.length ((LexLeanRuntime.utf8Encode (value) : ByteArray)) : Nat))) && ((Nat.ble ((LexLeanRuntime.length ((LexLeanRuntime.utf8Encode (value) : ByteArray)) : Nat)) (128)) && true)) && ((match (LexLeanRuntime.index ((LexLeanRuntime.utf8Encode (value) : ByteArray)) (0) : Option (UInt8)) with | Option.none => false | Option.some first => effectOctetAllowed (first) (3)) && (effectAsciiTail ((LexLeanRuntime.utf8Encode (value) : ByteArray)) (0) ((LexLeanRuntime.length ((LexLeanRuntime.utf8Encode (value) : ByteArray)) : Nat)) (grammar) (false) && true)))

@[expose] public def effectDigestValid (value : String) : Bool := ((Nat.beq ((LexLeanRuntime.length ((LexLeanRuntime.utf8Encode (value) : ByteArray)) : Nat)) (71)) && ((match (LexLeanRuntime.slice ((LexLeanRuntime.utf8Encode (value) : ByteArray)) (0) (7) : Option (ByteArray)) with | Option.none => false | Option.some hashPrefix => (LexLeanRuntime.equal (hashPrefix) (ByteArray.mk #[115, 104, 97, 50, 53, 54, 58]) : Bool)) && (effectAsciiTail ((LexLeanRuntime.utf8Encode (value) : ByteArray)) (7) (64) (2) (false) && true)))

@[expose] public def effectOptionalDigestValid (value : Option (String)) : Bool := (match value with | Option.none => true | Option.some digest => effectDigestValid (digest))

@[expose] public def effectEntryHeadValid (value : UInt8) : Bool := effectContainsOctet (ByteArray.mk #[65, 66, 67, 68, 69, 70, 71, 72, 73, 74, 75, 76, 77, 78, 79, 80, 81, 82, 83, 84, 85, 86, 87, 88, 89, 90, 97, 98, 99, 100, 101, 102, 103, 104, 105, 106, 107, 108, 109, 110, 111, 112, 113, 114, 115, 116, 117, 118, 119, 120, 121, 122, 95]) (value) (0) (53)

@[expose] public def effectEntryTail : (value : ByteArray) -> (offset : Nat) -> (remaining : Nat) -> (start : Bool) -> (qualified : Bool) -> Bool
  | _value, _offset, Nat.zero, start, qualified => ((!start) && (qualified && true))
  | value, offset, Nat.succ rest, start, qualified => (match (LexLeanRuntime.index (value) (offset) : Option (UInt8)) with | Option.none => false | Option.some octet => (match (LexLeanRuntime.equal (octet) ((46 : UInt8)) : Bool) with | Bool.false => ((match start with | Bool.false => (effectEntryHeadValid (octet) || (effectOctetAllowed (octet) (3) || false)) | Bool.true => effectEntryHeadValid (octet)) && (effectEntryTail (value) ((offset + 1)) (rest) (false) (qualified) && true)) | Bool.true => ((!start) && (effectEntryTail (value) ((offset + 1)) (rest) (true) (true) && true))))

@[expose] public def effectEntryValid (value : String) : Bool := (((Nat.blt (0) ((LexLeanRuntime.length ((LexLeanRuntime.utf8Encode (value) : ByteArray)) : Nat))) && ((Nat.ble ((LexLeanRuntime.length ((LexLeanRuntime.utf8Encode (value) : ByteArray)) : Nat)) (512)) && true)) && (effectEntryTail ((LexLeanRuntime.utf8Encode (value) : ByteArray)) (0) ((LexLeanRuntime.length ((LexLeanRuntime.utf8Encode (value) : ByteArray)) : Nat)) (true) (false) && true))

@[expose] public def effectHostLimitsValid (limits : EffectHostLimits) : Bool := (((Nat.blt (0) ((limits).inputMaximum)) && ((Nat.ble ((limits).inputMaximum) (4294967295)) && true)) && (((Nat.blt (0) ((limits).outputMaximum)) && ((Nat.ble ((limits).outputMaximum) (4294967295)) && true)) && (((Nat.blt (0) ((limits).memoryPages)) && ((Nat.ble ((limits).memoryPages) (65536)) && true)) && ((Nat.ble (((limits).inputMaximum + (limits).outputMaximum)) ((LexLeanRuntime.multiply ((limits).memoryPages) (65536) : Nat))) && true))))

@[expose] public def effectGuestValid (guest : EffectGuest) (limits : EffectHostLimits) : Bool := ((Nat.beq ((LexLeanRuntime.length ((guest).artifact) : Nat)) (32)) && (effectEntryValid ((guest).entry) && (((Nat.blt (0) ((LexLeanRuntime.length ((LexLeanRuntime.utf8Encode ((guest).protocol) : ByteArray)) : Nat))) && ((Nat.ble ((LexLeanRuntime.length ((LexLeanRuntime.utf8Encode ((guest).protocol) : ByteArray)) : Nat)) (128)) && true)) && (((Nat.blt (0) ((guest).inputMaximum)) && ((Nat.ble ((guest).inputMaximum) ((limits).inputMaximum)) && true)) && (((Nat.blt (0) ((guest).outputMaximum)) && ((Nat.ble ((guest).outputMaximum) ((limits).outputMaximum)) && true)) && (((Nat.blt (0) ((guest).memoryPages)) && ((Nat.ble ((guest).memoryPages) ((limits).memoryPages)) && true)) && ((Nat.ble (((guest).inputMaximum + (guest).outputMaximum)) ((LexLeanRuntime.multiply ((guest).memoryPages) (65536) : Nat))) && true)))))))

@[expose] public def effectSigningGrantValid (grant : EffectSigningGrant) : Bool := ((Nat.beq ((LexLeanRuntime.length ((grant).publicKey) : Nat)) (65)) && ((match (LexLeanRuntime.index ((grant).publicKey) (0) : Option (UInt8)) with | Option.none => false | Option.some first => (LexLeanRuntime.equal (first) ((4 : UInt8)) : Bool)) && (effectNameValid ((grant).context) (1) && true)))

@[expose] public def effectStorageGrantValid (grant : EffectStorageGrant) : Bool := (effectNameValid ((grant).storeNamespace) (0) && (((Nat.blt (0) ((grant).maxObjectBytes)) && ((Nat.ble ((grant).maxObjectBytes) (1048576)) && true)) && (((Nat.blt (0) ((grant).maxObjects)) && ((Nat.ble ((grant).maxObjects) (4096)) && true)) && (((Nat.blt (0) ((grant).maxHeads)) && ((Nat.ble ((grant).maxHeads) (64)) && true)) && true))))

@[expose] public def effectAdapterValid (adapter : EffectAdapter) (limits : EffectHostLimits) : Bool := (match adapter with | EffectAdapter.Guest guest => effectGuestValid (guest) (limits) | EffectAdapter.Random => true | EffectAdapter.Digest => true | EffectAdapter.Signer grant => effectSigningGrantValid (grant) | EffectAdapter.Verifier grant => effectSigningGrantValid (grant) | EffectAdapter.Store grant => effectStorageGrantValid (grant))

@[expose] public def effectHasResource : (grants : List (EffectGrant)) -> (resource : String) -> Bool
  | List.nil, _resource => false
  | List.cons head tail, resource => ((LexLeanRuntime.equal ((head).resource) (resource) : Bool) || (effectHasResource (tail) (resource) || false))

@[expose] public def effectGrantCount : (grants : List (EffectGrant)) -> Nat
  | List.nil => 0
  | List.cons _ tail => (1 + effectGrantCount (tail))

@[expose] public def effectGrantsValid : (grants : List (EffectGrant)) -> (limits : EffectHostLimits) -> Bool
  | List.nil, _limits => true
  | List.cons head tail, limits => (((Nat.blt (0) ((LexLeanRuntime.length ((LexLeanRuntime.utf8Encode ((head).resource) : ByteArray)) : Nat))) && ((Nat.ble ((LexLeanRuntime.length ((LexLeanRuntime.utf8Encode ((head).resource) : ByteArray)) : Nat)) (128)) && true)) && ((!effectHasResource (tail) ((head).resource)) && (effectAdapterValid ((head).adapter) (limits) && (effectGrantsValid (tail) (limits) && true))))

@[expose] public def effectManifestValid (manifest : EffectManifest) : Bool := ((Nat.beq ((LexLeanRuntime.length ((manifest).application) : Nat)) (32)) && ((Nat.beq ((LexLeanRuntime.length ((manifest).manifest) : Nat)) (32)) && (effectHostLimitsValid ((manifest).limits) && (((Nat.blt (0) (effectGrantCount ((manifest).grants))) && ((Nat.ble (effectGrantCount ((manifest).grants)) (64)) && true)) && (effectGrantsValid ((manifest).grants) ((manifest).limits) && true)))))

@[expose] public def effectFindAdapter : (grants : List (EffectGrant)) -> (resource : String) -> Option (EffectAdapter)
  | List.nil, _resource => Option.none
  | List.cons head tail, resource => (match (LexLeanRuntime.equal ((head).resource) (resource) : Bool) with | Bool.false => effectFindAdapter (tail) (resource) | Bool.true => Option.some ((head).adapter))

@[expose] public def effectObjectsCount : (objects : List (ByteArray)) -> Nat
  | List.nil => 0
  | List.cons _ tail => (1 + effectObjectsCount (tail))

@[expose] public def effectHasBytes : (objects : List (ByteArray)) -> (value : ByteArray) -> Bool
  | List.nil, _value => false
  | List.cons head tail, value => ((LexLeanRuntime.equal (head) (value) : Bool) || (effectHasBytes (tail) (value) || false))

@[expose] public def effectObjectsValid : (objects : List (ByteArray)) -> (maximum : Nat) -> Bool
  | List.nil, _maximum => true
  | List.cons head tail, maximum => ((Nat.ble ((LexLeanRuntime.length (head) : Nat)) (maximum)) && ((!effectHasBytes (tail) (head)) && (effectObjectsValid (tail) (maximum) && true)))

@[expose] public def effectObjectsEqual : (left : List (ByteArray)) -> (right : List (ByteArray)) -> Bool
  | List.nil, right => (match right with | List.nil => true | List.cons _ _ => false)
  | List.cons head tail, right => (match right with | List.nil => false | List.cons rightHead rightTail => ((LexLeanRuntime.equal (head) (rightHead) : Bool) && (effectObjectsEqual (tail) (rightTail) && true)))

@[expose] public def effectOptionalDigestEqual (left : Option (String)) (right : Option (String)) : Bool := (match left with | Option.none => (match right with | Option.none => true | Option.some _ => false) | Option.some leftValue => (match right with | Option.none => false | Option.some rightValue => (LexLeanRuntime.equal (leftValue) (rightValue) : Bool)))

@[expose] public def effectCommitValid (commit : EffectCommit) (grant : EffectStorageGrant) : Bool := (effectNameValid ((commit).head) (0) && (effectOptionalDigestValid ((commit).expected) && (effectDigestValid ((commit).next) && (((Nat.blt (0) (effectObjectsCount ((commit).objects))) && ((Nat.ble (effectObjectsCount ((commit).objects)) (16)) && true)) && (effectObjectsValid ((commit).objects) ((grant).maxObjectBytes) && true)))))

@[expose] public def effectOperationValid (effect : EffectOperation) (adapter : EffectAdapter) : Bool := (match adapter with | EffectAdapter.Guest guest => (match effect with | EffectOperation.InvokeGuest invocation => ((LexLeanRuntime.equal ((invocation).artifact) ((guest).artifact) : Bool) && ((LexLeanRuntime.equal ((invocation).entry) ((guest).entry) : Bool) && ((LexLeanRuntime.equal ((invocation).protocol) ((guest).protocol) : Bool) && ((Nat.ble ((LexLeanRuntime.length ((invocation).input) : Nat)) ((guest).inputMaximum)) && true)))) | EffectOperation.RandomBytes _ => false | EffectOperation.DigestBytes _ => false | EffectOperation.SignBytes _ => false | EffectOperation.VerifyBytes _ => false | EffectOperation.ReadObject _ => false | EffectOperation.ReadHead _ => false | EffectOperation.Commit _ => false) | EffectAdapter.Random => (match effect with | EffectOperation.InvokeGuest _ => false | EffectOperation.RandomBytes length => ((Nat.blt (0) (length)) && ((Nat.ble (length) (65536)) && true)) | EffectOperation.DigestBytes _ => false | EffectOperation.SignBytes _ => false | EffectOperation.VerifyBytes _ => false | EffectOperation.ReadObject _ => false | EffectOperation.ReadHead _ => false | EffectOperation.Commit _ => false) | EffectAdapter.Digest => (match effect with | EffectOperation.InvokeGuest _ => false | EffectOperation.RandomBytes _ => false | EffectOperation.DigestBytes value => (Nat.ble ((LexLeanRuntime.length (value) : Nat)) (1048576)) | EffectOperation.SignBytes _ => false | EffectOperation.VerifyBytes _ => false | EffectOperation.ReadObject _ => false | EffectOperation.ReadHead _ => false | EffectOperation.Commit _ => false) | EffectAdapter.Signer _ => (match effect with | EffectOperation.InvokeGuest _ => false | EffectOperation.RandomBytes _ => false | EffectOperation.DigestBytes _ => false | EffectOperation.SignBytes value => (Nat.ble ((LexLeanRuntime.length (value) : Nat)) (1048576)) | EffectOperation.VerifyBytes _ => false | EffectOperation.ReadObject _ => false | EffectOperation.ReadHead _ => false | EffectOperation.Commit _ => false) | EffectAdapter.Verifier _ => (match effect with | EffectOperation.InvokeGuest _ => false | EffectOperation.RandomBytes _ => false | EffectOperation.DigestBytes _ => false | EffectOperation.SignBytes _ => false | EffectOperation.VerifyBytes verification => ((Nat.ble ((LexLeanRuntime.length ((verification).value) : Nat)) (1048576)) && ((Nat.beq ((LexLeanRuntime.length ((verification).signature) : Nat)) (64)) && true)) | EffectOperation.ReadObject _ => false | EffectOperation.ReadHead _ => false | EffectOperation.Commit _ => false) | EffectAdapter.Store grant => (match effect with | EffectOperation.InvokeGuest _ => false | EffectOperation.RandomBytes _ => false | EffectOperation.DigestBytes _ => false | EffectOperation.SignBytes _ => false | EffectOperation.VerifyBytes _ => false | EffectOperation.ReadObject id => effectDigestValid (id) | EffectOperation.ReadHead headName => effectNameValid (headName) (0) | EffectOperation.Commit commit => effectCommitValid (commit) (grant)))

@[expose] public def effectOperationEqual (left : EffectOperation) (right : EffectOperation) : Bool := (match left with | EffectOperation.InvokeGuest invocation => (match right with | EffectOperation.InvokeGuest other => ((LexLeanRuntime.equal ((invocation).artifact) ((other).artifact) : Bool) && ((LexLeanRuntime.equal ((invocation).entry) ((other).entry) : Bool) && ((LexLeanRuntime.equal ((invocation).protocol) ((other).protocol) : Bool) && ((LexLeanRuntime.equal ((invocation).input) ((other).input) : Bool) && true)))) | EffectOperation.RandomBytes _ => false | EffectOperation.DigestBytes _ => false | EffectOperation.SignBytes _ => false | EffectOperation.VerifyBytes _ => false | EffectOperation.ReadObject _ => false | EffectOperation.ReadHead _ => false | EffectOperation.Commit _ => false) | EffectOperation.RandomBytes length => (match right with | EffectOperation.InvokeGuest _ => false | EffectOperation.RandomBytes other => (Nat.beq (length) (other)) | EffectOperation.DigestBytes _ => false | EffectOperation.SignBytes _ => false | EffectOperation.VerifyBytes _ => false | EffectOperation.ReadObject _ => false | EffectOperation.ReadHead _ => false | EffectOperation.Commit _ => false) | EffectOperation.DigestBytes value => (match right with | EffectOperation.InvokeGuest _ => false | EffectOperation.RandomBytes _ => false | EffectOperation.DigestBytes other => (LexLeanRuntime.equal (value) (other) : Bool) | EffectOperation.SignBytes _ => false | EffectOperation.VerifyBytes _ => false | EffectOperation.ReadObject _ => false | EffectOperation.ReadHead _ => false | EffectOperation.Commit _ => false) | EffectOperation.SignBytes value => (match right with | EffectOperation.InvokeGuest _ => false | EffectOperation.RandomBytes _ => false | EffectOperation.DigestBytes _ => false | EffectOperation.SignBytes other => (LexLeanRuntime.equal (value) (other) : Bool) | EffectOperation.VerifyBytes _ => false | EffectOperation.ReadObject _ => false | EffectOperation.ReadHead _ => false | EffectOperation.Commit _ => false) | EffectOperation.VerifyBytes verification => (match right with | EffectOperation.InvokeGuest _ => false | EffectOperation.RandomBytes _ => false | EffectOperation.DigestBytes _ => false | EffectOperation.SignBytes _ => false | EffectOperation.VerifyBytes other => ((LexLeanRuntime.equal ((verification).value) ((other).value) : Bool) && ((LexLeanRuntime.equal ((verification).signature) ((other).signature) : Bool) && true)) | EffectOperation.ReadObject _ => false | EffectOperation.ReadHead _ => false | EffectOperation.Commit _ => false) | EffectOperation.ReadObject id => (match right with | EffectOperation.InvokeGuest _ => false | EffectOperation.RandomBytes _ => false | EffectOperation.DigestBytes _ => false | EffectOperation.SignBytes _ => false | EffectOperation.VerifyBytes _ => false | EffectOperation.ReadObject other => (LexLeanRuntime.equal (id) (other) : Bool) | EffectOperation.ReadHead _ => false | EffectOperation.Commit _ => false) | EffectOperation.ReadHead headName => (match right with | EffectOperation.InvokeGuest _ => false | EffectOperation.RandomBytes _ => false | EffectOperation.DigestBytes _ => false | EffectOperation.SignBytes _ => false | EffectOperation.VerifyBytes _ => false | EffectOperation.ReadObject _ => false | EffectOperation.ReadHead other => (LexLeanRuntime.equal (headName) (other) : Bool) | EffectOperation.Commit _ => false) | EffectOperation.Commit commit => (match right with | EffectOperation.InvokeGuest _ => false | EffectOperation.RandomBytes _ => false | EffectOperation.DigestBytes _ => false | EffectOperation.SignBytes _ => false | EffectOperation.VerifyBytes _ => false | EffectOperation.ReadObject _ => false | EffectOperation.ReadHead _ => false | EffectOperation.Commit other => ((LexLeanRuntime.equal ((commit).head) ((other).head) : Bool) && (effectOptionalDigestEqual ((commit).expected) ((other).expected) && ((LexLeanRuntime.equal ((commit).next) ((other).next) : Bool) && (effectObjectsEqual ((commit).objects) ((other).objects) && true))))))

@[expose] public def effectRequestEqual (left : EffectRequest) (right : EffectRequest) : Bool := ((LexLeanRuntime.equal ((left).application) ((right).application) : Bool) && ((LexLeanRuntime.equal ((left).manifest) ((right).manifest) : Bool) && ((LexLeanRuntime.equal ((left).session) ((right).session) : Bool) && ((Nat.beq ((left).operation) ((right).operation)) && ((LexLeanRuntime.equal ((left).resource) ((right).resource) : Bool) && (effectOperationEqual ((left).effect) ((right).effect) && true))))))

@[expose] public def effectRequestValid (request : EffectRequest) (manifest : EffectManifest) (session : ByteArray) : Bool := ((LexLeanRuntime.equal ((request).application) ((manifest).application) : Bool) && ((LexLeanRuntime.equal ((request).manifest) ((manifest).manifest) : Bool) && ((LexLeanRuntime.equal ((request).session) (session) : Bool) && ((Nat.blt ((request).operation) (4294967295)) && ((match effectFindAdapter ((manifest).grants) ((request).resource) with | Option.none => false | Option.some adapter => effectOperationValid ((request).effect) (adapter)) && true)))))

@[expose] public def effectSessionValid (state : EffectSession) : Bool := (effectManifestValid ((state).manifest) && ((Nat.beq ((LexLeanRuntime.length ((state).session) : Nat)) (32)) && ((Nat.ble ((state).nextOperation) (4294967295)) && ((match (state).active with | Option.none => ((!(state).uncertain) && ((match (state).waiter with | Option.none => true | Option.some _ => false) && true)) | Option.some active => (effectRequestValid (active) ((state).manifest) ((state).session) && ((match (state).waiter with | Option.none => (Nat.beq (((active).operation + 1)) ((state).nextOperation)) | Option.some waiter => (effectRequestValid (waiter) ((state).manifest) ((state).session) && ((Nat.beq (((active).operation + 1)) ((waiter).operation)) && ((Nat.beq (((waiter).operation + 1)) ((state).nextOperation)) && true)))) && true))) && true))))

@[expose] public def effectFailureValid (failure : EffectFailure) (effect : EffectOperation) : Bool := (match effect with | EffectOperation.InvokeGuest _ => (match failure with | EffectFailure.InvalidInput => false | EffectFailure.IdentityCorrupt => false | EffectFailure.CryptoUnavailable => false | EffectFailure.HeadConflict => false | EffectFailure.MissingObject => false | EffectFailure.ObjectCorrupt => false | EffectFailure.StoreLimit => false | EffectFailure.StoreClosed => false | EffectFailure.StorageQuota => false | EffectFailure.StorageUnavailable => false | EffectFailure.InvalidGeneratedModule => true | EffectFailure.GeneratedExecutionFailed => true | EffectFailure.InvalidGeneratedOutput => true) | EffectOperation.RandomBytes _ => (match failure with | EffectFailure.InvalidInput => true | EffectFailure.IdentityCorrupt => false | EffectFailure.CryptoUnavailable => true | EffectFailure.HeadConflict => false | EffectFailure.MissingObject => false | EffectFailure.ObjectCorrupt => false | EffectFailure.StoreLimit => false | EffectFailure.StoreClosed => false | EffectFailure.StorageQuota => false | EffectFailure.StorageUnavailable => false | EffectFailure.InvalidGeneratedModule => false | EffectFailure.GeneratedExecutionFailed => false | EffectFailure.InvalidGeneratedOutput => false) | EffectOperation.DigestBytes _ => (match failure with | EffectFailure.InvalidInput => true | EffectFailure.IdentityCorrupt => false | EffectFailure.CryptoUnavailable => true | EffectFailure.HeadConflict => false | EffectFailure.MissingObject => false | EffectFailure.ObjectCorrupt => false | EffectFailure.StoreLimit => false | EffectFailure.StoreClosed => false | EffectFailure.StorageQuota => false | EffectFailure.StorageUnavailable => false | EffectFailure.InvalidGeneratedModule => false | EffectFailure.GeneratedExecutionFailed => false | EffectFailure.InvalidGeneratedOutput => false) | EffectOperation.SignBytes _ => (match failure with | EffectFailure.InvalidInput => true | EffectFailure.IdentityCorrupt => true | EffectFailure.CryptoUnavailable => true | EffectFailure.HeadConflict => false | EffectFailure.MissingObject => false | EffectFailure.ObjectCorrupt => false | EffectFailure.StoreLimit => false | EffectFailure.StoreClosed => false | EffectFailure.StorageQuota => false | EffectFailure.StorageUnavailable => false | EffectFailure.InvalidGeneratedModule => false | EffectFailure.GeneratedExecutionFailed => false | EffectFailure.InvalidGeneratedOutput => false) | EffectOperation.VerifyBytes _ => (match failure with | EffectFailure.InvalidInput => true | EffectFailure.IdentityCorrupt => false | EffectFailure.CryptoUnavailable => true | EffectFailure.HeadConflict => false | EffectFailure.MissingObject => false | EffectFailure.ObjectCorrupt => false | EffectFailure.StoreLimit => false | EffectFailure.StoreClosed => false | EffectFailure.StorageQuota => false | EffectFailure.StorageUnavailable => false | EffectFailure.InvalidGeneratedModule => false | EffectFailure.GeneratedExecutionFailed => false | EffectFailure.InvalidGeneratedOutput => false) | EffectOperation.ReadObject _ => (match failure with | EffectFailure.InvalidInput => true | EffectFailure.IdentityCorrupt => false | EffectFailure.CryptoUnavailable => true | EffectFailure.HeadConflict => false | EffectFailure.MissingObject => false | EffectFailure.ObjectCorrupt => true | EffectFailure.StoreLimit => false | EffectFailure.StoreClosed => true | EffectFailure.StorageQuota => true | EffectFailure.StorageUnavailable => true | EffectFailure.InvalidGeneratedModule => false | EffectFailure.GeneratedExecutionFailed => false | EffectFailure.InvalidGeneratedOutput => false) | EffectOperation.ReadHead _ => (match failure with | EffectFailure.InvalidInput => true | EffectFailure.IdentityCorrupt => false | EffectFailure.CryptoUnavailable => true | EffectFailure.HeadConflict => false | EffectFailure.MissingObject => false | EffectFailure.ObjectCorrupt => true | EffectFailure.StoreLimit => false | EffectFailure.StoreClosed => true | EffectFailure.StorageQuota => true | EffectFailure.StorageUnavailable => true | EffectFailure.InvalidGeneratedModule => false | EffectFailure.GeneratedExecutionFailed => false | EffectFailure.InvalidGeneratedOutput => false) | EffectOperation.Commit _ => (match failure with | EffectFailure.InvalidInput => true | EffectFailure.IdentityCorrupt => false | EffectFailure.CryptoUnavailable => true | EffectFailure.HeadConflict => true | EffectFailure.MissingObject => true | EffectFailure.ObjectCorrupt => true | EffectFailure.StoreLimit => true | EffectFailure.StoreClosed => true | EffectFailure.StorageQuota => true | EffectFailure.StorageUnavailable => false | EffectFailure.InvalidGeneratedModule => false | EffectFailure.GeneratedExecutionFailed => false | EffectFailure.InvalidGeneratedOutput => false))

@[expose] public def effectResultValid (result : EffectResult) (request : EffectRequest) (adapter : EffectAdapter) : Bool := (match result with | EffectResult.GuestBytes bytes => (match adapter with | EffectAdapter.Guest guest => (match (request).effect with | EffectOperation.InvokeGuest _ => (Nat.ble ((LexLeanRuntime.length (bytes) : Nat)) ((guest).outputMaximum)) | EffectOperation.RandomBytes _ => false | EffectOperation.DigestBytes _ => false | EffectOperation.SignBytes _ => false | EffectOperation.VerifyBytes _ => false | EffectOperation.ReadObject _ => false | EffectOperation.ReadHead _ => false | EffectOperation.Commit _ => false) | EffectAdapter.Random => false | EffectAdapter.Digest => false | EffectAdapter.Signer _ => false | EffectAdapter.Verifier _ => false | EffectAdapter.Store _ => false) | EffectResult.RandomBytes bytes => (match (request).effect with | EffectOperation.InvokeGuest _ => false | EffectOperation.RandomBytes length => (Nat.beq ((LexLeanRuntime.length (bytes) : Nat)) (length)) | EffectOperation.DigestBytes _ => false | EffectOperation.SignBytes _ => false | EffectOperation.VerifyBytes _ => false | EffectOperation.ReadObject _ => false | EffectOperation.ReadHead _ => false | EffectOperation.Commit _ => false) | EffectResult.Digest digest => (match (request).effect with | EffectOperation.InvokeGuest _ => false | EffectOperation.RandomBytes _ => false | EffectOperation.DigestBytes _ => effectDigestValid (digest) | EffectOperation.SignBytes _ => false | EffectOperation.VerifyBytes _ => false | EffectOperation.ReadObject _ => false | EffectOperation.ReadHead _ => false | EffectOperation.Commit _ => false) | EffectResult.Signature signature => (match (request).effect with | EffectOperation.InvokeGuest _ => false | EffectOperation.RandomBytes _ => false | EffectOperation.DigestBytes _ => false | EffectOperation.SignBytes _ => (Nat.beq ((LexLeanRuntime.length (signature) : Nat)) (64)) | EffectOperation.VerifyBytes _ => false | EffectOperation.ReadObject _ => false | EffectOperation.ReadHead _ => false | EffectOperation.Commit _ => false) | EffectResult.Verification _ => (match (request).effect with | EffectOperation.InvokeGuest _ => false | EffectOperation.RandomBytes _ => false | EffectOperation.DigestBytes _ => false | EffectOperation.SignBytes _ => false | EffectOperation.VerifyBytes _ => true | EffectOperation.ReadObject _ => false | EffectOperation.ReadHead _ => false | EffectOperation.Commit _ => false) | EffectResult.Object object => (match adapter with | EffectAdapter.Guest _ => false | EffectAdapter.Random => false | EffectAdapter.Digest => false | EffectAdapter.Signer _ => false | EffectAdapter.Verifier _ => false | EffectAdapter.Store grant => (match (request).effect with | EffectOperation.InvokeGuest _ => false | EffectOperation.RandomBytes _ => false | EffectOperation.DigestBytes _ => false | EffectOperation.SignBytes _ => false | EffectOperation.VerifyBytes _ => false | EffectOperation.ReadObject _ => (match object with | Option.none => true | Option.some bytes => (Nat.ble ((LexLeanRuntime.length (bytes) : Nat)) ((grant).maxObjectBytes))) | EffectOperation.ReadHead _ => false | EffectOperation.Commit _ => false)) | EffectResult.Head head => (match adapter with | EffectAdapter.Guest _ => false | EffectAdapter.Random => false | EffectAdapter.Digest => false | EffectAdapter.Signer _ => false | EffectAdapter.Verifier _ => false | EffectAdapter.Store grant => (match (request).effect with | EffectOperation.InvokeGuest _ => false | EffectOperation.RandomBytes _ => false | EffectOperation.DigestBytes _ => false | EffectOperation.SignBytes _ => false | EffectOperation.VerifyBytes _ => false | EffectOperation.ReadObject _ => false | EffectOperation.ReadHead _ => (match head with | Option.none => true | Option.some actualHead => (effectDigestValid ((actualHead).id) && ((Nat.ble ((LexLeanRuntime.length ((actualHead).bytes) : Nat)) ((grant).maxObjectBytes)) && true))) | EffectOperation.Commit _ => false)) | EffectResult.Committed digest => (match (request).effect with | EffectOperation.InvokeGuest _ => false | EffectOperation.RandomBytes _ => false | EffectOperation.DigestBytes _ => false | EffectOperation.SignBytes _ => false | EffectOperation.VerifyBytes _ => false | EffectOperation.ReadObject _ => false | EffectOperation.ReadHead _ => false | EffectOperation.Commit commit => (LexLeanRuntime.equal (digest) ((commit).next) : Bool)) | EffectResult.Rejected failure => effectFailureValid (failure) ((request).effect) | EffectResult.Unknown => true)

@[expose] public def beginEffectSession (manifest : EffectManifest) (session : ByteArray) : Except (EffectProtocolError) (EffectSession) := (match effectManifestValid (manifest) with | Bool.false => Except.error (EffectProtocolError.BadManifest) | Bool.true => (match (Nat.beq ((LexLeanRuntime.length (session) : Nat)) (32)) with | Bool.false => Except.error (EffectProtocolError.BadSession) | Bool.true => Except.ok (({ manifest := manifest, session := session, nextOperation := 0, closed := false, uncertain := false, active := Option.none, waiter := Option.none } : EffectSession))))

@[expose] public def admitEffect (state : EffectSession) (request : EffectRequest) : Except (EffectProtocolError) (EffectSession) := (match effectSessionValid (state) with | Bool.false => Except.error (EffectProtocolError.BadSession) | Bool.true => (match (!(state).closed) with | Bool.false => Except.error (EffectProtocolError.Closed) | Bool.true => (match (!(state).uncertain) with | Bool.false => Except.error (EffectProtocolError.OutcomeUnknown) | Bool.true => (match (match (state).waiter with | Option.none => true | Option.some _ => false) with | Bool.false => Except.error (EffectProtocolError.Busy) | Bool.true => (match (Nat.blt ((state).nextOperation) (4294967295)) with | Bool.false => Except.error (EffectProtocolError.OperationExhausted) | Bool.true => (match (LexLeanRuntime.equal ((request).application) (((state).manifest).application) : Bool) with | Bool.false => Except.error (EffectProtocolError.WrongApplication) | Bool.true => (match (LexLeanRuntime.equal ((request).manifest) (((state).manifest).manifest) : Bool) with | Bool.false => Except.error (EffectProtocolError.WrongManifest) | Bool.true => (match (LexLeanRuntime.equal ((request).session) ((state).session) : Bool) with | Bool.false => Except.error (EffectProtocolError.WrongSession) | Bool.true => (match (Nat.beq ((request).operation) ((state).nextOperation)) with | Bool.false => Except.error (EffectProtocolError.WrongOperation) | Bool.true => (match effectFindAdapter (((state).manifest).grants) ((request).resource) with | Option.none => Except.error (EffectProtocolError.UnknownResource) | Option.some adapter => (match effectOperationValid ((request).effect) (adapter) with | Bool.false => Except.error (EffectProtocolError.InvalidEffect) | Bool.true => (match (state).active with | Option.none => Except.ok (({ manifest := (state).manifest, session := (state).session, nextOperation := ((state).nextOperation + 1), closed := (state).closed, uncertain := (state).uncertain, active := Option.some (request), waiter := (state).waiter } : EffectSession)) | Option.some _ => Except.ok (({ manifest := (state).manifest, session := (state).session, nextOperation := ((state).nextOperation + 1), closed := (state).closed, uncertain := (state).uncertain, active := (state).active, waiter := Option.some (request) } : EffectSession))))))))))))))

@[expose] public def completeEffect (state : EffectSession) (completion : EffectCompletion) : Except (EffectProtocolError) (EffectSession) := (match effectSessionValid (state) with | Bool.false => Except.error (EffectProtocolError.BadSession) | Bool.true => (match (!(state).closed) with | Bool.false => Except.error (EffectProtocolError.Closed) | Bool.true => (match (!(state).uncertain) with | Bool.false => Except.error (EffectProtocolError.OutcomeUnknown) | Bool.true => (match (state).active with | Option.none => Except.error (EffectProtocolError.NoActiveOperation) | Option.some active => (match effectRequestEqual (active) ((completion).request) with | Bool.false => Except.error (EffectProtocolError.CompletionMismatch) | Bool.true => (match effectFindAdapter (((state).manifest).grants) ((active).resource) with | Option.none => Except.error (EffectProtocolError.UnknownResource) | Option.some adapter => (match effectResultValid ((completion).result) (active) (adapter) with | Bool.false => Except.error (EffectProtocolError.InvalidResult) | Bool.true => (match (completion).result with | EffectResult.GuestBytes _ => Except.ok (({ manifest := (state).manifest, session := (state).session, nextOperation := (state).nextOperation, closed := (state).closed, uncertain := (state).uncertain, active := (state).waiter, waiter := Option.none } : EffectSession)) | EffectResult.RandomBytes _ => Except.ok (({ manifest := (state).manifest, session := (state).session, nextOperation := (state).nextOperation, closed := (state).closed, uncertain := (state).uncertain, active := (state).waiter, waiter := Option.none } : EffectSession)) | EffectResult.Digest _ => Except.ok (({ manifest := (state).manifest, session := (state).session, nextOperation := (state).nextOperation, closed := (state).closed, uncertain := (state).uncertain, active := (state).waiter, waiter := Option.none } : EffectSession)) | EffectResult.Signature _ => Except.ok (({ manifest := (state).manifest, session := (state).session, nextOperation := (state).nextOperation, closed := (state).closed, uncertain := (state).uncertain, active := (state).waiter, waiter := Option.none } : EffectSession)) | EffectResult.Verification _ => Except.ok (({ manifest := (state).manifest, session := (state).session, nextOperation := (state).nextOperation, closed := (state).closed, uncertain := (state).uncertain, active := (state).waiter, waiter := Option.none } : EffectSession)) | EffectResult.Object _ => Except.ok (({ manifest := (state).manifest, session := (state).session, nextOperation := (state).nextOperation, closed := (state).closed, uncertain := (state).uncertain, active := (state).waiter, waiter := Option.none } : EffectSession)) | EffectResult.Head _ => Except.ok (({ manifest := (state).manifest, session := (state).session, nextOperation := (state).nextOperation, closed := (state).closed, uncertain := (state).uncertain, active := (state).waiter, waiter := Option.none } : EffectSession)) | EffectResult.Committed _ => Except.ok (({ manifest := (state).manifest, session := (state).session, nextOperation := (state).nextOperation, closed := (state).closed, uncertain := (state).uncertain, active := (state).waiter, waiter := Option.none } : EffectSession)) | EffectResult.Rejected _ => Except.ok (({ manifest := (state).manifest, session := (state).session, nextOperation := (state).nextOperation, closed := (state).closed, uncertain := (state).uncertain, active := (state).waiter, waiter := Option.none } : EffectSession)) | EffectResult.Unknown => Except.ok (({ manifest := (state).manifest, session := (state).session, nextOperation := (state).nextOperation, closed := (state).closed, uncertain := true, active := (state).active, waiter := (state).waiter } : EffectSession))))))))))

@[expose] public def closeEffectSession (state : EffectSession) : Except (EffectProtocolError) (EffectSession) := (match effectSessionValid (state) with | Bool.false => Except.error (EffectProtocolError.BadSession) | Bool.true => Except.ok (({ manifest := (state).manifest, session := (state).session, nextOperation := (state).nextOperation, closed := true, uncertain := (state).uncertain, active := (state).active, waiter := (state).waiter } : EffectSession)))

end PrismPM.Foundation.Browser.Application.V1.Effects
