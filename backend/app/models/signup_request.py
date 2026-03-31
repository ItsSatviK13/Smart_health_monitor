from datetime import datetime
from typing import Optional
from beanie import Document, Link
from pydantic import Field
from app.models.user import User, Role
from app.models.consultant_profile import ApprovalStatus

class SignupRequest(Document):
    user: Link[User]
    role: Role
    status: ApprovalStatus = ApprovalStatus.pending
    reviewed_by: Optional[Link[User]] = None
    reviewed_at: Optional[datetime] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)

    class Settings:
        name = "signup_requests"
