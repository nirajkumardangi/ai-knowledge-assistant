import docx2txt
from pathlib import Path

# read docx files using docx2txt and return the text content as a string.
def read_docx(filepath: Path) -> str:
    return docx2txt.process(str(filepath))