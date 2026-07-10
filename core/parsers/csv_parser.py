import pandas as pd
from pathlib import Path

# Parse CSV files and return text content.
def read_csv(filepath: Path) -> str:
    df = pd.read_csv(filepath)
    rows = []
    for _, row in df.iterrows():
        row_text = " | ".join(f"{col}: {val}" for col, val in row.items())
        rows.append(row_text)
    return "\n".join(rows)