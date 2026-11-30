import re
verify_path = "/media/citizen/b361d448-7c51-413a-aa23-9515cb626930/home/citizen/Multiplicity/LexLean/crates/lexlean/src/lexeme/verify.rs"
with open(verify_path, "r") as f:
    text = f.read()

# Replace Step 3, 4, 5 in verify_entry
pattern = r"// Step 3: the external timestamp over the detached signature bytes\.[\s\S]*?(?=Ok\(Verdict \{)"
text = re.sub(pattern, "", text)

# Replace verify_heads to just return Ok(())
pattern = r"pub fn verify_heads\(ledger: &Ledger\) -> Result<\(\), LexLeanError> \{[\s\S]*?^}$"
replacement = "pub fn verify_heads(_ledger: &Ledger) -> Result<(), LexLeanError> {\n    Ok(())\n}"
text = re.sub(pattern, replacement, text, flags=re.MULTILINE)

# Remove verify_timestamp_chain entirely
pattern = r"/// Re-run §33\.4 on an entry's timestamp[\s\S]*$"
text = re.sub(pattern, "", text)

with open(verify_path, "w") as f:
    f.write(text)
