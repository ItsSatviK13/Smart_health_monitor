from typing import Optional
from enum import Enum
from beanie import Document, Link
from app.models.user import User

class ApprovalStatus(str, Enum):
    pending = "pending"
    approved = "approved"
    rejected = "rejected"

class ConsultantProfile(Document):
    user: Link[User]
    name: str
    specialization: str
    license_number: str
    bio: str = ""
    avatar_url: Optional[str] = None
    approval_status: ApprovalStatus = ApprovalStatus.pending
    active_patient_count: int = 0

    class Settings:
        name = "consultant_profiles"
