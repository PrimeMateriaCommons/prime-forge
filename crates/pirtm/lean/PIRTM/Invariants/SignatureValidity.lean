import PIRTM.Core.Types

namespace PIRTM.Invariants

structure PublicKey where
  x : String
  y : String
  deriving Repr, DecidableEq

structure Signature where
  r : String
  s : String
  recoveryId : Nat
  recoveredPublicKey : PublicKey
  verifierAccepted : Bool

def expectedPublicKey : PublicKey :=
  { x := "expected_x_coordinate", y := "expected_y_coordinate" }

def verifySignatureModel (sig : Signature) (_messageModel : String) : Option PublicKey :=
  if sig.verifierAccepted then some sig.recoveredPublicKey else none

theorem pirtm_signature_validity :
    ∀ sig : Signature, ∀ messageModel : String,
      verifySignatureModel sig messageModel = some expectedPublicKey →
      sig.recoveredPublicKey = expectedPublicKey := by
  intro sig messageModel h
  simp [verifySignatureModel] at h
  exact h.2

theorem pirtm_signature_acceptance :
    ∀ sig : Signature, ∀ messageModel : String,
      verifySignatureModel sig messageModel = some expectedPublicKey →
      sig.verifierAccepted = true := by
  intro sig messageModel h
  simp [verifySignatureModel] at h
  exact h.1

end PIRTM.Invariants
