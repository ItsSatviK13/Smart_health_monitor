from datetime import datetime
from typing import Optional
from beanie import Document
from pydantic import Field

class RagDocument(Document):
    filename: str
    status: str = "processing"  # processing, ready, failed
    chunk_count: int = 0
    uploaded_at: datetime = Field(default_factory=datetime.utcnow)
    error_message: Optional[str] = None

    class Settings:
        name = "rag_documents"
