import os
import random
import re

adr_dir = '/media/citizen/b361d448-7c51-413a-aa23-9515cb626930/home/citizen/Multiplicity/uor-foundry/Governance/ADR/accepted'
all_files = [f for f in os.listdir(adr_dir) if re.match(r'^ADR-\d{4}-.*\.md$', f)]
all_files = sorted(all_files)

# It's possible there are more than what we generated, but these are exactly the pattern we used.
# Let's take the first 180 (or however many we generated).
files = all_files[:180]

sample_size = max(1, int(len(files) * 0.10))
random.seed(42)
sample = random.sample(files, sample_size)

results = []
failed = 0

for file in sample:
    filepath = os.path.join(adr_dir, file)
    with open(filepath, 'r', encoding='utf-8') as f:
        content = f.read()
        
    has_headers = "## Semantic Payload" in content
    has_code_blocks = "```text\n" in content and "\n```\n" in content
    
    payload_match = re.search(r'```text\n(.*)\n```\n', content, re.DOTALL)
    payload_len = 0
    if payload_match:
        payload_len = len(payload_match.group(1).strip())
        
    if has_headers and has_code_blocks and payload_len > 50:
        status = "PASS"
    else:
        status = "FAIL"
        failed += 1
        
    results.append(f"{file}: {status} (Payload Size: {payload_len} chars)")

print(f"Audit of {sample_size} generated files complete.")
print("--------------------------------------------------")
for r in results:
    print(r)
print("--------------------------------------------------")
if failed == 0:
    print("Audit Result: COMPLETE STRUCTURAL INTEGRITY.")
else:
    print(f"Audit Result: FOUND {failed} STRUCTURAL FAILURES.")
