import os
import zipfile
import xml.etree.ElementTree as ET
import subprocess

papers_dir = '/media/citizen/b361d448-7c51-413a-aa23-9515cb626930/home/citizen/Multiplicity/uor-foundry/papers'
adr_dir = '/media/citizen/b361d448-7c51-413a-aa23-9515cb626930/home/citizen/Multiplicity/uor-foundry/Governance/ADR/accepted'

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

files = [f for f in sorted(os.listdir(papers_dir)) if not f.startswith('.')]
adr_files = [f for f in sorted(os.listdir(adr_dir)) if not f.startswith('.')]

for paper_file, adr_file in zip(files, adr_files):
    paper_path = os.path.join(papers_dir, paper_file)
    adr_path = os.path.join(adr_dir, adr_file)
    
    ext = os.path.splitext(paper_file)[1].lower()
    if ext == '.docx':
        text = extract_docx(paper_path)
    elif ext == '.pdf':
        text = extract_pdf(paper_path)
    else:
        text = f"Unsupported file format: {ext}"
        
    with open(adr_path, 'a') as f:
        f.write("\n## Semantic Payload\n")
        f.write("```text\n")
        
        # Guard against absurdly large files breaking markdown parsers
        if text and len(text) > 500000:
            f.write(text[:500000])
            f.write("\n\n[Payload truncated at 500,000 characters due to excessive length]\n")
        elif text:
            f.write(text)
        else:
            f.write("[No parseable text extracted]")
        
        f.write("\n```\n")

print(f"Extracted and injected text for {len(files)} records.")
