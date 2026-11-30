with open("packages/Foundry/ADR/ADR/Examples.lean", "r") as f:
    text = f.read()

import re

# Find the ADR0023 block
pattern = r"def prop_0023_main.*?end ADR\.Examples"

detailed_0023 = """
def prop_group_averaged_decomp := PropToken.atom "V = im P ⊕ ker P splits into invariant and symmetry-complement sectors"
def prop_dj7_convention := PropToken.atom "δJ7 ≡ J7b - J7a must be explicitly declared as the reference bond convention"
def prop_source_attribution_tied := PropToken.atom "Source attribution is mathematically tied to the declared reference model, preventing tautological complement definitions"
def prop_odd_channel_expansion := PropToken.atom "Odd-channel expansion fixes the expected scaling of chiral response"

def ADR0023 : ADR := {
  id := "0023"
  title := "The δJ7 Principle — Symmetry-Complement Source Sectors in Altermagnetic MnF₂"
  status := .Accepted
  context := [prop_group_averaged_decomp]
  decision := [prop_dj7_convention, prop_source_attribution_tied, prop_odd_channel_expansion]
  consequences := [prop_source_attribution_tied, prop_odd_channel_expansion]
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
    cases hc with
    | inl h => right; left; exact h
    | inr h => cases h with
               | inl h2 => right; right; left; exact h2
               | inr h2 => contradiction
}

def prop_0024_main := PropToken.atom "Reversal-Space Tomography of Weak Altermagnetic Exchange in MnF₂"

def ADR0024 : ADR := {
  id := "0024"
  title := "Reversal-Space Tomography of Weak Altermagnetic Exchange in MnF₂"
  status := .Accepted
  context := [prop_0024_main]
  decision := [prop_0024_main]
  consequences := [prop_0024_main]
  supersedes := none
  links := [{ relation := "Source File", target := "docs/adr/accepted/0024-Reversal Space Tomography of Weak Altermagnetic Exchange in MnF2.md" }]
  entailment_proof := by
    intro c hc
    exact Or.inl hc
}

def prop_0025_main := PropToken.atom "Static Multipolar Order and Dynamical Chiral Response — Probe–Tensor Correspondence in MnF₂"

def ADR0025 : ADR := {
  id := "0025"
  title := "Static Multipolar Order and Dynamical Chiral Response — Probe–Tensor Correspondence in MnF₂"
  status := .Accepted
  context := [prop_0025_main]
  decision := [prop_0025_main]
  consequences := [prop_0025_main]
  supersedes := none
  links := [{ relation := "Source File", target := "docs/adr/accepted/0025-Static Multipolar Order and Dynamical Chiral Response in MnF2.md" }]
  entailment_proof := by
    intro c hc
    exact Or.inl hc
}

def prop_0026_main := PropToken.atom "Symmetry-Complement Coordinates Across Altermagnets — Cross-Material Falsification"

def ADR0026 : ADR := {
  id := "0026"
  title := "Symmetry-Complement Coordinates Across Altermagnets — Cross-Material Falsification"
  status := .Accepted
  context := [prop_0026_main]
  decision := [prop_0026_main]
  consequences := [prop_0026_main]
  supersedes := none
  links := [{ relation := "Source File", target := "docs/adr/accepted/0026-Symmetry Complement Coordinates Across Altermagnets.md" }]
  entailment_proof := by
    intro c hc
    exact Or.inl hc
}

def prop_0027_main := PropToken.atom "When Null Does Not Mean Absent — Measurement-Map Geometry and Null–Witness Duality"

def ADR0027 : ADR := {
  id := "0027"
  title := "When Null Does Not Mean Absent — Measurement-Map Geometry and Null–Witness Duality"
  status := .Accepted
  context := [prop_0027_main]
  decision := [prop_0027_main]
  consequences := [prop_0027_main]
  supersedes := none
  links := [{ relation := "Source File", target := "docs/adr/accepted/0027-When Null Does Not Mean Absent Measurement Map Geometry.md" }]
  entailment_proof := by
    intro c hc
    exact Or.inl hc
}

def prop_0028_main := PropToken.atom "Target-First Observability Calculus — Admissible Ambiguity and Dual Obstructions"

def ADR0028 : ADR := {
  id := "0028"
  title := "Target-First Observability Calculus — Admissible Ambiguity and Dual Obstructions"
  status := .Accepted
  context := [prop_0028_main]
  decision := [prop_0028_main]
  consequences := [prop_0028_main]
  supersedes := none
  links := [{ relation := "Source File", target := "docs/adr/accepted/0028-Target First Observability Calculus with Admissible Ambiguity.md" }]
  entailment_proof := by
    intro c hc
    exact Or.inl hc
}

def Registry : List ADR := [ADR0013, ADR0014, ADR0015, ADR0016, ADR0017, ADR0018, ADR0019, ADR0020, ADR0021, ADR0022, ADR0023, ADR0024, ADR0025, ADR0026, ADR0027, ADR0028]

end ADR.Examples
"""

text = re.sub(r"def prop_0023_main.*?end ADR\.Examples", detailed_0023, text, flags=re.DOTALL)

with open("packages/Foundry/ADR/ADR/Examples.lean", "w") as f:
    f.write(text)
