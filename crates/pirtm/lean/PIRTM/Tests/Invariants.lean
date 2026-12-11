import PIRTM.Invariants.WitnessBijection
import PIRTM.Invariants.EnvelopeIntegrity
import PIRTM.Invariants.SignatureValidity
import PIRTM.Invariants.ContractivityBound

namespace PIRTM.Tests

open PIRTM.Invariants

theorem witness_bijection_compiles :
    Bijective witnessToTypeImage :=
  pirtm_witness_bijection

theorem envelope_integrity_compiles :
    ∀ env : Envelope, verifyEnvelope env = true →
      env.modelDigest = PIRTM.Core.modeledSeal env.expr env.primeRegistry :=
  pirtm_envelope_integrity

theorem signature_validity_compiles :
    ∀ sig : Signature, ∀ messageModel : String,
      verifySignatureModel sig messageModel = some expectedPublicKey →
      sig.recoveredPublicKey = expectedPublicKey :=
  pirtm_signature_validity

theorem contractivity_compiles :
    spectralNorm1 pirtmTransitionMatrix < MATRIX_SCALE :=
  pirtm_contractivity_bound

end PIRTM.Tests
