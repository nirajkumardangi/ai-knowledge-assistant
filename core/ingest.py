"""
core/ingest.py

This module handles the ingestion pipeline:
"""

import json
import re
from datetime import datetime
from pathlib import Path
from core.chunker import chunk_text
from core.parsers.pdf_parser import read_pdf
from core.parsers.docx_parser import read_docx
from core.parsers.markdown_parser import read_markdown
from core.parsers.csv_parser import read_csv
from core.config import RAW_DIR, CHUNKS_FILE as OUTPUT_FILE, CHUNK_SIZE, OVERLAP

# Config
# (imports and configuration parameters loaded from config.py)

# Cleaning
def clean_text(text: str) -> str:
    # Clean extracted text: remove non-printable characters, extra blank lines and collapse spaces.
    text = re.sub(r"[^\x20-\x7E\n\t]", "", text)
    lines = [line.strip() for line in text.splitlines()]
    text = "\n".join(lines)
    text = re.sub(r"\n{3,}", "\n\n", text)
    text = re.sub(r"[ \t]+", " ", text)
    return text.strip()

# Metadata
def load_metadata(filepath: Path) -> dict:
    # Get basic file metadata (title and modification date).
    timestamp = filepath.stat().st_mtime
    file_date = datetime.fromtimestamp(timestamp).strftime("%Y-%m-%d")
    return {
        "title": filepath.stem,
        "date": file_date
    }

# Parser Dispatcher
def extract_text(filepath: Path) -> str | None:
    # Extract raw text content from supported file formats.
    suffix = filepath.suffix.lower()
    if suffix == ".pdf":
        return read_pdf(filepath)
    if suffix == ".docx":
        return read_docx(filepath)
    if suffix in [".md", ".txt"]:
        return read_markdown(filepath)
    if suffix == ".csv":
        return read_csv(filepath)
    return None

# Ingestion
def ingest_all(skip_sources: set[str] | None = None) -> list[dict]:
    # Ingest, clean, and chunk documents found in the raw directory, skipping already-indexed sources.
    all_chunks = []
    processed_files, skipped_files, failed_files = 0, 0, 0

    print("Starting ingestion...")
    print(f"Source: {RAW_DIR}")

    for filepath in sorted(RAW_DIR.rglob("*")):
        if not filepath.is_file():
            continue

        if skip_sources and filepath.name in skip_sources:
            print(f"[SKIP] Already indexed: {filepath.name}")
            skipped_files += 1
            continue

        try:
            text = extract_text(filepath)
        except Exception as e:
            print(f"[ERROR] Failed to parse {filepath.name}: {e}")
            failed_files += 1
            continue

        if text is None:
            print(f"[SKIP] Unsupported file: {filepath.name}")
            skipped_files += 1
            continue
        
        text = clean_text(text)
        if not text:
            print(f"[SKIP] Empty file: {filepath.name}")
            skipped_files += 1
            continue

        metadata = load_metadata(filepath)
        chunks = chunk_text(text=text, chunk_size=CHUNK_SIZE, overlap=OVERLAP)
        total_chunks = len(chunks)

        print(f"Processed {filepath.name} -> {total_chunks} chunks")
        subfolder = filepath.parent.name

        for index, chunk in enumerate(chunks, start=1):
            chunk_id = f"{subfolder}_{filepath.stem}_chunk_{index:03d}"
            all_chunks.append({
                "chunk_id": chunk_id,
                "text": chunk,
                "source": filepath.name,
                "metadata": {
                    **metadata,
                    "chunk_index": index,
                    "total_chunks": total_chunks
                }
            })
        processed_files += 1

    print("\n=== Ingestion Summary ===")
    print(f"Processed files : {processed_files}")
    print(f"Skipped files   : {skipped_files}")
    print(f"Failed files    : {failed_files}")
    print(f"Total chunks    : {len(all_chunks)}")

    # Verify ID uniqueness
    chunk_ids = [c["chunk_id"] for c in all_chunks]
    if len(chunk_ids) != len(set(chunk_ids)):
        print(f"[WARNING] Duplicate chunk IDs found!")
    else:
        print(f"All {len(chunk_ids)} chunk IDs are unique")

    return all_chunks

# Load / Save Output
def load_chunks() -> list[dict]:
    # Load existing processed chunks from chunks.json if present.
    if not OUTPUT_FILE.exists():
        return []
    try:
        with open(OUTPUT_FILE, "r", encoding="utf-8") as file:
            data = json.load(file)
            return data if isinstance(data, list) else []
    except Exception:
        return []


def save_chunks(chunks: list[dict]) -> None:
    # Save the processed chunks to chunks.json.
    OUTPUT_FILE.parent.mkdir(parents=True, exist_ok=True)
    with open(OUTPUT_FILE, "w", encoding="utf-8") as file:
        json.dump(chunks, file, indent=2, ensure_ascii=False)
    print(f"\nSaved {len(chunks)} chunks to {OUTPUT_FILE}")