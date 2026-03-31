from typing import List
from beanie import Document, Link
from app.models.user import User

class AdminProfile(Document):
    user: Link[User]
    name: str
    permissions: List[str] = []

    class Settings:
        name = "admin_profiles"
