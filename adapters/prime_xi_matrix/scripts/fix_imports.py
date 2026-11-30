import glob
import re

for filepath in glob.glob('packages/Foundry/ADR/**/*.lean', recursive=True):
    with open(filepath, 'r') as f:
        content = f.read()
    
    # Extract all imports
    imports = []
    lines = content.split('\n')
    new_lines = []
    for line in lines:
        if line.startswith('import '):
            imports.append(line)
        else:
            new_lines.append(line)
    
    if imports:
        # Reconstruct with imports at the top
        final_content = '\n'.join(imports) + '\n\n' + '\n'.join(new_lines)
        with open(filepath, 'w') as f:
            f.write(final_content)
