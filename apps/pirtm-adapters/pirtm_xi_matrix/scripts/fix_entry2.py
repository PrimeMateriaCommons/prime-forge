import re

entry_path = "/media/citizen/b361d448-7c51-413a-aa23-9515cb626930/home/citizen/Multiplicity/LexLean/crates/lexlean/src/lexeme/entry.rs"
with open(entry_path, "r") as f:
    content = f.read()

content = re.sub(r'\s*stripped\.inclusion = None;\n', '\n', content)
content = re.sub(r'\s*stripped\.timestamp = None;\n', '\n', content) # just in case

with open(entry_path, "w") as f:
    f.write(content)
