/-- PIRTM Invariant Tests -/
/- Compilation tests to verify all invariants are well-formed -/

namespace PIRTM.Tests

open PIRTM.Invariants.WitnessBijection
open PIRTM.Invariants.EnvelopeIntegrity
open PIRTM.Invariants.SignatureValidity
open PIRTM.Invariants.ContractivityBound

/- Test that all theorems are well-typed and compile -/
def test_witness_bijection : True := by
  have h := pirtm_witness_bijection
  trivial

def test_envelope_integrity : True := by
  have h := pirtm_envelope_integrity
  trivial

def test_signature_validity : True := by
  have h := pirtm_signature_validity
  trivial

def test_contractivity_bound : True := by
  have h := pirtm_contractivity_bound
  trivial

def test_general_contractivity : True := by
  have h := pirtm_general_contractivity
  trivial

end PIRTM.Tests