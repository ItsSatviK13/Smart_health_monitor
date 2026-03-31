from datetime import datetime
from beanie import Document, Link, Indexed
from pydantic import Field
from app.models.user import User

class VitalsLog(Document):
    patient_id: Link[User]
    heart_rate: int = Field(ge=30, le=250)
    temperature: float = Field(ge=30.0, le=45.0, default=37.0)
    notes: str = ""
    recorded_at: Indexed(datetime) = Field(default_factory=datetime.utcnow)

    class Settings:
        name = "vitals_logs"
