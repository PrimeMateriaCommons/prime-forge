import os
import re

entry_path = "/media/citizen/b361d448-7c51-413a-aa23-9515cb626930/home/citizen/Multiplicity/LexLean/crates/lexlean/src/lexeme/entry.rs"
with open(entry_path, "r") as f:
    content = f.read()

# Remove imports
content = re.sub(r'use super::timestamp::Timestamp;\n', '', content)

# Remove fields from Entry struct
content = re.sub(r'\s*/// The external time anchor, when one was obtained\.\n\s*pub timestamp: Option<Timestamp>,\n', '\n', content)
content = re.sub(r'\s*/// The §33\.5 inclusion proof, filled in when the entry is appended\.\n\s*pub inclusion: Option<Inclusion>,\n', '\n', content)

# Remove from empty/new init
content = re.sub(r'\s*timestamp: None,\n\s*inclusion: None,\n', '\n', content)

# Remove setter methods
content = re.sub(r'\s*/// Attach the external time anchor\.\n\s*pub fn with_timestamp\(&mut self, timestamp: Timestamp\) \{\n\s*self\.timestamp = Some\(timestamp\);\n\s*\}\n', '\n', content)
content = re.sub(r'\s*/// Attach the inclusion proof produced by appending the entry\.\n\s*pub fn with_inclusion\(&mut self, inclusion: Inclusion\) \{\n\s*self\.inclusion = Some\(inclusion\);\n\s*\}\n', '\n', content)

# Remove from to_json
content = re.sub(r'\s*if let Some\(timestamp\) = &self\.timestamp \{\n\s*object\.push\(\("timestamp", timestamp\.to_json\(\)\)\);\n\s*\}\n\s*if let Some\(inclusion\) = &self\.inclusion \{\n\s*object\.push\(\("inclusion", inclusion\.to_json\(\)\)\);\n\s*\}\n', '\n', content)

# Remove from from_json
content = re.sub(r'\s*let timestamp = match object\.get\("timestamp"\) \{\n\s*Some\(value\) => Some\(super::timestamp::Timestamp::from_json\(value\)\?\),\n\s*None => None,\n\s*\};\n', '\n        let timestamp = None;\n', content)

content = re.sub(r'\s*let inclusion = match object\.get\("inclusion"\) \{[\s\S]*?\s*None => None,\n\s*\};\n', '\n        let inclusion = None;\n', content)

# But wait, from_json returns an Entry which no longer has these fields, so we need to remove them from the struct instantiation at the end of from_json as well.
content = re.sub(r'\s*timestamp,\n\s*inclusion,\n', '\n', content)

# And remove the let timestamp = None; let inclusion = None; we just added
content = re.sub(r'\s*let timestamp = None;\n', '\n', content)
content = re.sub(r'\s*let inclusion = None;\n', '\n', content)

with open(entry_path, "w") as f:
    f.write(content)
