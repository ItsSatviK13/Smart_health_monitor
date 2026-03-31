import asyncio
from app.database import init_db
from app.models.user import User, Role
from app.models.admin_profile import AdminProfile
from app.models.patient_profile import PatientProfile, Gender
from app.models.consultant_profile import ConsultantProfile, ApprovalStatus
from app.dependencies.auth import get_password_hash
from datetime import datetime

async def seed():
    print("Connecting to DB and seeding...")
    await init_db()
    
    # Check if admin exists
    admin_exists = await User.find_one(User.email == "admin@smarthealth.com")
    if not admin_exists:
        admin_user = User(
            email="admin@smarthealth.com",
            password_hash=get_password_hash("admin123"),
            role=Role.admin,
            is_active=True
        )
        await admin_user.insert()
        await AdminProfile(user=admin_user, name="Super Admin", permissions=["all"]).insert()
        print("Inserted admin@smarthealth.com / admin123")
        
    # Seed default patient
    patient_exists = await User.find_one(User.email == "patient@smarthealth.com")
    if not patient_exists:
        pat_user = User(
            email="patient@smarthealth.com",
            password_hash=get_password_hash("patient123"),
            role=Role.patient,
            is_active=True
        )
        await pat_user.insert()
        await PatientProfile(
            user=pat_user,
            name="John Doe",
            dob=datetime(1990, 1, 1),
            gender=Gender.male,
            height_cm=180.0,
            weight_kg=75.0,
            bmi=23.15
        ).insert()
        print("Inserted patient@smarthealth.com / patient123")

    # Seed default consultant
    cons_exists = await User.find_one(User.email == "consultant@smarthealth.com")
    if not cons_exists:
        cons_user = User(
            email="consultant@smarthealth.com",
            password_hash=get_password_hash("consultant123"),
            role=Role.consultant,
            is_active=True
        )
        await cons_user.insert()
        await ConsultantProfile(
            user=cons_user,
            name="Dr. Smith",
            specialization="Cardiology",
            license_number="CARD-12345",
            approval_status=ApprovalStatus.approved
        ).insert()
        print("Inserted consultant@smarthealth.com / consultant123")
        
    print("Done seeding.")

if __name__ == "__main__":
    asyncio.run(seed())
