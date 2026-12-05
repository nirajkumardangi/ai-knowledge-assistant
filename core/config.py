import os
from pathlib import Path
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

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

# API / CORS configuration
ALLOWED_ORIGINS = [
    origin.strip()
    for origin in os.getenv("ALLOWED_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000").split(",")
    if origin.strip()
]

# LLM provider configuration ("gemini" or "ollama")
LLM_PROVIDER = os.getenv("LLM_PROVIDER", "ollama").strip().lower()

# Gemini API configuration
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "").strip()
GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite").strip()

# Ollama LLM configuration
OLLAMA_URL = os.getenv("OLLAMA_URL", "http://localhost:11434").rstrip("/")
OLLAMA_MODEL = os.getenv("OLLAMA_MODEL", "qwen2.5:7b")
TOP_K = int(os.getenv("TOP_K", "5"))

