from fastapi import APIRouter, Depends, HTTPException
from typing import List
from beanie import PydanticObjectId

from app.models.user import User
from app.models.connection import Connection, ConnectionStatus
from app.schemas.consultant import ConsultantDashboardStats, ConnectionRespondRequest, VitalLogResponse
from app.services.consultant_service import consultant_service
from app.dependencies.auth import get_current_user
from app.models.patient_profile import PatientProfile

router = APIRouter(prefix="/consultant", tags=["consultant"])

def require_consultant(user: User = Depends(get_current_user)):
    if user.role != "consultant":
        raise HTTPException(status_code=403, detail="Not authorized as consultant")
    return user

@router.get("/{id}/dashboard", response_model=ConsultantDashboardStats)
async def get_dashboard(id: PydanticObjectId, current_user: User = Depends(require_consultant)):
    if current_user.id != id:
        raise HTTPException(status_code=403, detail="Route mapping mismatch.")
    return await consultant_service.get_dashboard_stats(id)

@router.get("/{id}/connections")
async def get_connections(id: PydanticObjectId, status: str = None, current_user: User = Depends(require_consultant)):
    if current_user.id != id:
        raise HTTPException(status_code=403)
        
    query = Connection.find(Connection.consultant_id.id == id, fetch_links=True)
    if status:
        query = query.find(Connection.status == status, fetch_links=True)
        
    conns = await query.to_list()
    
    # We serialize alongside patient metadata
    results = []
    for c in conns:
        profile = await PatientProfile.find_one(PatientProfile.user.id == c.patient_id.id)
        results.append({
            "connection_id": str(c.id),
            "patient_id": str(c.patient_id.id),
            "status": c.status,
            "patient_name": profile.name if profile else "Unknown Patient",
            "requested_at": c.requested_at
        })
        
    return results

@router.patch("/{id}/connections/{conn_id}/respond")
async def respond_to_connection(id: PydanticObjectId, conn_id: PydanticObjectId, payload: ConnectionRespondRequest, current_user: User = Depends(require_consultant)):
    if current_user.id != id:
        raise HTTPException(status_code=403)
    return await consultant_service.respond_to_request(id, conn_id, payload.action)

@router.get("/{id}/patients/{patient_id}/vitals", response_model=List[VitalLogResponse])
async def get_patient_vitals(id: PydanticObjectId, patient_id: PydanticObjectId, current_user: User = Depends(require_consultant)):
    if current_user.id != id:
        raise HTTPException(status_code=403)
    return await consultant_service.get_patient_vitals(id, patient_id)

@router.get("/{id}/chat/{connection_id}")
async def get_chat_history(id: PydanticObjectId, connection_id: str, current_user: User = Depends(require_consultant)):
    if current_user.id != id: raise HTTPException(status_code=403)
    from app.models.message import Message
    
    messages = await Message.find(
        Message.connection_id == connection_id
    ).sort("-sent_at").limit(100).to_list()
    
    return [{
        "id": str(m.id),
        "sender_id": m.sender_id,
        "receiver_id": m.receiver_id,
        "content": m.content,
        "is_bot_msg": m.is_bot_msg,
        "sent_at": m.sent_at,
        "is_read": m.is_read
    } for m in reversed(messages)]

@router.delete("/{id}/connections/{conn_id}")
async def terminate_connection(id: PydanticObjectId, conn_id: PydanticObjectId, current_user: User = Depends(require_consultant)):
    if current_user.id != id: raise HTTPException(status_code=403)
    from datetime import datetime
    
    conn = await Connection.get(conn_id, fetch_links=True)
    if not conn or conn.consultant_id.id != id:
        raise HTTPException(status_code=404, detail="Connection not found")
    if conn.status == ConnectionStatus.terminated:
        raise HTTPException(status_code=400, detail="Already terminated")
    
    conn.status = ConnectionStatus.terminated
    conn.terminated_at = datetime.utcnow()
    await conn.save()
    return {"message": "Connection terminated successfully"}


