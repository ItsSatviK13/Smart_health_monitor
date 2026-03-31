from datetime import datetime
from enum import Enum
from beanie import Document, Indexed
from pydantic import Field

class Role(str, Enum):
    admin = "admin"
    consultant = "consultant"
    patient = "patient"

class User(Document):
    email: Indexed(str, unique=True)
    password_hash: str
    role: Role
    is_active: bool = True
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

    class Settings:
        name = "users"
