# AI Knowledge Assistant

> AI-powered internal knowledge assistant built using Retrieval-Augmented Generation (RAG), ChromaDB, Sentence Transformers, Ollama, FastAPI, and Next.js.

---

## Overview

AI Knowledge Assistant is a local, open-source knowledge retrieval system that allows users to ask questions about internal company documents and receive grounded answers with citations.

The system ingests documents, creates embeddings, stores them in a vector database, retrieves relevant context, and uses a local Large Language Model (LLM) to generate accurate responses.

This project simulates how enterprise knowledge assistants are built using Azure OpenAI, AWS Bedrock, Cognitive Search, or Amazon Kendra.

---

## Problem Statement

In many organizations, important information is spread across:

- PDFs
- SOP documents
- HR policies
- Engineering guides
- Team FAQs
- Shared drives

Finding information becomes time-consuming.

This project solves that problem by providing a ChatGPT-like interface that understands company documents and answers questions instantly.

Example:

User:

```text
How do I deploy code to production?
```

System:

```text
According to deployment_sop.pdf,
developers must first deploy to staging,
complete validation testing,
and then create a pull request to main.
```

---

# Architecture

## High Level Design (HLD)

The High-Level Design shows the major components and interactions.

![HLD](designs/system/hld.png)

## Low Level Design (LLD)

![LLD](designs/system/lld.png)

# Screenshots

## Desktop UI

![Desktop UI](designs/screens/ui-desktop.png)

## Tablet UI

![Tablet UI](designs/screens/ui-tablet.png)

## Mobile UI

![Mobile UI](designs/screens/ui-mobile.png)

---

# Features

## Document Ingestion

Supports:

- PDF
- DOCX
- Markdown
- CSV

## Semantic Search

- Vector search
- Similarity ranking
- Metadata retrieval

## RAG Pipeline

- Grounded answers
- Context-aware generation
- Hallucination reduction

## Citations

Every answer contains:

- source file
- chunk id
- similarity score

## Export Support

- Word (.docx)
- Excel (.xlsx)

## Evaluation

Tracks:

- Latency
- Recall@K
- Citation Coverage
- Retrieval Accuracy

---

# Technology Stack

| Layer        | Technology             |
| ------------ | ---------------------- |
| LLM          | Ollama                 |
| Models       | Qwen 2.5 / Llama 3.1   |
| Embeddings   | BAAI/bge-small-en-v1.5 |
| Vector DB    | ChromaDB               |
| Backend      | FastAPI                |
| Frontend     | Next.js                |
| PDF Parsing  | PyMuPDF                |
| DOCX Parsing | docx2txt               |
| CSV Parsing  | pandas                 |
| Exports      | python-docx, openpyxl  |
| Logging      | JSON Logs              |
| Environment  | python-dotenv          |

---

# Project Structure

```text
ai-knowledge-assistant/
│
├── api/
│   ├── main.py
│   ├── models.py
│   └── middleware.py
│
├── core/
│   ├── ingest.py
│   ├── chunker.py
│   ├── embedder.py
│   ├── retriever.py
│   └── rag.py
│
├── ui/
│
├── tools/
│   ├── synth_data.py
│   └── eval.py
│
├── docs/
│   ├── HLD.md
│   ├── LLD.md
│   └── images/
│       ├── hld.png
│       ├── lld.png
│       ├── ui-desktop.png
│       ├── ui-tablet.png
│       └── ui-mobile.png
│
├── data/
│   ├── raw/
│   └── processed/
│
├── vector_store/
├── exports/
├── logs/
│
├── .env.example
├── .gitignore
├── requirements.txt
├── Makefile
└── README.md
```

---

# Installation

## Clone Repository

```bash
git clone <repository-url>
cd ai-knowledge-assistant
```

---

## Create Virtual Environment

Windows

```bash
python -m venv venv
venv\Scripts\activate
```

Linux/macOS

```bash
python -m venv venv
source venv/bin/activate
```

---

## Install Dependencies

```bash
pip install -r requirements.txt
```

---

## Install Ollama

Install:

```text
https://ollama.com
```

Download model:

```bash
ollama pull qwen2.5:7b
```

or

```bash
ollama pull llama3.1:8b
```

Start Ollama:

```bash
ollama serve
```

---

# Environment Variables

Create `.env`

```env
OLLAMA_URL=http://localhost:11434
OLLAMA_MODEL=qwen2.5:7b
CHROMA_PATH=vector_store
TOP_K=5
```

---

# Running the Application

## Step 1 — Generate Sample Documents

```bash
python tools/synth_data.py
```

---

## Step 2 — Run Ingestion

```bash
python -m core.ingest
```

Output:

```text
data/processed/chunks.json
```

---

## Step 3 — Generate Embeddings

```bash
python -m core.embedder
```

Output:

```text
vector_store/
```

---

## Step 4 — Start Backend

```bash
uvicorn api.main:app --reload
```

Backend URL:

```text
http://localhost:8000
```

Swagger:

```text
http://localhost:8000/docs
```

---

## Step 5 — Start Frontend

```bash
cd ui
npm install
npm run dev
```

Frontend:

```text
http://localhost:3000
```

---

# API Endpoints

## Health Check

```http
GET /health
```

---

## Ask Question

```http
POST /ask
```

Request:

```json
{
  "question": "What is the leave policy?",
  "top_k": 5
}
```

---

## Reindex Documents

```http
POST /reindex
```

---

## Export Word

```http
GET /export/word?query_id=<query_id>
```

---

## Export Excel

```http
GET /export/excel?query_id=<query_id>
```

---

# Evaluation

Run evaluation:

```bash
make eval
```

Metrics:

- Recall@K
- Citation Coverage
- Latency
- Source Hit Rate

Output:

```text
logs/eval_results.json
```

---

# Makefile Commands

```bash
make install
make reindex
make run-api
make run-ui
make run
make eval
make clean
```

---

# Security

Implemented:

- Environment variables
- Basic API protection
- PII redaction support
- Structured logging

Potential Improvements:

- JWT authentication
- Role-based access control
- Audit logging

---

# Future Enhancements

- Hybrid Search (BM25 + Vector Search)
- Cross Encoder Re-ranking
- Streaming Responses
- Multi-user Support
- Docker Deployment
- Azure OpenAI Integration
- AWS Bedrock Integration
- Usage Analytics Dashboard

---

# Demo Flow

### 1. Architecture Walkthrough

Explain:

- HLD
- LLD
- Data Flow

### 2. Ingestion Demo

```bash
make reindex
```

### 3. Vector Search Demo

```python
from core.retriever import search
search("What is the leave policy?")
```

### 4. Live Chat Demo

Ask:

- What is the leave policy?
- How do I deploy code?
- Who should I contact for IT support?

### 5. Evaluation Demo

```bash
make eval
```

---

# Success Criteria

The project is considered complete when:

- Documents are successfully ingested
- Chunks are generated
- Embeddings are stored
- Vector search returns relevant results
- RAG pipeline generates grounded answers
- Citations are displayed
- Exports work correctly
- Evaluation metrics are produced
- End-to-end demo works successfully

---

# License

MIT License

---

# Author

Niraj

AI Knowledge Assistant – Internship Onboarding Project
