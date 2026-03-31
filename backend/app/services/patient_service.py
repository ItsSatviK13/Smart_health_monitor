from app.models.user import User, Role
from app.models.vitals import VitalsLog
from app.models.patient_profile import PatientProfile
from app.models.consultant_profile import ConsultantProfile
from app.models.connection import Connection, ConnectionStatus
from app.schemas.patient import PatientDashboardStats
from beanie import PydanticObjectId

class PatientService:
    @staticmethod
    async def get_dashboard_stats(user_id: PydanticObjectId) -> PatientDashboardStats:
        # Get patient profile for BMI
        profile = await PatientProfile.find_one(PatientProfile.user.id == user_id)
        bmi = profile.bmi if profile else 0.0

        # Vitals agg
        logs = await VitalsLog.find(VitalsLog.patient_id.id == user_id).sort("-recorded_at").limit(30).to_list()
        
        total = len(logs)
        avg_hr = sum(log.heart_rate for log in logs) / total if total > 0 else 0
        recent_trend = [log.heart_rate for log in reversed(logs[:7])] # Oldest to newest for charting

        # Active connections
        active_consultants = await Connection.find(
            Connection.patient_id.id == user_id, 
            Connection.status == ConnectionStatus.active
        ).count()

        return PatientDashboardStats(
            avg_heart_rate=round(avg_hr, 1),
            total_logs=total,
            bmi=round(bmi, 2),
            active_consultants=active_consultants,
            recent_trend=recent_trend
        )

    @staticmethod
    async def log_vitals(user_id: PydanticObjectId, heart_rate: int, temp: float, notes: str):
        v = VitalsLog(
            patient_id=await User.get(user_id),
            heart_rate=heart_rate,
            temperature=temp,
            notes=notes
        )
        return await v.insert()
        
    @staticmethod
    async def get_searchable_consultants():
        # Get all users with consultant role that are active 
        # joined with their ConsultantProfile
        active_consultant_users = await User.find(User.role == Role.consultant, User.is_active == True).to_list()
        
        results = []
        for c in active_consultant_users:
            profile = await ConsultantProfile.find_one(ConsultantProfile.user.id == c.id)
            if profile:
                results.append({
                    "id": str(c.id),
                    "name": profile.name,
                    "specialization": profile.specialization,
                    "bio": profile.bio
                })
        return results

patient_service = PatientService()
