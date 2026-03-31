from pydantic import BaseModel, EmailStr
from typing import Optional
from datetime import datetime
from app.models.user import Role
from app.models.patient_profile import Gender

# User Login Schema
class LoginRequest(BaseModel):
    email: EmailStr
    password: str

class UserMetadata(BaseModel):
    id: str
    email: EmailStr
    role: Role

class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    user: UserMetadata

class PatientSignupRequest(BaseModel):
    email: EmailStr
    password: str
    name: str
    dob: datetime
    gender: Gender
    height_cm: float
    weight_kg: float

class ConsultantSignupRequest(BaseModel):
    email: EmailStr
    password: str
    name: str
    specialization: str
    license_number: str
    bio: Optional[str] = ""
