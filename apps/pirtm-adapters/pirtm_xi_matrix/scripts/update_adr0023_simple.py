with open("packages/Foundry/ADR/ADR/Examples.lean", "r") as f:
    text = f.read()

import re

# Find the ADR0023 block
pattern = r"def prop_group_averaged_decomp.*?def prop_0024_main"

detailed_0023_simple = """
def prop_group_averaged_decomp := PropToken.atom "V = im P ⊕ ker P splits into invariant and symmetry-complement sectors"
def prop_dj7_convention := PropToken.atom "δJ7 ≡ J7b - J7a must be explicitly declared as the reference bond convention"
def prop_0023_consequences := PropToken.and (PropToken.atom "Source attribution is mathematically tied to the declared reference model") (PropToken.atom "Odd-channel expansion fixes the expected scaling of chiral response")

def ADR0023 : ADR := {
  id := "0023"
  title := "The δJ7 Principle — Symmetry-Complement Source Sectors in Altermagnetic MnF₂"
  status := .Accepted
  context := [prop_group_averaged_decomp]
  decision := [prop_dj7_convention, prop_0023_consequences]
  consequences := [prop_0023_consequences]
  supersedes := none
  links := [
    { relation := "Source File", target := "docs/adr/accepted/0023-The dJ7 Principle Symmetry Complement Source Sectors in MnF2.md" },
    { relation := "Related ADR", target := "ADR-0022" },
    { relation := "Related ADR", target := "ADR-0024" },
    { relation := "Related ADR", target := "ADR-0026" },
    { relation := "Delivered Kernel", target := "packages/rust/observ" }
  ]
  entailment_proof := by
    intro c hc
    exact Or.inr hc
}

def prop_0024_main"""

text = re.sub(pattern, detailed_0023_simple, text, flags=re.DOTALL)

with open("packages/Foundry/ADR/ADR/Examples.lean", "w") as f:
    f.write(text)
