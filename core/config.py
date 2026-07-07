from pathlib import Path

# Project root directory
PROJECT_ROOT = Path(__file__).resolve().parent.parent

# Ingestion configuration
RAW_DIR = PROJECT_ROOT / "data" / "raw"
PROCESSED_DIR = PROJECT_ROOT / "data" / "processed"
CHUNKS_FILE = PROCESSED_DIR / "chunks.json"

CHUNK_SIZE = 500
OVERLAP = 50

# Vector database / Embedding configuration
CHROMA_DIR = PROJECT_ROOT / "data" / "vectorstore"
COLLECTION_NAME = "knowledge_base"
EMBEDDING_MODEL = "BAAI/bge-small-en-v1.5"
