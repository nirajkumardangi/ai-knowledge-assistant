import fitz
from pathlib import Path

# read pdf files using PyMuPDF (fitz) and return the text content as a string.
def read_pdf(filepath: Path) -> str:
    doc = fitz.open(filepath)

    pages = []

    for page in doc:
        pages.append(page.get_text())

    doc.close()
    
    return "\n".join(pages)
