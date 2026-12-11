module
public import Init
set_option autoImplicit false
set_option maxRecDepth 100000
set_option maxHeartbeats 1000000000
namespace PrismPM.Foundation.Browser.Application.V1.Model

public inductive RequestedAdapter where
  | Guest (_ : String) (_ : String) (_ : UInt32) (_ : UInt32) (_ : UInt32)
  | Random (_ : UInt32)
  | Digest (_ : UInt32)
  | Sign (_ : String) (_ : String) (_ : UInt32)
  | Verify (_ : String) (_ : UInt32)
  | Store (_ : String) (_ : UInt32) (_ : UInt32) (_ : UInt32)

public structure AcceptanceVector where
  request : ByteArray
  response : ByteArray

public structure RequestedEffect where
  resource : String
  adapter : RequestedAdapter

public structure Durability where
  protocol : String
  resource : String
  head : String
  replayRoot : String
  maxPending : UInt32
  «namespace» : String
  stagingHead : String
  signingResource : String
  credentialSlot : String
  maximumRecords : UInt32

public structure Label where
  id : String
  text : String

public structure BrowserView where
  surface : String
  protocol : String
  title : String
  heading : String
  presentationRoot : String
  maximum : UInt32
  labels : List (Label)

public structure BrowserApplication where
  profile : String
  name : String
  cargoName : String
  cargoVersion : String
  cargoDescription : String
  cargoRepository : String
  cargoHomepage : String
  libraryRoots : List (String)
  acceptanceVectors : List (AcceptanceVector)
  entryRoot : String
  coreContract : String
  requestMaximum : UInt32
  responseMaximum : UInt32
  guestAllocationMaximum : UInt32
  memoryPages : UInt32
  capabilitiesEmpty : Bool
  fatArchive : Bool
  primaryLayer : UInt8
  viewLayer : UInt8
  protocol : String
  requestedEffects : List (RequestedEffect)
  durability : Durability
  view : BrowserView

end PrismPM.Foundation.Browser.Application.V1.Model
