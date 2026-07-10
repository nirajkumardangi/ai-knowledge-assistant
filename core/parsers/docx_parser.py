import docx2txt
from pathlib import Path

# Parse DOCX files and return text content.
def read_docx(filepath: Path) -> str:
    return docx2txt.process(str(filepath))