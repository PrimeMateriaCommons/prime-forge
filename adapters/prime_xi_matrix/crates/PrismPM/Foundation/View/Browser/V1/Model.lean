module
public import Init
set_option autoImplicit false
set_option maxRecDepth 100000
set_option maxHeartbeats 1000000000
namespace PrismPM.Foundation.View.Browser.V1.Model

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

public structure Choice where
  id : Nat
  label : Nat

public structure TableRow where
  cells : List (String)

public structure TableChunk where
  rows : List (TableRow)

public inductive Content where
  | Section (_ : Nat)
  | Navigation (_ : Nat)
  | Form (_ : Nat)
  | Heading (_ : Nat) (_ : Nat)
  | Text (_ : String)
  | Input (_ : Nat) (_ : Bool) (_ : Bool) (_ : Nat) (_ : String) (_ : Nat)
  | Multiline (_ : Nat) (_ : Bool) (_ : Bool) (_ : Nat) (_ : String) (_ : Nat)
  | Select (_ : Nat) (_ : Bool) (_ : Bool) (_ : Nat) (_ : List (Choice)) (_ : Nat)
  | Action (_ : Nat) (_ : Nat) (_ : Bool) (_ : Bool) (_ : List (Nat))
  | Table (_ : Nat) (_ : List (Nat)) (_ : List (TableChunk))
  | SecretInput (_ : Nat) (_ : Bool) (_ : Bool) (_ : Nat) (_ : Nat)

public structure Node where
  parent : Nat
  content : Content

public structure Presentation where
  revision : Nat
  phase : Nat
  status : Nat
  live : Nat
  focus : Nat
  nodes : List (Node)

public inductive Value where
  | Text (_ : String)
  | Choice (_ : Nat)

public structure FieldValue where
  node : Nat
  value : Value

public structure Intent where
  revision : Nat
  action : Nat
  fields : List (FieldValue)

@[expose] public def countNats : (items : List (Nat)) -> Nat
  | List.nil => 0
  | List.cons _ tail => (1 + countNats (tail))

@[expose] public def countChoices : (items : List (Choice)) -> Nat
  | List.nil => 0
  | List.cons _ tail => (1 + countChoices (tail))

@[expose] public def countRows : (items : List (TableRow)) -> Nat
  | List.nil => 0
  | List.cons _ tail => (1 + countRows (tail))

@[expose] public def countNodes : (items : List (Node)) -> Nat
  | List.nil => 0
  | List.cons _ tail => (1 + countNodes (tail))

@[expose] public def countFields : (items : List (FieldValue)) -> Nat
  | List.nil => 0
  | List.cons _ tail => (1 + countFields (tail))

@[expose] public def countStrings : (items : List (String)) -> Nat
  | List.nil => 0
  | List.cons _ tail => (1 + countStrings (tail))

@[expose] public def contentKind (value : Content) : Nat := (match value with | Content.Section _ => 0 | Content.Navigation _ => 1 | Content.Form _ => 2 | Content.Heading _ _ => 3 | Content.Text _ => 4 | Content.Input _ _ _ _ _ _ => 5 | Content.Multiline _ _ _ _ _ _ => 6 | Content.Select _ _ _ _ _ _ => 7 | Content.Action _ _ _ _ _ => 8 | Content.Table _ _ _ => 9 | Content.SecretInput _ _ _ _ _ => 10)

@[expose] public def contentEnabled (value : Content) : Bool := (match value with | Content.Section _ => false | Content.Navigation _ => false | Content.Form _ => false | Content.Heading _ _ => false | Content.Text _ => false | Content.Input _ x1 _ _ _ _ => x1 | Content.Multiline _ x1 _ _ _ _ => x1 | Content.Select _ x1 _ _ _ _ => x1 | Content.Action _ _ x2 _ _ => x2 | Content.Table _ _ _ => false | Content.SecretInput _ x1 _ _ _ => x1)

@[expose] public def contentChoices (value : Content) : Nat := (match value with | Content.Section _ => 0 | Content.Navigation _ => 0 | Content.Form _ => 0 | Content.Heading _ _ => 0 | Content.Text _ => 0 | Content.Input _ _ _ _ _ _ => 0 | Content.Multiline _ _ _ _ _ _ => 0 | Content.Select _ _ _ _ x4 _ => countChoices (x4) | Content.Action _ _ _ _ _ => 0 | Content.Table _ _ _ => 0 | Content.SecretInput _ _ _ _ _ => 0)

@[expose] public def rowCells : (rows : List (TableRow)) -> Nat
  | List.nil => 0
  | List.cons head tail => (countStrings ((head).cells) + rowCells (tail))

@[expose] public def chunkCells : (chunks : List (TableChunk)) -> Nat
  | List.nil => 0
  | List.cons head tail => (rowCells ((head).rows) + chunkCells (tail))

@[expose] public def contentCells (value : Content) : Nat := (match value with | Content.Section _ => 0 | Content.Navigation _ => 0 | Content.Form _ => 0 | Content.Heading _ _ => 0 | Content.Text _ => 0 | Content.Input _ _ _ _ _ _ => 0 | Content.Multiline _ _ _ _ _ _ => 0 | Content.Select _ _ _ _ _ _ => 0 | Content.Action _ _ _ _ _ => 0 | Content.Table _ _ x2 => chunkCells (x2) | Content.SecretInput _ _ _ _ _ => 0)

@[expose] public def numbersValid : (items : List (Nat)) -> (previous : Nat) -> (maximum : Nat) -> Bool
  | List.nil, _previous, _maximum => true
  | List.cons head tail, previous, maximum => ((Nat.blt (previous) (head)) && ((Nat.ble (head) (maximum)) && (numbersValid (tail) (head) (maximum) && true)))

@[expose] public def labelsValid : (items : List (Nat)) -> Bool
  | List.nil => true
  | List.cons head tail => ((Nat.ble (head) (255)) && (labelsValid (tail) && true))

@[expose] public def choicesValid : (items : List (Choice)) -> (previous : Nat) -> Bool
  | List.nil, _previous => true
  | List.cons head tail, previous => ((Nat.blt (previous) ((head).id)) && ((Nat.ble ((head).id) (4294967295)) && ((Nat.ble ((head).label) (255)) && (choicesValid (tail) ((head).id) && true))))

@[expose] public def choiceExists : (items : List (Choice)) -> (id : Nat) -> Bool
  | List.nil, _id => false
  | List.cons head tail, id => ((Nat.beq ((head).id) (id)) || (choiceExists (tail) (id) || false))

@[expose] public def rowsValid : (rows : List (TableRow)) -> (width : Nat) -> Bool
  | List.nil, _width => true
  | List.cons head tail, width => ((Nat.beq (countStrings ((head).cells)) (width)) && (rowsValid (tail) (width) && true))

@[expose] public def countChunks : (items : List (TableChunk)) -> Nat
  | List.nil => 0
  | List.cons _ tail => (1 + countChunks (tail))

@[expose] public def chunksValid : (chunks : List (TableChunk)) -> (width : Nat) -> Bool
  | List.nil, _width => true
  | List.cons head tail, width => ((Nat.blt (0) (countRows ((head).rows))) && ((Nat.ble (countRows ((head).rows)) (16)) && ((match tail with | List.nil => true | List.cons _ _ => (Nat.beq (countRows ((head).rows)) (16))) && (rowsValid ((head).rows) (width) && (chunksValid (tail) (width) && true)))))

@[expose] public def contentValid (value : Content) (phase : Nat) : Bool := (match value with | Content.Section x0 => (Nat.ble (x0) (255)) | Content.Navigation x0 => (Nat.ble (x0) (255)) | Content.Form x0 => (Nat.ble (x0) (255)) | Content.Heading x0 x1 => ((Nat.blt (0) (x0)) && ((Nat.ble (x0) (6)) && ((Nat.ble (x1) (255)) && true))) | Content.Text _ => true | Content.Input x0 x1 _ x3 x4 x5 => ((Nat.ble (x5) (4294967295)) && ((Nat.ble (x0) (255)) && (((!x1) || ((Nat.beq (phase) (0)) || false)) && ((Nat.blt (0) (x3)) && ((Nat.ble (x3) (67108864)) && ((Nat.ble ((LexLeanRuntime.length ((LexLeanRuntime.utf8Encode (x4) : ByteArray)) : Nat)) (x3)) && true)))))) | Content.Multiline x0 x1 _ x3 x4 x5 => ((Nat.ble (x5) (4294967295)) && ((Nat.ble (x0) (255)) && (((!x1) || ((Nat.beq (phase) (0)) || false)) && ((Nat.blt (0) (x3)) && ((Nat.ble (x3) (67108864)) && ((Nat.ble ((LexLeanRuntime.length ((LexLeanRuntime.utf8Encode (x4) : ByteArray)) : Nat)) (x3)) && true)))))) | Content.Select x0 x1 _ x3 x4 x5 => ((Nat.ble (x5) (4294967295)) && ((Nat.ble (x0) (255)) && (((!x1) || ((Nat.beq (phase) (0)) || false)) && ((Nat.ble (x3) (4294967295)) && ((Nat.ble (countChoices (x4)) (256)) && (choicesValid (x4) (0) && (((Nat.beq (x3) (0)) || (choiceExists (x4) (x3) || false)) && true))))))) | Content.Action x0 x1 x2 _ x4 => ((Nat.ble (x0) (255)) && (((Nat.blt (0) (x1)) && ((Nat.ble (x1) (4294967295)) && true)) && (((!x2) || ((Nat.beq (phase) (0)) || false)) && ((Nat.ble (countNats (x4)) (16)) && (numbersValid (x4) (0) (256) && true))))) | Content.Table x0 x1 x2 => ((Nat.ble (countChunks (x2)) (256)) && (((Nat.ble (x0) (255)) && ((Nat.blt (0) (countNats (x1))) && ((Nat.ble (countNats (x1)) (16)) && (labelsValid (x1) && ((Nat.ble (chunkCells (x2)) (4096)) && (chunksValid (x2) (countNats (x1)) && true)))))) && true)) | Content.SecretInput x0 x1 _ x3 x4 => ((Nat.ble (x4) (4294967295)) && ((Nat.ble (x0) (255)) && (((!x1) || ((Nat.beq (phase) (0)) || false)) && ((Nat.blt (0) (x3)) && ((Nat.ble (x3) (67108864)) && true))))))

@[expose] public def nodeAt : (nodes : List (Node)) -> (id : Nat) -> Option (Node)
  | List.nil, _id => Option.none
  | List.cons head tail, id => (match (Nat.beq (id) (1)) with | Bool.false => nodeAt (tail) ((LexLeanRuntime.subtract (id) (1) : Nat)) | Bool.true => Option.some (head))

@[expose] public def ancestorsValid : (fuel : Nat) -> (nodes : List (Node)) -> (parent : Nat) -> (forbidForm : Bool) -> Bool
  | Nat.zero, _nodes, parent, _forbidForm => (Nat.beq (parent) (0))
  | Nat.succ rest, nodes, parent, forbidForm => (match (Nat.beq (parent) (0)) with | Bool.false => (match nodeAt (nodes) (parent) with | Option.none => false | Option.some found => ((Nat.ble (contentKind ((found).content)) (2)) && (((!forbidForm) || ((!(Nat.beq (contentKind ((found).content)) (2))) || false)) && (ancestorsValid (rest) (nodes) ((found).parent) (forbidForm) && true)))) | Bool.true => true)

@[expose] public def bindingValid : (fields : List (Nat)) -> (nodes : List (Node)) -> (parent : Nat) -> (enabled : Bool) -> Bool
  | List.nil, _nodes, _parent, _enabled => true
  | List.cons head tail, nodes, parent, enabled => ((match nodeAt (nodes) (head) with | Option.none => false | Option.some found => ((Nat.beq ((found).parent) (parent)) && ((((Nat.ble (5) (contentKind ((found).content))) && ((Nat.ble (contentKind ((found).content)) (7)) && true)) || ((Nat.beq (contentKind ((found).content)) (10)) || false)) && (((!enabled) || (contentEnabled ((found).content) || false)) && true)))) && (bindingValid (tail) (nodes) (parent) (enabled) && true))

@[expose] public def actionId (value : Content) : Nat := (match value with | Content.Section _ => 0 | Content.Navigation _ => 0 | Content.Form _ => 0 | Content.Heading _ _ => 0 | Content.Text _ => 0 | Content.Input _ _ _ _ _ _ => 0 | Content.Multiline _ _ _ _ _ _ => 0 | Content.Select _ _ _ _ _ _ => 0 | Content.Action _ x1 _ _ _ => x1 | Content.Table _ _ _ => 0 | Content.SecretInput _ _ _ _ _ => 0)

@[expose] public def defaultAction (value : Content) : Bool := (match value with | Content.Section _ => false | Content.Navigation _ => false | Content.Form _ => false | Content.Heading _ _ => false | Content.Text _ => false | Content.Input _ _ _ _ _ _ => false | Content.Multiline _ _ _ _ _ _ => false | Content.Select _ _ _ _ _ _ => false | Content.Action _ _ _ x3 _ => x3 | Content.Table _ _ _ => false | Content.SecretInput _ _ _ _ _ => false)

@[expose] public def noActionCollision : (rest : List (Node)) -> (parent : Nat) -> (id : Nat) -> (isDefault : Bool) -> Bool
  | List.nil, _parent, _id, _isDefault => true
  | List.cons head tail, parent, id, isDefault => ((!(Nat.beq (actionId ((head).content)) (id))) && ((!(isDefault && ((Nat.beq ((head).parent) (parent)) && (defaultAction ((head).content) && true)))) && (noActionCollision (tail) (parent) (id) (isDefault) && true)))

@[expose] public def nodeValid (node : Node) (nodes : List (Node)) (rest : List (Node)) (index : Nat) (phase : Nat) : Bool := ((Nat.blt ((node).parent) (index)) && (ancestorsValid (15) (nodes) ((node).parent) ((Nat.beq (contentKind ((node).content)) (2))) && (contentValid ((node).content) (phase) && ((match (node).content with | Content.Section _ => true | Content.Navigation _ => true | Content.Form _ => true | Content.Heading _ _ => true | Content.Text _ => true | Content.Input _ _ _ _ _ _ => (match nodeAt (nodes) ((node).parent) with | Option.none => false | Option.some found => (Nat.beq (contentKind ((found).content)) (2))) | Content.Multiline _ _ _ _ _ _ => (match nodeAt (nodes) ((node).parent) with | Option.none => false | Option.some found => (Nat.beq (contentKind ((found).content)) (2))) | Content.Select _ _ _ _ _ _ => (match nodeAt (nodes) ((node).parent) with | Option.none => false | Option.some found => (Nat.beq (contentKind ((found).content)) (2))) | Content.Action _ x1 x2 x3 x4 => ((match nodeAt (nodes) ((node).parent) with | Option.none => false | Option.some found => (Nat.beq (contentKind ((found).content)) (2))) && (bindingValid (x4) (nodes) ((node).parent) (x2) && (noActionCollision (rest) ((node).parent) (x1) (x3) && true))) | Content.Table _ _ _ => true | Content.SecretInput _ _ _ _ _ => (match nodeAt (nodes) ((node).parent) with | Option.none => false | Option.some found => (Nat.beq (contentKind ((found).content)) (2)))) && true))))

@[expose] public def nodesValid : (rest : List (Node)) -> (nodes : List (Node)) -> (index : Nat) -> (phase : Nat) -> (actions : Nat) -> (choices : Nat) -> (cells : Nat) -> Bool
  | List.nil, _nodes, _index, _phase, actions, choices, cells => ((Nat.ble (actions) (64)) && ((Nat.ble (choices) (256)) && ((Nat.ble (cells) (4096)) && true)))
  | List.cons head tail, nodes, index, phase, actions, choices, cells => (nodeValid (head) (nodes) (tail) (index) (phase) && (nodesValid (tail) (nodes) ((index + 1)) (phase) ((actions + (match (Nat.beq (contentKind ((head).content)) (8)) with | Bool.false => 0 | Bool.true => 1))) ((choices + contentChoices ((head).content))) ((cells + contentCells ((head).content))) && true))

@[expose] public def presentationValid (value : Presentation) : Bool := ((Nat.ble ((value).revision) (4294967295)) && ((Nat.ble ((value).phase) (3)) && ((Nat.ble ((value).status) (256)) && ((Nat.ble ((value).live) (2)) && ((Nat.ble ((value).focus) (countNodes ((value).nodes))) && (((!(Nat.beq ((value).phase) (3))) || ((Nat.beq ((value).focus) (0)) || false)) && ((Nat.ble (countNodes ((value).nodes)) (256)) && (nodesValid ((value).nodes) ((value).nodes) (1) ((value).phase) (0) (0) (0) && true))))))))

@[expose] public def intentFieldsValid : (fields : List (FieldValue)) -> (previous : Nat) -> Bool
  | List.nil, _previous => true
  | List.cons head tail, previous => ((Nat.blt (previous) ((head).node)) && ((Nat.ble ((head).node) (256)) && ((match (head).value with | Value.Text _ => true | Value.Choice id => (Nat.ble (id) (4294967295))) && (intentFieldsValid (tail) ((head).node) && true))))

@[expose] public def intentValid (value : Intent) : Bool := ((Nat.ble ((value).revision) (4294967295)) && (((Nat.blt (0) ((value).action)) && ((Nat.ble ((value).action) (4294967295)) && true)) && ((Nat.ble (countFields ((value).fields)) (16)) && (intentFieldsValid ((value).fields) (0) && true))))

@[expose] public def fieldValueFits (content : Content) (value : Value) : Bool := (match content with | Content.Section _ => false | Content.Navigation _ => false | Content.Form _ => false | Content.Heading _ _ => false | Content.Text _ => false | Content.Input _ x1 x2 x3 _ _ => (match value with | Value.Text text => (x1 && ((Nat.ble ((LexLeanRuntime.length ((LexLeanRuntime.utf8Encode (text) : ByteArray)) : Nat)) (x3)) && (((!x2) || ((Nat.blt (0) ((LexLeanRuntime.length ((LexLeanRuntime.utf8Encode (text) : ByteArray)) : Nat))) || false)) && true))) | Value.Choice _ => false) | Content.Multiline _ x1 x2 x3 _ _ => (match value with | Value.Text text => (x1 && ((Nat.ble ((LexLeanRuntime.length ((LexLeanRuntime.utf8Encode (text) : ByteArray)) : Nat)) (x3)) && (((!x2) || ((Nat.blt (0) ((LexLeanRuntime.length ((LexLeanRuntime.utf8Encode (text) : ByteArray)) : Nat))) || false)) && true))) | Value.Choice _ => false) | Content.Select _ x1 x2 _ x4 _ => (match value with | Value.Text _ => false | Value.Choice id => (x1 && (((Nat.beq (id) (0)) || (choiceExists (x4) (id) || false)) && (((!x2) || ((!(Nat.beq (id) (0))) || false)) && true)))) | Content.Action _ _ _ _ _ => false | Content.Table _ _ _ => false | Content.SecretInput _ x1 x2 x3 _ => (match value with | Value.Text text => (x1 && ((Nat.ble ((LexLeanRuntime.length ((LexLeanRuntime.utf8Encode (text) : ByteArray)) : Nat)) (x3)) && (((!x2) || ((Nat.blt (0) ((LexLeanRuntime.length ((LexLeanRuntime.utf8Encode (text) : ByteArray)) : Nat))) || false)) && true))) | Value.Choice _ => false))

@[expose] public def boundFieldsFit : (bindings : List (Nat)) -> (fields : List (FieldValue)) -> (nodes : List (Node)) -> Bool
  | List.nil, fields, _nodes => (Nat.beq (countFields (fields)) (0))
  | List.cons field remaining, fields, nodes => (match fields with | List.nil => false | List.cons head tail => ((Nat.beq (field) ((head).node)) && ((match nodeAt (nodes) (field) with | Option.none => false | Option.some found => fieldValueFits ((found).content) ((head).value)) && (boundFieldsFit (remaining) (tail) (nodes) && true))))

@[expose] public def intentActionFits : (rest : List (Node)) -> (nodes : List (Node)) -> (intent : Intent) -> Bool
  | List.nil, _nodes, _intent => false
  | List.cons head tail, nodes, intent => ((match (head).content with | Content.Section _ => false | Content.Navigation _ => false | Content.Form _ => false | Content.Heading _ _ => false | Content.Text _ => false | Content.Input _ _ _ _ _ _ => false | Content.Multiline _ _ _ _ _ _ => false | Content.Select _ _ _ _ _ _ => false | Content.Action _ x1 x2 _ x4 => ((Nat.beq (x1) ((intent).action)) && (x2 && (boundFieldsFit (x4) ((intent).fields) (nodes) && true))) | Content.Table _ _ _ => false | Content.SecretInput _ _ _ _ _ => false) || (intentActionFits (tail) (nodes) (intent) || false))

@[expose] public def intentFits (view : Presentation) (intent : Intent) : Bool := (presentationValid (view) && (intentValid (intent) && ((Nat.beq ((view).phase) (0)) && ((Nat.beq ((view).revision) ((intent).revision)) && (intentActionFits ((view).nodes) ((view).nodes) (intent) && true)))))

@[expose] public def bindingsContainSecret : (fields : List (Nat)) -> (nodes : List (Node)) -> Bool
  | List.nil, _nodes => false
  | List.cons head tail, nodes => ((match nodeAt (nodes) (head) with | Option.none => false | Option.some found => (Nat.beq (contentKind ((found).content)) (10))) || (bindingsContainSecret (tail) (nodes) || false))

@[expose] public def nodesContainSecretAction : (rest : List (Node)) -> (nodes : List (Node)) -> Bool
  | List.nil, _nodes => false
  | List.cons head tail, nodes => ((match (head).content with | Content.Section _ => false | Content.Navigation _ => false | Content.Form _ => false | Content.Heading _ _ => false | Content.Text _ => false | Content.Input _ _ _ _ _ _ => false | Content.Multiline _ _ _ _ _ _ => false | Content.Select _ _ _ _ _ _ => false | Content.Action _ _ _ _ x4 => bindingsContainSecret (x4) (nodes) | Content.Table _ _ _ => false | Content.SecretInput _ _ _ _ _ => false) || (nodesContainSecretAction (tail) (nodes) || false))

@[expose] public def actionContainsSecret : (rest : List (Node)) -> (nodes : List (Node)) -> (action : Nat) -> Bool
  | List.nil, _nodes, _action => false
  | List.cons head tail, nodes, action => ((match (head).content with | Content.Section _ => false | Content.Navigation _ => false | Content.Form _ => false | Content.Heading _ _ => false | Content.Text _ => false | Content.Input _ _ _ _ _ _ => false | Content.Multiline _ _ _ _ _ _ => false | Content.Select _ _ _ _ _ _ => false | Content.Action _ x1 _ _ x4 => ((Nat.beq (x1) (action)) && (bindingsContainSecret (x4) (nodes) && true)) | Content.Table _ _ _ => false | Content.SecretInput _ _ _ _ _ => false) || (actionContainsSecret (tail) (nodes) (action) || false))

@[expose] public def presentationRequiresSecret (view : Presentation) : Bool := (presentationValid (view) && (nodesContainSecretAction ((view).nodes) ((view).nodes) && true))

@[expose] public def intentRequiresSecret (view : Presentation) (intent : Intent) : Bool := (intentFits (view) (intent) && (actionContainsSecret ((view).nodes) ((view).nodes) ((intent).action) && true))

@[expose] public def progressFits (current : Presentation) (next : Presentation) : Bool := (presentationValid (current) && (presentationValid (next) && (((Nat.beq ((current).phase) (0)) || (Nat.beq ((current).phase) (1))) && ((Nat.beq ((next).phase) (1)) && (Nat.blt ((current).revision) ((next).revision))))))

end PrismPM.Foundation.View.Browser.V1.Model
