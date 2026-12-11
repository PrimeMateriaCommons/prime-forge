module
public import Init
set_option autoImplicit false
set_option maxRecDepth 100000
set_option maxHeartbeats 1000000000
namespace PrismPM.Foundation.Network.V1.BrowserBootstrap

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

public inductive BootstrapMode where
  | Direct
  | Relayed

public inductive BootstrapPhase where
  | Idle
  | Connecting
  | Connected
  | Backoff
  | Closed

public inductive BootstrapError where
  | InvalidPolicy
  | InvalidState
  | InvalidRequest
  | WrongBinding
  | StaleRevision
  | ClockRollback
  | InvalidPhase
  | OperatorUnavailable
  | AttemptsExhausted
  | RetryTooEarly
  | ReusedSession
  | ReusedChallenge
  | InvalidConsent
  | ConsentExpired
  | EvidenceMismatch
  | EvidenceExpired
  | InvalidReservation
  | ReservationExpired
  | InvalidChannel
  | MessageLimit
  | CounterExhausted
  | WrongOperator
  | Closed

public structure BootstrapPolicy where
  profileRef : String
  policyRef : String
  signalingOperator : String
  relayOperator : String
  disclosureRef : String
  mode : BootstrapMode
  publicOperators : Bool
  secureSignaling : Bool
  secureRelay : Bool
  transportOnly : Bool
  durableStorage : Bool
  applicationExecution : Bool
  maxAttempts : Nat
  retrySeconds : Nat
  maxLeaseSeconds : Nat
  maxBytes : Nat

public structure BootstrapBinding where
  profileRef : String
  policyRef : String
  localPeer : String
  remotePeer : String
  epoch : Nat
  attempt : Nat
  sessionRef : String
  challengeRef : String

public structure BootstrapAttempt where
  sessionRef : String
  challengeRef : String

public structure BootstrapConsent where
  policyRef : String
  disclosureRef : String
  localPeer : String
  consentRef : String
  expiresAt : Nat
  operatorMetadata : Bool
  peerAddress : Bool

public structure BootstrapAuthorization where
  binding : BootstrapBinding
  transcriptRef : String
  localFingerprint : String
  remoteFingerprint : String
  proofRef : String
  issuedAt : Nat
  expiresAt : Nat

public structure BootstrapChannel where
  binding : BootstrapBinding
  transcriptRef : String
  localFingerprint : String
  remoteFingerprint : String
  mode : BootstrapMode
  ordered : Bool
  reliable : Bool
  encrypted : Bool

public structure BootstrapReservation where
  binding : BootstrapBinding
  operatorRef : String
  transcriptRef : String
  reservationRef : String
  expiresAt : Nat
  byteQuota : Nat
  publicTransportOnly : Bool

public structure BootstrapObservation where
  binding : BootstrapBinding
  revision : Nat
  now : Nat

public structure BootstrapState where
  policy : BootstrapPolicy
  binding : BootstrapBinding
  revision : Nat
  lastNow : Nat
  nextAttemptAt : Nat
  leaseExpires : Nat
  authorizationExpires : Nat
  consentExpires : Nat
  byteQuota : Nat
  bytesSent : Nat
  phase : BootstrapPhase
  signalAvailable : Bool
  relayAvailable : Bool
  consentRef : String
  transcriptRef : String
  localFingerprint : String
  remoteFingerprint : String
  pendingOperationsRef : String
  history : List (BootstrapAttempt)

public inductive BootstrapEvent where
  | Begin (_ : BootstrapBinding) (_ : BootstrapConsent)
  | Admit (_ : BootstrapAuthorization) (_ : BootstrapChannel) (_ : Option (BootstrapReservation))
  | Send (_ : Nat)
  | SignalingLost (_ : String)
  | RelayLost (_ : String)
  | PeerLost
  | OperatorsRestored (_ : String) (_ : String)
  | Close

@[expose] public def bootstrapReferenceValid (value : String) : Bool := ((Nat.blt (0) ((LexLeanRuntime.length ((LexLeanRuntime.utf8Encode (value) : ByteArray)) : Nat))) && ((Nat.ble ((LexLeanRuntime.length ((LexLeanRuntime.utf8Encode (value) : ByteArray)) : Nat)) (128)) && true))

@[expose] public def bootstrapSameMode (left : BootstrapMode) (right : BootstrapMode) : Bool := (match left with | BootstrapMode.Direct => (match right with | BootstrapMode.Direct => true | BootstrapMode.Relayed => false) | BootstrapMode.Relayed => (match right with | BootstrapMode.Direct => false | BootstrapMode.Relayed => true))

@[expose] public def bootstrapSamePhase (left : BootstrapPhase) (right : BootstrapPhase) : Bool := (match left with | BootstrapPhase.Idle => (match right with | BootstrapPhase.Idle => true | BootstrapPhase.Connecting => false | BootstrapPhase.Connected => false | BootstrapPhase.Backoff => false | BootstrapPhase.Closed => false) | BootstrapPhase.Connecting => (match right with | BootstrapPhase.Idle => false | BootstrapPhase.Connecting => true | BootstrapPhase.Connected => false | BootstrapPhase.Backoff => false | BootstrapPhase.Closed => false) | BootstrapPhase.Connected => (match right with | BootstrapPhase.Idle => false | BootstrapPhase.Connecting => false | BootstrapPhase.Connected => true | BootstrapPhase.Backoff => false | BootstrapPhase.Closed => false) | BootstrapPhase.Backoff => (match right with | BootstrapPhase.Idle => false | BootstrapPhase.Connecting => false | BootstrapPhase.Connected => false | BootstrapPhase.Backoff => true | BootstrapPhase.Closed => false) | BootstrapPhase.Closed => (match right with | BootstrapPhase.Idle => false | BootstrapPhase.Connecting => false | BootstrapPhase.Connected => false | BootstrapPhase.Backoff => false | BootstrapPhase.Closed => true))

@[expose] public def bootstrapSameBinding (left : BootstrapBinding) (right : BootstrapBinding) : Bool := ((LexLeanRuntime.equal ((left).profileRef) ((right).profileRef) : Bool) && ((LexLeanRuntime.equal ((left).policyRef) ((right).policyRef) : Bool) && ((LexLeanRuntime.equal ((left).localPeer) ((right).localPeer) : Bool) && ((LexLeanRuntime.equal ((left).remotePeer) ((right).remotePeer) : Bool) && ((Nat.beq ((left).epoch) ((right).epoch)) && ((Nat.beq ((left).attempt) ((right).attempt)) && ((LexLeanRuntime.equal ((left).sessionRef) ((right).sessionRef) : Bool) && ((LexLeanRuntime.equal ((left).challengeRef) ((right).challengeRef) : Bool) && true))))))))

@[expose] public def bootstrapSamePolicy (left : BootstrapPolicy) (right : BootstrapPolicy) : Bool := ((LexLeanRuntime.equal ((left).profileRef) ((right).profileRef) : Bool) && ((LexLeanRuntime.equal ((left).policyRef) ((right).policyRef) : Bool) && ((LexLeanRuntime.equal ((left).signalingOperator) ((right).signalingOperator) : Bool) && ((LexLeanRuntime.equal ((left).relayOperator) ((right).relayOperator) : Bool) && ((LexLeanRuntime.equal ((left).disclosureRef) ((right).disclosureRef) : Bool) && (bootstrapSameMode ((left).mode) ((right).mode) && ((LexLeanRuntime.equal ((left).publicOperators) ((right).publicOperators) : Bool) && ((LexLeanRuntime.equal ((left).secureSignaling) ((right).secureSignaling) : Bool) && ((LexLeanRuntime.equal ((left).secureRelay) ((right).secureRelay) : Bool) && ((LexLeanRuntime.equal ((left).transportOnly) ((right).transportOnly) : Bool) && ((LexLeanRuntime.equal ((left).durableStorage) ((right).durableStorage) : Bool) && ((LexLeanRuntime.equal ((left).applicationExecution) ((right).applicationExecution) : Bool) && ((Nat.beq ((left).maxAttempts) ((right).maxAttempts)) && ((Nat.beq ((left).retrySeconds) ((right).retrySeconds)) && ((Nat.beq ((left).maxLeaseSeconds) ((right).maxLeaseSeconds)) && ((Nat.beq ((left).maxBytes) ((right).maxBytes)) && true))))))))))))))))

@[expose] public def bootstrapPolicyValid (policy : BootstrapPolicy) : Bool := (bootstrapReferenceValid ((policy).profileRef) && (bootstrapReferenceValid ((policy).policyRef) && (bootstrapReferenceValid ((policy).signalingOperator) && (bootstrapReferenceValid ((policy).disclosureRef) && ((policy).publicOperators && ((policy).secureSignaling && ((policy).transportOnly && ((!(policy).durableStorage) && ((!(policy).applicationExecution) && ((match (match (policy).mode with | BootstrapMode.Direct => false | BootstrapMode.Relayed => true) with | Bool.false => (LexLeanRuntime.equal ((policy).relayOperator) ("") : Bool) | Bool.true => (bootstrapReferenceValid ((policy).relayOperator) && ((policy).secureRelay && true))) && (((Nat.blt (0) ((policy).maxAttempts)) && ((Nat.ble ((policy).maxAttempts) (16)) && true)) && (((Nat.blt (0) ((policy).retrySeconds)) && ((Nat.ble ((policy).retrySeconds) (3600)) && true)) && (((Nat.blt (0) ((policy).maxLeaseSeconds)) && ((Nat.ble ((policy).maxLeaseSeconds) (3600)) && true)) && (((Nat.blt (0) ((policy).maxBytes)) && ((Nat.ble ((policy).maxBytes) (1048576)) && true)) && true))))))))))))))

@[expose] public def bootstrapBindingValid (binding : BootstrapBinding) : Bool := (bootstrapReferenceValid ((binding).profileRef) && (bootstrapReferenceValid ((binding).policyRef) && (bootstrapReferenceValid ((binding).localPeer) && (bootstrapReferenceValid ((binding).remotePeer) && (bootstrapReferenceValid ((binding).sessionRef) && (bootstrapReferenceValid ((binding).challengeRef) && ((!(LexLeanRuntime.equal ((binding).localPeer) ((binding).remotePeer) : Bool)) && ((Nat.ble ((binding).epoch) (4294967295)) && ((Nat.ble ((binding).attempt) (16)) && true)))))))))

@[expose] public def bootstrapSameContext (left : BootstrapBinding) (right : BootstrapBinding) : Bool := ((LexLeanRuntime.equal ((left).profileRef) ((right).profileRef) : Bool) && ((LexLeanRuntime.equal ((left).policyRef) ((right).policyRef) : Bool) && ((LexLeanRuntime.equal ((left).localPeer) ((right).localPeer) : Bool) && ((LexLeanRuntime.equal ((left).remotePeer) ((right).remotePeer) : Bool) && ((Nat.beq ((left).epoch) ((right).epoch)) && true)))))

@[expose] public def bootstrapHistoryCount : (history : List (BootstrapAttempt)) -> Nat
  | List.nil => 0
  | List.cons _ tail => (1 + bootstrapHistoryCount (tail))

@[expose] public def bootstrapUsedSession : (history : List (BootstrapAttempt)) -> (reference : String) -> Bool
  | List.nil, _reference => false
  | List.cons head tail, reference => ((LexLeanRuntime.equal ((head).sessionRef) (reference) : Bool) || (bootstrapUsedSession (tail) (reference) || false))

@[expose] public def bootstrapUsedChallenge : (history : List (BootstrapAttempt)) -> (reference : String) -> Bool
  | List.nil, _reference => false
  | List.cons head tail, reference => ((LexLeanRuntime.equal ((head).challengeRef) (reference) : Bool) || (bootstrapUsedChallenge (tail) (reference) || false))

@[expose] public def bootstrapHistoryValid : (history : List (BootstrapAttempt)) -> Bool
  | List.nil => true
  | List.cons head tail => (bootstrapReferenceValid ((head).sessionRef) && (bootstrapReferenceValid ((head).challengeRef) && ((!bootstrapUsedSession (tail) ((head).sessionRef)) && ((!bootstrapUsedChallenge (tail) ((head).challengeRef)) && (bootstrapHistoryValid (tail) && true)))))

@[expose] public def bootstrapHistoryCurrent (history : List (BootstrapAttempt)) (binding : BootstrapBinding) : Bool := (match history with | List.nil => false | List.cons head _ => ((LexLeanRuntime.equal ((head).sessionRef) ((binding).sessionRef) : Bool) && ((LexLeanRuntime.equal ((head).challengeRef) ((binding).challengeRef) : Bool) && true)))

@[expose] public def bootstrapStateValid (state : BootstrapState) : Bool := (bootstrapPolicyValid ((state).policy) && (bootstrapBindingValid ((state).binding) && ((LexLeanRuntime.equal (((state).policy).profileRef) (((state).binding).profileRef) : Bool) && ((LexLeanRuntime.equal (((state).policy).policyRef) (((state).binding).policyRef) : Bool) && ((Nat.ble (((state).binding).attempt) (((state).policy).maxAttempts)) && (bootstrapHistoryValid ((state).history) && ((Nat.beq (bootstrapHistoryCount ((state).history)) ((((state).binding).attempt + 1))) && (bootstrapHistoryCurrent ((state).history) ((state).binding) && (bootstrapReferenceValid ((state).pendingOperationsRef) && ((Nat.ble ((state).revision) (4294967295)) && ((Nat.ble ((state).lastNow) (4294967295)) && ((Nat.ble ((state).nextAttemptAt) (4294967295)) && ((Nat.ble ((state).leaseExpires) (4294967295)) && ((Nat.ble ((state).authorizationExpires) (4294967295)) && ((Nat.ble ((state).consentExpires) (4294967295)) && ((Nat.ble ((state).bytesSent) ((state).byteQuota)) && ((Nat.ble ((state).byteQuota) (((state).policy).maxBytes)) && ((match (match (state).phase with | BootstrapPhase.Idle => true | BootstrapPhase.Connecting => false | BootstrapPhase.Connected => false | BootstrapPhase.Backoff => false | BootstrapPhase.Closed => false) with | Bool.false => true | Bool.true => (Nat.beq (((state).binding).attempt) (0))) && ((match ((match (state).phase with | BootstrapPhase.Idle => false | BootstrapPhase.Connecting => true | BootstrapPhase.Connected => false | BootstrapPhase.Backoff => false | BootstrapPhase.Closed => false) || ((match (state).phase with | BootstrapPhase.Idle => false | BootstrapPhase.Connecting => false | BootstrapPhase.Connected => true | BootstrapPhase.Backoff => false | BootstrapPhase.Closed => false) || false)) with | Bool.false => true | Bool.true => ((Nat.blt (0) (((state).binding).attempt)) && (bootstrapReferenceValid ((state).consentRef) && true))) && ((match (match (state).phase with | BootstrapPhase.Idle => false | BootstrapPhase.Connecting => false | BootstrapPhase.Connected => true | BootstrapPhase.Backoff => false | BootstrapPhase.Closed => false) with | Bool.false => true | Bool.true => (bootstrapReferenceValid ((state).transcriptRef) && (bootstrapReferenceValid ((state).localFingerprint) && (bootstrapReferenceValid ((state).remoteFingerprint) && ((!(LexLeanRuntime.equal ((state).localFingerprint) ((state).remoteFingerprint) : Bool)) && ((Nat.blt (0) ((state).byteQuota)) && true)))))) && true))))))))))))))))))))

@[expose] public def createBrowserBootstrap (policy : BootstrapPolicy) (binding : BootstrapBinding) (pendingOperationsRef : String) (now : Nat) : Except (BootstrapError) (BootstrapState) := (match bootstrapPolicyValid (policy) with | Bool.false => Except.error (BootstrapError.InvalidPolicy) | Bool.true => (match (bootstrapBindingValid (binding) && ((Nat.beq ((binding).attempt) (0)) && ((LexLeanRuntime.equal ((binding).profileRef) ((policy).profileRef) : Bool) && ((LexLeanRuntime.equal ((binding).policyRef) ((policy).policyRef) : Bool) && (bootstrapReferenceValid (pendingOperationsRef) && ((Nat.ble (now) (4294967295)) && true)))))) with | Bool.false => Except.error (BootstrapError.InvalidRequest) | Bool.true => Except.ok (({ policy := policy, binding := binding, revision := 0, lastNow := now, nextAttemptAt := now, leaseExpires := 0, authorizationExpires := 0, consentExpires := 0, byteQuota := 0, bytesSent := 0, phase := BootstrapPhase.Idle, signalAvailable := true, relayAvailable := true, consentRef := "", transcriptRef := "", localFingerprint := "", remoteFingerprint := "", pendingOperationsRef := pendingOperationsRef, history := (({ sessionRef := (binding).sessionRef, challengeRef := (binding).challengeRef } : BootstrapAttempt) :: ([] : List (BootstrapAttempt))) } : BootstrapState))))

@[expose] public def bootstrapOperatorsReady (state : BootstrapState) : Bool := ((state).signalAvailable && ((match (match ((state).policy).mode with | BootstrapMode.Direct => false | BootstrapMode.Relayed => true) with | Bool.false => true | Bool.true => (state).relayAvailable) && true))

@[expose] public def bootstrapConsentMatches (state : BootstrapState) (consent : BootstrapConsent) : Bool := ((LexLeanRuntime.equal ((consent).policyRef) (((state).policy).policyRef) : Bool) && ((LexLeanRuntime.equal ((consent).disclosureRef) (((state).policy).disclosureRef) : Bool) && ((LexLeanRuntime.equal ((consent).localPeer) (((state).binding).localPeer) : Bool) && (bootstrapReferenceValid ((consent).consentRef) && ((consent).operatorMetadata && ((match (match ((state).policy).mode with | BootstrapMode.Direct => true | BootstrapMode.Relayed => false) with | Bool.false => true | Bool.true => (consent).peerAddress) && ((Nat.ble ((consent).expiresAt) (4294967295)) && true)))))))

@[expose] public def bootstrapBegin (state : BootstrapState) (binding : BootstrapBinding) (consent : BootstrapConsent) (now : Nat) : Except (BootstrapError) (BootstrapState) := (match ((match (state).phase with | BootstrapPhase.Idle => true | BootstrapPhase.Connecting => false | BootstrapPhase.Connected => false | BootstrapPhase.Backoff => false | BootstrapPhase.Closed => false) || ((match (state).phase with | BootstrapPhase.Idle => false | BootstrapPhase.Connecting => false | BootstrapPhase.Connected => false | BootstrapPhase.Backoff => true | BootstrapPhase.Closed => false) || false)) with | Bool.false => Except.error (BootstrapError.InvalidPhase) | Bool.true => (match bootstrapOperatorsReady (state) with | Bool.false => Except.error (BootstrapError.OperatorUnavailable) | Bool.true => (match (Nat.blt (((state).binding).attempt) (((state).policy).maxAttempts)) with | Bool.false => Except.error (BootstrapError.AttemptsExhausted) | Bool.true => (match (Nat.ble ((state).nextAttemptAt) (now)) with | Bool.false => Except.error (BootstrapError.RetryTooEarly) | Bool.true => (match (bootstrapBindingValid (binding) && (bootstrapSameContext ((state).binding) (binding) && ((Nat.beq ((binding).attempt) ((((state).binding).attempt + 1))) && true))) with | Bool.false => Except.error (BootstrapError.WrongBinding) | Bool.true => (match (!bootstrapUsedSession ((state).history) ((binding).sessionRef)) with | Bool.false => Except.error (BootstrapError.ReusedSession) | Bool.true => (match (!bootstrapUsedChallenge ((state).history) ((binding).challengeRef)) with | Bool.false => Except.error (BootstrapError.ReusedChallenge) | Bool.true => (match bootstrapConsentMatches (state) (consent) with | Bool.false => Except.error (BootstrapError.InvalidConsent) | Bool.true => (match (Nat.blt (now) ((consent).expiresAt)) with | Bool.false => Except.error (BootstrapError.ConsentExpired) | Bool.true => (match (Nat.ble ((LexLeanRuntime.subtract ((consent).expiresAt) (now) : Nat)) (((state).policy).maxLeaseSeconds)) with | Bool.false => Except.error (BootstrapError.InvalidConsent) | Bool.true => Except.ok (({ policy := (state).policy, binding := binding, revision := (state).revision, lastNow := (state).lastNow, nextAttemptAt := (state).nextAttemptAt, leaseExpires := 0, authorizationExpires := 0, consentExpires := (consent).expiresAt, byteQuota := 0, bytesSent := 0, phase := BootstrapPhase.Connecting, signalAvailable := (state).signalAvailable, relayAvailable := (state).relayAvailable, consentRef := (consent).consentRef, transcriptRef := "", localFingerprint := "", remoteFingerprint := "", pendingOperationsRef := (state).pendingOperationsRef, history := (({ sessionRef := (binding).sessionRef, challengeRef := (binding).challengeRef } : BootstrapAttempt) :: (state).history) } : BootstrapState))))))))))))

@[expose] public def bootstrapAuthorizationMatches (state : BootstrapState) (authorization : BootstrapAuthorization) : Bool := (bootstrapSameBinding ((state).binding) ((authorization).binding) && (bootstrapReferenceValid ((authorization).transcriptRef) && (bootstrapReferenceValid ((authorization).localFingerprint) && (bootstrapReferenceValid ((authorization).remoteFingerprint) && (bootstrapReferenceValid ((authorization).proofRef) && ((!(LexLeanRuntime.equal ((authorization).localFingerprint) ((authorization).remoteFingerprint) : Bool)) && ((Nat.ble ((authorization).issuedAt) (4294967295)) && ((Nat.ble ((authorization).expiresAt) (4294967295)) && true))))))))

@[expose] public def bootstrapChannelMatches (state : BootstrapState) (authorization : BootstrapAuthorization) (channel : BootstrapChannel) : Bool := (bootstrapSameBinding ((state).binding) ((channel).binding) && ((LexLeanRuntime.equal ((authorization).transcriptRef) ((channel).transcriptRef) : Bool) && ((LexLeanRuntime.equal ((authorization).localFingerprint) ((channel).localFingerprint) : Bool) && ((LexLeanRuntime.equal ((authorization).remoteFingerprint) ((channel).remoteFingerprint) : Bool) && (bootstrapSameMode (((state).policy).mode) ((channel).mode) && ((channel).ordered && ((channel).reliable && ((channel).encrypted && true))))))))

@[expose] public def bootstrapConnected (state : BootstrapState) (authorization : BootstrapAuthorization) (expiresAt : Nat) (quota : Nat) : BootstrapState := ({ policy := (state).policy, binding := (state).binding, revision := (state).revision, lastNow := (state).lastNow, nextAttemptAt := (state).nextAttemptAt, leaseExpires := expiresAt, authorizationExpires := (authorization).expiresAt, consentExpires := (state).consentExpires, byteQuota := quota, bytesSent := 0, phase := BootstrapPhase.Connected, signalAvailable := (state).signalAvailable, relayAvailable := (state).relayAvailable, consentRef := (state).consentRef, transcriptRef := (authorization).transcriptRef, localFingerprint := (authorization).localFingerprint, remoteFingerprint := (authorization).remoteFingerprint, pendingOperationsRef := (state).pendingOperationsRef, history := (state).history } : BootstrapState)

@[expose] public def bootstrapReservationMatches (state : BootstrapState) (authorization : BootstrapAuthorization) (reservation : BootstrapReservation) : Bool := (bootstrapSameBinding ((state).binding) ((reservation).binding) && ((LexLeanRuntime.equal ((reservation).operatorRef) (((state).policy).relayOperator) : Bool) && ((LexLeanRuntime.equal ((reservation).transcriptRef) ((authorization).transcriptRef) : Bool) && (bootstrapReferenceValid ((reservation).reservationRef) && ((Nat.ble ((reservation).expiresAt) (4294967295)) && (((Nat.blt (0) ((reservation).byteQuota)) && ((Nat.ble ((reservation).byteQuota) (((state).policy).maxBytes)) && true)) && ((reservation).publicTransportOnly && true)))))))

@[expose] public def bootstrapAdmit (state : BootstrapState) (authorization : BootstrapAuthorization) (channel : BootstrapChannel) (reservation : Option (BootstrapReservation)) (now : Nat) : Except (BootstrapError) (BootstrapState) := (match (match (state).phase with | BootstrapPhase.Idle => false | BootstrapPhase.Connecting => true | BootstrapPhase.Connected => false | BootstrapPhase.Backoff => false | BootstrapPhase.Closed => false) with | Bool.false => Except.error (BootstrapError.InvalidPhase) | Bool.true => (match bootstrapOperatorsReady (state) with | Bool.false => Except.error (BootstrapError.OperatorUnavailable) | Bool.true => (match (Nat.blt (now) ((state).consentExpires)) with | Bool.false => Except.error (BootstrapError.ConsentExpired) | Bool.true => (match bootstrapAuthorizationMatches (state) (authorization) with | Bool.false => Except.error (BootstrapError.EvidenceMismatch) | Bool.true => (match ((Nat.ble ((authorization).issuedAt) (now)) && ((Nat.blt (now) ((authorization).expiresAt)) && true)) with | Bool.false => Except.error (BootstrapError.EvidenceExpired) | Bool.true => (match (Nat.ble ((LexLeanRuntime.subtract ((authorization).expiresAt) (now) : Nat)) (((state).policy).maxLeaseSeconds)) with | Bool.false => Except.error (BootstrapError.EvidenceExpired) | Bool.true => (match bootstrapChannelMatches (state) (authorization) (channel) with | Bool.false => Except.error (BootstrapError.InvalidChannel) | Bool.true => (match (match ((state).policy).mode with | BootstrapMode.Direct => true | BootstrapMode.Relayed => false) with | Bool.false => (match reservation with | Option.none => Except.error (BootstrapError.InvalidReservation) | Option.some lease => (match bootstrapReservationMatches (state) (authorization) (lease) with | Bool.false => Except.error (BootstrapError.InvalidReservation) | Bool.true => (match (Nat.blt (now) ((lease).expiresAt)) with | Bool.false => Except.error (BootstrapError.ReservationExpired) | Bool.true => (match (Nat.ble ((LexLeanRuntime.subtract ((lease).expiresAt) (now) : Nat)) (((state).policy).maxLeaseSeconds)) with | Bool.false => Except.error (BootstrapError.InvalidReservation) | Bool.true => Except.ok (bootstrapConnected (state) (authorization) ((lease).expiresAt) ((lease).byteQuota)))))) | Bool.true => (match reservation with | Option.none => Except.ok (bootstrapConnected (state) (authorization) ((authorization).expiresAt) (((state).policy).maxBytes)) | Option.some _ => Except.error (BootstrapError.InvalidReservation))))))))))

@[expose] public def bootstrapSend (state : BootstrapState) (byteLength : Nat) (now : Nat) : Except (BootstrapError) (BootstrapState) := (match (match (state).phase with | BootstrapPhase.Idle => false | BootstrapPhase.Connecting => false | BootstrapPhase.Connected => true | BootstrapPhase.Backoff => false | BootstrapPhase.Closed => false) with | Bool.false => Except.error (BootstrapError.InvalidPhase) | Bool.true => (match (match (match ((state).policy).mode with | BootstrapMode.Direct => false | BootstrapMode.Relayed => true) with | Bool.false => true | Bool.true => (state).relayAvailable) with | Bool.false => Except.error (BootstrapError.OperatorUnavailable) | Bool.true => (match (Nat.blt (now) ((state).consentExpires)) with | Bool.false => Except.error (BootstrapError.ConsentExpired) | Bool.true => (match (Nat.blt (now) ((state).authorizationExpires)) with | Bool.false => Except.error (BootstrapError.EvidenceExpired) | Bool.true => (match (Nat.blt (now) ((state).leaseExpires)) with | Bool.false => Except.error (BootstrapError.ReservationExpired) | Bool.true => (match (((Nat.blt (0) (byteLength)) && ((Nat.ble (byteLength) (((state).policy).maxBytes)) && true)) && ((Nat.ble (byteLength) ((LexLeanRuntime.subtract ((state).byteQuota) ((state).bytesSent) : Nat))) && true)) with | Bool.false => Except.error (BootstrapError.MessageLimit) | Bool.true => Except.ok (({ policy := (state).policy, binding := (state).binding, revision := (state).revision, lastNow := (state).lastNow, nextAttemptAt := (state).nextAttemptAt, leaseExpires := (state).leaseExpires, authorizationExpires := (state).authorizationExpires, consentExpires := (state).consentExpires, byteQuota := (state).byteQuota, bytesSent := ((state).bytesSent + byteLength), phase := (state).phase, signalAvailable := (state).signalAvailable, relayAvailable := (state).relayAvailable, consentRef := (state).consentRef, transcriptRef := (state).transcriptRef, localFingerprint := (state).localFingerprint, remoteFingerprint := (state).remoteFingerprint, pendingOperationsRef := (state).pendingOperationsRef, history := (state).history } : BootstrapState))))))))

@[expose] public def bootstrapBackoff (state : BootstrapState) (now : Nat) : BootstrapState := ({ policy := (state).policy, binding := (state).binding, revision := (state).revision, lastNow := (state).lastNow, nextAttemptAt := (match (Nat.ble (now) ((LexLeanRuntime.subtract (4294967295) (((state).policy).retrySeconds) : Nat))) with | Bool.false => 4294967295 | Bool.true => (now + ((state).policy).retrySeconds)), leaseExpires := (state).leaseExpires, authorizationExpires := (state).authorizationExpires, consentExpires := (state).consentExpires, byteQuota := (state).byteQuota, bytesSent := (state).bytesSent, phase := BootstrapPhase.Backoff, signalAvailable := (state).signalAvailable, relayAvailable := (state).relayAvailable, consentRef := (state).consentRef, transcriptRef := (state).transcriptRef, localFingerprint := (state).localFingerprint, remoteFingerprint := (state).remoteFingerprint, pendingOperationsRef := (state).pendingOperationsRef, history := (state).history } : BootstrapState)

@[expose] public def bootstrapSignalingLost (state : BootstrapState) (operatorRef : String) (now : Nat) : Except (BootstrapError) (BootstrapState) := (match (LexLeanRuntime.equal (operatorRef) (((state).policy).signalingOperator) : Bool) with | Bool.false => Except.error (BootstrapError.WrongOperator) | Bool.true => Except.ok (({ policy := ((match (match (state).phase with | BootstrapPhase.Idle => false | BootstrapPhase.Connecting => true | BootstrapPhase.Connected => false | BootstrapPhase.Backoff => false | BootstrapPhase.Closed => false) with | Bool.false => state | Bool.true => bootstrapBackoff (state) (now))).policy, binding := ((match (match (state).phase with | BootstrapPhase.Idle => false | BootstrapPhase.Connecting => true | BootstrapPhase.Connected => false | BootstrapPhase.Backoff => false | BootstrapPhase.Closed => false) with | Bool.false => state | Bool.true => bootstrapBackoff (state) (now))).binding, revision := ((match (match (state).phase with | BootstrapPhase.Idle => false | BootstrapPhase.Connecting => true | BootstrapPhase.Connected => false | BootstrapPhase.Backoff => false | BootstrapPhase.Closed => false) with | Bool.false => state | Bool.true => bootstrapBackoff (state) (now))).revision, lastNow := ((match (match (state).phase with | BootstrapPhase.Idle => false | BootstrapPhase.Connecting => true | BootstrapPhase.Connected => false | BootstrapPhase.Backoff => false | BootstrapPhase.Closed => false) with | Bool.false => state | Bool.true => bootstrapBackoff (state) (now))).lastNow, nextAttemptAt := ((match (match (state).phase with | BootstrapPhase.Idle => false | BootstrapPhase.Connecting => true | BootstrapPhase.Connected => false | BootstrapPhase.Backoff => false | BootstrapPhase.Closed => false) with | Bool.false => state | Bool.true => bootstrapBackoff (state) (now))).nextAttemptAt, leaseExpires := ((match (match (state).phase with | BootstrapPhase.Idle => false | BootstrapPhase.Connecting => true | BootstrapPhase.Connected => false | BootstrapPhase.Backoff => false | BootstrapPhase.Closed => false) with | Bool.false => state | Bool.true => bootstrapBackoff (state) (now))).leaseExpires, authorizationExpires := ((match (match (state).phase with | BootstrapPhase.Idle => false | BootstrapPhase.Connecting => true | BootstrapPhase.Connected => false | BootstrapPhase.Backoff => false | BootstrapPhase.Closed => false) with | Bool.false => state | Bool.true => bootstrapBackoff (state) (now))).authorizationExpires, consentExpires := ((match (match (state).phase with | BootstrapPhase.Idle => false | BootstrapPhase.Connecting => true | BootstrapPhase.Connected => false | BootstrapPhase.Backoff => false | BootstrapPhase.Closed => false) with | Bool.false => state | Bool.true => bootstrapBackoff (state) (now))).consentExpires, byteQuota := ((match (match (state).phase with | BootstrapPhase.Idle => false | BootstrapPhase.Connecting => true | BootstrapPhase.Connected => false | BootstrapPhase.Backoff => false | BootstrapPhase.Closed => false) with | Bool.false => state | Bool.true => bootstrapBackoff (state) (now))).byteQuota, bytesSent := ((match (match (state).phase with | BootstrapPhase.Idle => false | BootstrapPhase.Connecting => true | BootstrapPhase.Connected => false | BootstrapPhase.Backoff => false | BootstrapPhase.Closed => false) with | Bool.false => state | Bool.true => bootstrapBackoff (state) (now))).bytesSent, phase := ((match (match (state).phase with | BootstrapPhase.Idle => false | BootstrapPhase.Connecting => true | BootstrapPhase.Connected => false | BootstrapPhase.Backoff => false | BootstrapPhase.Closed => false) with | Bool.false => state | Bool.true => bootstrapBackoff (state) (now))).phase, signalAvailable := false, relayAvailable := ((match (match (state).phase with | BootstrapPhase.Idle => false | BootstrapPhase.Connecting => true | BootstrapPhase.Connected => false | BootstrapPhase.Backoff => false | BootstrapPhase.Closed => false) with | Bool.false => state | Bool.true => bootstrapBackoff (state) (now))).relayAvailable, consentRef := ((match (match (state).phase with | BootstrapPhase.Idle => false | BootstrapPhase.Connecting => true | BootstrapPhase.Connected => false | BootstrapPhase.Backoff => false | BootstrapPhase.Closed => false) with | Bool.false => state | Bool.true => bootstrapBackoff (state) (now))).consentRef, transcriptRef := ((match (match (state).phase with | BootstrapPhase.Idle => false | BootstrapPhase.Connecting => true | BootstrapPhase.Connected => false | BootstrapPhase.Backoff => false | BootstrapPhase.Closed => false) with | Bool.false => state | Bool.true => bootstrapBackoff (state) (now))).transcriptRef, localFingerprint := ((match (match (state).phase with | BootstrapPhase.Idle => false | BootstrapPhase.Connecting => true | BootstrapPhase.Connected => false | BootstrapPhase.Backoff => false | BootstrapPhase.Closed => false) with | Bool.false => state | Bool.true => bootstrapBackoff (state) (now))).localFingerprint, remoteFingerprint := ((match (match (state).phase with | BootstrapPhase.Idle => false | BootstrapPhase.Connecting => true | BootstrapPhase.Connected => false | BootstrapPhase.Backoff => false | BootstrapPhase.Closed => false) with | Bool.false => state | Bool.true => bootstrapBackoff (state) (now))).remoteFingerprint, pendingOperationsRef := ((match (match (state).phase with | BootstrapPhase.Idle => false | BootstrapPhase.Connecting => true | BootstrapPhase.Connected => false | BootstrapPhase.Backoff => false | BootstrapPhase.Closed => false) with | Bool.false => state | Bool.true => bootstrapBackoff (state) (now))).pendingOperationsRef, history := ((match (match (state).phase with | BootstrapPhase.Idle => false | BootstrapPhase.Connecting => true | BootstrapPhase.Connected => false | BootstrapPhase.Backoff => false | BootstrapPhase.Closed => false) with | Bool.false => state | Bool.true => bootstrapBackoff (state) (now))).history } : BootstrapState)))

@[expose] public def bootstrapRelayLost (state : BootstrapState) (operatorRef : String) (now : Nat) : Except (BootstrapError) (BootstrapState) := (match (match ((state).policy).mode with | BootstrapMode.Direct => false | BootstrapMode.Relayed => true) with | Bool.false => Except.error (BootstrapError.WrongOperator) | Bool.true => (match (LexLeanRuntime.equal (operatorRef) (((state).policy).relayOperator) : Bool) with | Bool.false => Except.error (BootstrapError.WrongOperator) | Bool.true => Except.ok (({ policy := ((match ((match (state).phase with | BootstrapPhase.Idle => false | BootstrapPhase.Connecting => true | BootstrapPhase.Connected => false | BootstrapPhase.Backoff => false | BootstrapPhase.Closed => false) || ((match (state).phase with | BootstrapPhase.Idle => false | BootstrapPhase.Connecting => false | BootstrapPhase.Connected => true | BootstrapPhase.Backoff => false | BootstrapPhase.Closed => false) || false)) with | Bool.false => state | Bool.true => bootstrapBackoff (state) (now))).policy, binding := ((match ((match (state).phase with | BootstrapPhase.Idle => false | BootstrapPhase.Connecting => true | BootstrapPhase.Connected => false | BootstrapPhase.Backoff => false | BootstrapPhase.Closed => false) || ((match (state).phase with | BootstrapPhase.Idle => false | BootstrapPhase.Connecting => false | BootstrapPhase.Connected => true | BootstrapPhase.Backoff => false | BootstrapPhase.Closed => false) || false)) with | Bool.false => state | Bool.true => bootstrapBackoff (state) (now))).binding, revision := ((match ((match (state).phase with | BootstrapPhase.Idle => false | BootstrapPhase.Connecting => true | BootstrapPhase.Connected => false | BootstrapPhase.Backoff => false | BootstrapPhase.Closed => false) || ((match (state).phase with | BootstrapPhase.Idle => false | BootstrapPhase.Connecting => false | BootstrapPhase.Connected => true | BootstrapPhase.Backoff => false | BootstrapPhase.Closed => false) || false)) with | Bool.false => state | Bool.true => bootstrapBackoff (state) (now))).revision, lastNow := ((match ((match (state).phase with | BootstrapPhase.Idle => false | BootstrapPhase.Connecting => true | BootstrapPhase.Connected => false | BootstrapPhase.Backoff => false | BootstrapPhase.Closed => false) || ((match (state).phase with | BootstrapPhase.Idle => false | BootstrapPhase.Connecting => false | BootstrapPhase.Connected => true | BootstrapPhase.Backoff => false | BootstrapPhase.Closed => false) || false)) with | Bool.false => state | Bool.true => bootstrapBackoff (state) (now))).lastNow, nextAttemptAt := ((match ((match (state).phase with | BootstrapPhase.Idle => false | BootstrapPhase.Connecting => true | BootstrapPhase.Connected => false | BootstrapPhase.Backoff => false | BootstrapPhase.Closed => false) || ((match (state).phase with | BootstrapPhase.Idle => false | BootstrapPhase.Connecting => false | BootstrapPhase.Connected => true | BootstrapPhase.Backoff => false | BootstrapPhase.Closed => false) || false)) with | Bool.false => state | Bool.true => bootstrapBackoff (state) (now))).nextAttemptAt, leaseExpires := ((match ((match (state).phase with | BootstrapPhase.Idle => false | BootstrapPhase.Connecting => true | BootstrapPhase.Connected => false | BootstrapPhase.Backoff => false | BootstrapPhase.Closed => false) || ((match (state).phase with | BootstrapPhase.Idle => false | BootstrapPhase.Connecting => false | BootstrapPhase.Connected => true | BootstrapPhase.Backoff => false | BootstrapPhase.Closed => false) || false)) with | Bool.false => state | Bool.true => bootstrapBackoff (state) (now))).leaseExpires, authorizationExpires := ((match ((match (state).phase with | BootstrapPhase.Idle => false | BootstrapPhase.Connecting => true | BootstrapPhase.Connected => false | BootstrapPhase.Backoff => false | BootstrapPhase.Closed => false) || ((match (state).phase with | BootstrapPhase.Idle => false | BootstrapPhase.Connecting => false | BootstrapPhase.Connected => true | BootstrapPhase.Backoff => false | BootstrapPhase.Closed => false) || false)) with | Bool.false => state | Bool.true => bootstrapBackoff (state) (now))).authorizationExpires, consentExpires := ((match ((match (state).phase with | BootstrapPhase.Idle => false | BootstrapPhase.Connecting => true | BootstrapPhase.Connected => false | BootstrapPhase.Backoff => false | BootstrapPhase.Closed => false) || ((match (state).phase with | BootstrapPhase.Idle => false | BootstrapPhase.Connecting => false | BootstrapPhase.Connected => true | BootstrapPhase.Backoff => false | BootstrapPhase.Closed => false) || false)) with | Bool.false => state | Bool.true => bootstrapBackoff (state) (now))).consentExpires, byteQuota := ((match ((match (state).phase with | BootstrapPhase.Idle => false | BootstrapPhase.Connecting => true | BootstrapPhase.Connected => false | BootstrapPhase.Backoff => false | BootstrapPhase.Closed => false) || ((match (state).phase with | BootstrapPhase.Idle => false | BootstrapPhase.Connecting => false | BootstrapPhase.Connected => true | BootstrapPhase.Backoff => false | BootstrapPhase.Closed => false) || false)) with | Bool.false => state | Bool.true => bootstrapBackoff (state) (now))).byteQuota, bytesSent := ((match ((match (state).phase with | BootstrapPhase.Idle => false | BootstrapPhase.Connecting => true | BootstrapPhase.Connected => false | BootstrapPhase.Backoff => false | BootstrapPhase.Closed => false) || ((match (state).phase with | BootstrapPhase.Idle => false | BootstrapPhase.Connecting => false | BootstrapPhase.Connected => true | BootstrapPhase.Backoff => false | BootstrapPhase.Closed => false) || false)) with | Bool.false => state | Bool.true => bootstrapBackoff (state) (now))).bytesSent, phase := ((match ((match (state).phase with | BootstrapPhase.Idle => false | BootstrapPhase.Connecting => true | BootstrapPhase.Connected => false | BootstrapPhase.Backoff => false | BootstrapPhase.Closed => false) || ((match (state).phase with | BootstrapPhase.Idle => false | BootstrapPhase.Connecting => false | BootstrapPhase.Connected => true | BootstrapPhase.Backoff => false | BootstrapPhase.Closed => false) || false)) with | Bool.false => state | Bool.true => bootstrapBackoff (state) (now))).phase, signalAvailable := ((match ((match (state).phase with | BootstrapPhase.Idle => false | BootstrapPhase.Connecting => true | BootstrapPhase.Connected => false | BootstrapPhase.Backoff => false | BootstrapPhase.Closed => false) || ((match (state).phase with | BootstrapPhase.Idle => false | BootstrapPhase.Connecting => false | BootstrapPhase.Connected => true | BootstrapPhase.Backoff => false | BootstrapPhase.Closed => false) || false)) with | Bool.false => state | Bool.true => bootstrapBackoff (state) (now))).signalAvailable, relayAvailable := false, consentRef := ((match ((match (state).phase with | BootstrapPhase.Idle => false | BootstrapPhase.Connecting => true | BootstrapPhase.Connected => false | BootstrapPhase.Backoff => false | BootstrapPhase.Closed => false) || ((match (state).phase with | BootstrapPhase.Idle => false | BootstrapPhase.Connecting => false | BootstrapPhase.Connected => true | BootstrapPhase.Backoff => false | BootstrapPhase.Closed => false) || false)) with | Bool.false => state | Bool.true => bootstrapBackoff (state) (now))).consentRef, transcriptRef := ((match ((match (state).phase with | BootstrapPhase.Idle => false | BootstrapPhase.Connecting => true | BootstrapPhase.Connected => false | BootstrapPhase.Backoff => false | BootstrapPhase.Closed => false) || ((match (state).phase with | BootstrapPhase.Idle => false | BootstrapPhase.Connecting => false | BootstrapPhase.Connected => true | BootstrapPhase.Backoff => false | BootstrapPhase.Closed => false) || false)) with | Bool.false => state | Bool.true => bootstrapBackoff (state) (now))).transcriptRef, localFingerprint := ((match ((match (state).phase with | BootstrapPhase.Idle => false | BootstrapPhase.Connecting => true | BootstrapPhase.Connected => false | BootstrapPhase.Backoff => false | BootstrapPhase.Closed => false) || ((match (state).phase with | BootstrapPhase.Idle => false | BootstrapPhase.Connecting => false | BootstrapPhase.Connected => true | BootstrapPhase.Backoff => false | BootstrapPhase.Closed => false) || false)) with | Bool.false => state | Bool.true => bootstrapBackoff (state) (now))).localFingerprint, remoteFingerprint := ((match ((match (state).phase with | BootstrapPhase.Idle => false | BootstrapPhase.Connecting => true | BootstrapPhase.Connected => false | BootstrapPhase.Backoff => false | BootstrapPhase.Closed => false) || ((match (state).phase with | BootstrapPhase.Idle => false | BootstrapPhase.Connecting => false | BootstrapPhase.Connected => true | BootstrapPhase.Backoff => false | BootstrapPhase.Closed => false) || false)) with | Bool.false => state | Bool.true => bootstrapBackoff (state) (now))).remoteFingerprint, pendingOperationsRef := ((match ((match (state).phase with | BootstrapPhase.Idle => false | BootstrapPhase.Connecting => true | BootstrapPhase.Connected => false | BootstrapPhase.Backoff => false | BootstrapPhase.Closed => false) || ((match (state).phase with | BootstrapPhase.Idle => false | BootstrapPhase.Connecting => false | BootstrapPhase.Connected => true | BootstrapPhase.Backoff => false | BootstrapPhase.Closed => false) || false)) with | Bool.false => state | Bool.true => bootstrapBackoff (state) (now))).pendingOperationsRef, history := ((match ((match (state).phase with | BootstrapPhase.Idle => false | BootstrapPhase.Connecting => true | BootstrapPhase.Connected => false | BootstrapPhase.Backoff => false | BootstrapPhase.Closed => false) || ((match (state).phase with | BootstrapPhase.Idle => false | BootstrapPhase.Connecting => false | BootstrapPhase.Connected => true | BootstrapPhase.Backoff => false | BootstrapPhase.Closed => false) || false)) with | Bool.false => state | Bool.true => bootstrapBackoff (state) (now))).history } : BootstrapState))))

@[expose] public def bootstrapPeerLost (state : BootstrapState) (now : Nat) : Except (BootstrapError) (BootstrapState) := (match ((match (state).phase with | BootstrapPhase.Idle => false | BootstrapPhase.Connecting => true | BootstrapPhase.Connected => false | BootstrapPhase.Backoff => false | BootstrapPhase.Closed => false) || ((match (state).phase with | BootstrapPhase.Idle => false | BootstrapPhase.Connecting => false | BootstrapPhase.Connected => true | BootstrapPhase.Backoff => false | BootstrapPhase.Closed => false) || false)) with | Bool.false => Except.error (BootstrapError.InvalidPhase) | Bool.true => Except.ok (bootstrapBackoff (state) (now)))

@[expose] public def bootstrapOperatorsRestored (state : BootstrapState) (signalingOperator : String) (relayOperator : String) : Except (BootstrapError) (BootstrapState) := (match ((LexLeanRuntime.equal (signalingOperator) (((state).policy).signalingOperator) : Bool) && ((LexLeanRuntime.equal (relayOperator) (((state).policy).relayOperator) : Bool) && true)) with | Bool.false => Except.error (BootstrapError.WrongOperator) | Bool.true => Except.ok (({ policy := (state).policy, binding := (state).binding, revision := (state).revision, lastNow := (state).lastNow, nextAttemptAt := (state).nextAttemptAt, leaseExpires := (state).leaseExpires, authorizationExpires := (state).authorizationExpires, consentExpires := (state).consentExpires, byteQuota := (state).byteQuota, bytesSent := (state).bytesSent, phase := (state).phase, signalAvailable := true, relayAvailable := true, consentRef := (state).consentRef, transcriptRef := (state).transcriptRef, localFingerprint := (state).localFingerprint, remoteFingerprint := (state).remoteFingerprint, pendingOperationsRef := (state).pendingOperationsRef, history := (state).history } : BootstrapState)))

@[expose] public def bootstrapDispatch (state : BootstrapState) (event : BootstrapEvent) (now : Nat) : Except (BootstrapError) (BootstrapState) := (match event with | BootstrapEvent.Begin binding consent => bootstrapBegin (state) (binding) (consent) (now) | BootstrapEvent.Admit authorization channel reservation => bootstrapAdmit (state) (authorization) (channel) (reservation) (now) | BootstrapEvent.Send byteLength => bootstrapSend (state) (byteLength) (now) | BootstrapEvent.SignalingLost operatorRef => bootstrapSignalingLost (state) (operatorRef) (now) | BootstrapEvent.RelayLost operatorRef => bootstrapRelayLost (state) (operatorRef) (now) | BootstrapEvent.PeerLost => bootstrapPeerLost (state) (now) | BootstrapEvent.OperatorsRestored signalingOperator relayOperator => bootstrapOperatorsRestored (state) (signalingOperator) (relayOperator) | BootstrapEvent.Close => Except.ok (({ policy := (state).policy, binding := (state).binding, revision := (state).revision, lastNow := (state).lastNow, nextAttemptAt := (state).nextAttemptAt, leaseExpires := (state).leaseExpires, authorizationExpires := (state).authorizationExpires, consentExpires := (state).consentExpires, byteQuota := (state).byteQuota, bytesSent := (state).bytesSent, phase := BootstrapPhase.Closed, signalAvailable := (state).signalAvailable, relayAvailable := (state).relayAvailable, consentRef := (state).consentRef, transcriptRef := (state).transcriptRef, localFingerprint := (state).localFingerprint, remoteFingerprint := (state).remoteFingerprint, pendingOperationsRef := (state).pendingOperationsRef, history := (state).history } : BootstrapState)))

@[expose] public def transitionBrowserBootstrap (state : BootstrapState) (observation : BootstrapObservation) (event : BootstrapEvent) : Except (BootstrapError) (BootstrapState) := (match bootstrapStateValid (state) with | Bool.false => Except.error (BootstrapError.InvalidState) | Bool.true => (match (!(match (state).phase with | BootstrapPhase.Idle => false | BootstrapPhase.Connecting => false | BootstrapPhase.Connected => false | BootstrapPhase.Backoff => false | BootstrapPhase.Closed => true)) with | Bool.false => Except.error (BootstrapError.Closed) | Bool.true => (match bootstrapSameBinding ((state).binding) ((observation).binding) with | Bool.false => Except.error (BootstrapError.WrongBinding) | Bool.true => (match (Nat.beq ((state).revision) ((observation).revision)) with | Bool.false => Except.error (BootstrapError.StaleRevision) | Bool.true => (match ((Nat.ble ((observation).now) (4294967295)) && ((Nat.ble ((state).lastNow) ((observation).now)) && true)) with | Bool.false => Except.error (BootstrapError.ClockRollback) | Bool.true => (match (Nat.blt ((state).revision) (4294967295)) with | Bool.false => Except.error (BootstrapError.CounterExhausted) | Bool.true => (match bootstrapDispatch (state) (event) ((observation).now) with | Except.error error => Except.error (error) | Except.ok next => Except.ok (({ policy := (next).policy, binding := (next).binding, revision := ((state).revision + 1), lastNow := (observation).now, nextAttemptAt := (next).nextAttemptAt, leaseExpires := (next).leaseExpires, authorizationExpires := (next).authorizationExpires, consentExpires := (next).consentExpires, byteQuota := (next).byteQuota, bytesSent := (next).bytesSent, phase := (next).phase, signalAvailable := (next).signalAvailable, relayAvailable := (next).relayAvailable, consentRef := (next).consentRef, transcriptRef := (next).transcriptRef, localFingerprint := (next).localFingerprint, remoteFingerprint := (next).remoteFingerprint, pendingOperationsRef := (next).pendingOperationsRef, history := (next).history } : BootstrapState)))))))))

end PrismPM.Foundation.Network.V1.BrowserBootstrap
