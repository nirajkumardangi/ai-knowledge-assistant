# AI Knowledge Assistant — Detailed Project Guide

A comprehensive technical reference for understanding, maintaining, and extending the **AI Knowledge Assistant** (RAG + YouTube Video Chat + Document Export system).

---

## 1. Project Overview

**AI Knowledge Assistant** is a Retrieval-Augmented Generation (RAG) web application that lets users:
- Upload documents (`.pdf`, `.docx`, `.md`, `.txt`, `.csv`) and automatically extract text — including **scanned/image-based PDFs** via Gemini Vision OCR.
- Paste a **YouTube video URL**, fetch its timestamped transcript, and chat strictly against that video's content.
- Query the indexed knowledge base using either **Google Gemini API** (fast cloud inference) or **Ollama** (100% offline local LLM).
- Inspect grounded source citations with similarity scores, copy answers, edit & re-run questions, and export Q&A reports to **Word (`.docx`)** or **PDF (`.pdf`)**.

---

## 2. System Architecture

```text
┌─────────────────────────────┐         HTTP / JSON / Blob         ┌─────────────────────────────┐
│     Next.js 16 Frontend     │ ─────────────────────────────────> │       FastAPI Backend       │
│  (ChatGPT-style UI, Port    │ <───────────────────────────────── │    (api/main.py, Port       │
│           3000)             │                                    │           8000)             │
└─────────────────────────────┘                                    └──────────────┬──────────────┘
                                                                                  │
                 ┌────────────────────────────────────────────────────────────────┼────────────────────────────┐
                 ▼                                                                ▼                            ▼
┌─────────────────────────────────┐                             ┌──────────────────────────────────┐  ┌─────────────────┐
│   Ingestion & OCR Pipeline      │                             │       Retrieval & RAG Core       │  │   Exporters     │
│  - core/ingest.py               │                             │  - core/retriever.py             │  │ - core/exporter │
│  - core/parsers/* (PyMuPDF +    │                             │    (BAAI/bge-small-en-v1.5 +     │  │   (.docx & .pdf │
│    Gemini Vision OCR, docx, md) │                             │     ChromaDB cosine search)      │  │   via ReportLab)│
│  - core/youtube.py              │                             │  - core/rag.py                   │  └─────────────────┘
│  - core/chunker.py              │                             │    (Gemini REST API / Ollama)    │
│  - core/embedder.py             │                             └──────────────────────────────────┘
└────────────────┬────────────────┘
                 ▼
┌─────────────────────────────────┐
│     Local Persistent Storage    │
│  - data/raw/                    │
│  - data/processed/chunks.json   │
│  - data/vectorstore/ (ChromaDB) │
│  - logs/queries.jsonl           │
└─────────────────────────────────┘
```

---

## 3. Technology Stack

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **Frontend** | Next.js 16 (Turbopack), React 19, Tailwind CSS v4 | ChatGPT-style responsive dashboard |
| **Icons & HTTP** | `lucide-react`, `axios` | UI icons and backend API client |
| **Backend API** | FastAPI, Uvicorn, Pydantic v2 | REST API server and request validation |
| **Embeddings** | `sentence-transformers` (`BAAI/bge-small-en-v1.5`) | Local 384-dim dense vector embeddings |
| **Vector DB** | `chromadb` (`PersistentClient`, cosine space) | Persistent local vector store |
| **LLM Providers** | Google Gemini REST API (`gemini-3.5-flash-lite`) or Ollama (`qwen2.5:1.5b`) | Answer synthesis |
| **Document Parsing** | `PyMuPDF` (`pymupdf`), `docx2txt`, `pandas`, `youtube-transcript-api` | PDF (+ Gemini Vision OCR), Word, CSV, Markdown, YouTube |
| **Document Export** | `python-docx`, `reportlab` | Formatted `.docx` and `.pdf` report generation |

---

## 4. Directory & File Breakdown

```text
ai-knowledge-assistant/
├── api/
│   ├── main.py                  # FastAPI app, CORS, endpoints (/ask, /documents, /youtube, /upload, /reindex, /export/*)
│   └── models.py                # Pydantic request/response schemas
├── core/
│   ├── config.py                # Paths, chunking constants, LLM provider & model settings from .env
│   ├── ingest.py                # Scans data/raw/, extracts text, chunks, and manages chunks.json
│   ├── chunker.py               # Splits text into overlapping chunks (CHUNK_SIZE=500, OVERLAP=50)
│   ├── embedder.py              # ChromaDB collection management, indexed-source lookup, batch upsert
│   ├── retriever.py             # Embeds query, searches ChromaDB with max_per_source & source_filter
│   ├── rag.py                   # Greetings filter, context builder, Gemini/Ollama generation
│   ├── youtube.py               # Extracts video ID, fetches timestamped transcript, builds chunks
│   ├── exporter.py              # Parses Markdown into styled Word (.docx) and PDF (.pdf) reports
│   └── parsers/
│       ├── pdf_parser.py        # PyMuPDF text extraction + batched Gemini Vision OCR fallback
│       ├── docx_parser.py       # Word document parser
│       ├── markdown_parser.PY   # Markdown / plain text parser
│       └── csv_parser.py        # CSV parser using pandas
├── ui/
│   ├── app/
│   │   ├── globals.css          # Dark ChatGPT theme (#212121), scrollbars, global button cursor rules
│   │   ├── layout.js            # Root HTML layout & metadata
│   │   └── page.jsx             # Main chat workspace, localStorage history, YouTube & edit handlers
│   ├── components/
│   │   ├── Sidebar.jsx          # Resizable (220-480px) & hideable sidebar, history, tools panel
│   │   ├── ChatInput.jsx        # Auto-resizing rounded-3xl message composer
│   │   ├── ChatMessage.jsx      # User/Assistant bubbles, Copy, inline Question Edit, Citations, Export
│   │   ├── MarkdownRenderer.jsx # Renders headings, bold, italic, nested lists, tables, code blocks
│   │   ├── CitationPanel.jsx    # Collapsible sources accordion with similarity score bars
│   │   └── ExportButtons.jsx    # Word & PDF download buttons
│   └── lib/
│       └── api.js               # Axios API client wrappers
├── data/                        # Runtime storage (gitignored)
│   ├── raw/                     # Uploaded files grouped by pdf/, docx/, markdown/, csv/
│   ├── processed/chunks.json    # Cached text chunks
│   └── vectorstore/             # ChromaDB SQLite & HNSW index
├── logs/queries.jsonl           # Logged queries, answers, citations, and latency metrics
├── .env.example                 # Template for environment variables
├── requirements.txt             # Python dependencies
└── README.md                    # Quick-start project overview
```

---

## 5. Core Pipeline Deep Dive

### A. Document Ingestion & Scanned PDF OCR
1. `core/ingest.py` (`ingest_all(skip_sources=...)`) walks `data/raw/` and skips any file whose filename is already indexed in ChromaDB (`get_indexed_sources()`).
2. `core/parsers/pdf_parser.py` extracts text page by page using `pymupdf`.
   - If a page has `< 50` characters of selectable text **and** contains embedded images, it renders the page at 150 DPI PNG and sends batches of up to 5 pages to Gemini Vision (`_ocr_batch_with_gemini`) with automatic retry on HTTP `429` rate limits.
3. Extracted text is cleaned (`clean_text`) and split by `core/chunker.py` (`CHUNK_SIZE = 500`, `OVERLAP = 50`).

### B. Incremental Indexing (`core/embedder.py`)
- `get_indexed_sources()` inspects existing ChromaDB metadata (`_get_existing_collection`) **without** loading the SentenceTransformer model.
- `build_index(chunks)` filters out any `chunk_id` already in ChromaDB and batch-upserts only new chunks (`BATCH_SIZE = 100`).
- If an empty (`count == 0`) collection was previously created with ChromaDB's `default` embedding function, `get_chroma_collection()` automatically deletes and recreates it with `SentenceTransformerEmbeddingFunction`.

### C. YouTube Video Chat (`core/youtube.py`)
1. `extract_video_id(url)` supports `youtube.com/watch?v=...`, `youtu.be/...`, `youtube.com/shorts/...`, `/embed/`, `/live/`, or raw 11-character IDs.
2. `fetch_youtube_transcript(url)` fetches transcripts via `youtube-transcript-api` (preferring `en`/`hi`, falling back to any available transcript) and formats lines with `[MM:SS]` timestamps.
3. `build_youtube_chunks(url)` saves the transcript to `data/raw/markdown/youtube_<video_id>.txt` and indexes its chunks into ChromaDB.
4. When YouTube mode is active in the UI, `POST /ask` sends `source_filter: "youtube_<video_id>.txt"`, restricting ChromaDB retrieval to that video only.

### D. Retrieval & Generation (`core/retriever.py` & `core/rag.py`)
1. **Greetings Filter (`is_greeting`):** Simple greetings (`hi`, `hello`, `hey`, etc.) skip vector search for fast responses without irrelevant citations.
2. **Multi-Document Balanced Retrieval (`search`):**
   - Queries ChromaDB (`BAAI/bge-small-en-v1.5`, cosine similarity `1 - (dist / 2) > 0.3`).
   - In cloud mode (`LLM_PROVIDER=gemini`), retrieves up to `max(TOP_K, 10)` chunks with `max_per_source=5` so one large PDF cannot crowd out smaller documents.
3. **LLM Synthesis:**
   - `LLM_PROVIDER=gemini`: Uses `gemini-3.5-flash-lite` via `generativelanguage.googleapis.com` (`chunk_char_limit=4000`, `context_char_limit=45000`).
   - `LLM_PROVIDER=ollama`: Uses local Ollama at `OLLAMA_URL/api/generate` (`chunk_char_limit=300`, `context_char_limit=1500`).

### E. Word & PDF Export (`core/exporter.py`)
- `_parse_markdown_blocks()` and `_parse_inline_tokens()` convert Markdown answers (`# headings`, `**bold**`, `*italic*`, `` `code` ``, nested `-` / `*` bullets, numbered lists, and ` ```code blocks``` `) into native `python-docx` runs and XML-safe ReportLab `Paragraph` flowables, alongside session metadata and a citation table.

---

## 6. API Endpoints Reference

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/ask` | Body: `{ "question": "...", "source_filter": null }`. Runs RAG and logs to `logs/queries.jsonl`. |
| `GET` | `/documents` | Lists all files in `data/raw/` with type, size (`size_bytes`), and `indexed` status. |
| `POST` | `/youtube` | Body: `{ "url": "..." }`. Fetches transcript, saves `.txt`, and indexes into ChromaDB. |
| `POST` | `/upload` | Multipart `file` upload (`.pdf`, `.docx`, `.md`, `.txt`, `.csv`) into `data/raw/<type>/`. |
| `POST` | `/reindex` | Incrementally parses and indexes only new/unindexed documents in `data/raw/`. |
| `GET` | `/export/word?query_id=...` | Streams a formatted `.docx` report for a logged query. |
| `GET` | `/export/pdf?query_id=...` | Streams a formatted `.pdf` report for a logged query. |

---

## 7. Frontend UI Features (`ui/`)

- **ChatGPT-style Dark Theme:** `#171717` sidebar, `#212121` main workspace, `#2F2F2F` user pills and rounded-3xl input composer.
- **Resizable & Hideable Sidebar:** Drag the right edge of the sidebar (`220px`–`480px`, double-click to reset to `280px`, persisted in `localStorage`) or toggle visibility with the header/sidebar buttons.
- **Question Copy & Inline Edit:** Hovering a user message reveals **Copy** and **Edit**. Editing truncates subsequent turns, updates the question, and re-queries the backend.
- **Answer Copy & Export:** Every assistant response has a **Copy** button (`Copied!` feedback), collapsible **Sources cited**, and **Word** / **PDF** export buttons.
- **Rich Markdown Rendering:** `MarkdownRenderer.jsx` renders headings, bold, italic, nested lists, tables, blockquotes, horizontal rules, and syntax-panel code blocks with a copy button.

---

## 8. Setup & Running Locally

### 1. Environment Variables
Copy `.env.example` to `.env` and fill in your key:
```env
LLM_PROVIDER=gemini
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-3.5-flash-lite
OLLAMA_URL=http://localhost:11434
OLLAMA_MODEL=qwen2.5:1.5b
TOP_K=5
```

### 2. Backend (Terminal 1)
```powershell
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
uvicorn api.main:app --reload
```
- API & Swagger docs: `http://localhost:8000/docs`

### 3. Frontend (Terminal 2)
```powershell
cd ui
npm install
npm run dev
```
- App URL: `http://localhost:3000`

---

## 9. Troubleshooting Notes

- **Next.js `next dev` hangs on `Compiling /`:** Delete stale build cache (`Remove-Item -Recurse -Force ui\.next`) and restart `npm run dev`.
- **ChromaDB `Embedding function conflict`:** Fixed automatically in `core/embedder.py` for empty collections; if upgrading from an older incompatible index, stop `uvicorn` and clear `data/vectorstore/*`.
- **No text extracted from PDF:** Scanned PDFs require `GEMINI_API_KEY` in `.env` so `pdf_parser.py` can run Gemini Vision OCR.
- **`git push` SSH `Permission denied (publickey)`:** Switch remote to HTTPS (`git remote set-url origin https://github.com/<user>/ai-knowledge-assistant.git`) and sign in via browser.
