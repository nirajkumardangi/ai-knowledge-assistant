"""
core/rag.py

Retrieves relevant context chunks and passes them to a local LLM via Ollama
to produce grounded, cited answers to user queries.
"""

import time
import requests
from datetime import datetime, timezone
from core.config import (
    GEMINI_API_KEY,
    GEMINI_MODEL,
    LLM_PROVIDER,
    OLLAMA_MODEL,
    OLLAMA_URL,
    TOP_K,
)
from core.retriever import search


SYSTEM_INSTRUCTIONS = (
    "You are a helpful internal knowledge assistant for a technology company.\n"
    "Rules:\n"
    "1. For greetings (hi, hello, hey, etc.) or casual conversation, respond naturally and friendly.\n"
    "2. For knowledge questions, answer based ONLY on the context provided below.\n"
    "3. If the answer cannot be found in the context, say: "
    "\"I don't have enough information in the knowledge base to answer that.\"\n"
    "4. Always be concise and professional."
)


def _generate_with_gemini(system_prompt: str, user_prompt: str) -> tuple[str, str]:
    # Generate an answer using the Google Gemini REST API.
    if not GEMINI_API_KEY:
        return "", " (Note: GEMINI_API_KEY is missing in .env)"

    url = f"https://generativelanguage.googleapis.com/v1beta/models/{GEMINI_MODEL}:generateContent"
    payload = {
        "system_instruction": {"parts": [{"text": system_prompt}]},
        "contents": [{"role": "user", "parts": [{"text": user_prompt}]}],
    }
    try:
        response = requests.post(
            url,
            json=payload,
            headers={
                "Content-Type": "application/json",
                "x-goog-api-key": GEMINI_API_KEY,
            },
            timeout=30.0,
        )
        if response.status_code == 200:
            data = response.json()
            candidates = data.get("candidates") or []
            if candidates:
                parts = (candidates[0].get("content") or {}).get("parts") or []
                text = "".join(p.get("text", "") for p in parts)
                if text:
                    return text, ""
            return "", " (Gemini API returned an empty response)"
        return "", f" (Gemini API returned status code {response.status_code})"
    except requests.exceptions.RequestException as re:
        print(f"[RAG WARNING] Gemini request failed: {re}")
        return "", f" (Note: Gemini API could not be reached: {type(re).__name__})"


def _generate_with_ollama(prompt: str) -> tuple[str, str]:
    # Generate an answer using the local Ollama API.
    try:
        payload = {"model": OLLAMA_MODEL, "prompt": prompt, "stream": False}
        response = requests.post(
            f"{OLLAMA_URL}/api/generate",
            json=payload,
            headers={"Content-Type": "application/json"},
            timeout=120.0,
        )
        if response.status_code == 200:
            return response.json().get("response", ""), ""
        return "", f" (Ollama service returned status code {response.status_code})"
    except requests.exceptions.RequestException as re:
        print(f"[RAG WARNING] Ollama request failed: {re}")
        return "", f" (Note: Ollama LLM service is offline or could not be reached: {type(re).__name__})"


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


def ask_question(question: str, source_filter: str | None = None) -> dict:
    # Run the RAG pipeline to answer user questions using retrieved context and configured LLM.
    start_time = time.time()
    
    # Generate unique query ID
    query_id = datetime.now(timezone.utc).strftime("q_%Y%m%d_%H%M%S")
    
    # 1. Retrieve relevant chunks (skip for simple greetings)
    is_cloud = LLM_PROVIDER == "gemini"
    retrieval_k = max(TOP_K, 10) if is_cloud else TOP_K
    chunks = []
    if not is_greeting(question):
        try:
            chunks = search(
                question,
                top_k=retrieval_k,
                max_per_source=5 if (is_cloud and not source_filter) else None,
                source_filter=source_filter,
            )
        except Exception as e:
            print(f"[RAG ERROR] Vector store query failed: {e}")
            chunks = []

    # 2. Build prompt from retrieved chunks
    chunk_char_limit = 4000 if is_cloud else 300
    context_char_limit = 45000 if is_cloud else 1500

    context_blocks = [
        f"--- Source: {c.get('source', 'unknown')} ---\n{c.get('text', '')[:chunk_char_limit]}"
        for c in chunks
    ]
    context_text = "\n\n".join(context_blocks) if context_blocks else "(No relevant context found in knowledge base.)"
    if len(context_text) > context_char_limit:
        context_text = context_text[:context_char_limit]

    user_prompt = (
        "CONTEXT:\n"
        f"{context_text}\n\n"
        "QUESTION:\n"
        f"{question}\n\n"
        "ANSWER:\n"
    )

    # 3. Query configured LLM provider
    if is_cloud:
        answer, error_note = _generate_with_gemini(SYSTEM_INSTRUCTIONS, user_prompt)
    else:
        full_prompt = f"SYSTEM:\n{SYSTEM_INSTRUCTIONS}\n\n{user_prompt}"
        answer, error_note = _generate_with_ollama(full_prompt)

    # Fallback if generation failed
    if not answer:
        answer = f"I don't have enough information in the knowledge base to answer that.{error_note}"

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
