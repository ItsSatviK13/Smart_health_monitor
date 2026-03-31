from pydantic import BaseModel, EmailStr
from typing import List, Optional, Any
from datetime import datetime

# Dashboard Schemas
class DashboardStats(BaseModel):
    total_users: int
    active_connections: int
    pending_approvals: int
    recent_vitals: int

# Generic Pagination Wrapper
class PaginatedResponse(BaseModel):
    items: List[Any]
    total: int
    page: int
    limit: int = 15

# Specific request schemes
class ReviewAction(BaseModel):
    action: str  # "approve" | "reject"

class AdminCreationRequest(BaseModel):
    email: EmailStr
    password: str
    name: str
