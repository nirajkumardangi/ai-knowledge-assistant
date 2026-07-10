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


def search(query: str, top_k: int = 5) -> list[dict]:
    # Embed query and search ChromaDB for relevant chunks.
    query_vector = model.encode(query, normalize_embeddings=True).tolist()
    collection = get_collection()
    results = collection.query(
        query_embeddings=[query_vector],
        n_results=top_k,
        include=["documents", "metadatas", "distances"]
    )

    if not results["ids"] or not results["ids"][0]:
        return []

    chunks = []
    zip_data = zip(results["documents"][0], results["metadatas"][0], results["distances"][0], results["ids"][0])
    for doc, meta, dist, chunk_id in zip_data:
        # Convert cosine distance to similarity score
        similarity_score = round(1 - (dist / 2), 4)
        chunks.append({
            "chunk_id": chunk_id,
            "text": doc,
            "source": meta.get("source", "unknown") if meta else "unknown",
            "metadata": meta or {},
            "score": similarity_score
        })

    # Filter out low relevance results
    return [c for c in chunks if c["score"] > 0.3]



