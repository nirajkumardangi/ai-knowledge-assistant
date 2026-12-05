from pydantic import BaseModel, Field

# Pydantic models for request validation and API responses.

class QuestionRequest(BaseModel):
    # Schema for question request payload.
    question: str = Field(..., description="The user query.")
    source_filter: str | None = Field(default=None, description="Optional source filename filter.")

class Citation(BaseModel):
    # Schema for source document citations.
    source: str = Field(..., description="Source document name.")
    chunk_id: str = Field(..., description="Unique chunk identifier.")
    score: float = Field(..., description="Similarity score.")

class AskResponse(BaseModel):
    # Schema for response from the /ask endpoint.
    answer: str = Field(..., description="The generated answer.")
    citations: list[Citation] = Field(..., description="Citations used.")
    latency_ms: int = Field(..., description="Execution time in milliseconds.")
    query_id: str = Field(..., description="Unique query ID.")

class ReindexResponse(BaseModel):
    # Schema for response from the /reindex endpoint.
    status: str = Field(..., description="Success or failure status.")
    total_chunks: int = Field(..., description="Total indexed chunks.")


class DocumentItem(BaseModel):
    # Schema for an uploaded document in data/raw.
    name: str = Field(..., description="Document filename.")
    display_name: str | None = Field(default=None, description="Friendly display title (e.g., YouTube video title).")
    type: str = Field(..., description="Document category folder.")
    size_bytes: int = Field(..., description="File size in bytes.")
    indexed: bool = Field(..., description="Whether the document is indexed in ChromaDB.")


class DocumentsResponse(BaseModel):
    # Schema for response from the /documents endpoint.
    documents: list[DocumentItem] = Field(..., description="List of uploaded documents.")


class YouTubeRequest(BaseModel):
    # Schema for YouTube video transcript ingestion request.
    url: str = Field(..., description="YouTube video URL or ID.")


class YouTubeResponse(BaseModel):
    # Schema for response from the /youtube endpoint.
    status: str = Field(..., description="Success or failure status.")
    video_id: str = Field(..., description="Extracted YouTube video ID.")
    title: str = Field(..., description="YouTube video title.")
    source: str = Field(..., description="Stored source filename.")
    chunks_added: int = Field(..., description="Number of chunks created for the video.")
    total_chunks: int = Field(..., description="Total indexed chunks.")


class DeleteDocumentResponse(BaseModel):
    # Schema for response from the DELETE /documents endpoint.
    status: str = Field(..., description="Success or failure status.")
    filename: str = Field(..., description="Deleted document filename.")
    total_chunks: int = Field(..., description="Remaining indexed chunks.")
