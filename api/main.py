import json
import shutil
from datetime import datetime, timezone
from pathlib import Path

from fastapi import FastAPI, HTTPException, status, File, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse

from core.exporter import generate_word_export, generate_pdf_export
from api.models import (
    QuestionRequest,
    AskResponse,
    ReindexResponse,
    Citation,
    DocumentItem,
    DocumentsResponse,
    YouTubeRequest,
    YouTubeResponse,
    DeleteDocumentResponse,
)
from core.config import ALLOWED_ORIGINS, LLM_PROVIDER, PROJECT_ROOT
from core.rag import ask_question

app = FastAPI(
    title="AI Knowledge Assistant API",
    description="Backend API for RAG internal knowledge assistant.",
    version="1.1.0"
)

# Enable CORS for configured frontend origins
allow_all_origins = "*" in ALLOWED_ORIGINS
app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=not allow_all_origins,
    allow_methods=["*"],
    allow_headers=["*"],
)

LOGS_DIR = PROJECT_ROOT / "logs"
QUERIES_LOG_FILE = LOGS_DIR / "queries.jsonl"


def get_query_log(query_id: str) -> dict | None:
    # Search queries.jsonl for the given query_id.
    if not QUERIES_LOG_FILE.exists():
        return None
        
    try:
        with open(QUERIES_LOG_FILE, "r", encoding="utf-8") as f:
            for line in f:
                if not line.strip():
                    continue
                try:
                    entry = json.loads(line)
                    if entry.get("query_id") == query_id:
                        return entry
                except json.JSONDecodeError:
                    continue
    except Exception as e:
        print(f"[API ERROR] Failed to read query log file: {e}")
        
    return None


@app.get("/health", status_code=status.HTTP_200_OK)
def health_check():
    # Production health check endpoint.
    from core.embedder import get_indexed_sources

    _, total_chunks = get_indexed_sources()
    return {
        "status": "ok",
        "llm_provider": LLM_PROVIDER,
        "indexed_chunks": total_chunks,
    }


@app.post("/ask", response_model=AskResponse, status_code=status.HTTP_200_OK)
def ask(payload: QuestionRequest):
    # Submit user question to RAG pipeline.
    question = payload.question.strip()
    if not question:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Question cannot be empty."
        )

    res = ask_question(question, source_filter=payload.source_filter)
    
    citations_list = res.get("citations", [])
    retrieved_chunks = [c["chunk_id"] for c in citations_list]
    sources_cited = list(set([c["source"] for c in citations_list]))
    top_chunk_score = max([c["score"] for c in citations_list]) if citations_list else 0.0

    # Log metrics to JSON Lines
    log_entry = {
        "query_id": res["query_id"],
        "timestamp": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "question": question,
        "answer": res["answer"],
        "answer_length_chars": len(res["answer"]),
        "latency_ms": res["latency_ms"],
        "retrieved_chunks": retrieved_chunks,
        "sources_cited": sources_cited,
        "citation_count": len(sources_cited),
        "top_chunk_score": top_chunk_score,
        "citations": citations_list
    }

    try:
        LOGS_DIR.mkdir(parents=True, exist_ok=True)
        with open(QUERIES_LOG_FILE, "a", encoding="utf-8") as f:
            f.write(json.dumps(log_entry, ensure_ascii=False) + "\n")
    except Exception as e:
        print(f"[API WARNING] Failed to write query log: {e}")

    return AskResponse(
        answer=res["answer"],
        citations=[
            Citation(source=c["source"], chunk_id=c["chunk_id"], score=c["score"])
            for c in citations_list
        ],
        latency_ms=res["latency_ms"],
        query_id=res["query_id"]
    )


@app.get("/documents", response_model=DocumentsResponse, status_code=status.HTTP_200_OK)
def list_documents():
    # List all uploaded documents in data/raw along with their indexing status.
    from core.embedder import get_indexed_sources

    raw_dir = PROJECT_ROOT / "data" / "raw"
    supported_suffixes = {".pdf", ".docx", ".md", ".txt", ".csv"}
    indexed_sources, _ = get_indexed_sources()

    docs = []
    if raw_dir.exists():
        for filepath in sorted(raw_dir.rglob("*"), key=lambda p: p.name.lower()):
            if filepath.is_file() and filepath.suffix.lower() in supported_suffixes:
                display_name = None
                if filepath.name.startswith("youtube_") and filepath.suffix == ".txt":
                    try:
                        with open(filepath, "r", encoding="utf-8") as f:
                            first_line = f.readline().strip()
                        if first_line.startswith("YouTube Title: "):
                            display_name = first_line[len("YouTube Title: "):].strip()
                    except Exception:
                        pass
                docs.append(
                    DocumentItem(
                        name=filepath.name,
                        display_name=display_name,
                        type=filepath.parent.name,
                        size_bytes=filepath.stat().st_size,
                        indexed=filepath.name in indexed_sources,
                    )
                )

    return DocumentsResponse(documents=docs)


@app.delete("/documents", response_model=DeleteDocumentResponse, status_code=status.HTTP_200_OK)
def delete_document(filename: str):
    # Delete a document from data/raw, chunks.json, and ChromaDB.
    from chromadb import PersistentClient
    from core.config import CHROMA_DIR
    from core.embedder import _get_existing_collection
    from core.ingest import load_chunks, save_chunks

    safe_name = Path(filename or "").name
    if not safe_name:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid filename.")

    raw_dir = PROJECT_ROOT / "data" / "raw"
    deleted_raw = False
    if raw_dir.exists():
        for filepath in raw_dir.rglob("*"):
            if filepath.is_file() and filepath.name == safe_name:
                filepath.unlink()
                deleted_raw = True

    existing_chunks = load_chunks()
    remaining_chunks = [c for c in existing_chunks if c.get("source") != safe_name]
    deleted_chunks = len(existing_chunks) != len(remaining_chunks)
    if deleted_chunks:
        save_chunks(remaining_chunks)

    client = PersistentClient(path=str(CHROMA_DIR))
    collection = _get_existing_collection(client)
    total_chunks = 0
    if collection is not None:
        collection.delete(where={"source": safe_name})
        total_chunks = collection.count()

    if not deleted_raw and not deleted_chunks:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Document '{safe_name}' not found.",
        )

    return DeleteDocumentResponse(
        status="success",
        filename=safe_name,
        total_chunks=total_chunks,
    )


@app.post("/youtube", response_model=YouTubeResponse, status_code=status.HTTP_200_OK)
def ingest_youtube(payload: YouTubeRequest):
    # Fetch YouTube transcript, save, and index it for chatting.
    try:
        from core.youtube import build_youtube_chunks
        from core.ingest import load_chunks, save_chunks
        from core.embedder import build_index

        video_id, title, source_name, new_chunks = build_youtube_chunks(payload.url)
        existing_chunks = load_chunks()
        seen_ids = {c["chunk_id"] for c in existing_chunks}
        merged_chunks = existing_chunks + [c for c in new_chunks if c["chunk_id"] not in seen_ids]
        save_chunks(merged_chunks)

        total_chunks = build_index(new_chunks)
        return YouTubeResponse(
            status="success",
            video_id=video_id,
            title=title,
            source=source_name,
            chunks_added=len(new_chunks),
            total_chunks=total_chunks,
        )
    except ValueError as ve:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(ve))
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"YouTube transcript ingestion failed: {str(e)}",
        )


@app.post("/upload", status_code=status.HTTP_200_OK)
async def upload_file(file: UploadFile = File(...)):
    # Upload document. Supported formats: .pdf, .docx, .md, .txt, .csv
    filename = Path(file.filename or "").name
    if not filename:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid filename."
        )
    suffix = Path(filename).suffix.lower()

    # Map suffix to target folder
    suffix_map = {
        ".pdf": "pdf",
        ".docx": "docx",
        ".md": "markdown",
        ".txt": "markdown",
        ".csv": "csv"
    }

    if suffix not in suffix_map:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported format '{suffix}'. Use .pdf, .docx, .md, .txt, .csv"
        )

    target_folder = suffix_map[suffix]
    dest_dir = PROJECT_ROOT / "data" / "raw" / target_folder
    dest_dir.mkdir(parents=True, exist_ok=True)
    dest_path = dest_dir / filename

    try:
        with open(dest_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
        return {"status": "success", "filename": filename, "type": target_folder}
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to save file: {str(e)}"
        )


@app.post("/reindex", response_model=ReindexResponse, status_code=status.HTTP_200_OK)
def reindex():
    # Parse only new documents, append chunks, and index only new chunks in ChromaDB.
    try:
        from core.ingest import ingest_all, load_chunks, save_chunks
        from core.embedder import build_index, get_indexed_sources

        print("[API] Checking for new documents to index...")
        indexed_sources, existing_count = get_indexed_sources()
        new_chunks = ingest_all(skip_sources=indexed_sources)

        if not new_chunks:
            print(f"[API] No new documents found. Returning existing count ({existing_count}).")
            return ReindexResponse(status="success", total_chunks=existing_count)

        existing_chunks = load_chunks()
        seen_ids = {c["chunk_id"] for c in existing_chunks}
        merged_chunks = existing_chunks + [c for c in new_chunks if c["chunk_id"] not in seen_ids]
        save_chunks(merged_chunks)

        total_chunks = build_index(new_chunks)
        return ReindexResponse(status="success", total_chunks=total_chunks)
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Reindexing failed: {str(e)}"
        )


@app.get("/export/word", status_code=status.HTTP_200_OK)
def export_word(query_id: str):
    # Stream query result as a formatted Word document.
    query = get_query_log(query_id)
    if not query:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Query details for ID '{query_id}' not found."
        )

    try:
        file_stream = generate_word_export(query)
        timestamp_str = datetime.now().strftime("%Y%m%d_%H%M%S")
        filename = f"RAG_Export_{query_id}_{timestamp_str}.docx"

        return StreamingResponse(
            file_stream,
            media_type="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            headers={"Content-Disposition": f"attachment; filename={filename}"}
        )
    except Exception as e:
        print(f"[API ERROR] Word export failed: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Word export failed: {str(e)}"
        )


@app.get("/export/pdf", status_code=status.HTTP_200_OK)
def export_pdf(query_id: str):
    # Stream query result as a formatted PDF document.
    query = get_query_log(query_id)
    if not query:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Query details for ID '{query_id}' not found."
        )

    try:
        file_stream = generate_pdf_export(query)
        timestamp_str = datetime.now().strftime("%Y%m%d_%H%M%S")
        filename = f"RAG_Export_{query_id}_{timestamp_str}.pdf"

        return StreamingResponse(
            file_stream,
            media_type="application/pdf",
            headers={"Content-Disposition": f"attachment; filename={filename}"}
        )
    except Exception as e:
        print(f"[API ERROR] PDF export failed: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"PDF export failed: {str(e)}"
        )
