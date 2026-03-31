import motor.motor_asyncio
from beanie import init_beanie
from app.config import settings

from app.models.user import User
from app.models.admin_profile import AdminProfile
from app.models.consultant_profile import ConsultantProfile
from app.models.patient_profile import PatientProfile
from app.models.signup_request import SignupRequest
from app.models.audit_log import AuditLog
from app.models.connection import Connection
from app.models.vitals import VitalsLog
from app.models.message import Message
from app.models.rag_document import RagDocument
from app.models.medical_history import MedicalHistory

async def init_db():
    client = motor.motor_asyncio.AsyncIOMotorClient(settings.mongodb_uri)
    await init_beanie(database=client.smart_health, document_models=[
        User,
        AdminProfile,
        ConsultantProfile,
        PatientProfile,
        SignupRequest,
        AuditLog,
        Connection,
        VitalsLog,
        Message,
        RagDocument,
        MedicalHistory
    ])
