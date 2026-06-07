import json
import re

from datetime import datetime

from pathlib import Path

from core.chunker import chunk_text

from core.parsers.pdf_parser import read_pdf
from core.parsers.docx_parser import read_docx
from core.parsers.markdown_parser import read_markdown
from core.parsers.csv_parser import read_csv


# =========================
# CONFIG
# =========================

PROJECT_ROOT = Path(__file__).resolve().parent.parent

RAW_DIR = PROJECT_ROOT / "data" / "raw"

OUTPUT_FILE = (
    PROJECT_ROOT / "data" / "processed" / "chunks.json"
)

CHUNK_SIZE = 500
OVERLAP = 50


# =========================
# CLEANING
# =========================

def clean_text(text: str) -> str:
    """
    Clean extracted text.
    """

    # Remove non-printable chars
    text = re.sub(
        r"[^\x20-\x7E\n\t]",
        "",
        text
    )

    # Strip each line
    lines = [
        line.strip()
        for line in text.splitlines()
    ]

    text = "\n".join(lines)

    # Remove excessive blank lines
    text = re.sub(
        r"\n{3,}",
        "\n\n",
        text
    )

    # Collapse spaces
    text = re.sub(
        r"[ \t]+",
        " ",
        text
    )

    return text.strip()


# =========================
# METADATA
# =========================

def load_metadata(filepath: Path) -> dict:
    """
    Loads:
    document.pdf.meta.json
    """

    meta_path = filepath.parent / (
        filepath.name + ".meta.json"
    )

    if meta_path.exists():

        with open(
            meta_path,
            "r",
            encoding="utf-8"
        ) as file:

            return json.load(file)

    # Get file modification date
    timestamp = filepath.stat().st_mtime
    file_date = datetime.fromtimestamp(
        timestamp
    ).strftime("%Y-%m-%d")

    return {
        "title": filepath.stem,
        "date": file_date
    }


# =========================
# PARSER DISPATCHER
# =========================

def extract_text(filepath: Path) -> str | None:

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


# =========================
# INGESTION
# =========================

def ingest_all() -> list[dict]:

    all_chunks = []

    processed_files = 0
    skipped_files = 0
    failed_files = 0

    print("Starting ingestion...")
    print(f"Source: {RAW_DIR}")

    for filepath in sorted(
        RAW_DIR.rglob("*")
    ):

        if not filepath.is_file():
            continue

        # Skip metadata files
        if filepath.name.endswith(
            ".meta.json"
        ):
            continue

        # --- Extract text with error handling ---
        try:
            text = extract_text(filepath)
        except Exception as e:
            print(
                f"[ERROR] Failed to parse "
                f"{filepath.name}: {e}"
            )
            failed_files += 1
            continue

        if text is None:
            print(
                f"[SKIP] Unsupported file: "
                f"{filepath.name}"
            )
            skipped_files += 1
            continue

        text = clean_text(text)

        if not text:
            print(
                f"[SKIP] No text extracted from "
                f"{filepath.name}"
            )
            skipped_files += 1
            continue

        metadata = load_metadata(filepath)

        chunks = chunk_text(
            text=text,
            chunk_size=CHUNK_SIZE,
            overlap=OVERLAP
        )

        total_chunks = len(chunks)

        print(
            f"Processed {filepath.name}"
            f" -> {total_chunks} chunks"
        )

        # Use subfolder name to guarantee unique chunk IDs
        # e.g., "pdf", "docx", "markdown", "csv"
        subfolder = filepath.parent.name

        for index, chunk in enumerate(
            chunks,
            start=1
        ):

            chunk_id = (
                f"{subfolder}"
                f"_{filepath.stem}"
                f"_chunk_"
                f"{index:03d}"
            )

            all_chunks.append(
                {
                    "chunk_id": chunk_id,
                    "text": chunk,
                    "source": filepath.name,
                    "metadata": {
                        **metadata,
                        "chunk_index": index,
                        "total_chunks": total_chunks
                    }
                }
            )

        processed_files += 1

    # --- Summary ---
    print(f"\n=== Ingestion Summary ===")
    print(f"Processed files : {processed_files}")
    print(f"Skipped files   : {skipped_files}")
    print(f"Failed files    : {failed_files}")
    print(f"Total chunks    : {len(all_chunks)}")

    # Verify uniqueness
    chunk_ids = [c["chunk_id"] for c in all_chunks]
    unique_ids = set(chunk_ids)

    if len(chunk_ids) != len(unique_ids):
        print(
            f"[WARNING] Duplicate chunk IDs! "
            f"Total: {len(chunk_ids)}, "
            f"Unique: {len(unique_ids)}"
        )
    else:
        print(
            f"All {len(chunk_ids)} chunk IDs "
            f"are unique"
        )

    return all_chunks


# =========================
# SAVE OUTPUT
# =========================

def save_chunks(
    chunks: list[dict]
) -> None:

    OUTPUT_FILE.parent.mkdir(
        parents=True,
        exist_ok=True
    )

    with open(
        OUTPUT_FILE,
        "w",
        encoding="utf-8"
    ) as file:

        json.dump(
            chunks,
            file,
            indent=2,
            ensure_ascii=False
        )

    print(
        f"\nSaved {len(chunks)} chunks "
        f"to {OUTPUT_FILE}"
    )


# =========================
# MAIN
# =========================

if __name__ == "__main__":

    chunks = ingest_all()

    save_chunks(chunks)