# Enterprise AI Knowledge Assistant

An advanced, offline-first Retrieval-Augmented Generation (RAG) assistant designed to query internal company documents—such as HR policies, deployment guides, SOPs, and team FAQs—and return grounded answers with inline citations.

Built using **FastAPI**, **Next.js**, **ChromaDB**, **Sentence Transformers**, and **Ollama**, this project runs entirely locally, ensuring that sensitive organizational data never leaves your infrastructure.

---

## Key Features

- **Document Ingestion Pipeline:** Automatically parses, chunks, and indexes multiple document formats:
  - **PDF** (via PyMuPDF)
  - **DOCX** (via docx2txt)
  - **Markdown & TXT** (via native parsers)
  - **CSV** (via Pandas)
- **Local Semantic Search:** Powered by ChromaDB and `BAAI/bge-small-en-v1.5` embeddings to perform fast vector similarity matching.
- **Optimized local LLM RAG Pipeline:** Synthesizes grounded answers using local Ollama models (defaulting to the highly efficient `qwen2.5:1.5b` for smooth performance on standard hardware).
- **Smart Greeting Filter:** Greeting phrases (e.g., *"hello"*, *"hey good morning"*, *"yo"*) bypass vector search completely. This guarantees sub-second response times for casual queries and prevents irrelevant citation panels from showing up.
- **ChatGPT-Style Rich UI:** A premium dark-themed web interface featuring:
  - **Structured Markdown Rendering:** Bullet lists, numbered lists, bold text, and code formatting.
  - **Interactive Code Blocks:** Complete with language indicators (e.g., `BASH`, `PYTHON`) and a **"Copy Code"** clipboard utility.
  - **Custom Scrollbars:** Thin, rounded scrollbars styled to blend seamlessly with the dark theme.
- **Mobile Responsive Drawer:** Features a responsive slide-in sidebar menu drawer for mobile and tablet viewports, overlay backdrops, and close-on-selection behaviors.
- **Grounded Citation Panels:** Clickable panels revealing source filenames, chunk IDs, and similarity score percentages, which automatically hide when the assistant returns a fallback "I don't have enough information" answer.
- **Double-Format Export System:** Streamlines downloads of grounded answers and search metadata as formatted **Microsoft Word (.docx)** files or print-ready **PDF (.pdf)** files (generated using ReportLab).

---

## System Architecture

```text
    ┌────────────────────────────────────────────────────────┐
    │                       Next.js UI                       │
    └───────────────────────────┬────────────────────────────┘
                                │ HTTP API
    ┌───────────────────────────▼────────────────────────────┐
    │                      FastAPI Server                    │
    └───────────────────────────┬────────────────────────────┘
                                │
        ┌───────────────────────┼───────────────────────┐
        │                       │                       │
┌───────▼───────┐       ┌───────▼───────┐       ┌───────▼───────┐
│  ChromaDB DB  │       │  Ollama LLM   │       │ Document Prep │
│  (Vector store)       │  (Local Inference)    │ (Word / PDF)  │
└───────────────┘       └───────────────┘       └───────────────┘
```

---

## Technical Stack

| Layer | Technology / Package | Description |
|---|---|---|
| **Frontend** | Next.js 16 (React 19), Tailwind CSS v4, Lucide Icons | Premium, dark-mode, mobile-responsive user interface |
| **Backend** | FastAPI, Uvicorn, Pydantic | Fast, asynchronous web server and API models |
| **Database** | ChromaDB | Lightweight, serverless vector database |
| **Embeddings** | `BAAI/bge-small-en-v1.5` (via SentenceTransformers) | Local state-of-the-art semantic embedding model |
| **Inference LLM** | Ollama (`qwen2.5:1.5b`) | Fast local LLM executing in under 1.5 GB memory |
| **Document Parsers** | PyMuPDF, docx2txt, Pandas | Ingestion parsers for PDF, Word, Markdown, and CSV files |
| **Export Engines** | python-docx, ReportLab | Memory-streamed Word and PDF report generators |

---

## Installation & Setup

### 1. Prerequisites
- **Python 3.10+** (Python 3.14 recommended)
- **Node.js 18+** & npm
- **Ollama** installed on your host system

---

### 2. Clone the Repository
```bash
git clone <repository-url>
cd ai-knowledge-assistant
```

---

### 3. Setup Backend Environment

1. **Create and Activate a Virtual Environment:**
   ```powershell
   # Windows (PowerShell)
   python -m venv .venv
   .venv\Scripts\activate

   # Linux/macOS
   python -m venv .venv
   source .venv/bin/activate
   ```

2. **Install Dependencies:**
   ```bash
   pip install -r requirements.txt
   ```

3. **Configure Environment Variables:**
   Create a `.env` file in the root directory:
   ```env
   OLLAMA_URL=http://localhost:11434
   OLLAMA_MODEL=qwen2.5:1.5b
   TOP_K=5
   ```

---

### 4. Setup Local LLM (Ollama)
Ensure the Ollama application is running on your computer. Download the recommended model by running:
```bash
# Windows (PowerShell)
& "$env:LOCALAPPDATA\Programs\Ollama\ollama.exe" pull qwen2.5:1.5b

# Linux/macOS
ollama pull qwen2.5:1.5b
```

---

### 5. Setup Frontend Environment
Go to the `ui` directory and install the Node packages:
```bash
cd ui
npm install
cd ..
```

---

## Running the Application

### Step 1: Start the Backend API
Activate the virtual environment and run the Uvicorn server:
```bash
# Inside root folder with active .venv
uvicorn api.main:app --reload
```
- **Backend Port:** [http://127.0.0.1:8000](http://127.0.0.1:8000)
- **Swagger Documentation:** [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)

### Step 2: Start the Next.js Frontend
Open a separate terminal window, navigate to the `ui` folder, and launch the dev server:
```bash
cd ui
npm run dev
```
- **Frontend Port:** [http://localhost:3000](http://localhost:3000)

### Step 3: Ingest and Index Documents
1. Open your browser and navigate to [http://localhost:3000](http://localhost:3000).
2. The `data/raw/` directory already contains a sample `git_and_github.md` document.
3. Click the **"Sync Documents"** button on the bottom left of the sidebar.
4. The backend will parse the raw files, split them into chunks, generate embeddings, and load them into ChromaDB.
5. Ask your first query! For example: *"What are the three stages of Git?"* or *"Why is Git important?"*.

---

## API Endpoints

### 1. Ask Query
- **URL:** `POST /ask`
- **Payload:**
  ```json
  {
    "question": "What is detached HEAD state?"
  }
  ```
- **Response:**
  ```json
  {
    "answer": "A detached HEAD state occurs when your HEAD points directly to a specific commit rather than a branch...",
    "citations": [
      {
        "source": "git_and_github.md",
        "chunk_id": "markdown_git_and_github_chunk_011",
        "score": 0.875
      }
    ],
    "latency_ms": 1150,
    "query_id": "q_20260710_123512"
  }
  ```

### 2. Re-index Documents
- **URL:** `POST /reindex`
- **Response:**
  ```json
  {
    "status": "success",
    "total_chunks": 34
  }
  ```

### 3. File Upload
- **URL:** `POST /upload`
- **Request:** Multi-part Form Data containing the document `file` (supports `.pdf`, `.docx`, `.md`, `.txt`, `.csv`).

### 4. Export Word Document
- **URL:** `GET /export/word?query_id=<query_id>`
- **Response:** Streams a formatted Word report containing query metadata, the question, the LLM's answer, and a citation summary table.

### 5. Export PDF Document
- **URL:** `GET /export/pdf?query_id=<query_id>`
- **Response:** Streams a print-ready, styled PDF report (formatted table columns, custom page geometry, zebra-stripes) generated via ReportLab.

---

## Verification & Makefile

You can run these developer commands directly from the root using `make` (if installed on your OS):
- `make install` - Installs Python requirements and npm packages.
- `make run-api` - Starts the FastAPI uvicorn backend.
- `make run-ui` - Launches the Next.js development server.
- `make reindex` - Runs the ingestion pipeline to rebuild database index.
- `make eval` - Executes the evaluation test suite (`tools/eval.py`) to generate a recall/latency report.
- `make clean` - Clears database index, logs, and temporary caches.

---

## License

This project is licensed under the MIT License.
