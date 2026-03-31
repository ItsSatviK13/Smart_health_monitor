from typing import Optional
from datetime import datetime
from enum import Enum
from beanie import Document, Link
from app.models.user import User

class Gender(str, Enum):
    male = "male"
    female = "female"
    other = "other"

class PatientProfile(Document):
    user: Link[User]
    name: str
    dob: datetime
    gender: Gender
    height_cm: float
    weight_kg: float
    bmi: float
    avatar_url: Optional[str] = None

    class Settings:
        name = "patient_profiles"
