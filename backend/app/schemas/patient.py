from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime

class VitalsInput(BaseModel):
    heart_rate: int
    temperature: Optional[float] = 37.0
    notes: Optional[str] = ""

class PatientDashboardStats(BaseModel):
    avg_heart_rate: float
    total_logs: int
    bmi: float
    active_consultants: int
    recent_trend: List[int] # e.g. last 7 days HR
