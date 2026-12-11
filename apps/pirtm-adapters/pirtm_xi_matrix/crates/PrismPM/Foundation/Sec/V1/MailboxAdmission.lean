module
public import Init
set_option autoImplicit false
set_option maxRecDepth 100000
set_option maxHeartbeats 1000000000
namespace PrismPM.Foundation.Sec.V1.MailboxAdmission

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

public inductive MailboxOperation where
  | Enroll
  | Login
  | Recover
  | ReplaceMailbox

public inductive MailboxProofClass where
  | HistoricalVerifiedAddress
  | ProfileSpecificCurrentControl

public inductive MailboxAccountStatus where
  | Active
  | Disabled

public inductive MailboxAuthorityStatus where
  | Active
  | Retired

public inductive MailboxChallengeStatus where
  | Open
  | Consumed

public inductive MailboxAdmissionError where
  | BadState
  | DisabledAccount
  | ConsumedChallenge
  | BadPolicy
  | RetiredAuthority
  | BadProof
  | HistoricalProof
  | WrongAuthority
  | WrongAudience
  | OperationDenied
  | WrongOperation
  | WrongAccount
  | StaleRevision
  | StaleEpoch
  | WrongCredential
  | WrongAuthorization
  | WrongMailbox
  | WrongCandidate
  | WrongChallenge
  | WrongNonce
  | WrongIntentTime
  | InvalidTime
  | FutureProof
  | ProofBeforeChallenge
  | ExpiredProof
  | ExpiredChallenge
  | StaleProof
  | AlreadyBound
  | UnboundAccount
  | WrongSubject
  | NoChange
  | RevisionExhausted
  | EpochExhausted

public structure MailboxAuthorityBinding where
  installationRef : String
  authorityRef : String
  configurationRef : String
  keyRef : String
  issuer : String
  audience : String
  profileRef : String
  authorityRevision : Nat
  configurationRevision : Nat
  keyRevision : Nat

public structure MailboxAuthorityPolicy where
  binding : MailboxAuthorityBinding
  status : MailboxAuthorityStatus
  proofClass : MailboxProofClass
  allowedOperations : List (MailboxOperation)
  maxProofAge : Nat

public structure MailboxIntent where
  authority : MailboxAuthorityBinding
  account : String
  revision : Nat
  credentialEpoch : Nat
  currentCredentialRef : String
  authorizationRef : String
  operation : MailboxOperation
  mailbox : String
  candidateCredentialRef : String
  createdAt : Nat
  deadline : Nat

public structure MailboxChallenge where
  intent : MailboxIntent
  challengeRef : String
  nonceCommitmentRef : String
  status : MailboxChallengeStatus

public structure MailboxBinding where
  installationRef : String
  issuer : String
  subject : String
  mailbox : String

public structure MailboxAccountState where
  account : String
  revision : Nat
  credentialEpoch : Nat
  credentialRef : String
  authorizationRef : String
  status : MailboxAccountStatus
  mailboxBinding : Option (MailboxBinding)
  challenge : MailboxChallenge

public structure AdmittedMailboxAssertion where
  intent : MailboxIntent
  challengeRef : String
  nonceCommitmentRef : String
  subject : String
  proofClass : MailboxProofClass
  evidenceRef : String
  issuedAt : Nat
  expiresAt : Nat

public structure MailboxAdmissionIntent where
  account : String
  operation : MailboxOperation
  challengeRef : String
  evidenceRef : String
  previousRevision : Nat
  revision : Nat
  previousEpoch : Nat
  credentialEpoch : Nat
  previousCredentialRef : String
  credentialRef : String
  candidateCredentialRef : String
  authorizationRef : String
  previousMailbox : Option (MailboxBinding)
  currentMailbox : Option (MailboxBinding)

public structure MailboxAdmissionAccepted where
  state : MailboxAccountState
  effect : MailboxAdmissionIntent

@[expose] public def mailboxTextBounded (value : String) (maximum : Nat) : Bool := ((Nat.blt (0) ((LexLeanRuntime.length ((LexLeanRuntime.utf8Encode (value) : ByteArray)) : Nat))) && ((Nat.ble ((LexLeanRuntime.length ((LexLeanRuntime.utf8Encode (value) : ByteArray)) : Nat)) (maximum)) && true))

@[expose] public def mailboxOperationCode (operation : MailboxOperation) : Nat := (match operation with | MailboxOperation.Enroll => 0 | MailboxOperation.Login => 1 | MailboxOperation.Recover => 2 | MailboxOperation.ReplaceMailbox => 3)

@[expose] public def mailboxCurrentControl (proofClass : MailboxProofClass) : Bool := (match proofClass with | MailboxProofClass.HistoricalVerifiedAddress => false | MailboxProofClass.ProfileSpecificCurrentControl => true)

@[expose] public def mailboxAccountActive (status : MailboxAccountStatus) : Bool := (match status with | MailboxAccountStatus.Active => true | MailboxAccountStatus.Disabled => false)

@[expose] public def mailboxAuthorityActive (status : MailboxAuthorityStatus) : Bool := (match status with | MailboxAuthorityStatus.Active => true | MailboxAuthorityStatus.Retired => false)

@[expose] public def mailboxChallengeOpen (status : MailboxChallengeStatus) : Bool := (match status with | MailboxChallengeStatus.Open => true | MailboxChallengeStatus.Consumed => false)

@[expose] public def mailboxAuthorityBounded (binding : MailboxAuthorityBinding) : Bool := (mailboxTextBounded ((binding).installationRef) (128) && (mailboxTextBounded ((binding).authorityRef) (128) && (mailboxTextBounded ((binding).configurationRef) (128) && (mailboxTextBounded ((binding).keyRef) (128) && (mailboxTextBounded ((binding).issuer) (512) && (mailboxTextBounded ((binding).audience) (512) && (mailboxTextBounded ((binding).profileRef) (128) && ((Nat.ble ((binding).authorityRevision) (4294967295)) && ((Nat.ble ((binding).configurationRevision) (4294967295)) && ((Nat.ble ((binding).keyRevision) (4294967295)) && true))))))))))

@[expose] public def mailboxSameAuthority (first : MailboxAuthorityBinding) (second : MailboxAuthorityBinding) : Bool := ((LexLeanRuntime.equal ((first).installationRef) ((second).installationRef) : Bool) && ((LexLeanRuntime.equal ((first).authorityRef) ((second).authorityRef) : Bool) && ((LexLeanRuntime.equal ((first).configurationRef) ((second).configurationRef) : Bool) && ((LexLeanRuntime.equal ((first).keyRef) ((second).keyRef) : Bool) && ((LexLeanRuntime.equal ((first).issuer) ((second).issuer) : Bool) && ((LexLeanRuntime.equal ((first).profileRef) ((second).profileRef) : Bool) && ((LexLeanRuntime.equal ((first).authorityRevision) ((second).authorityRevision) : Bool) && ((LexLeanRuntime.equal ((first).configurationRevision) ((second).configurationRevision) : Bool) && ((LexLeanRuntime.equal ((first).keyRevision) ((second).keyRevision) : Bool) && true)))))))))

@[expose] public def mailboxOperationAllowed : (operation : MailboxOperation) -> (allowed : List (MailboxOperation)) -> Bool
  | _operation, List.nil => false
  | operation, List.cons head rest => (match (LexLeanRuntime.equal (mailboxOperationCode (operation)) (mailboxOperationCode (head)) : Bool) with | Bool.false => mailboxOperationAllowed (operation) (rest) | Bool.true => true)

@[expose] public def mailboxOperationsUnique : (allowed : List (MailboxOperation)) -> Bool
  | List.nil => true
  | List.cons head rest => ((!mailboxOperationAllowed (head) (rest)) && (mailboxOperationsUnique (rest) && true))

@[expose] public def mailboxPolicyBounded (policy : MailboxAuthorityPolicy) : Bool := (mailboxAuthorityBounded ((policy).binding) && ((Nat.blt (0) ((LexLeanRuntime.length ((policy).allowedOperations) : Nat))) && ((Nat.ble ((LexLeanRuntime.length ((policy).allowedOperations) : Nat)) (4)) && (mailboxOperationsUnique ((policy).allowedOperations) && ((Nat.blt (0) ((policy).maxProofAge)) && ((Nat.ble ((policy).maxProofAge) (3600)) && true))))))

@[expose] public def mailboxIntentBounded (intent : MailboxIntent) : Bool := (mailboxAuthorityBounded ((intent).authority) && (mailboxTextBounded ((intent).account) (128) && (mailboxTextBounded ((intent).currentCredentialRef) (128) && (mailboxTextBounded ((intent).authorizationRef) (128) && (mailboxTextBounded ((intent).candidateCredentialRef) (128) && (mailboxTextBounded ((intent).mailbox) (320) && ((Nat.ble ((intent).revision) (4294967295)) && ((Nat.ble ((intent).credentialEpoch) (4294967295)) && ((Nat.ble ((intent).createdAt) (4294967295)) && ((Nat.ble ((intent).deadline) (4294967295)) && ((Nat.blt ((intent).createdAt) ((intent).deadline)) && ((Nat.ble ((intent).deadline) (((intent).createdAt + 3600))) && true))))))))))))

@[expose] public def mailboxBindingBounded (binding : MailboxBinding) : Bool := (mailboxTextBounded ((binding).installationRef) (128) && (mailboxTextBounded ((binding).issuer) (512) && (mailboxTextBounded ((binding).subject) (255) && (mailboxTextBounded ((binding).mailbox) (320) && true))))

@[expose] public def mailboxOptionalBindingBounded (binding : Option (MailboxBinding)) : Bool := (match binding with | Option.none => true | Option.some found => mailboxBindingBounded (found))

@[expose] public def mailboxStateBounded (state : MailboxAccountState) : Bool := (mailboxTextBounded ((state).account) (128) && (mailboxTextBounded ((state).credentialRef) (128) && (mailboxTextBounded ((state).authorizationRef) (128) && ((Nat.ble ((state).revision) (4294967295)) && ((Nat.ble ((state).credentialEpoch) (4294967295)) && (mailboxOptionalBindingBounded ((state).mailboxBinding) && (mailboxIntentBounded (((state).challenge).intent) && (mailboxTextBounded (((state).challenge).challengeRef) (128) && (mailboxTextBounded (((state).challenge).nonceCommitmentRef) (128) && true)))))))))

@[expose] public def mailboxProofBounded (proof : AdmittedMailboxAssertion) : Bool := (mailboxIntentBounded ((proof).intent) && (mailboxTextBounded ((proof).challengeRef) (128) && (mailboxTextBounded ((proof).nonceCommitmentRef) (128) && (mailboxTextBounded ((proof).evidenceRef) (128) && (mailboxTextBounded ((proof).subject) (255) && ((Nat.ble ((proof).issuedAt) (4294967295)) && ((Nat.ble ((proof).expiresAt) (4294967295)) && ((Nat.blt ((proof).issuedAt) ((proof).expiresAt)) && true))))))))

@[expose] public def mailboxProofBinding (proof : AdmittedMailboxAssertion) : MailboxBinding := ({ installationRef := (((proof).intent).authority).installationRef, issuer := (((proof).intent).authority).issuer, subject := (proof).subject, mailbox := ((proof).intent).mailbox } : MailboxBinding)

@[expose] public def mailboxBindingEqual (first : MailboxBinding) (second : MailboxBinding) : Bool := ((LexLeanRuntime.equal ((first).installationRef) ((second).installationRef) : Bool) && ((LexLeanRuntime.equal ((first).issuer) ((second).issuer) : Bool) && ((LexLeanRuntime.equal ((first).subject) ((second).subject) : Bool) && ((LexLeanRuntime.equal ((first).mailbox) ((second).mailbox) : Bool) && true))))

@[expose] public def mailboxNewBinding (state : MailboxAccountState) (proof : AdmittedMailboxAssertion) : Option (MailboxBinding) := (match ((proof).intent).operation with | MailboxOperation.Enroll => Option.some (mailboxProofBinding (proof)) | MailboxOperation.Login => (state).mailboxBinding | MailboxOperation.Recover => (state).mailboxBinding | MailboxOperation.ReplaceMailbox => Option.some (mailboxProofBinding (proof)))

@[expose] public def mailboxNextCredential (state : MailboxAccountState) (proof : AdmittedMailboxAssertion) : String := (match (LexLeanRuntime.equal (mailboxOperationCode (((proof).intent).operation)) (mailboxOperationCode (MailboxOperation.Recover)) : Bool) with | Bool.false => (state).credentialRef | Bool.true => ((proof).intent).candidateCredentialRef)

@[expose] public def mailboxNextEpoch (state : MailboxAccountState) (operation : MailboxOperation) : Nat := (match (LexLeanRuntime.equal (mailboxOperationCode (operation)) (mailboxOperationCode (MailboxOperation.Recover)) : Bool) with | Bool.false => (state).credentialEpoch | Bool.true => ((state).credentialEpoch + 1))

@[expose] public def mailboxAcceptedState (state : MailboxAccountState) (proof : AdmittedMailboxAssertion) : MailboxAccountState := ({ account := (state).account, revision := ((state).revision + 1), credentialEpoch := mailboxNextEpoch (state) (((proof).intent).operation), credentialRef := mailboxNextCredential (state) (proof), authorizationRef := (state).authorizationRef, status := (state).status, mailboxBinding := mailboxNewBinding (state) (proof), challenge := ({ intent := ((state).challenge).intent, challengeRef := ((state).challenge).challengeRef, nonceCommitmentRef := ((state).challenge).nonceCommitmentRef, status := MailboxChallengeStatus.Consumed } : MailboxChallenge) } : MailboxAccountState)

@[expose] public def mailboxAccept (state : MailboxAccountState) (proof : AdmittedMailboxAssertion) : Except (MailboxAdmissionError) (MailboxAdmissionAccepted) := Except.ok (({ state := mailboxAcceptedState (state) (proof), effect := ({ account := (state).account, operation := ((proof).intent).operation, challengeRef := (proof).challengeRef, evidenceRef := (proof).evidenceRef, previousRevision := (state).revision, revision := ((state).revision + 1), previousEpoch := (state).credentialEpoch, credentialEpoch := mailboxNextEpoch (state) (((proof).intent).operation), previousCredentialRef := (state).credentialRef, credentialRef := mailboxNextCredential (state) (proof), candidateCredentialRef := ((proof).intent).candidateCredentialRef, authorizationRef := (state).authorizationRef, previousMailbox := (state).mailboxBinding, currentMailbox := mailboxNewBinding (state) (proof) } : MailboxAdmissionIntent) } : MailboxAdmissionAccepted))

@[expose] public def mailboxCheckExistingBinding (state : MailboxAccountState) (proof : AdmittedMailboxAssertion) : Except (MailboxAdmissionError) (MailboxAdmissionAccepted) := (match (state).mailboxBinding with | Option.none => (match (LexLeanRuntime.equal (mailboxOperationCode (((proof).intent).operation)) (mailboxOperationCode (MailboxOperation.Enroll)) : Bool) with | Bool.false => Except.error (MailboxAdmissionError.UnboundAccount) | Bool.true => mailboxAccept (state) (proof)) | Option.some binding => (match ((proof).intent).operation with | MailboxOperation.Enroll => Except.error (MailboxAdmissionError.AlreadyBound) | MailboxOperation.Login => (match ((LexLeanRuntime.equal ((binding).issuer) ((((proof).intent).authority).issuer) : Bool) && ((LexLeanRuntime.equal ((binding).installationRef) ((((proof).intent).authority).installationRef) : Bool) && true)) with | Bool.false => Except.error (MailboxAdmissionError.WrongAuthority) | Bool.true => (match (LexLeanRuntime.equal ((binding).mailbox) (((proof).intent).mailbox) : Bool) with | Bool.false => Except.error (MailboxAdmissionError.WrongMailbox) | Bool.true => (match (LexLeanRuntime.equal ((binding).subject) ((proof).subject) : Bool) with | Bool.false => Except.error (MailboxAdmissionError.WrongSubject) | Bool.true => mailboxAccept (state) (proof)))) | MailboxOperation.Recover => (match ((LexLeanRuntime.equal ((binding).issuer) ((((proof).intent).authority).issuer) : Bool) && ((LexLeanRuntime.equal ((binding).installationRef) ((((proof).intent).authority).installationRef) : Bool) && true)) with | Bool.false => Except.error (MailboxAdmissionError.WrongAuthority) | Bool.true => (match (LexLeanRuntime.equal ((binding).mailbox) (((proof).intent).mailbox) : Bool) with | Bool.false => Except.error (MailboxAdmissionError.WrongMailbox) | Bool.true => (match (LexLeanRuntime.equal ((binding).subject) ((proof).subject) : Bool) with | Bool.false => Except.error (MailboxAdmissionError.WrongSubject) | Bool.true => (match (!(LexLeanRuntime.equal ((state).credentialRef) (((proof).intent).candidateCredentialRef) : Bool)) with | Bool.false => Except.error (MailboxAdmissionError.NoChange) | Bool.true => mailboxAccept (state) (proof))))) | MailboxOperation.ReplaceMailbox => (match mailboxBindingEqual (binding) (mailboxProofBinding (proof)) with | Bool.false => mailboxAccept (state) (proof) | Bool.true => Except.error (MailboxAdmissionError.NoChange))))

@[expose] public def mailboxGateBadState (state : MailboxAccountState) : Bool := mailboxStateBounded (state)

@[expose] public def mailboxGateDisabledAccount (state : MailboxAccountState) : Bool := mailboxAccountActive ((state).status)

@[expose] public def mailboxGateConsumedChallenge (state : MailboxAccountState) : Bool := mailboxChallengeOpen (((state).challenge).status)

@[expose] public def mailboxGateBadPolicy (policy : MailboxAuthorityPolicy) : Bool := mailboxPolicyBounded (policy)

@[expose] public def mailboxGateRetiredAuthority (policy : MailboxAuthorityPolicy) : Bool := mailboxAuthorityActive ((policy).status)

@[expose] public def mailboxGateBadProof (proof : AdmittedMailboxAssertion) : Bool := mailboxProofBounded (proof)

@[expose] public def mailboxGateHistoricalProof (policy : MailboxAuthorityPolicy) (proof : AdmittedMailboxAssertion) : Bool := (mailboxCurrentControl ((policy).proofClass) && (mailboxCurrentControl ((proof).proofClass) && true))

@[expose] public def mailboxGateWrongAuthority (state : MailboxAccountState) (policy : MailboxAuthorityPolicy) (proof : AdmittedMailboxAssertion) : Bool := (mailboxSameAuthority (((proof).intent).authority) ((policy).binding) && (mailboxSameAuthority ((((state).challenge).intent).authority) ((policy).binding) && true))

@[expose] public def mailboxGateWrongAudience (state : MailboxAccountState) (policy : MailboxAuthorityPolicy) (proof : AdmittedMailboxAssertion) : Bool := ((LexLeanRuntime.equal ((((proof).intent).authority).audience) (((policy).binding).audience) : Bool) && ((LexLeanRuntime.equal (((((state).challenge).intent).authority).audience) (((policy).binding).audience) : Bool) && true))

@[expose] public def mailboxGateOperationDenied (policy : MailboxAuthorityPolicy) (proof : AdmittedMailboxAssertion) : Bool := mailboxOperationAllowed (((proof).intent).operation) ((policy).allowedOperations)

@[expose] public def mailboxGateWrongOperation (state : MailboxAccountState) (proof : AdmittedMailboxAssertion) : Bool := (LexLeanRuntime.equal (mailboxOperationCode (((proof).intent).operation)) (mailboxOperationCode ((((state).challenge).intent).operation)) : Bool)

@[expose] public def mailboxGateWrongAccount (state : MailboxAccountState) (proof : AdmittedMailboxAssertion) : Bool := ((LexLeanRuntime.equal (((proof).intent).account) ((state).account) : Bool) && ((LexLeanRuntime.equal ((((state).challenge).intent).account) ((state).account) : Bool) && true))

@[expose] public def mailboxGateStaleRevision (state : MailboxAccountState) (proof : AdmittedMailboxAssertion) : Bool := ((LexLeanRuntime.equal (((proof).intent).revision) ((state).revision) : Bool) && ((LexLeanRuntime.equal ((((state).challenge).intent).revision) ((state).revision) : Bool) && true))

@[expose] public def mailboxGateStaleEpoch (state : MailboxAccountState) (proof : AdmittedMailboxAssertion) : Bool := ((LexLeanRuntime.equal (((proof).intent).credentialEpoch) ((state).credentialEpoch) : Bool) && ((LexLeanRuntime.equal ((((state).challenge).intent).credentialEpoch) ((state).credentialEpoch) : Bool) && true))

@[expose] public def mailboxGateWrongCredential (state : MailboxAccountState) (proof : AdmittedMailboxAssertion) : Bool := ((LexLeanRuntime.equal (((proof).intent).currentCredentialRef) ((state).credentialRef) : Bool) && ((LexLeanRuntime.equal ((((state).challenge).intent).currentCredentialRef) ((state).credentialRef) : Bool) && true))

@[expose] public def mailboxGateWrongAuthorization (state : MailboxAccountState) (proof : AdmittedMailboxAssertion) : Bool := ((LexLeanRuntime.equal (((proof).intent).authorizationRef) ((state).authorizationRef) : Bool) && ((LexLeanRuntime.equal ((((state).challenge).intent).authorizationRef) ((state).authorizationRef) : Bool) && true))

@[expose] public def mailboxGateWrongMailbox (state : MailboxAccountState) (proof : AdmittedMailboxAssertion) : Bool := (LexLeanRuntime.equal (((proof).intent).mailbox) ((((state).challenge).intent).mailbox) : Bool)

@[expose] public def mailboxGateWrongCandidate (state : MailboxAccountState) (proof : AdmittedMailboxAssertion) : Bool := (LexLeanRuntime.equal (((proof).intent).candidateCredentialRef) ((((state).challenge).intent).candidateCredentialRef) : Bool)

@[expose] public def mailboxGateWrongChallenge (state : MailboxAccountState) (proof : AdmittedMailboxAssertion) : Bool := (LexLeanRuntime.equal ((proof).challengeRef) (((state).challenge).challengeRef) : Bool)

@[expose] public def mailboxGateWrongNonce (state : MailboxAccountState) (proof : AdmittedMailboxAssertion) : Bool := (LexLeanRuntime.equal ((proof).nonceCommitmentRef) (((state).challenge).nonceCommitmentRef) : Bool)

@[expose] public def mailboxGateWrongIntentTime (state : MailboxAccountState) (proof : AdmittedMailboxAssertion) : Bool := ((LexLeanRuntime.equal (((proof).intent).createdAt) ((((state).challenge).intent).createdAt) : Bool) && ((LexLeanRuntime.equal (((proof).intent).deadline) ((((state).challenge).intent).deadline) : Bool) && true))

@[expose] public def mailboxGateInvalidTime (state : MailboxAccountState) (now : Nat) : Bool := ((Nat.ble (now) (4294967295)) && ((Nat.ble ((((state).challenge).intent).createdAt) (now)) && true))

@[expose] public def mailboxGateFutureProof (proof : AdmittedMailboxAssertion) (now : Nat) : Bool := (Nat.ble ((proof).issuedAt) (now))

@[expose] public def mailboxGateProofBeforeChallenge (state : MailboxAccountState) (proof : AdmittedMailboxAssertion) : Bool := (Nat.ble ((((state).challenge).intent).createdAt) ((proof).issuedAt))

@[expose] public def mailboxGateExpiredProof (proof : AdmittedMailboxAssertion) (now : Nat) : Bool := (Nat.blt (now) ((proof).expiresAt))

@[expose] public def mailboxGateExpiredChallenge (state : MailboxAccountState) (now : Nat) : Bool := (Nat.blt (now) ((((state).challenge).intent).deadline))

@[expose] public def mailboxGateStaleProof (policy : MailboxAuthorityPolicy) (proof : AdmittedMailboxAssertion) (now : Nat) : Bool := (Nat.ble (now) (((proof).issuedAt + (policy).maxProofAge)))

@[expose] public def mailboxGateRevisionExhausted (state : MailboxAccountState) : Bool := (Nat.blt ((state).revision) (4294967295))

@[expose] public def mailboxGateEpochExhausted (state : MailboxAccountState) (proof : AdmittedMailboxAssertion) : Bool := (match (LexLeanRuntime.equal (mailboxOperationCode (((proof).intent).operation)) (mailboxOperationCode (MailboxOperation.Recover)) : Bool) with | Bool.false => true | Bool.true => (Nat.blt ((state).credentialEpoch) (4294967295)))

@[expose] public def admitMailboxAssertion (state : MailboxAccountState) (policy : MailboxAuthorityPolicy) (proof : AdmittedMailboxAssertion) (now : Nat) : Except (MailboxAdmissionError) (MailboxAdmissionAccepted) := (match mailboxGateBadState (state) with | Bool.false => Except.error (MailboxAdmissionError.BadState) | Bool.true => (match mailboxGateDisabledAccount (state) with | Bool.false => Except.error (MailboxAdmissionError.DisabledAccount) | Bool.true => (match mailboxGateConsumedChallenge (state) with | Bool.false => Except.error (MailboxAdmissionError.ConsumedChallenge) | Bool.true => (match mailboxGateBadPolicy (policy) with | Bool.false => Except.error (MailboxAdmissionError.BadPolicy) | Bool.true => (match mailboxGateRetiredAuthority (policy) with | Bool.false => Except.error (MailboxAdmissionError.RetiredAuthority) | Bool.true => (match mailboxGateBadProof (proof) with | Bool.false => Except.error (MailboxAdmissionError.BadProof) | Bool.true => (match mailboxGateHistoricalProof (policy) (proof) with | Bool.false => Except.error (MailboxAdmissionError.HistoricalProof) | Bool.true => (match mailboxGateWrongAuthority (state) (policy) (proof) with | Bool.false => Except.error (MailboxAdmissionError.WrongAuthority) | Bool.true => (match mailboxGateWrongAudience (state) (policy) (proof) with | Bool.false => Except.error (MailboxAdmissionError.WrongAudience) | Bool.true => (match mailboxGateOperationDenied (policy) (proof) with | Bool.false => Except.error (MailboxAdmissionError.OperationDenied) | Bool.true => (match mailboxGateWrongOperation (state) (proof) with | Bool.false => Except.error (MailboxAdmissionError.WrongOperation) | Bool.true => (match mailboxGateWrongAccount (state) (proof) with | Bool.false => Except.error (MailboxAdmissionError.WrongAccount) | Bool.true => (match mailboxGateStaleRevision (state) (proof) with | Bool.false => Except.error (MailboxAdmissionError.StaleRevision) | Bool.true => (match mailboxGateStaleEpoch (state) (proof) with | Bool.false => Except.error (MailboxAdmissionError.StaleEpoch) | Bool.true => (match mailboxGateWrongCredential (state) (proof) with | Bool.false => Except.error (MailboxAdmissionError.WrongCredential) | Bool.true => (match mailboxGateWrongAuthorization (state) (proof) with | Bool.false => Except.error (MailboxAdmissionError.WrongAuthorization) | Bool.true => (match mailboxGateWrongMailbox (state) (proof) with | Bool.false => Except.error (MailboxAdmissionError.WrongMailbox) | Bool.true => (match mailboxGateWrongCandidate (state) (proof) with | Bool.false => Except.error (MailboxAdmissionError.WrongCandidate) | Bool.true => (match mailboxGateWrongChallenge (state) (proof) with | Bool.false => Except.error (MailboxAdmissionError.WrongChallenge) | Bool.true => (match mailboxGateWrongNonce (state) (proof) with | Bool.false => Except.error (MailboxAdmissionError.WrongNonce) | Bool.true => (match mailboxGateWrongIntentTime (state) (proof) with | Bool.false => Except.error (MailboxAdmissionError.WrongIntentTime) | Bool.true => (match mailboxGateInvalidTime (state) (now) with | Bool.false => Except.error (MailboxAdmissionError.InvalidTime) | Bool.true => (match mailboxGateFutureProof (proof) (now) with | Bool.false => Except.error (MailboxAdmissionError.FutureProof) | Bool.true => (match mailboxGateProofBeforeChallenge (state) (proof) with | Bool.false => Except.error (MailboxAdmissionError.ProofBeforeChallenge) | Bool.true => (match mailboxGateExpiredProof (proof) (now) with | Bool.false => Except.error (MailboxAdmissionError.ExpiredProof) | Bool.true => (match mailboxGateExpiredChallenge (state) (now) with | Bool.false => Except.error (MailboxAdmissionError.ExpiredChallenge) | Bool.true => (match mailboxGateStaleProof (policy) (proof) (now) with | Bool.false => Except.error (MailboxAdmissionError.StaleProof) | Bool.true => (match mailboxGateRevisionExhausted (state) with | Bool.false => Except.error (MailboxAdmissionError.RevisionExhausted) | Bool.true => (match mailboxGateEpochExhausted (state) (proof) with | Bool.false => Except.error (MailboxAdmissionError.EpochExhausted) | Bool.true => mailboxCheckExistingBinding (state) (proof))))))))))))))))))))))))))))))

end PrismPM.Foundation.Sec.V1.MailboxAdmission
