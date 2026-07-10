"""
core/embedder.py

Reads chunks.json, generates embedding vectors, and indexes them in ChromaDB.
"""

import json
from chromadb import PersistentClient
from chromadb.utils.embedding_functions import SentenceTransformerEmbeddingFunction
from core.config import CHUNKS_FILE, CHROMA_DIR, COLLECTION_NAME, EMBEDDING_MODEL


def get_embedding_function():
    # Return SentenceTransformer embedding function.
    return SentenceTransformerEmbeddingFunction(model_name=EMBEDDING_MODEL)


def get_chroma_collection():
    # Get or create the ChromaDB collection.
    client = PersistentClient(path=str(CHROMA_DIR))
    return client.get_or_create_collection(
        name=COLLECTION_NAME,
        embedding_function=get_embedding_function(),
        metadata={"hnsw:space": "cosine"}
    )


def build_index() -> int:
    # Read chunks.json, generate embeddings, and upsert them to ChromaDB.
    with open(CHUNKS_FILE, "r", encoding="utf-8") as f:
        chunks = json.load(f)

    if not chunks:
        print("[WARN] No chunks found in chunks.json.")
        return 0

    print(f"Loaded {len(chunks)} chunks from {CHUNKS_FILE.name}")
    collection = get_chroma_collection()

    ids = [c["chunk_id"] for c in chunks]
    documents = [c["text"] for c in chunks]
    metadatas = [{"source": c["source"], **c.get("metadata", {})} for c in chunks]

    # Batch upsert to ChromaDB
    BATCH_SIZE = 100
    total_batches = (len(ids) + BATCH_SIZE - 1) // BATCH_SIZE

    for i in range(0, len(ids), BATCH_SIZE):
        batch_num = (i // BATCH_SIZE) + 1
        batch_ids = ids[i : i + BATCH_SIZE]
        batch_docs = documents[i : i + BATCH_SIZE]
        batch_meta = metadatas[i : i + BATCH_SIZE]

        print(f"  Embedding batch {batch_num}/{total_batches} ({len(batch_ids)} chunks)...")
        collection.upsert(
            ids=batch_ids,
            documents=batch_docs,
            metadatas=batch_meta
        )

    total = collection.count()
    print(f"\nIndex built successfully!\n  Collection : {COLLECTION_NAME}\n  Total docs : {total}")
    return total
