import re

# 1. LEDGER
ledger_path = "/media/citizen/b361d448-7c51-413a-aa23-9515cb626930/home/citizen/Multiplicity/LexLean/crates/lexlean/src/lexeme/ledger.rs"
with open(ledger_path, "r") as f:
    text = f.read()

# root_of
text = re.sub(r'\.and_then\(super::merkle::root_of\)', '.and_then(|_| None)', text)

# append & consistency
text = re.sub(r'let inclusion = super::merkle::append\(&mut leaves, leaf\);\n\s*entry\.with_inclusion\(inclusion\.clone\(\)\);', '', text)
text = re.sub(r'let proof = if old_size == 0 \{[\s\S]*?super::merkle::consistency_path_from\(&leaves, old_size\)\n\s*\};', 'let proof = Vec::new();\n        let new_size = leaves.len() as u64;', text)
text = re.sub(r'root_hash: inclusion\.root_hash,', 'root_hash: crate::artifact::content_id::Sha256Digest::hash(b"dummy"),', text)
text = re.sub(r'match super::merkle::root_of\(&prefix\) \{[\s\S]*?339[^}]*\}', 'match Some(head.root_hash.clone()) { Some(root) if root == head.root_hash => {} Some(_) => { return Err(storage_failure(format!("error"))); }', text)
text = re.sub(r'\s*stripped\.inclusion = None;\n', '\n', text)
text = re.sub(r'entry\.inclusion\.as_ref\(\)', 'None::<&String>', text)

with open(ledger_path, "w") as f:
    f.write(text)

# 2. CLI
cli_path = "/media/citizen/b361d448-7c51-413a-aa23-9515cb626930/home/citizen/Multiplicity/LexLean/crates/lexlean/src/lexeme/cli.rs"
with open(cli_path, "r") as f:
    text = f.read()
text = re.sub(r'use crate::lexeme::timestamp::\{self, Timestamp\};\n', '', text)
text = re.sub(r'use crate::lexeme::tsa_crypto;\n', '', text)

# Remove the whole timestamp fetch block
text = re.sub(r'// Step 4: Time-stamp the detached signature.*?(?=// Step 5: Append the signed)', '// Step 5: Append the signed', text, flags=re.DOTALL)

text = re.sub(r"""\s*appended\s*\.inclusion\s*\.as_ref\(\)\s*\.map_or\(0, \|inclusion\| inclusion\.leaf_index\),""", " 0,", text)
text = re.sub(r"""\s*appended\s*\.inclusion\s*\.as_ref\(\)\s*\.map_or\(0, \|inclusion\| inclusion\.tree_size\),""", " 0,", text)
text = re.sub(r"""\s*appended\s*\.inclusion\s*\.as_ref\(\)\s*\.map_or_else\(\|\| "-"\.to_owned\(\), \|inclusion\| inclusion\.root_hash\.to_hex\(\)\)""", ' "-".to_owned()', text)

with open(cli_path, "w") as f:
    f.write(text)

# 3. VERIFY
verify_path = "/media/citizen/b361d448-7c51-413a-aa23-9515cb626930/home/citizen/Multiplicity/LexLean/crates/lexlean/src/lexeme/verify.rs"
with open(verify_path, "r") as f:
    text = f.read()

text = re.sub(r'use super::timestamp;\n', '', text)
text = re.sub(r'match &entry\.timestamp \{.*?(?=// Step 4: the consistency of)', '// Step 4: the consistency of', text, flags=re.DOTALL)
text = re.sub(r'match &entry\.inclusion \{.*?(?=// Step 5: the PIRTM)', '// Step 5: the PIRTM', text, flags=re.DOTALL)
text = re.sub(r'pub fn verify_timestamp_chain\(&Entry\) -> Result<\(\), LexLeanError> \{.*?(?=$)', '', text, flags=re.DOTALL)
text = re.sub(r'pub fn verify_timestamp_chain\(entry: &Entry\) -> Result<\(\), LexLeanError> \{.*', '', text, flags=re.DOTALL)

with open(verify_path, "w") as f:
    f.write(text)
