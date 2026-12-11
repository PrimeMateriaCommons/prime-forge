import re
cli_path = "/media/citizen/b361d448-7c51-413a-aa23-9515cb626930/home/citizen/Multiplicity/LexLean/crates/lexlean/src/lexeme/cli.rs"
with open(cli_path, "r") as f:
    text = f.read()

text = text.replace("appended\n                0,", "0,")
text = text.replace("appended\n                 \"-\".to_owned()", ' "-".to_owned() ')
text = text.replace("appended\n                    0,", "0,")
text = text.replace("appended\n                    \"-\".to_owned()", ' "-".to_owned() ')

with open(cli_path, "w") as f:
    f.write(text)
