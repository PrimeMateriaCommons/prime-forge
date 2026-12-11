import os

adr_dir = '/media/citizen/b361d448-7c51-413a-aa23-9515cb626930/home/citizen/Multiplicity/uor-foundry/Governance/ADR/accepted'
all_files = sorted(os.listdir(adr_dir))

fixed = 0
for file in all_files:
    if not file.endswith('.md'): continue
    filepath = os.path.join(adr_dir, file)
    try:
        with open(filepath, 'r', encoding='utf-8') as f:
            content = f.read()
            
        if "\n## Semantic Payload\n" in content:
            original = content.split("\n## Semantic Payload\n")[0]
            with open(filepath, 'w', encoding='utf-8') as f:
                f.write(original)
            fixed += 1
    except Exception as e:
        print(f"Skipping {file}: {e}")

print(f"Fixed {fixed} files by removing incorrect semantic payloads.")
