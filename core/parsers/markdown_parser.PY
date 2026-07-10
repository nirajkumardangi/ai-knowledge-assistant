from pathlib import Path

# Parse Markdown files and return text content.
def read_markdown(filepath: Path) -> str:
    return filepath.read_text(encoding="utf-8", errors="ignore")