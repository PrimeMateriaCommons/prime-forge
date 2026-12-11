import os
import re

adr_dir = 'packages/Foundry/docs/adr/completed/'
files = sorted(os.listdir(adr_dir))

out = []
out.append("import ADR.Core\n")
out.append("/-!")
out.append("# Mass Migrated ADR Registry")
out.append("Instantiations of the core ADR structures for all migrated ADRs.")
out.append("-/")
out.append("namespace ADR.MigratedDocs\n")
out.append("open ADR\n")

registry = []

for file in files:
    if not file.endswith('.md'):
        continue
    
    # Try to extract an ADR number
    m = re.match(r'^ADR-0*(\d+).*?\.md$', file)
    if not m:
        # fallback
        m = re.search(r'0*(\d+)', file)
        if not m:
            continue
    
    adr_id = m.group(1)
    if not adr_id.isdigit(): continue
    if int(adr_id) > 1000: continue # ignore weird ones
    
    # Format the ID to be 4 digits string but variable name ADRXXXX
    adr_id_str = f"{int(adr_id):04d}"
    var_name = f"ADR{adr_id_str}"
    
    # Avoid duplicates
    if var_name in registry:
        continue
        
    filepath = os.path.join(adr_dir, file)
    try:
        with open(filepath, 'r', encoding='utf-8') as f:
            content = f.read()
    except Exception:
        continue
        
    title = file.replace('.md', '').replace('"', '\\"')
    
    # Try to find title in content
    title_m = re.search(r'^#\s*(.*?)$', content, re.MULTILINE)
    if title_m:
        title = title_m.group(1).strip().replace('"', '\\"')
        
    out.append(f"def prop_{adr_id_str}_main := PropTerm.atom \"{title}\"")
    
    out.append(f"@[adr]")
    out.append(f"def {var_name} : ADR := {{")
    out.append(f"  id := \"{adr_id_str}\"")
    out.append(f"  title := \"{title}\"")
    out.append(f"  status := .Accepted")
    out.append(f"  context := \"Migrated from {file}\"")
    out.append(f"  decision := \"Migrated from {file}\"")
    out.append(f"  consequences := [\"{title}\"]")
    out.append(f"  supersedes := none")
    out.append(f"  links := [{{ uri := \"docs/adr/completed/{file}\", kind := .SpecificationDoc, description := \"Original Document\" }}]")
    out.append(f"}}\n")
    
    registry.append(var_name)

out.append(f"def MigratedRegistry : List ADR := [{', '.join(registry)}]\n")
out.append("end ADR.MigratedDocs")

with open('packages/Foundry/ADR/MigratedDocs.lean', 'w', encoding='utf-8') as f:
    f.write('\n'.join(out))

print("MigratedDocs.lean generated.")
