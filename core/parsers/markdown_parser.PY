from pathlib import Path

# read markdown files and return the text content as a string.
def read_markdown(filepath: Path) -> str:
    return filepath.read_text(
        encoding="utf-8",
        errors="ignore"
    )