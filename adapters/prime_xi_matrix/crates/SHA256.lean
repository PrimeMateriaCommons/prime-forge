import ADR.SHA256

/-!
# Foundations SHA-256 Re-export

Re-exports pure-Lean SHA-256 from `ADR.SHA256` into the `Multiplicity.SHA256` and `Foundations.SHA256` namespaces.
-/

namespace Foundations.SHA256

export ADR.SHA256 (sha256 sha256String pad K rotr ch maj sigma0 sigma1 gamma0 gamma1)

end Foundations.SHA256

namespace Multiplicity.SHA256

export ADR.SHA256 (sha256 sha256String)

end Multiplicity.SHA256
