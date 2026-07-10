# AI Knowledge Assistant (Local RAG)

An enterprise-grade, fully local Retrieval-Augmented Generation (RAG) internal knowledge assistant. This application parses, indexes, and queries internal company documentation (PDF, DOCX, Markdown, CSV, TXT) offline, leveraging a lightweight local Large Language Model (LLM) and vector database to answer queries with precise document citations and exportable reports.

---

## Table of Contents
1. [Overview & Problem Statement](#overview--problem-statement)
2. [Key Features](#key-features)
3. [System Architecture](#system-architecture)
   - [High-Level Design (HLD)](#high-level-design-hld)
   - [Low-Level Design (LLD)](#low-level-design-lld)
   - [Data Flow Pipeline](#data-flow-pipeline)
4. [Application Screenshots](#application-screenshots)
5. [Technology Stack](#technology-stack)
6. [Directory Structure](#directory-structure)
7. [Environment Variables Configuration](#environment-variables-configuration)
8. [Installation & Local Setup](#installation--local-setup)
   - [Prerequisites](#prerequisites)
   - [Step 1: Install Ollama & Pull Local LLM](#step-1-install-ollama--pull-local-llm)
   - [Step 2: Setup Python Virtual Environment](#step-2-setup-python-virtual-environment)
   - [Step 3: Ingest & Sync Documents](#step-3-ingest--sync-documents)
   - [Step 4: Launch Backend API Server](#step-4-launch-backend-api-server)
   - [Step 5: Launch Next.js Frontend UI](#step-5-launch-next-js-frontend-ui)
9. [API Endpoints Reference](#api-endpoints-reference)
10. [Advanced UI/UX Enhancements](#advanced-uiux-enhancements)
    - [ChatGPT-Style Markdown Rendering](#chatgpt-style-markdown-rendering)
    - [Interactive Code Blocks with Copy Feature](#interactive-code-blocks-with-copy-feature)
    - [Collapsible Grounding Citations](#collapsible-grounding-citations)
    - [Export Systems (Word & PDF)](#export-systems-word--pdf)
    - [Responsive Mobile UI Overlay Drawer](#responsive-mobile-ui-overlay-drawer)
11. [RAG Pipeline Performance Optimizations](#rag-pipeline-performance-optimizations)
    - [Smart Greetings Detection](#smart-greetings-detection)
    - [Context Length Capping](#context-length-capping)
    - [Robust Request Timeouts](#robust-request-timeouts)
12. [Evaluation & Synthetic Data Tools](#evaluation--synthetic-data-tools)
13. [Author & License](#author--license)

---

## Overview & Problem Statement

In modern business environments, critical documentation is scattered across multiple file systems, formats, and channels, including HR policies, deployment guidelines (SOPs), software wikis, and CSV sheets. Employees lose productive hours searching through folders for relevant answers.

This project delivers a **100% offline, privacy-focused RAG system** that resolves this issue. By reading raw documents, slicing them into overlapping semantic chunks, building local vector databases using sentence embeddings, and querying a local LLM, it retrieves the exact source document, highlights match scores, and compiles comprehensive answers. Because no data leaves the local computer, this system is ideal for handling sensitive internal files.

---

## Key Features

- **Multi-Format Document Ingestion:** Built-in parsers for PDFs (`PyMuPDF`), Word Documents (`docx2txt`), Markdown (`.md`/`.txt`), and spreadsheets (`pandas`).
- **Offline Vector Embeddings:** Computes dense vectors locally using Hugging Face's `BAAI/bge-small-en-v1.5` sentence transformer model.
- **Local Vector Database:** Uses `ChromaDB` to index, store, and query document embeddings with Cosine Similarity ranking.
- **Lightweight Local LLM:** Configured for `qwen2.5:1.5b` via Ollama to ensure lightning-fast text generation even on standard, low-spec laptops (under 16GB RAM, no dedicated GPU) without system freezes.
- **ChatGPT-Like Rich Text UI:** Custom UI parsing for Markdown headers, bold styles, bullets, numbered lists, and code blocks.
- **Interactive Code Blocks:** Displays terminal and programming codes inside stylized containers equipped with a one-click **"Copy code"** feature.
- **Smart Greetings Filter:** Automatically bypasses vector database queries for simple greetings (like *"hello"*, *"hey good morning"*, *"yo"*) to respond in under 1 second without showing redundant sources or export buttons.
- **Mobile Responsive Layout:** A dynamic layout with a sidebar drawer that slides in from the left on mobile devices, complete with a backdrop overlay and close triggers.
- **Document Export System:** Instant download of query answers and citations as styled Word (.docx) documents or beautifully formatted PDFs (.pdf) generated via `ReportLab`.
- **System Evaluation Tool:** An automated script to generate synthetic QA pairs and score the pipeline on Recall, Latency, and Citation coverage.

---

## System Architecture

The project consists of three main components: a core RAG processor, a FastAPI backend router, and a Next.js frontend UI.

### High-Level Design (HLD)

```text
┌────────────────┐      Sends Uploads & Queries      ┌─────────────────┐
│                │ ────────────────────────────────> │                 │
│    Next.js     │                                   │     FastAPI     │
│  Frontend UI   │ <──────────────────────────────── │   Backend API   │
│                │      Streams JSON & Files         │                 │
└────────────────┘                                   └─────────────────┘
                                                              │
                                                     Processes RAG Pipeline
                                                              │
                                                              ▼
                                                     ┌─────────────────┐
                                                     │    Core RAG     │
                                                     │    Processor    │
                                                     └─────────────────┘
                                                      /        |        \
                                                     /         |         \
                                                    ▼          ▼          ▼
                                                ┌──────┐   ┌─────────┐   ┌─────────┐
                                                │Raw   │   │ChromaDB │   │Ollama   │
                                                │Files │   │Vector DB│   │Local LLM│
                                                └──────┘   └─────────┘   └─────────┘
```

### Low-Level Design (LLD)

1. **Ingestion Layer (`core/ingest.py`):**
   - Scans `data/raw/` subdirectories (`pdf`, `docx`, `markdown`, `csv`).
   - Converts each document to plain text using format-specific libraries.
   - Cleans whitespaces and structures the text.

2. **Chunking Layer (`core/chunker.py`):**
   - Receives raw text streams.
   - Splits text into chunks of `500` characters with a `50` character overlap to maintain context boundaries.
   - Generates unique, structured chunk IDs (e.g., `markdown_git_and_github_chunk_004`).

3. **Embedding & DB Layer (`core/embedder.py` & `core/retriever.py`):**
   - Loads the `BAAI/bge-small-en-v1.5` transformer model to create 384-dimensional vector embeddings.
   - Initializes a persistent client for ChromaDB at `data/vectorstore/`.
   - Embeds and indexes chunks into a vector collection named `knowledge_base`.

4. **Generation & RAG Layer (`core/rag.py`):**
   - Matches incoming queries against ChromaDB to extract the top 5 most similar chunks.
   - Trims chunk sizes and caps total prompt context to `1500` characters to prevent LLM memory overflows on low-end hardware.
   - Feeds the context and rules into the local Ollama LLM to synthesize a grounded answer.

5. **Exporters (`core/exporter.py`):**
   - Formats session metadata, user questions, answers, and sources into structured `.docx` templates or styled `.pdf` layouts.

---

## Application Screenshots

### Desktop Workspace
Below is the default desktop view of the AI Knowledge Assistant showing the clean, responsive interface, interactive markdown rendering, collapsible sources cited section, and export buttons:

![Desktop UI](designs/screens/ui-desktop.png)

---

## Technology Stack

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **LLM Interface** | Ollama | Runs local model APIs on port 11434 |
| **Local Model** | Qwen 2.5 (1.5B / 7B) | Local text generation and reasoning |
| **Embeddings** | BAAI/bge-small-en-v1.5 | Generates local sentence vector embeddings |
| **Vector DB** | ChromaDB | Persistent local database for embeddings |
| **Backend** | FastAPI | Hosts REST endpoints and handles requests |
| **Frontend** | Next.js 16 (React 19) | Modern, responsive dark-themed dashboard |
| **PDF Parser** | PyMuPDF (fitz) | Extracts high-quality text from PDF files |
| **Word Parser** | docx2txt | Parses docx document archives into plain text |
| **CSV Parser** | pandas | Reads spreadsheets and tabulates records |
| **Word Exporter**| python-docx | Generates structured Office Word files |
| **PDF Exporter** | ReportLab | Compiles formatted PDF files with tables |
| **Styles** | Tailwind CSS v4 | Provides visual layouts and dark theme |

---

## Directory Structure

```text
ai-knowledge-assistant/
│
├── api/
│   ├── main.py            # FastAPI main router, routes query requests, uploads, & exports
│   ├── models.py          # Pydantic schemas for request/response serialization
│   └── middleware.py      # CORS and API request processing middlewares
│
├── core/
│   ├── parser_registry.py # Maps document extensions to target parser classes
│   ├── ingest.py          # Standardizes text ingestion from raw files
│   ├── chunker.py         # Splits documents into semantic chunks with overlaps
│   ├── embedder.py        # Generates sentence embeddings and stores them in ChromaDB
│   ├── retriever.py       # Queries ChromaDB for top similarity matches
│   ├── config.py          # Central environment and file directory settings
│   ├── exporter.py        # Document generator (Word & PDF) using ReportLab
│   └── rag.py             # Main RAG processor (detects greetings, coordinates query steps)
│
├── ui/                    # Next.js Frontend Application
│   ├── app/
│   │   ├── layout.js      # Global layout setup
│   │   ├── page.jsx       # Main landing page and state manager
│   │   └── globals.css    # Tailored scrollbar styles and Tailwind directives
│   ├── components/
│   │   ├── Sidebar.jsx    # Sidebar drawer, handles chat logs and document uploads
│   │   ├── ChatInput.jsx  # Rich textarea with auto-height and submit triggers
│   │   ├── ChatMessage.jsx# Individual bubble layout, shows user and AI messages
│   │   ├── CitationPanel.jsx# Collapsible panel displaying matched source files
│   │   ├── ExportButtons.jsx# Downloads Word/PDF files for query responses
│   │   └── MarkdownRenderer.jsx # ChatGPT-style markdown parser with copy buttons
│   ├── lib/
│   │   └── api.js         # API wrapper using axios
│   └── package.json       # Next.js packages configuration
│
├── tools/
│   ├── synth_data.py      # Generates mock question-answer datasets from text sources
│   └── eval.py            # Automation suite to score latency, recall, and accuracy
│
├── data/
│   ├── raw/               # Root raw document directories (pdf, docx, csv, markdown)
│   └── processed/         # Cached chunks.json files
│
├── logs/                  # Queries log file (queries.jsonl) and evaluation outputs
├── Makefile               # Task automation targets
├── requirements.txt       # Python environment packages
└── README.md              # Documentation
```

---

## Environment Variables Configuration

Create a `.env` file in the root directory to define local server parameters:

```env
# Ollama local connection settings
OLLAMA_URL=http://localhost:11434

# LLM model specification (qwen2.5:1.5b is highly recommended for standard PCs)
OLLAMA_MODEL=qwen2.5:1.5b

# Number of relevant chunks to feed into the prompt context
TOP_K=5
```

---

## Installation & Local Setup

Follow these steps to set up the application on your computer:

### Prerequisites
- Python 3.10+ (Python 3.14 was verified on Windows)
- Node.js 18+ & npm
- Git

### Step 1: Install Ollama & Pull Local LLM
1. Download and install **Ollama** from the official website: [ollama.com](https://ollama.com).
2. Start the Ollama application (confirm it is running by checking the tray icon).
3. Open your terminal and run the following command to download the lightweight model:
   ```bash
   ollama pull qwen2.5:1.5b
   ```

### Step 2: Setup Python Virtual Environment
1. Open a terminal in the project root:
   ```bash
   python -m venv .venv
   ```
2. Activate the virtual environment:
   - **Windows (PowerShell):**
     ```powershell
     .venv\Scripts\activate
     ```
   - **Linux/macOS:**
     ```bash
     source .venv/bin/activate
     ```
3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```

### Step 3: Ingest & Sync Documents
1. Ensure the directories inside `data/raw/` contain document files. (To test immediately, some mock documentation like `git_and_github.md` is provided under `data/raw/markdown/`).
2. Run the ingestion process to parse and cache text chunks:
   ```bash
   python -m core.ingest
   ```
3. Generate the vector store index:
   ```bash
   python -m core.embedder
   ```

### Step 4: Launch Backend API Server
Start the FastAPI server on port 8000:
```bash
uvicorn api.main:app --reload
```
- API Docs (Swagger): [http://localhost:8000/docs](http://localhost:8000/docs)

### Step 5: Launch Next.js Frontend UI
1. Open a separate terminal window and navigate to the `ui/` directory:
   ```bash
   cd ui
   ```
2. Install npm packages:
   ```bash
   npm install
   ```
3. Start the Next.js development server:
   ```bash
   npm run dev
   ```
4. Open your browser and navigate to: [http://localhost:3000](http://localhost:3000).

---

## API Endpoints Reference

### 1. Submit Question (RAG Query)
- **Endpoint:** `POST /ask`
- **Request Body:**
  ```json
  {
    "question": "What is detached HEAD state?"
  }
  ```
- **Response Shape:**
  ```json
  {
    "answer": "A detached HEAD state occurs when your repository is pointed at a specific commit instead of a branch...",
    "citations": [
      {
        "source": "git_and_github.md",
        "chunk_id": "markdown_git_and_github_chunk_011",
        "score": 0.8754
      }
    ],
    "latency_ms": 1420,
    "query_id": "q_20260710_134522"
  }
  ```

### 2. Sync / Reindex Database
- **Endpoint:** `POST /reindex`
- **Description:** Scans the raw folders, runs text parsers, rebuilds document chunks, generates new embeddings, and updates ChromaDB.
- **Response:**
  ```json
  {
    "status": "success",
    "total_chunks": 34
  }
  ```

### 3. Upload File
- **Endpoint:** `POST /upload`
- **Request:** Form-Data containing `file`
- **Description:** Saves files under corresponding subfolders depending on extensions. Supports `.pdf` -> `/pdf`, `.docx` -> `/docx`, `.md`/`.txt` -> `/markdown`, and `.csv` -> `/csv`.

### 4. Export to Word
- **Endpoint:** `GET /export/word?query_id=<query_id>`
- **Response:** Streams a formatted `.docx` file containing report metadata, question, answer, and a citation summary table.

### 5. Export to PDF
- **Endpoint:** `GET /export/pdf?query_id=<query_id>`
- **Response:** Streams an optimized, styled `.pdf` file compiled using `ReportLab`.

---

## Advanced UI/UX Enhancements

### ChatGPT-Style Markdown Rendering
To keep responses legible, the client application features a robust Markdown parser. Instead of rendering raw text, it structures headers, formats list markers into HTML bullets, and converts inline backticks into stylized blocks.

### Interactive Code Blocks with Copy Feature
When the LLM outputs command-line scripts or program scripts, they are captured in dedicated dark panels. The header bar of each code block displays the programming language and includes an interactive **"Copy code"** button that changes to a green **"Copied!"** checkmark on success.

```text
┌────────────────────────────────────────────────────────┐
│ BASH                                         📋 Copy   │
├────────────────────────────────────────────────────────┤
│ git checkout -b feature/mobile-ui                      │
└────────────────────────────────────────────────────────┘
```

### Collapsible Grounding Citations
To keep the chat clean, citations are presented in a collapsible **"Sources cited"** accordion under each response. Expanding it reveals:
- The exact source document name.
- Similarity matching percentage (e.g., `87% match`).
- A visual, colored similarity progress bar (green for high match, orange for moderate).
- The matching chunk ID.

### Export Systems (Word & PDF)
Every valid assistant response includes buttons to export the answer segment. You can download either a styled Word document or a formatted PDF generated dynamically with metadata, user query, RAG answer, and citations tables.

### Responsive Mobile UI Overlay Drawer
The layout scales perfectly down to mobile screens.
- **Mobile Viewport:** The left-hand sidebar is hidden, and a **Menu (☰)** button appears in the top header.
- **Drawer Mechanism:** Clicking the menu button slides the sidebar out from the left. A semi-transparent backdrop overlay covers the rest of the workspace.
- **Dismiss Actions:** Clicking the backdrop, selecting a chat log, clicking "New Conversation", or clicking the close **"X"** button will slide the sidebar out of view.

---

## RAG Pipeline Performance Optimizations

### Smart Greetings Detection
Standard RAG architectures execute vector database searches for every user input. For casual inputs (e.g., *"hi"*, *"good morning buddy"*, *"yo"*), this results in unnecessary search latency (often 10+ seconds on CPU hardware) and displays irrelevant sources.

Our pipeline resolves this by pre-processing user questions:
```python
def is_greeting(text: str) -> bool:
    cleaned = text.strip().lower().replace(",", " ").replace(".", " ").replace("!", " ").replace("?", " ")
    words = cleaned.split()
    if not words:
        return False
    greeting_words = {
        "hi", "hello", "hey", "hola", "greetings", "morning", "afternoon", "evening",
        "good", "howdy", "hii", "heelo", "there", "sup", "whats", "what's", "up", "yo",
        "buddy", "friend", "dude", "everyone", "all", "dear", "how", "are", "you", "doing"
    }
    return all(w in greeting_words for w in words)
```
If a greeting is detected, **it bypasses vector database queries entirely**, reducing latency to under a second, clearing the citations list, and rendering a casual, conversational response.

### Context Length Capping
To ensure the local LLM doesn't crawl or freeze under hardware limitations, individual retrieved text chunks are trimmed to `300` characters, and the total context block fed into the prompt is capped at `1500` characters. This ensures fast response times (10-15 seconds) even on basic systems.

### Robust Request Timeouts
First-time LLM requests require Ollama to load the model into memory. On CPU systems, this cold start can take up to 40 seconds. We increased the HTTP post request timeout in `core/rag.py` to `120.0` seconds to fully accommodate this cold-start delay without failing.

---

## Evaluation & Synthetic Data Tools

The project includes built-in tools to validate system accuracy and evaluate performance:

1. **Synthetic Data Generation (`tools/synth_data.py`):**
   Reads raw documents and generates mock questions and ground-truth answers to build a test suite.
2. **System Evaluation Suite (`tools/eval.py`):**
   Queries the RAG pipeline with test queries and compiles metrics into a structured report `logs/eval_report.json`:
   - **Retrieval Recall:** Measures how often the ground-truth document was present in the top-K retrieved chunks.
   - **Latency:** Records execution speeds.
   - **Citation Hit Rate:** Measures the accuracy of source files listed.

Run evaluation by executing:
```bash
python tools/eval.py
```

---

## Author & License

- **Author:** Niraj
- **Project Scope:** AI Knowledge Assistant – Internship Onboarding Project
- **License:** [MIT License](LICENSE)
