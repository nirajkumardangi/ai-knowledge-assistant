"""
core/rag.py

Retrieves relevant context chunks and passes them to a local LLM via Ollama
to produce grounded, cited answers to user queries.
"""

import time
import requests
from datetime import datetime
from core.config import OLLAMA_URL, OLLAMA_MODEL, TOP_K
from core.retriever import search


def is_greeting(text: str) -> bool:
    # Normalize: remove punctuation and split into words
    cleaned = text.strip().lower().replace(",", " ").replace(".", " ").replace("!", " ").replace("?", " ")
    words = cleaned.split()
    if not words:
        return False
    
    greeting_words = {
        "hi", "hello", "hey", "hola", "greetings", "morning", "afternoon", "evening",
        "good", "howdy", "hii", "heelo", "there", "sup", "whats", "what's", "up", "yo",
        "buddy", "friend", "dude", "everyone", "all", "dear", "how", "are", "you", "doing",
        "is", "it", "going"
    }
    return all(w in greeting_words for w in words)


def ask_question(question: str) -> dict:
    # Run the RAG pipeline to answer user questions using retrieved context and local LLM.
    start_time = time.time()
    
    # Generate unique query ID
    query_id = datetime.utcnow().strftime("q_%Y%m%d_%H%M%S")
    
    # 1. Retrieve relevant chunks (skip for simple greetings)
    chunks = []
    if not is_greeting(question):
        try:
            chunks = search(question, top_k=TOP_K)
        except Exception as e:
            print(f"[RAG ERROR] Vector store query failed: {e}")
            chunks = []

    # 2. Build prompt from retrieved chunks
    context_blocks = [f"--- Source: {c.get('source', 'unknown')} ---\n{c.get('text', '')[:300]}" for c in chunks]
    context_text = "\n\n".join(context_blocks) if context_blocks else "(No relevant context found in knowledge base.)"
    # Cap total context to avoid slow responses on low-end hardware
    if len(context_text) > 1500:
        context_text = context_text[:1500]

    prompt = (
        "SYSTEM:\n"
        "You are a helpful internal knowledge assistant for a technology company.\n"
        "Rules:\n"
        "1. For greetings (hi, hello, hey, etc.) or casual conversation, respond naturally and friendly.\n"
        "2. For knowledge questions, answer based ONLY on the context provided below.\n"
        "3. If the answer cannot be found in the context, say: "
        "\"I don't have enough information in the knowledge base to answer that.\"\n"
        "4. Always be concise and professional.\n\n"
        "CONTEXT:\n"
        f"{context_text}\n\n"
        "QUESTION:\n"
        f"{question}\n\n"
        "ANSWER:\n"
    )

    # 3. Query Ollama
    answer = ""
    ollama_error_note = ""
    try:
        payload = {"model": OLLAMA_MODEL, "prompt": prompt, "stream": False}
        response = requests.post(
            f"{OLLAMA_URL}/api/generate",
            json=payload,
            headers={"Content-Type": "application/json"},
            timeout=120.0
        )
        if response.status_code == 200:
            answer = response.json().get("response", "")
        else:
            ollama_error_note = f" (Ollama service returned status code {response.status_code})"
    except requests.exceptions.RequestException as re:
        print(f"[RAG WARNING] Ollama request failed: {re}")
        ollama_error_note = f" (Note: Ollama LLM service is offline or could not be reached: {type(re).__name__})"

    # Fallback if generation failed
    if not answer:
        answer = f"I don't have enough information in the knowledge base to answer that.{ollama_error_note}"

    # 4. Citations & Latency
    citations = [
        {
            "source": c.get("source", "unknown"),
            "chunk_id": c.get("chunk_id", "unknown"),
            "score": c.get("score", 0.0)
        }
        for c in chunks
    ]

    latency_ms = int((time.time() - start_time) * 1000)

    return {
        "answer": answer.strip(),
        "citations": citations,
        "latency_ms": latency_ms,
        "query_id": query_id
    }
