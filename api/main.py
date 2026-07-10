import json
import os
import shutil
import time
from datetime import datetime
from io import BytesIO
from pathlib import Path

from fastapi import FastAPI, HTTPException, status, File, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse

# from core.exporter import generate_word_export, generate_excel_export
from api.models import QuestionRequest, AskResponse, ReindexResponse, Citation
from core.config import PROJECT_ROOT
from core.rag import ask_question

app = FastAPI(
    title="AI Knowledge Assistant API",
    description="Backend API for local RAG internal knowledge assistant.",
    version="1.0.0"
)

# Enable CORS for frontend integration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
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


@app.post("/ask", response_model=AskResponse, status_code=status.HTTP_200_OK)
def ask(payload: QuestionRequest):
    # Submit user question to RAG pipeline.
    question = payload.question.strip()
    if not question:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Question cannot be empty."
        )

    res = ask_question(question)
    
    citations_list = res.get("citations", [])
    retrieved_chunks = [c["chunk_id"] for c in citations_list]
    sources_cited = list(set([c["source"] for c in citations_list]))
    top_chunk_score = max([c["score"] for c in citations_list]) if citations_list else 0.0

    # Log metrics to JSON Lines
    log_entry = {
        "query_id": res["query_id"],
        "timestamp": datetime.utcnow().strftime("%Y-%m-%dT%H:%M:%SZ"),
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


@app.post("/upload", status_code=status.HTTP_200_OK)
async def upload_file(file: UploadFile = File(...)):
    # Upload document. Supported formats: .pdf, .docx, .md, .txt, .csv
    filename = file.filename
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
    # Parse documents, rebuild chunks, and index in ChromaDB.
    try:
        from core.ingest import ingest_all, save_chunks
        from core.embedder import build_index

        print("[API] Starting re-indexing...")
        chunks = ingest_all()
        save_chunks(chunks)
        total_chunks = build_index()

        return ReindexResponse(status="success", total_chunks=total_chunks)
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Reindexing failed: {str(e)}"
        )


# @app.get("/export/word", status_code=status.HTTP_200_OK)
# def export_word(query_id: str):
#     # Stream query result as a formatted Word document.
#     query = get_query_log(query_id)
#     if not query:
#         raise HTTPException(
#             status_code=status.HTTP_404_NOT_FOUND,
#             detail=f"Query details for ID '{query_id}' not found."
#         )
# 
#     try:
#         file_stream = generate_word_export(query)
#         timestamp_str = datetime.now().strftime("%Y%m%d_%H%M%S")
#         filename = f"RAG_Export_{query_id}_{timestamp_str}.docx"
# 
#         return StreamingResponse(
#             file_stream,
#             media_type="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
#             headers={"Content-Disposition": f"attachment; filename={filename}"}
#         )
#     except Exception as e:
#         print(f"[API ERROR] Word export failed: {e}")
#         raise HTTPException(
#             status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
#             detail=f"Word export failed: {str(e)}"
#         )
# 
# 
# @app.get("/export/excel", status_code=status.HTTP_200_OK)
# def export_excel(query_id: str):
#     # Stream query result as a formatted Excel workbook.
#     query = get_query_log(query_id)
#     if not query:
#         raise HTTPException(
#             status_code=status.HTTP_404_NOT_FOUND,
#             detail=f"Query details for ID '{query_id}' not found."
#         )
# 
#     try:
#         file_stream = generate_excel_export(query)
#         timestamp_str = datetime.now().strftime("%Y%m%d_%H%M%S")
#         filename = f"RAG_Export_{query_id}_{timestamp_str}.xlsx"
# 
#         return StreamingResponse(
#             file_stream,
#             media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
#             headers={"Content-Disposition": f"attachment; filename={filename}"}
#         )
#     except Exception as e:
#         print(f"[API ERROR] Excel export failed: {e}")
#         raise HTTPException(
#             status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
#             detail=f"Excel export failed: {str(e)}"
#         )
