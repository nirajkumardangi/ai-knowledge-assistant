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


def _get_existing_collection(client: PersistentClient):
    # Return the existing ChromaDB collection without creating one or loading the embedding model.
    try:
        return client.get_collection(name=COLLECTION_NAME)
    except Exception:
        return None


def get_chroma_collection():
    # Get or create the ChromaDB collection with the configured SentenceTransformer embedding function.
    client = PersistentClient(path=str(CHROMA_DIR))
    ef = get_embedding_function()
    try:
        return client.get_or_create_collection(
            name=COLLECTION_NAME,
            embedding_function=ef,
            metadata={"hnsw:space": "cosine"},
        )
    except ValueError as e:
        # Self-heal if an empty collection was previously created with the default embedding function
        if "Embedding function conflict" in str(e):
            existing = _get_existing_collection(client)
            if existing is not None and existing.count() == 0:
                client.delete_collection(name=COLLECTION_NAME)
                return client.create_collection(
                    name=COLLECTION_NAME,
                    embedding_function=ef,
                    metadata={"hnsw:space": "cosine"},
                )
        raise


def get_indexed_sources() -> tuple[set[str], int]:
    # Return the set of already-indexed source filenames and total chunk count without loading the embedding model.
    client = PersistentClient(path=str(CHROMA_DIR))
    collection = _get_existing_collection(client)
    if collection is None:
        return set(), 0
    total = collection.count()
    if total == 0:
        return set(), 0
    metadatas = collection.get(include=["metadatas"]).get("metadatas") or []
    sources = {m["source"] for m in metadatas if m and "source" in m}
    return sources, total


def build_index(chunks: list[dict] | None = None) -> int:
    # Read chunks (or use provided chunks), skip already-indexed IDs, and upsert new chunks to ChromaDB.
    if chunks is None:
        with open(CHUNKS_FILE, "r", encoding="utf-8") as f:
            chunks = json.load(f)

    if not chunks:
        print("[WARN] No chunks to index.")
        client = PersistentClient(path=str(CHROMA_DIR))
        existing = _get_existing_collection(client)
        return existing.count() if existing is not None else 0

    client = PersistentClient(path=str(CHROMA_DIR))
    existing = _get_existing_collection(client)
    existing_ids = set(existing.get(include=[]).get("ids") or []) if existing is not None else set()
    new_chunks = [c for c in chunks if c["chunk_id"] not in existing_ids]

    if not new_chunks:
        total = existing.count() if existing is not None else 0
        print(f"All {len(chunks)} chunks are already indexed. Skipping embedding (Total docs: {total}).")
        return total

    print(f"Indexing {len(new_chunks)} new chunks (skipped {len(chunks) - len(new_chunks)} existing)...")
    collection = get_chroma_collection()

    ids = [c["chunk_id"] for c in new_chunks]
    documents = [c["text"] for c in new_chunks]
    metadatas = [{"source": c["source"], **c.get("metadata", {})} for c in new_chunks]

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
