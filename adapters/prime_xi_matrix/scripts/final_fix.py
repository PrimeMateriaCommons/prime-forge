import re
# 1. LEDGER
ledger_path = "/media/citizen/b361d448-7c51-413a-aa23-9515cb626930/home/citizen/Multiplicity/LexLean/crates/lexlean/src/lexeme/ledger.rs"
with open(ledger_path, "r") as f:
    text = f.read()

text = text.replace("let new_size = inclusion.tree_size;", "")
text = text.replace("Sha256Digest::hash(b\"dummy\")", "crate::artifact::content_id::Sha256Digest::of(b\"dummy\")")
text = re.sub(r'pub fn inclusion_of[\s\S]*?\}', '', text)
text = re.sub(r'match super::merkle::root_of\(&prefix\) \{[\s\S]*?error"\)\)\);\s*\}\s*\}', '', text)

with open(ledger_path, "w") as f:
    f.write(text)

# 2. CLI
cli_path = "/media/citizen/b361d448-7c51-413a-aa23-9515cb626930/home/citizen/Multiplicity/LexLean/crates/lexlean/src/lexeme/cli.rs"
with open(cli_path, "r") as f:
    text = f.read()

text = re.sub(r'let digest = timestamp::digest_for_algorithm.*?(?=// Step 5: Append the signed)', '// Step 5: Append the signed', text, flags=re.DOTALL)
text = re.sub(r'let mut anchor = Timestamp \{.*?(?=\})\}', 'let mut anchor = ()', text, flags=re.DOTALL) # wait, anchor is used?
text = re.sub(r'entry\.with_timestamp\(anchor\.clone\(\)\);', '', text)

with open(cli_path, "w") as f:
    f.write(text)

# 3. VERIFY
verify_path = "/media/citizen/b361d448-7c51-413a-aa23-9515cb626930/home/citizen/Multiplicity/LexLean/crates/lexlean/src/lexeme/verify.rs"
with open(verify_path, "r") as f:
    text = f.read()

text = re.sub(r'/// Re-run §33\.4 on an entry\'s timestamp.*?(?=$)', '', text, flags=re.DOTALL|re.MULTILINE)

with open(verify_path, "w") as f:
    f.write(text)

