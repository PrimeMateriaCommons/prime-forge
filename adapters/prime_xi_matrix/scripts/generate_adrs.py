import os
import re

adr_dir = 'packages/Foundry/docs/adr/completed/'
files = sorted(os.listdir(adr_dir))

out = []
out.append("/-!")
out.append("# ADR Registry Examples")
out.append("Instantiations of the core ADR structures for all accepted ADRs.")
out.append("-/")
out.append("import ADR.Core\n")
out.append("namespace ADR.Examples\n")
out.append("open ADR\n")

registry = []

for file in files:
    if not file.endswith('.md'):
        continue
    
    filepath = os.path.join(adr_dir, file)
    with open(filepath, 'r', encoding='utf-8') as f:
        content = f.read()
    
    # Extract ID from filename
    m = re.match(r'^(\d+)-(.*)\.md$', file)
    if not m:
        continue
    
    adr_id = m.group(1)
    # Remove leading zeros but keep at least 4 digits for the variable name
    var_name = f"ADR{adr_id}"
    
    # Extract Title
    title = m.group(2).replace('"', '\\"')
    
    # Look for a title in the content
    title_m = re.search(r'^#\s*ADR-\d+:\s*(.*?)$', content, re.MULTILINE)
    if title_m:
        title = title_m.group(1).strip().replace('"', '\\"')
        
    out.append(f"def prop_{adr_id}_main := PropToken.atom \"{title}\"")
    
    out.append(f"@[adr]")
    out.append(f"def {var_name} : ADR := {{")
    out.append(f"  id := \"{adr_id}\"")
    out.append(f"  title := \"{title}\"")
    out.append(f"  status := .Accepted")
    out.append(f"  context := [prop_{adr_id}_main]")
    out.append(f"  decision := [prop_{adr_id}_main]")
    out.append(f"  consequences := [prop_{adr_id}_main]")
    out.append(f"  supersedes := none")
    out.append(f"  links := [{{ relation := \"Source File\", target := \"docs/adr/accepted/{file}\" }}]")
    out.append(f"  entailment_proof := by")
    out.append(f"    intro c hc")
    out.append(f"    rcases hc with rfl")
    out.append(f"    left")
    out.append(f"    rfl")
    out.append(f"}}\n")
    
    registry.append(var_name)

out.append(f"def Registry : List ADR := [{', '.join(registry)}]\n")
out.append("end ADR.Examples")

with open('packages/Foundry/ADR/ADR/Examples.lean', 'w', encoding='utf-8') as f:
    f.write('\n'.join(out))

print("Examples.lean generated.")
