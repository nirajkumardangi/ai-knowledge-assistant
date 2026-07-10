# Makefile for AI Knowledge Assistant

.PHONY: install run-api run-backend run-ui run-frontend reindex eval clean

# Install all dependencies (python and npm)
install:
	.venv\Scripts\pip install -r requirements.txt
	cd ui && npm install

# Start the FastAPI backend server
run-api:
	.venv\Scripts\python -m uvicorn api.main:app --host 127.0.0.1 --port 8000

run-backend: run-api

# Start the Next.js frontend development server
run-ui:
	cd ui && npm run dev

run-frontend: run-ui

# Trigger document parsing and ChromaDB index rebuilding via API
reindex:
	.venv\Scripts\python -c "import requests; print(requests.post('http://127.0.0.1:8000/reindex').json())"

# Run quality and latency metrics evaluation
eval:
	.venv\Scripts\python tools/eval.py

# Clean up Python and build artifacts
clean:
	rm -rf ui/.next ui/node_modules ui/package-lock.json
	find . -type d -name "__pycache__" -exec rm -rf {} +
	find . -type f -name "*.pyc" -delete
