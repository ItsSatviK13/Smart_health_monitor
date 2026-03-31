from datetime import datetime
from beanie import Document, PydanticObjectId
from pydantic import Field

class AuditLog(Document):
    admin_id: PydanticObjectId
    target_id: PydanticObjectId
    action: str  # e.g., "approve_consultant", "toggle_user_status"
    metadata_log: str = "" # serialized json or notes
    created_at: datetime = Field(default_factory=datetime.utcnow)

    class Settings:
        name = "audit_logs"
