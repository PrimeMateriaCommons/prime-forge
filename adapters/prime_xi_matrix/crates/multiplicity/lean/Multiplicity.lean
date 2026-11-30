import Multiplicity.PrimeMonoid
import Multiplicity.OpenCore
import Multiplicity.Derivation
import Multiplicity.CoreOperator
import Multiplicity.NormBounds
import Multiplicity.SubstrateLawfulness
import Multiplicity.SectorSpecialization
import Multiplicity.MOCRecipes
import Multiplicity.EthicalGuardrails
import Multiplicity.PrismEXPWEH
import Multiplicity.QuiverRep
import Multiplicity.SchurLemma
import Multiplicity.PathAlgebra
import Multiplicity.RamanujanHecke
import Multiplicity.Archivum
import Multiplicity.Representation.WeightSpace
import Multiplicity.Representation.PathAmplitude
import Multiplicity.Representation.VermaBinding
import Multiplicity.SheafObstruction
import Multiplicity.QuantumTunneling.Factorization
import Multiplicity.QuantumTunneling.ShiftControl
import Multiplicity.QuantumTunneling.SpectralMoment
import Multiplicity.MarkovCategory
import Multiplicity.SpectralTriple
import Multiplicity.TropicalGeometry
import Multiplicity.CulturalMath
import Multiplicity.DessinsEnfants
import Multiplicity.TropicalOperator
import Multiplicity.TropicalAdvanced
import Multiplicity.MOC.Core
import Multiplicity.MOC.GeniusWrapper
import Multiplicity.MOC.Transpiler
import Multiplicity.MOC.ThresholdPWEH
import Multiplicity.MOC.HigherOrderCSL
import Multiplicity.MOC.Poseidon2
import Multiplicity.MOC.CNLCompiler
import Multiplicity.MOC.VaultContract

/-!
# Multiplicity Master Library Entrypoint

Master entrypoint for the Multiplicity Lean formal verification framework.
Exports all foundational mathematical structures, prime monoids, recurrence
dynamics, quiver representations, and MOC contracts.
-/

namespace Multiplicity

/-- A multiplicity value quantifies the density of connections of a node -/
abbrev MultiplicityVal := Nat

/-- A node in the directed graph -/
structure Node where
  id : Nat
  multiplicity : MultiplicityVal
  deriving BEq, DecidableEq

/-- An edge between nodes -/
structure Edge where
  source : Node
  target : Node
  deriving BEq, DecidableEq

/-- A directed graph with multiplicity values -/
structure MultiplicityGraph where
  nodes : List Node
  edges : List Edge
  edges_valid : ∀ e ∈ edges, e.source ∈ nodes ∧ e.target ∈ nodes

/-- The degree of a node (number of outgoing edges) -/
def degree (g : MultiplicityGraph) (n : Node) : Nat :=
  (g.edges.filter (fun e => e.source == n)).length

/-- A node is a sink if it has no outgoing edges -/
def isSink (g : MultiplicityGraph) (n : Node) : Prop :=
  degree g n = 0

/-- A node is a source if it has no incoming edges -/
def isSource (g : MultiplicityGraph) (n : Node) : Prop :=
  (g.edges.filter (fun e => e.target == n)).length = 0

end Multiplicity
