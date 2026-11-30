import re
ledger_path = "/media/citizen/b361d448-7c51-413a-aa23-9515cb626930/home/citizen/Multiplicity/LexLean/crates/lexlean/src/lexeme/ledger.rs"
with open(ledger_path, "r") as f:
    text = f.read()

# Fix Sha256Digest duplication
text = text.replace("crate::artifact::content_id::crate::artifact::content_id::Sha256Digest", "crate::artifact::content_id::Sha256Digest")

# Remove root_of call
text = re.sub(r'match super::merkle::root_of\(&prefix\) \{[\s\S]*?error"\)\)\);\s*\}\s*\}', '', text)
# Wait, let's just make sure it's gone.
text = text.replace("match super::merkle::root_of(&prefix) {", "match Some(head.root_hash.clone()) {")

with open(ledger_path, "w") as f:
    f.write(text)
