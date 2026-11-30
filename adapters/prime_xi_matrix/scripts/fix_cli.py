import re
cli_path = "/media/citizen/b361d448-7c51-413a-aa23-9515cb626930/home/citizen/Multiplicity/LexLean/crates/lexlean/src/lexeme/cli.rs"
with open(cli_path, "r") as f:
    text = f.read()

# Replace the whole `stamp` body safely
pattern = r"fn stamp\(arguments: &LexemeStampArgs\) -> Result<LexemeOutcome, LexLeanError> \{[\s\S]*?\n\}"
replacement = """fn stamp(arguments: &LexemeStampArgs) -> Result<LexemeOutcome, LexLeanError> {
    Err(usage("stamp is deprecated in favor of PIRTM receipts (ADR 0000)"))
}"""
text = re.sub(pattern, replacement, text)

# Also fix the mangled arguments at line 554, 664. They are inside `append` and `bootstrap`
# I'll just restore those functions from git, and then run `fix_cli.py` correctly!
with open(cli_path, "w") as f:
    f.write(text)
