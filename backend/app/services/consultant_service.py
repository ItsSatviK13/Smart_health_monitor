from fastapi import HTTPException
from app.models.user import User
from app.models.connection import Connection, ConnectionStatus
from app.models.vitals import VitalsLog
from app.models.consultant_profile import ConsultantProfile
from app.schemas.consultant import ConsultantDashboardStats
from beanie import PydanticObjectId

class ConsultantService:
    @staticmethod
    async def get_dashboard_stats(user_id: PydanticObjectId) -> ConsultantDashboardStats:
        active = await Connection.find(
            Connection.consultant_id.id == user_id, 
            Connection.status == ConnectionStatus.active
        ).count()
        
        pending = await Connection.find(
            Connection.consultant_id.id == user_id,
            Connection.status == ConnectionStatus.pending
        ).count()
        
        # Mock capacity history mapping (Recharts requires an array to plot scaling trends)
        # Ideally, this scales over time dynamically but for now we mock the curve up to current
        history = [max(0, active - 5), max(0, active - 2), active, active, active]
        
        return ConsultantDashboardStats(
            active_patients=active,
            pending_requests=pending,
            max_capacity=15,
            capacity_history=history
        )

    @staticmethod
    async def respond_to_request(user_id: PydanticObjectId, conn_id: PydanticObjectId, action: str):
        conn = await Connection.get(conn_id, fetch_links=True)
        if not conn or conn.consultant_id.id != user_id:
            raise HTTPException(status_code=404, detail="Connection request not found")
            
        if conn.status != ConnectionStatus.pending:
            raise HTTPException(status_code=400, detail="Request is already resolved")

        if action == "accept":
            # Check the 15 capacity hard-limit algorithmic logic
            active_count = await Connection.find(
                Connection.consultant_id.id == user_id, 
                Connection.status == ConnectionStatus.active
            ).count()
            
            if active_count >= 15:
                raise HTTPException(status_code=400, detail="Capacity limit of 15 active patients reached")
                
            conn.status = ConnectionStatus.active
        else:
            conn.status = ConnectionStatus.terminated
            
        await conn.save()
        return {"status": conn.status}

    @staticmethod
    async def get_patient_vitals(user_id: PydanticObjectId, patient_id: PydanticObjectId):
        # Explicit guard checking if they own a link to this patient
        link = await Connection.find_one(
            Connection.consultant_id.id == user_id,
            Connection.patient_id.id == patient_id,
            Connection.status == ConnectionStatus.active
        )
        if not link:
            raise HTTPException(status_code=403, detail="Not authorized to view this patient's vitals")

        logs = await VitalsLog.find(VitalsLog.patient_id.id == patient_id).sort("-recorded_at").limit(50).to_list()
        
        return [{
            "id": str(v.id),
            "heart_rate": v.heart_rate,
            "temperature": v.temperature,
            "notes": v.notes,
            "recorded_at": v.recorded_at
        } for v in logs]

consultant_service = ConsultantService()
