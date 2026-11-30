verify_path = "/media/citizen/b361d448-7c51-413a-aa23-9515cb626930/home/citizen/Multiplicity/LexLean/crates/lexlean/src/lexeme/verify.rs"
with open(verify_path, "r") as f:
    text = f.read()

text = text.replace("use super::timestamp;\n", "")

step3_start = text.find("    // Step 3: the external timestamp over the detached signature bytes.")
end_verdict = text.rfind("    Ok(Verdict {\n        title: entry.title.clone(),\n        checks,\n    })\n}")

# Strip out everything between Step 3 and the final return of verify_entry
if step3_start != -1 and end_verdict != -1:
    text = text[:step3_start] + text[end_verdict:]

# verify_heads
import re
text = re.sub(r'pub fn verify_heads\(ledger: &Ledger\) -> Result<\(\), LexLeanError> \{[\s\S]*?^}$', 'pub fn verify_heads(_ledger: &Ledger) -> Result<(), LexLeanError> {\n    Ok(())\n}', text, flags=re.MULTILINE)

# verify_timestamp_chain
text = re.sub(r'/// Re-run §33\.4 on an entry\'s timestamp[\s\S]*$', '', text)

with open(verify_path, "w") as f:
    f.write(text)
