import base64
import time
from pathlib import Path
import pymupdf
import requests
from core.config import GEMINI_API_KEY, GEMINI_MODEL


def _ocr_batch_with_gemini(batch: list[tuple[int, bytes]]) -> list[str]:
    # Extract text from a batch of scanned PDF page images using a single Gemini Vision API call.
    if not GEMINI_API_KEY or not batch:
        return [""] * len(batch)

    url = f"https://generativelanguage.googleapis.com/v1beta/models/{GEMINI_MODEL}:generateContent"
    parts = [
        {
            "text": (
                f"Extract all text, headings, subject names, paper codes, and question numbers "
                f"from these {len(batch)} scanned document page(s) accurately in order. "
                "Separate each page with '---PAGE_BREAK---'. Return only the extracted text."
            )
        }
    ]
    for _, png_bytes in batch:
        parts.append({"inline_data": {"mime_type": "image/png", "data": base64.b64encode(png_bytes).decode("ascii")}})

    payload = {"contents": [{"role": "user", "parts": parts}]}
    page_range = f"{batch[0][0]}-{batch[-1][0]}"

    for attempt in range(3):
        try:
            resp = requests.post(
                url,
                json=payload,
                headers={"Content-Type": "application/json", "x-goog-api-key": GEMINI_API_KEY},
                timeout=60.0,
            )
            if resp.status_code == 200:
                candidates = resp.json().get("candidates") or []
                if candidates:
                    resp_parts = (candidates[0].get("content") or {}).get("parts") or []
                    full_text = "".join(p.get("text", "") for p in resp_parts).strip()
                    split_pages = [p.strip() for p in full_text.split("---PAGE_BREAK---")]
                    if len(split_pages) == len(batch):
                        return split_pages
                    return [full_text] + [""] * (len(batch) - 1)
            if resp.status_code == 429 and attempt < 2:
                time.sleep(3 * (attempt + 1))
                continue
            print(f"[PDF OCR WARNING] Pages {page_range} returned status {resp.status_code}")
            break
        except requests.exceptions.RequestException as e:
            print(f"[PDF OCR WARNING] Pages {page_range} failed: {e}")
            break
    return [""] * len(batch)


# Parse PDF files and return text content (with Gemini Vision OCR fallback for scanned pages).
def read_pdf(filepath: Path) -> str:
    doc = pymupdf.open(filepath)
    page_texts = []
    ocr_jobs = []

    for idx, page in enumerate(doc):
        text = page.get_text().strip()
        # Trigger OCR when a page has negligible selectable text but contains embedded images
        if len(text) < 50 and page.get_images():
            pix = page.get_pixmap(matrix=pymupdf.Matrix(150 / 72, 150 / 72))
            ocr_jobs.append((idx, pix.tobytes("png")))
            page_texts.append(text)
        else:
            page_texts.append(text)

    doc.close()

    if ocr_jobs and GEMINI_API_KEY:
        BATCH_SIZE = 5
        batches = [ocr_jobs[i : i + BATCH_SIZE] for i in range(0, len(ocr_jobs), BATCH_SIZE)]
        print(f"[PDF OCR] Running Gemini Vision OCR on {len(ocr_jobs)} scanned page(s) in {len(batches)} batch(es) for {filepath.name}...")
        for b in batches:
            extracted_list = _ocr_batch_with_gemini([(idx + 1, img) for idx, img in b])
            for (idx, _), ocr_text in zip(b, extracted_list):
                if ocr_text:
                    page_texts[idx] = ocr_text

    return "\n\n".join(t for t in page_texts if t)
