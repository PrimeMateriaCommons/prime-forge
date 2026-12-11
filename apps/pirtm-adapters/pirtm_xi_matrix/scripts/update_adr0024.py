with open("packages/Foundry/ADR/ADR/Examples.lean", "r") as f:
    text = f.read()

import re

# Find the ADR0024 block
pattern = r"def prop_0024_main.*?def prop_0025_main"

detailed_0024 = """
def prop_readout_multiplication := PropToken.atom "Weak sources need engineered readout multiplication to increase measurement derivative"
def prop_walsh_hadamard_contrast := PropToken.atom "Measured response is decomposed into exact Walsh-Hadamard factorial contrasts over binary design coordinates"
def prop_path_consistency_gate := PropToken.atom "Path-consistency gate tests hysteresis and preparation drift as violations of involution group interpretation"
def prop_0024_consequences := PropToken.and (PropToken.atom "Weak-exchange readouts become certifiably signed and falsifiable") (PropToken.atom "Resolves few-µeV scale by gain in transduction, not coefficient amplification")

def ADR0024 : ADR := {
  id := "0024"
  title := "Reversal-Space Tomography of Weak Altermagnetic Exchange in MnF₂"
  status := .Accepted
  context := [prop_readout_multiplication]
  decision := [prop_walsh_hadamard_contrast, prop_path_consistency_gate, prop_0024_consequences]
  consequences := [prop_0024_consequences]
  supersedes := none
  links := [
    { relation := "Source File", target := "docs/adr/accepted/0024-Reversal Space Tomography of Weak Altermagnetic Exchange in MnF2.md" },
    { relation := "Related ADR", target := "ADR-0022" },
    { relation := "Related ADR", target := "ADR-0023" },
    { relation := "Related ADR", target := "ADR-0027" },
    { relation := "Related ADR", target := "ADR-0028" },
    { relation := "Delivered Kernel", target := "packages/rust/observ" }
  ]
  entailment_proof := by
    intro c hc
    apply Or.inr
    exact List.Mem.tail _ (List.Mem.tail _ hc)
}

def prop_0025_main"""

text = re.sub(pattern, detailed_0024, text, flags=re.DOTALL)

with open("packages/Foundry/ADR/ADR/Examples.lean", "w") as f:
    f.write(text)
