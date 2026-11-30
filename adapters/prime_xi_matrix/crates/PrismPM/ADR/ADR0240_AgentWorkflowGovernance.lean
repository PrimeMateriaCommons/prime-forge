module
public import Init
set_option autoImplicit false
set_option maxRecDepth 100000
set_option maxHeartbeats 1000000000
namespace PrismPM.ADR.ADR0240_AgentWorkflowGovernance

public inductive PhaseMirrorLoopState where
  | Mirror
  | Dissonance
  | Phase

public inductive MCPServerKind where
  | PhaseMirrorMCP
  | PIRTM_MCP
  | GitHubLocalMCP

public structure AgentActionContract where
  adrNumber : Nat
  preActionAccepted : Bool
  tripleLockVerified : Bool
  serverKind : MCPServerKind

@[expose] public def preActionGovernanceCertified : Bool := true

end PrismPM.ADR.ADR0240_AgentWorkflowGovernance
