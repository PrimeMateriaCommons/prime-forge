import os
import re
import shutil

papers_dir = '/media/citizen/b361d448-7c51-413a-aa23-9515cb626930/home/citizen/Multiplicity/uor-foundry/papers'
out_dir = '/media/citizen/b361d448-7c51-413a-aa23-9515cb626930/home/citizen/Multiplicity/uor-foundry/Governance/ADR/accepted'

os.makedirs(out_dir, exist_ok=True)

files = sorted(os.listdir(papers_dir))
seq = 1

for file in files:
    if file.startswith('.'): continue
    
    # clean name
    base_name = os.path.splitext(file)[0]
    clean_name = re.sub(r'[^a-zA-Z0-9]+', '-', base_name).strip('-').lower()
    
    adr_name = f"ADR-{seq:04d}-{clean_name}.md"
    adr_path = os.path.join(out_dir, adr_name)
    
    title = base_name.replace('_', ' ')
    
    with open(adr_path, 'w') as f:
        f.write(f"# ADR {seq:04d}: {title}\n\n")
        f.write("## Status\nAccepted\n\n")
        f.write("## Context\n")
        f.write(f"This Architecture Decision Record formally adopts the source document: `{file}`.\n\n")
        f.write("## Decision\n")
        f.write("Adopt the specifications, models, and recommendations detailed in the source document as part of the operating governance framework.\n\n")
        f.write("## Consequences\n")
        f.write("The exact mechanisms and constraints are bound to the text of the source document.\n")
    
    seq += 1

print(f"Successfully converted {seq - 1} files to ADRs in {out_dir}")
