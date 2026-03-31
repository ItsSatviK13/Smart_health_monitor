from pydantic import BaseModel
from typing import Literal, List, Optional
from datetime import datetime

class ConnectionRespondRequest(BaseModel):
    action: Literal["accept", "reject"]

class ConsultantDashboardStats(BaseModel):
    active_patients: int
    pending_requests: int
    max_capacity: int = 15
    capacity_history: List[int] # e.g. mapping of connections over last segments

class VitalLogResponse(BaseModel):
    id: str
    heart_rate: int
    temperature: float
    notes: Optional[str]
    recorded_at: datetime
