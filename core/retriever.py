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
    """
    Initialize Persistent ChromaDB client and retrieve the collection.
    """
    client = chromadb.PersistentClient(path=str(CHROMA_DIR))
    return client.get_collection(name=COLLECTION_NAME)


def search(query: str, top_k: int = 5) -> list[dict]:
    """
    Find the most relevant document chunks for a query.

    Process:
    1. Convert query to embedding vector
    2. Compare against all stored vectors in ChromaDB
    3. Return top_k most similar chunks with scores

    Parameters:
        query: Natural language question from the user
        top_k: Number of results to return (default 5)

    Returns:
        List of dicts with text, source, score, chunk_id, and metadata
    """
    # Step 1: Embed the query
    query_vector = model.encode(query, normalize_embeddings=True).tolist()

    # Step 2: Query ChromaDB
    collection = get_collection()
    results = collection.query(
        query_embeddings=[query_vector],
        n_results=top_k,
        include=["documents", "metadatas", "distances"]
    )

    # Step 3: Format results into a clean list
    chunks = []

    if not results["ids"] or not results["ids"][0]:
        return chunks

    documents = results["documents"][0]
    metadatas = results["metadatas"][0]
    distances = results["distances"][0]
    ids = results["ids"][0]

    for doc, meta, dist, chunk_id in zip(documents, metadatas, distances, ids):
        # Convert distance to similarity score
        # ChromaDB with cosine space returns distances from 0 to 2
        # Score of 1 = identical, score of 0 = completely different
        similarity_score = round(1 - (dist / 2), 4)

        chunks.append({
            "chunk_id": chunk_id,
            "text": doc,
            "source": meta.get("source", "unknown") if meta else "unknown",
            "metadata": meta or {},
            "score": similarity_score
        })

    # Filter out very low-relevance chunks
    chunks = [c for c in chunks if c["score"] > 0.3]

    return chunks


if __name__ == "__main__":
    # Test queries
    queries = [
        "What is the leave policy?",
        "How to deploy to production?",
        "Who do I contact for IT support?"
    ]
    for q in queries:
        print(f"\n=== Query: {q} ===")
        results = search(q, top_k=3)
        if not results:
            print("No relevant results found (score > 0.3).")
        for r in results:
            print(f"Score: {r['score']} | Source: {r['source']} | Chunk ID: {r['chunk_id']}")
            print(f"Text: {r['text'][:150]}...")
            print("-" * 50)
