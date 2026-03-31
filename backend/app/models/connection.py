from datetime import datetime
from enum import Enum
from typing import Optional
from beanie import Document, Link, Indexed
from pydantic import Field
from app.models.user import User

class ConnectionStatus(str, Enum):
    pending = "pending"
    active = "active"
    terminated = "terminated"

class Connection(Document):
    patient_id: Link[User]
    consultant_id: Link[User]
    status: ConnectionStatus = ConnectionStatus.pending
    requested_at: datetime = Field(default_factory=datetime.utcnow)
    responded_at: Optional[datetime] = None
    terminated_at: Optional[datetime] = None

    class Settings:
        name = "connections"
        # Beanie allows compound indexes
        indexes = [
            ["patient_id", "status"],
            ["consultant_id", "status"]
        ]
