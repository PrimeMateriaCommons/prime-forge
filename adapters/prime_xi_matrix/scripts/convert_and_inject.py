import os
import re
import zipfile
import xml.etree.ElementTree as ET
import subprocess

papers_dir = '/media/citizen/b361d448-7c51-413a-aa23-9515cb626930/home/citizen/Multiplicity/uor-foundry/papers'
out_dir = '/media/citizen/b361d448-7c51-413a-aa23-9515cb626930/home/citizen/Multiplicity/uor-foundry/Governance/ADR/accepted'

def extract_docx(file_path):
    try:
        with zipfile.ZipFile(file_path) as docx:
            xml_content = docx.read('word/document.xml')
        tree = ET.fromstring(xml_content)
        paragraphs = []
        for node in tree.iter():
            if node.tag.endswith('}p'):
                texts = [t.text for t in node.iter() if t.tag.endswith('}t') and t.text]
                if texts:
                    paragraphs.append(''.join(texts))
        return '\n\n'.join(paragraphs)
    except Exception as e:
        return f"Error extracting DOCX: {e}"

def extract_pdf(file_path):
    try:
        result = subprocess.run(['pdftotext', file_path, '-'], capture_output=True, text=True)
        return result.stdout
    except Exception as e:
        return f"Error extracting PDF: {e}"

files = sorted(os.listdir(papers_dir))
seq = 1

generated_files = []

for file in files:
    if file.startswith('.'): continue
    
    base_name = os.path.splitext(file)[0]
    clean_name = re.sub(r'[^a-zA-Z0-9]+', '-', base_name).strip('-').lower()
    
    adr_name = f"ADR-EXTRACTED-{seq:04d}-{clean_name}.md"
    adr_path = os.path.join(out_dir, adr_name)
    generated_files.append(adr_path)
    
    title = base_name.replace('_', ' ')
    paper_path = os.path.join(papers_dir, file)
    
    ext = os.path.splitext(file)[1].lower()
    if ext == '.docx':
        text = extract_docx(paper_path)
    elif ext == '.pdf':
        text = extract_pdf(paper_path)
    else:
        text = f"Unsupported file format: {ext}"
        
    with open(adr_path, 'w', encoding='utf-8') as f:
        f.write(f"# ADR {seq:04d}: {title}\n\n")
        f.write("## Status\nAccepted\n\n")
        f.write("## Context\n")
        f.write(f"This Architecture Decision Record formally adopts the source document: `{file}`.\n\n")
        f.write("## Decision\n")
        f.write("Adopt the specifications, models, and recommendations detailed in the source document as part of the operating governance framework.\n\n")
        f.write("## Consequences\n")
        f.write("The exact mechanisms and constraints are bound to the text of the source document.\n\n")
        
        f.write("## Semantic Payload\n")
        f.write("```text\n")
        if text and len(text) > 500000:
            f.write(text[:500000])
            f.write("\n\n[Payload truncated at 500,000 characters due to excessive length]\n")
        elif text:
            f.write(text)
        else:
            f.write("[No parseable text extracted]")
        f.write("\n```\n")
    
    seq += 1

print(f"Successfully generated and injected {seq - 1} records.")
