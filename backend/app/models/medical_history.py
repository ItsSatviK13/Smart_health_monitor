from datetime import datetime
from typing import Optional, List
from beanie import Document, Link
from pydantic import Field
from app.models.user import User

class MedicalHistory(Document):
    patient_id: Link[User]
    entry_type: str  # e.g. "diagnosis", "prescription", "lab_result", "surgery", "allergy"
    title: str
    description: Optional[str] = None
    date: datetime = Field(default_factory=datetime.utcnow)
    attachments: List[str] = []
    is_deleted: bool = False
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

    class Settings:
        name = "medical_history"
        indexes = [
            [("patient_id", 1), ("date", -1)]
        ]
