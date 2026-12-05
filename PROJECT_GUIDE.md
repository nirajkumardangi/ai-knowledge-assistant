# AI Knowledge Assistant — Complete Project Guide

Welcome! This guide explains **everything** about the **AI Knowledge Assistant** in simple, easy-to-understand English. Whether you are revisiting this project after months or onboarding as a new developer, this document will help you understand how every part works from end to end.

---

## 1. What Does This Project Do?

Think of **AI Knowledge Assistant** as your own private **ChatGPT for your documents and YouTube videos**.

Instead of searching through dozens of PDFs, Word files, Markdown notes, CSV sheets, or hours-long YouTube lectures manually, you can:
1. **Upload your files** (`.pdf`, `.docx`, `.md`, `.txt`, `.csv`) or **paste a YouTube video link**.
2. **Ask questions in plain English, Hindi, or Hinglish**.
3. Get **fast, accurate, well-formatted answers** backed by exact **source citations** (showing which file and chunk was used, along with a similarity percentage).
4. **Export** any answer as a professionally styled **Word (`.docx`)** or **PDF (`.pdf`)** report.

---

## 2. All Features at a Glance

### Document & Knowledge Base Features
- **Multi-Format Document Support:** Reads PDFs, Word documents (`.docx`), Markdown (`.md`), plain text (`.txt`), and spreadsheets (`.csv`).
- **Automatic OCR for Scanned PDFs:** If a PDF contains scanned images instead of selectable text, `pdf_parser.py` automatically renders those pages as images and extracts the text using **Gemini Vision OCR** (in batches of 5 pages with automatic retry on rate limits).
- **Fast Incremental Sync:** Clicking **Sync** only parses and embeds **new** documents. Already-indexed files are skipped automatically so syncing stays fast.
- **Uploaded Documents Viewer:** The sidebar includes a collapsible **Documents** list showing every uploaded file, its type, file size, and whether it is `Indexed` or `Pending`.

### YouTube Video Chat Features
- **Import by Link:** Paste any YouTube URL (`youtube.com/watch?v=...`, `youtu.be/...`, `/shorts/...`, `/embed/`, `/live/`, or a raw 11-character video ID) and click **Load**.
- **Video-Only Isolated Chat:** Once loaded, the app switches to **YouTube Chat** mode (`YouTube: <videoId>` badge in the header). Every question you ask is answered **strictly from that particular video's transcript** (other PDFs/documents are excluded).
- **Switch Anytime:** Use the **Chat** button next to any `youtube_<id>.txt` in the Documents list to jump back into that video, or click **×** / **All Docs** to return to your full knowledge base.

### AI, Search & Speed Features
- **Dual LLM Support (Cloud or Offline):**
  - **Google Gemini API (`gemini-3.5-flash-lite`):** Default fast cloud mode (~1–4 second responses, large context window).
  - **Ollama (`qwen2.5:1.5b`):** 100% offline local mode — switchable anytime via `LLM_PROVIDER=ollama` in `.env`.
- **Hybrid Multilingual Search:** Uses local vector embeddings (`BAAI/bge-small-en-v1.5`) **plus** smart keyword expansion & substring search (`$contains`) so English questions can accurately find answers even inside **Hindi (Devanagari)** YouTube transcripts.
- **Balanced Multi-Document Retrieval:** Caps chunks per source (`max_per_source=5`) during global search so one large PDF does not crowd out smaller documents.
- **English-Only Grounded Answers:** Automatically answers in clear, natural English regardless of the language of the source document or the user's question.
- **Scoped Document Chat:** Click any uploaded document or YouTube video in the **Sources** list to scope chat strictly to that single source, or switch back to all sources anytime.
- **Document Management:** Upload, incrementally sync, inspect status, and delete documents directly from the UI (`DELETE /documents` removes raw files, cached chunks, and vector embeddings).

### ChatGPT-Style UI & Productivity Features
- **ChatGPT-Style Dark Interface:** Clean `#171717` sidebar, `#212121` chat canvas, `#2F2F2F` user message pills, and a floating rounded-3xl input box.
- **Resizable & Hideable Sidebar:** Drag the right edge of the sidebar (`220px` to `480px`) to make it smaller or larger (double-click to reset to `280px`), or hide/show it anytime using the toggle button.
- **Rich Markdown Rendering:** Properly displays headings (`#`, `##`, `###`), **bold**, *italic*, nested bullet/numbered lists, Markdown tables, blockquotes, horizontal dividers, and dark code blocks with a one-click **Copy code** button.
- **Copy Answer:** Every AI response has a **Copy** button with `Copied!` confirmation.
- **Copy & Edit Question:** Hover over any of your sent questions to **Copy** it or click **Edit** to modify it inline and re-send (automatically updating the conversation from that point).
- **Word & PDF Export:** Download any Q&A response (including session metadata and citations table) as a formatted `.docx` or `.pdf` file.
- **Persistent Chat History & Query Logs:** Conversations are saved in browser `localStorage`, and backend queries/metrics are logged to `logs/queries.jsonl`.

---

## 3. Complete Project File Structure

```text
ai-knowledge-assistant/
│
├── api/                                  # FastAPI Backend Layer
│   ├── main.py                           # Main API server: defines all HTTP endpoints, CORS, and logging
│   └── models.py                         # Pydantic schemas for validating API requests and responses
│
├── core/                                 # Core RAG, Ingestion, YouTube & Export Engine
│   ├── config.py                         # Loads .env settings, folder paths, chunk sizes, and LLM config
│   ├── ingest.py                         # Scans data/raw/, skips already-indexed files, extracts & chunks text
│   ├── chunker.py                        # Splits long text into overlapping chunks (500 words, 50 overlap)
│   ├── embedder.py                       # Manages ChromaDB collection, checks indexed sources, embeds new chunks
│   ├── retriever.py                      # Runs vector similarity search + keyword substring search in ChromaDB
│   ├── rag.py                            # Coordinates greetings filter, retrieval, keyword expansion, and LLM call
│   ├── youtube.py                        # Extracts YouTube video ID, fetches timestamped transcript, builds chunks
│   ├── exporter.py                       # Converts Markdown answers into styled Word (.docx) & PDF (.pdf) files
│   └── parsers/                          # Format-specific document readers
│       ├── pdf_parser.py                 # Extracts text via PyMuPDF + Gemini Vision OCR fallback for scanned PDFs
│       ├── docx_parser.py                # Extracts text from .docx files using docx2txt
│       ├── markdown_parser.PY            # Reads .md and .txt files
│       └── csv_parser.py                 # Reads .csv spreadsheets using pandas
│
├── ui/                                   # Next.js 16 (React 19) Frontend Application
│   ├── app/
│   │   ├── globals.css                   # ChatGPT-style dark colors, custom scrollbars, button cursor rules
│   │   ├── layout.js                     # Root HTML wrapper, page title, and global styles
│   │   └── page.jsx                      # Main app state: chats, YouTube mode, uploads, sync, question editing
│   ├── components/
│   │   ├── Sidebar.jsx                   # Resizable/hideable sidebar, chat history, YouTube, upload, sync, docs
│   │   ├── ChatInput.jsx                 # Auto-growing rounded-3xl prompt box with circular Send button
│   │   ├── ChatMessage.jsx               # User & Assistant message bubbles, Copy, Edit, Citations, Exports
│   │   ├── MarkdownRenderer.jsx          # Converts Markdown (tables, code, bold, italic, nested lists) to UI
│   │   ├── CitationPanel.jsx             # Collapsible "Sources cited" panel with match % progress bars
│   │   └── ExportButtons.jsx             # Buttons to trigger Word (.docx) and PDF (.pdf) downloads
│   ├── lib/
│   │   └── api.js                        # Axios helper functions calling FastAPI endpoints
│   ├── package.json                      # Frontend dependencies (Next.js, React, Tailwind CSS v4, lucide-react)
│   └── next.config.ts                    # Next.js configuration
│
├── data/                                 # Local Data Storage (gitignored, created/updated at runtime)
│   ├── raw/                              # Raw uploaded documents organized by type
│   │   ├── pdf/                          # Uploaded PDF files
│   │   ├── docx/                         # Uploaded Word files
│   │   ├── markdown/                     # Uploaded .md/.txt files AND YouTube transcripts (youtube_<id>.txt)
│   │   └── csv/                          # Uploaded CSV files
│   ├── processed/
│   │   └── chunks.json                   # Cached JSON list of all parsed text chunks
│   └── vectorstore/                      # Persistent ChromaDB SQLite database and HNSW vector index
│
├── designs/                              # Architecture diagrams & UI screenshots
├── logs/
│   └── queries.jsonl                     # JSON-lines log of every /ask query, answer, citations, and latency
├── .env                                  # Local secret keys & provider config (gitignored — never commit!)
├── .env.example                          # Safe template showing required environment variables
├── .gitignore                            # Keeps .env, .venv, data/, node_modules/, and .next out of Git
├── requirements.txt                      # Python package dependencies
├── README.md                             # Quick-start overview
└── PROJECT_GUIDE.md                      # This detailed guide
```

---

## 4. How Everything Works (Step-by-Step Flows)

### Flow 1: Uploading & Syncing Documents
1. In the sidebar, click **Upload** and choose a `.pdf`, `.docx`, `.md`, `.txt`, or `.csv` file.
2. Frontend calls `POST /upload`, and `api/main.py` saves the file inside `data/raw/<type>/`.
3. Click **Sync** (`POST /reindex`):
   - `get_indexed_sources()` checks which filenames are already stored in ChromaDB (without loading the heavy embedding model).
   - `ingest_all(skip_sources=...)` skips already-indexed files and only parses new ones.
   - For PDFs, `pdf_parser.py` extracts selectable text; if a page has `< 50` chars and contains images, it automatically uses **Gemini Vision OCR** to read the scanned page.
   - `chunker.py` splits new text into chunks and merges them into `data/processed/chunks.json`.
   - `embedder.py` generates 384-dimensional vectors using `BAAI/bge-small-en-v1.5` and saves them in `data/vectorstore/`.

### Flow 2: YouTube Video Chat
1. Paste a YouTube link in the sidebar's **YouTube Chat** box and click **Load** (`POST /youtube`).
2. `core/youtube.py` extracts the 11-character video ID and downloads the transcript (with `[MM:SS]` timestamps) via `youtube-transcript-api`.
3. It saves the transcript to `data/raw/markdown/youtube_<videoId>.txt` and indexes its chunks into ChromaDB.
4. The UI starts a fresh chat and activates `source_filter = "youtube_<videoId>.txt"`.
5. Every question you ask is filtered in ChromaDB (`where={"source": source_filter}`), so the AI answers **only** from that video.

### Flow 3: Asking a Question (`POST /ask`)
1. The user types a question (or edits a previous question) and hits Enter.
2. `core/rag.py` checks `is_greeting(question)`:
   - If it's a greeting (`"hi"`, `"hello"`), it skips vector search and replies immediately.
3. Otherwise:
   - `core/retriever.py` embeds the question and searches ChromaDB for top matching chunks.
   - If chatting with a non-English/Devanagari source (like a Hindi YouTube video), `_expand_multilingual_keywords()` asks Gemini for matching keywords in that script and runs `keyword_search()` (`$contains`) to ensure the exact relevant chunks are found.
4. The retrieved chunks + rules are sent to **Gemini API** (`gemini-3.5-flash-lite`) or **Ollama** (`qwen2.5:1.5b`).
5. The answer, citations, `latency_ms`, and `query_id` are logged to `logs/queries.jsonl` and returned to the UI.

### Flow 4: Exporting to Word or PDF
1. Click **Word** or **PDF** under any assistant response.
2. Frontend calls `GET /export/word?query_id=...` or `GET /export/pdf?query_id=...`.
3. `api/main.py` looks up the `query_id` in `logs/queries.jsonl`.
4. `core/exporter.py` parses the Markdown answer into structured headings, bold/italic text, nested bullets, numbered lists, and code blocks, then streams a `.docx` or `.pdf` file for download.

---

## 5. API Endpoints Reference

| Method | Endpoint | Request | Response |
| :--- | :--- | :--- | :--- |
| `GET` | `/health` | — | `{ "status": "ok", "llm_provider", "indexed_chunks" }` |
| `POST` | `/ask` | `{ "question": "...", "source_filter": null }` | `{ "answer", "citations", "latency_ms", "query_id" }` |
| `GET` | `/documents` | — | `{ "documents": [{ "name", "display_name", "type", "size_bytes", "indexed" }] }` |
| `DELETE` | `/documents` | Query param `?filename=...` | `{ "status": "success", "filename", "total_chunks" }` |
| `POST` | `/youtube` | `{ "url": "https://youtu.be/..." }` | `{ "status", "video_id", "title", "source", "chunks_added", "total_chunks" }` |
| `POST` | `/upload` | Multipart form-data `file` | `{ "status": "success", "filename", "type" }` |
| `POST` | `/reindex` | — | `{ "status": "success", "total_chunks" }` |
| `GET` | `/export/word` | Query param `?query_id=...` | Binary `.docx` file stream |
| `GET` | `/export/pdf` | Query param `?query_id=...` | Binary `.pdf` file stream |

---

## 6. How to Set Up & Run Locally

### Prerequisites
- **Python 3.10+**
- **Node.js 18+ & npm**
- **Google Gemini API Key** (from Google AI Studio) — or **Ollama** if running offline

### Step 1: Configure `.env`
Copy `.env.example` to `.env` in the project root:
```env
LLM_PROVIDER=gemini
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-3.5-flash-lite

# Optional: Only needed if LLM_PROVIDER=ollama
OLLAMA_URL=http://localhost:11434
OLLAMA_MODEL=qwen2.5:1.5b

TOP_K=5
```

### Step 2: Start the Backend (Terminal 1)
From the project root (`ai-knowledge-assistant/`):
```powershell
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
uvicorn api.main:app --reload
```
- Backend runs at `http://localhost:8000`
- Interactive Swagger API docs: `http://localhost:8000/docs`

### Step 3: Start the Frontend (Terminal 2)
```powershell
cd ui
npm install
npm run dev
```
- Open `http://localhost:3000` in your browser.

### Production Deployment (Docker Compose)
Ensure `.env` is configured (with `GEMINI_API_KEY` and `ALLOWED_ORIGINS`), then run:
```powershell
docker compose up -d --build
```
- Backend: `http://localhost:8000` (health check at `/health`)
- Frontend: `http://localhost:3000` (built with `npm run build` and served with `npm run start`)

---

## 7. Common Issues & Quick Fixes

| Problem | Cause | Solution |
| :--- | :--- | :--- |
| `npm run dev` gets stuck on `Compiling /` | Stale `.next` Turbopack cache | Delete `ui/.next` (`Remove-Item -Recurse -Force ui\.next`) and run `npm run dev` again. |
| Scanned PDF returns no answers | PDF pages are images without text | Ensure `GEMINI_API_KEY` is set in `.env` so `pdf_parser.py` runs Gemini Vision OCR automatically. |
| `Embedding function conflict` on `/reindex` | Empty collection created with `default` embedder | Handled automatically in `core/embedder.py`; if upgrading old data, stop `uvicorn` and delete `data/vectorstore/*`. |
| `git push` fails with `Permission denied (publickey)` | GitHub SSH key not configured | Switch remote to HTTPS (`git remote set-url origin https://github.com/<user>/ai-knowledge-assistant.git`) and sign in via browser. |
