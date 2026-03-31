from fastapi import APIRouter, Depends, HTTPException, status
from typing import List, Optional
from beanie import PydanticObjectId

from app.models.user import User
from app.models.vitals import VitalsLog
from app.models.connection import Connection, ConnectionStatus
from app.schemas.patient import PatientDashboardStats, VitalsInput
from app.services.patient_service import patient_service
from app.dependencies.auth import get_current_user

router = APIRouter(prefix="/patient", tags=["patient"])

def require_patient(user: User = Depends(get_current_user)):
    if user.role != "patient":
        raise HTTPException(status_code=403, detail="Not authorized as patient")
    return user

@router.get("/{id}/dashboard", response_model=PatientDashboardStats)
async def get_dashboard(id: PydanticObjectId, current_user: User = Depends(require_patient)):
    if current_user.id != id:
        raise HTTPException(status_code=403, detail="ID mapped improperly.")
    return await patient_service.get_dashboard_stats(id)

@router.get("/{id}/vitals")
async def get_vitals(id: PydanticObjectId, current_user: User = Depends(require_patient)):
    if current_user.id != id: raise HTTPException(status_code=403)
    logs = await VitalsLog.find(VitalsLog.patient_id.id == id).sort("-recorded_at").limit(50).to_list()
    # Serialize to standard dict for fast JSON mapping
    return [{
        "id": str(v.id),
        "heart_rate": v.heart_rate,
        "temperature": v.temperature,
        "notes": v.notes,
        "recorded_at": v.recorded_at
    } for v in logs]

@router.post("/{id}/vitals", status_code=status.HTTP_201_CREATED)
async def log_vitals(id: PydanticObjectId, payload: VitalsInput, current_user: User = Depends(require_patient)):
    if current_user.id != id: raise HTTPException(status_code=403)
    await patient_service.log_vitals(id, payload.heart_rate, payload.temperature, payload.notes)
    return {"message": "Success"}

@router.get("/consultants/available")
async def get_consultants(current_user: User = Depends(require_patient)):
    return await patient_service.get_searchable_consultants()

@router.post("/{id}/connections/request")
async def request_connection(id: PydanticObjectId, consultant_id: PydanticObjectId, current_user: User = Depends(require_patient)):
    if current_user.id != id: raise HTTPException(status_code=403)
    
    # Only block if there's already a pending or active connection (not terminated)
    existing = await Connection.find_one(
        Connection.patient_id.id == id, 
        Connection.consultant_id.id == consultant_id,
        Connection.status.is_in([ConnectionStatus.pending, ConnectionStatus.active])
    )
    if existing:
        raise HTTPException(status_code=400, detail="Connection already exists or is pending")
        
    conn = Connection(
        patient_id=current_user,
        consultant_id=await User.get(consultant_id),
        status=ConnectionStatus.pending
    )
    await conn.insert()
    return {"message": "Connection requested successfully"}

@router.get("/{id}/connections/active")
async def get_active_connections(id: PydanticObjectId, current_user: User = Depends(require_patient)):
    if current_user.id != id: raise HTTPException(status_code=403)
    from app.models.consultant_profile import ConsultantProfile
    
    conns = await Connection.find(
        Connection.patient_id.id == id,
        Connection.status == ConnectionStatus.active,
        fetch_links=True
    ).to_list()
    
    results = []
    for c in conns:
        profile = await ConsultantProfile.find_one(ConsultantProfile.user.id == c.consultant_id.id)
        results.append({
            "connection_id": str(c.id),
            "consultant_id": str(c.consultant_id.id),
            "consultant_name": profile.name if profile else "Unknown",
            "specialization": profile.specialization if profile else ""
        })
    return results

@router.get("/{id}/chat/{connection_id}")
async def get_chat_history(id: PydanticObjectId, connection_id: str, current_user: User = Depends(require_patient)):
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
    } for m in reversed(messages)]  # Return oldest-first for display

@router.delete("/{id}/connections/{conn_id}")
async def terminate_connection(id: PydanticObjectId, conn_id: PydanticObjectId, current_user: User = Depends(require_patient)):
    if current_user.id != id: raise HTTPException(status_code=403)
    from datetime import datetime
    
    conn = await Connection.get(conn_id, fetch_links=True)
    if not conn or conn.patient_id.id != id:
        raise HTTPException(status_code=404, detail="Connection not found")
    if conn.status == ConnectionStatus.terminated:
        raise HTTPException(status_code=400, detail="Already terminated")
    
    conn.status = ConnectionStatus.terminated
    conn.terminated_at = datetime.utcnow()
    await conn.save()
    return {"message": "Connection terminated successfully"}

# ─── Profile ───

@router.get("/{id}/profile")
async def get_profile(id: PydanticObjectId, current_user: User = Depends(require_patient)):
    if current_user.id != id: raise HTTPException(status_code=403)
    from app.models.patient_profile import PatientProfile
    profile = await PatientProfile.find_one(PatientProfile.user.id == id)
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")
    return {
        "name": profile.name,
        "dob": profile.dob,
        "gender": profile.gender,
        "height_cm": profile.height_cm,
        "weight_kg": profile.weight_kg,
        "bmi": profile.bmi,
        "avatar_url": profile.avatar_url
    }

@router.put("/{id}/profile")
async def update_profile(id: PydanticObjectId, body: dict, current_user: User = Depends(require_patient)):
    if current_user.id != id: raise HTTPException(status_code=403)
    from app.models.patient_profile import PatientProfile
    profile = await PatientProfile.find_one(PatientProfile.user.id == id)
    if not profile:
        raise HTTPException(status_code=404)
    
    for field in ["name", "dob", "gender", "height_cm", "weight_kg", "avatar_url"]:
        if field in body:
            setattr(profile, field, body[field])
    
    # Recalculate BMI
    if profile.height_cm and profile.weight_kg:
        profile.bmi = round(profile.weight_kg / ((profile.height_cm / 100) ** 2), 1)
    
    await profile.save()
    return {"message": "Profile updated", "bmi": profile.bmi}

# ─── Medical History ───

@router.get("/{id}/history")
async def get_history(id: PydanticObjectId, skip: int = 0, limit: int = 20, current_user: User = Depends(require_patient)):
    if current_user.id != id: raise HTTPException(status_code=403)
    from app.models.medical_history import MedicalHistory
    
    entries = await MedicalHistory.find(
        MedicalHistory.patient_id.id == id,
        MedicalHistory.is_deleted == False
    ).sort("-date").skip(skip).limit(limit).to_list()
    
    total = await MedicalHistory.find(
        MedicalHistory.patient_id.id == id,
        MedicalHistory.is_deleted == False
    ).count()
    
    return {
        "entries": [{
            "id": str(e.id),
            "entry_type": e.entry_type,
            "title": e.title,
            "description": e.description,
            "date": e.date,
            "attachments": e.attachments,
            "created_at": e.created_at
        } for e in entries],
        "total": total
    }

@router.post("/{id}/history")
async def add_history(id: PydanticObjectId, body: dict, current_user: User = Depends(require_patient)):
    if current_user.id != id: raise HTTPException(status_code=403)
    from app.models.medical_history import MedicalHistory
    from datetime import datetime
    
    entry = MedicalHistory(
        patient_id=current_user,
        entry_type=body.get("entry_type", "general"),
        title=body["title"],
        description=body.get("description", ""),
        date=datetime.fromisoformat(body["date"]) if "date" in body else datetime.utcnow()
    )
    await entry.insert()
    return {"message": "Entry added", "id": str(entry.id)}

@router.put("/{id}/history/{entry_id}")
async def update_history(id: PydanticObjectId, entry_id: PydanticObjectId, body: dict, current_user: User = Depends(require_patient)):
    if current_user.id != id: raise HTTPException(status_code=403)
    from app.models.medical_history import MedicalHistory
    from datetime import datetime
    
    entry = await MedicalHistory.get(entry_id)
    if not entry:
        raise HTTPException(status_code=404)
    
    for field in ["entry_type", "title", "description"]:
        if field in body:
            setattr(entry, field, body[field])
    if "date" in body:
        entry.date = datetime.fromisoformat(body["date"])
    entry.updated_at = datetime.utcnow()
    await entry.save()
    return {"message": "Entry updated"}

@router.delete("/{id}/history/{entry_id}")
async def delete_history(id: PydanticObjectId, entry_id: PydanticObjectId, current_user: User = Depends(require_patient)):
    if current_user.id != id: raise HTTPException(status_code=403)
    from app.models.medical_history import MedicalHistory
    
    entry = await MedicalHistory.get(entry_id)
    if not entry:
        raise HTTPException(status_code=404)
    
    entry.is_deleted = True
    await entry.save()
    return {"message": "Entry deleted"}

# ─── Vitals Chart Data ───

@router.get("/{id}/vitals/chart")
async def get_vitals_chart(id: PydanticObjectId, hours: int = 24, current_user: User = Depends(require_patient)):
    if current_user.id != id: raise HTTPException(status_code=403)
    from datetime import datetime, timedelta
    
    since = datetime.utcnow() - timedelta(hours=hours)
    vitals = await VitalsLog.find(
        VitalsLog.patient_id.id == id,
        VitalsLog.recorded_at >= since
    ).sort("recorded_at").to_list()
    
    return [{
        "recorded_at": v.recorded_at.isoformat(),
        "heart_rate": v.heart_rate,
        "temperature": v.temperature
    } for v in vitals]
