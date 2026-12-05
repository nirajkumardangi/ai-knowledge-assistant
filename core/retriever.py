"""
core/retriever.py

Searches ChromaDB for the most relevant chunks
given a natural language query.
"""

import chromadb
from sentence_transformers import SentenceTransformer
from core.config import CHROMA_DIR, COLLECTION_NAME, EMBEDDING_MODEL

# Load the embedding model once at the module level
print("Loading embedding model...")
model = SentenceTransformer(EMBEDDING_MODEL)
print("Embedding model loaded.")


def get_collection():
    # Initialize ChromaDB client and retrieve the collection.
    client = chromadb.PersistentClient(path=str(CHROMA_DIR))
    return client.get_collection(name=COLLECTION_NAME)


def search(
    query: str,
    top_k: int = 5,
    max_per_source: int | None = None,
    source_filter: str | None = None,
) -> list[dict]:
    # Embed query and search ChromaDB for relevant chunks.
    query_vector = model.encode(query, normalize_embeddings=True).tolist()
    collection = get_collection()
    total_docs = collection.count()
    if total_docs == 0:
        return []

    fetch_k = min(top_k * 3, total_docs) if (max_per_source and not source_filter) else min(top_k, total_docs)
    query_kwargs = {
        "query_embeddings": [query_vector],
        "n_results": fetch_k,
        "include": ["documents", "metadatas", "distances"],
    }
    if source_filter:
        query_kwargs["where"] = {"source": source_filter}

    results = collection.query(**query_kwargs)

    if not results["ids"] or not results["ids"][0]:
        return []

    chunks = []
    source_counts = {}
    zip_data = zip(results["documents"][0], results["metadatas"][0], results["distances"][0], results["ids"][0])
    for doc, meta, dist, chunk_id in zip_data:
        # Convert cosine distance to similarity score
        similarity_score = round(1 - (dist / 2), 4)
        if similarity_score <= 0.3:
            continue
        source = meta.get("source", "unknown") if meta else "unknown"
        if max_per_source:
            if source_counts.get(source, 0) >= max_per_source:
                continue
            source_counts[source] = source_counts.get(source, 0) + 1
        chunks.append({
            "chunk_id": chunk_id,
            "text": doc,
            "source": source,
            "metadata": meta or {},
            "score": similarity_score
        })
        if len(chunks) >= top_k:
            break

    return chunks



