"""
tools/eval.py

Automated evaluation runner for the AI Knowledge Assistant.
Runs a set of test queries against the RAG pipeline and evaluates:
- Average Latency (ms)
- Citation Coverage (percentage of queries that produced citations)
- Retrieval Recall (percentage of expected source documents correctly cited)
- Answer Length (characters)
"""

import os
import sys
import time
import json
from datetime import datetime
from pathlib import Path

# Add project root to python path to import core modules
PROJECT_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(PROJECT_ROOT))

from core.rag import ask_question

# Evaluation test suite questions, expected source files, and keyword targets
TEST_SUITE = [
    {
        "question": "What is the role of a Care Partner in KidCare?",
        "expected_sources": ["kidcare.pdf"],
        "keywords": ["register", "patient", "history", "appointment"]
    },
    {
        "question": "What sections are in the Periodic History Form?",
        "expected_sources": ["kidcare.pdf"],
        "keywords": ["family", "prenatal", "birth", "developmental", "nutrition"]
    },
    {
        "question": "Explain appointment booking confirmation in KidCare.",
        "expected_sources": ["kidcare.pdf"],
        "keywords": ["slot", "code", "status", "appointment"]
    },
    {
        "question": "What are the three stages of Git?",
        "expected_sources": ["git_and_github.md", "git_and_github.docx"],
        "keywords": ["working", "staging", "repository", "index", "commit"]
    },
    {
        "question": "What is a detached HEAD state in Git?",
        "expected_sources": ["git_and_github.md", "git_and_github.docx"],
        "keywords": ["commit", "pointer", "branch", "checkout"]
    },
    {
        "question": "What files are inside the .git folder?",
        "expected_sources": ["git_and_github.md", "git_and_github.docx"],
        "keywords": ["head", "config", "objects", "refs"]
    },
    {
        "question": "Explain fast-forward merge vs three-way merge.",
        "expected_sources": ["git_and_github.md", "git_and_github.docx"],
        "keywords": ["pointer", "commit", "conflict", "recursive"]
    },
    {
        "question": "What is git init used for?",
        "expected_sources": ["git_and_github.md", "git_and_github.docx"],
        "keywords": ["initialize", "repository", "folder", "hidden"]
    }
]

def run_evaluation():
    print("=" * 70)
    print("         RAG PIPELINE QUALITY & LATENCY EVALUATION RUNNER")
    print("=" * 70)
    print(f"Timestamp : {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    print(f"Test Suite: {len(TEST_SUITE)} queries")
    print("-" * 70)

    results = []
    total_latency = 0
    total_recall = 0.0
    citations_count = 0
    
    for i, test in enumerate(TEST_SUITE, 1):
        question = test["question"]
        expected_srcs = test["expected_sources"]
        keywords = test["keywords"]
        
        print(f"\n[{i}/{len(TEST_SUITE)}] Query: \"{question}\"")
        
        # Execute query
        start_time = time.time()
        res = ask_question(question)
        elapsed_ms = int((time.time() - start_time) * 1000)
        
        answer = res.get("answer", "")
        citations = res.get("citations", [])
        
        # 1. Measure Citation Coverage
        has_citations = len(citations) > 0
        if has_citations:
            citations_count += 1
            
        # 2. Measure Retrieval Recall (does citation match expected sources)
        cited_sources = [c["source"].lower() for c in citations]
        matched_sources = [src for src in expected_srcs if src.lower() in cited_sources]
        recall_score = len(matched_sources) / len(expected_srcs) if expected_srcs else 1.0
        total_recall += recall_score
        
        # 3. Keyword grounding verification
        matched_keywords = [kw for kw in keywords if kw.lower() in answer.lower()]
        keyword_recall = len(matched_keywords) / len(keywords) if keywords else 1.0
        
        total_latency += res["latency_ms"]
        
        print(f"  +- Latency : {res['latency_ms']} ms (RAG tracking) / {elapsed_ms} ms (Process)")
        print(f"  +- Cited   : {', '.join(set([c['source'] for c in citations])) if citations else 'None'}")
        print(f"  +- Recall  : {recall_score * 100:.1f}% Source Coverage / {keyword_recall * 100:.1f}% Keyword Containment")
        
        results.append({
            "query_index": i,
            "question": question,
            "latency_ms": res["latency_ms"],
            "recall_score": recall_score,
            "keyword_recall": keyword_recall,
            "has_citations": has_citations,
            "cited_sources": list(set([c["source"] for c in citations])),
            "answer_length_chars": len(answer)
        })

    # Aggregate metrics
    avg_latency = total_latency / len(TEST_SUITE)
    avg_recall = total_recall / len(TEST_SUITE)
    citation_coverage = citations_count / len(TEST_SUITE)
    
    print("\n" + "=" * 70)
    print("                           SUMMARY METRICS")
    print("=" * 70)
    print(f"Average Latency           : {avg_latency:.2f} ms")
    print(f"Citation Coverage Rate    : {citation_coverage * 100:.2f}%")
    print(f"Average Retrieval Recall  : {avg_recall * 100:.2f}%")
    print("-" * 70)
    
    # Save results to logs/
    logs_dir = PROJECT_ROOT / "logs"
    logs_dir.mkdir(parents=True, exist_ok=True)
    report_file = logs_dir / "eval_report.json"
    
    report_data = {
        "timestamp": datetime.utcnow().strftime("%Y-%m-%dT%H:%M:%SZ"),
        "aggregate_metrics": {
            "total_queries": len(TEST_SUITE),
            "average_latency_ms": avg_latency,
            "citation_coverage_rate": citation_coverage,
            "average_retrieval_recall": avg_recall
        },
        "query_results": results
    }
    
    with open(report_file, "w", encoding="utf-8") as f:
        json.dump(report_data, f, indent=2)
        
    print(f"Saved evaluation metrics report to: {report_file}")
    print("=" * 70)

if __name__ == "__main__":
    run_evaluation()
