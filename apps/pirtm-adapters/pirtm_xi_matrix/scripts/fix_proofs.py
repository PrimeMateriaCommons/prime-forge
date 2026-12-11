with open("packages/Foundry/ADR/ADR/Proofs.lean", "r") as f:
    text = f.read()

text = text.replace("def ValidTransition (from_status to_status : ADRStatus) : Prop :=", "def ValidTransition (from_status to_status : ADRStatus) : Bool :=")
text = text.replace("=> True", "=> true")
text = text.replace("=> False", "=> false")
text = text.replace("theorem accepted_immutability (next : ADRStatus) (h : ValidTransition .Accepted next) :", "theorem accepted_immutability (next : ADRStatus) (h : ValidTransition .Accepted next = true) :")
# In the cases, it might be slightly different now. Let's just fix it.

with open("packages/Foundry/ADR/ADR/Proofs.lean", "w") as f:
    f.write(text)
