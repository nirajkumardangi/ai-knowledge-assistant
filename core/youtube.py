"""
core/youtube.py

Extracts transcripts from YouTube videos and indexes them into ChromaDB.
"""

import re
from datetime import datetime
from urllib.parse import parse_qs, urlparse
import requests
from youtube_transcript_api import YouTubeTranscriptApi
from core.chunker import chunk_text
from core.config import CHUNK_SIZE, OVERLAP, RAW_DIR


def extract_video_id(url: str) -> str | None:
    # Extract the 11-character YouTube video ID from standard URLs or raw ID.
    raw = (url or "").strip()
    if not raw:
        return None
    if re.fullmatch(r"[A-Za-z0-9_-]{11}", raw):
        return raw

    parsed = urlparse(raw)
    host = (parsed.hostname or "").lower()
    if "youtu.be" in host:
        vid = parsed.path.strip("/").split("/")[0]
        return vid if re.fullmatch(r"[A-Za-z0-9_-]{11}", vid) else None

    if "youtube.com" in host or "youtube-nocookie.com" in host:
        if parsed.path == "/watch":
            vid = (parse_qs(parsed.query).get("v") or [None])[0]
            return vid if vid and re.fullmatch(r"[A-Za-z0-9_-]{11}", vid) else None
        for prefix in ("/shorts/", "/embed/", "/live/", "/v/"):
            if parsed.path.startswith(prefix):
                vid = parsed.path[len(prefix):].split("/")[0]
                return vid if re.fullmatch(r"[A-Za-z0-9_-]{11}", vid) else None
    return None


def _format_timestamp(seconds: float) -> str:
    total = int(seconds)
    mins, secs = divmod(total, 60)
    hrs, mins = divmod(mins, 60)
    if hrs > 0:
        return f"{hrs:02d}:{mins:02d}:{secs:02d}"
    return f"{mins:02d}:{secs:02d}"


def fetch_youtube_transcript(url: str) -> tuple[str, str]:
    # Fetch and format transcript text for a YouTube URL. Returns (video_id, formatted_text).
    video_id = extract_video_id(url)
    if not video_id:
        raise ValueError("Invalid YouTube URL or video ID.")

    api = YouTubeTranscriptApi()
    try:
        fetched = api.fetch(video_id, languages=["en", "hi", "en-US", "en-IN"])
    except Exception:
        transcript_list = api.list(video_id)
        first_transcript = next(iter(transcript_list), None)
        if first_transcript is None:
            raise ValueError("No transcript available for this YouTube video.")
        fetched = first_transcript.fetch()

    lines = []
    for entry in fetched:
        text = getattr(entry, "text", None) or (entry.get("text") if isinstance(entry, dict) else "")
        start = getattr(entry, "start", None)
        if start is None and isinstance(entry, dict):
            start = entry.get("start", 0.0)
        cleaned = " ".join(str(text).split())
        if cleaned:
            lines.append(f"[{_format_timestamp(start or 0.0)}] {cleaned}")

    if not lines:
        raise ValueError("Transcript is empty for this YouTube video.")

    return video_id, "\n".join(lines)


def fetch_youtube_title(video_id: str) -> str:
    # Fetch the YouTube video title using the public oEmbed endpoint.
    try:
        resp = requests.get(
            "https://www.youtube.com/oembed",
            params={"url": f"https://www.youtube.com/watch?v={video_id}", "format": "json"},
            timeout=5.0,
        )
        if resp.status_code == 200:
            title = (resp.json().get("title") or "").strip()
            if title:
                return title
    except requests.RequestException:
        pass
    return f"YouTube Video ({video_id})"


def build_youtube_chunks(url: str) -> tuple[str, str, str, list[dict]]:
    # Fetch transcript & title, save to data/raw/markdown, and build chunk dicts for ChromaDB.
    video_id, transcript_text = fetch_youtube_transcript(url)
    title = fetch_youtube_title(video_id)
    source_name = f"youtube_{video_id}.txt"

    dest_dir = RAW_DIR / "markdown"
    dest_dir.mkdir(parents=True, exist_ok=True)
    dest_path = dest_dir / source_name
    dest_path.write_text(
        f"YouTube Title: {title}\nYouTube Video ID: {video_id}\nURL: {url.strip()}\n\n{transcript_text}",
        encoding="utf-8",
    )

    chunks = chunk_text(text=transcript_text, chunk_size=CHUNK_SIZE, overlap=OVERLAP)
    today = datetime.now().strftime("%Y-%m-%d")
    total_chunks = len(chunks)

    chunk_dicts = []
    for index, chunk in enumerate(chunks, start=1):
        chunk_dicts.append({
            "chunk_id": f"markdown_youtube_{video_id}_chunk_{index:03d}",
            "text": chunk,
            "source": source_name,
            "metadata": {
                "title": title,
                "date": today,
                "chunk_index": index,
                "total_chunks": total_chunks,
            },
        })

    return video_id, title, source_name, chunk_dicts
