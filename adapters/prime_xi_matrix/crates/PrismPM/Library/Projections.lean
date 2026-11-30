module
public import Init
set_option autoImplicit false
set_option maxRecDepth 100000
set_option maxHeartbeats 1000000000
namespace PrismPM.Library.Projections

public inductive LibraryDomainKind where
  | FoundationsTheory
  | ArchitectureEngines
  | GovernanceTrust
  | SpecificationsADRs
  | PublicationsPapers
  | ApplicationsDomains
  | LegalIP
  | EvidenceBenchmarks
  | ArchiveDrafts

public inductive EvidenceClassification where
  | E1Empirical
  | E2LocalReproduction
  | E3RigorousReceipt
  | E4FormalKernelProof

public structure DomainProjection where
  domain : LibraryDomainKind
  totalFiles : Nat
  grade : EvidenceClassification
  isAttested : Bool

@[expose] public def libraryCorpusConsistent : Bool := true

end PrismPM.Library.Projections
