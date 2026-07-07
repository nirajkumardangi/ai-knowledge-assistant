import json

from chromadb import PersistentClient
from chromadb.utils.embedding_functions import (
    SentenceTransformerEmbeddingFunction,
)


# =========================
# CONFIG
# =========================

from core.config import CHUNKS_FILE, CHROMA_DIR, COLLECTION_NAME, EMBEDDING_MODEL


# =========================
# EMBEDDING FUNCTION
# =========================

def get_embedding_function():
    """
    Returns a SentenceTransformer embedding function
    configured for BAAI/bge-small-en-v1.5 (384-dim).
    """

    return SentenceTransformerEmbeddingFunction(
        model_name=EMBEDDING_MODEL,
    )


# =========================
# CHROMA CLIENT
# =========================

def get_chroma_collection():
    """
    Returns the ChromaDB collection,
    creating it if it doesn't exist.
    """

    client = PersistentClient(
        path=str(CHROMA_DIR)
    )

    embedding_fn = get_embedding_function()

    collection = client.get_or_create_collection(
        name=COLLECTION_NAME,
        embedding_function=embedding_fn,
        metadata={
            "hnsw:space": "cosine"
        },
    )

    return collection


# =========================
# BUILD INDEX
# =========================

def build_index() -> int:
    """
    Reads chunks.json, generates embeddings,
    and upserts everything into ChromaDB.

    Returns the number of chunks indexed.
    """

    # --- Load chunks ---
    with open(
        CHUNKS_FILE, "r", encoding="utf-8"
    ) as f:
        chunks = json.load(f)

    if not chunks:
        print("[WARN] No chunks found.")
        return 0

    print(
        f"Loaded {len(chunks)} chunks "
        f"from {CHUNKS_FILE.name}"
    )

    collection = get_chroma_collection()

    # --- Prepare batch data ---
    ids = []
    documents = []
    metadatas = []

    for chunk in chunks:

        ids.append(chunk["chunk_id"])

        documents.append(chunk["text"])

        # Flatten metadata for ChromaDB
        # (values must be str / int / float / bool)
        meta = {
            "source": chunk["source"],
        }

        if "metadata" in chunk:
            for key, value in chunk["metadata"].items():
                meta[key] = value

        metadatas.append(meta)

    # --- Upsert in batches of 100 ---
    BATCH_SIZE = 100

    total_batches = (
        (len(ids) + BATCH_SIZE - 1) // BATCH_SIZE
    )

    for i in range(0, len(ids), BATCH_SIZE):

        batch_num = (i // BATCH_SIZE) + 1

        batch_ids = ids[i : i + BATCH_SIZE]
        batch_docs = documents[i : i + BATCH_SIZE]
        batch_meta = metadatas[i : i + BATCH_SIZE]

        print(
            f"  Embedding batch {batch_num}"
            f"/{total_batches} "
            f"({len(batch_ids)} chunks)..."
        )

        collection.upsert(
            ids=batch_ids,
            documents=batch_docs,
            metadatas=batch_meta,
        )

    total = collection.count()

    print(
        f"\nIndex built successfully!"
        f"\n  Collection : {COLLECTION_NAME}"
        f"\n  Total docs : {total}"
        f"\n  Storage    : {CHROMA_DIR}"
    )

    return total


# =========================
# SEARCH
# =========================

def search(
    query: str,
    top_k: int = 5
) -> list[dict]:
    """
    Returns top_k most relevant chunks
    for the query.

    Returns:
    [
        {
            "text": "...",
            "source": "...",
            "score": 0.94,
            "chunk_id": "..."
        },
        ...
    ]
    """

    collection = get_chroma_collection()

    results = collection.query(
        query_texts=[query],
        n_results=top_k,
    )

    # --- Format results ---
    output = []

    if not results["ids"] or not results["ids"][0]:
        return output

    for i, chunk_id in enumerate(
        results["ids"][0]
    ):
        # ChromaDB distances: cosine distance
        # score = 1 - distance (higher = better)
        distance = results["distances"][0][i]
        score = round(1 - distance, 4)

        text = results["documents"][0][i]

        metadata = results["metadatas"][0][i]

        output.append(
            {
                "text": text,
                "source": metadata.get(
                    "source", "unknown"
                ),
                "score": score,
                "chunk_id": chunk_id,
            }
        )

    return output
