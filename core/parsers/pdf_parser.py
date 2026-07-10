import fitz
from pathlib import Path

# Parse PDF files and return text content.
def read_pdf(filepath: Path) -> str:
    doc = fitz.open(filepath)
    text = "\n".join(page.get_text() for page in doc)
    doc.close()
    return text
