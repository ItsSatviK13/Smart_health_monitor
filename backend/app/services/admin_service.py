from app.models.user import User
from app.models.connection import Connection, ConnectionStatus
from app.models.signup_request import SignupRequest
from app.models.consultant_profile import ApprovalStatus
from app.schemas.admin import DashboardStats
from beanie.odm.operators.find.evaluation import RegEx

class AdminService:
    @staticmethod
    async def get_dashboard_stats() -> DashboardStats:
        total_users = await User.count()
        activeconnections = await Connection.find(Connection.status == ConnectionStatus.active).count()
        pending_approvals = await SignupRequest.find(SignupRequest.status == ApprovalStatus.pending).count()
        # Mock recent vitals count for now until Phase 3 Vitals is implemented
        recent_vitals = 0 
        
        return DashboardStats(
            total_users=total_users,
            active_connections=activeconnections,
            pending_approvals=pending_approvals,
            recent_vitals=recent_vitals
        )

    @staticmethod
    async def get_paginated_users(page: int, limit: int, role: str = None):
        skip = (page - 1) * limit
        
        query = User.find_all()
        if role:
            query = User.find(User.role == role)
            
        total = await query.count()
        users = await query.skip(skip).limit(limit).to_list()
        
        # NOTE: Beanie's aggregate is preferred if we want to dynamically attach profiles,
        # but returning Users natively works perfectly for the requested Phase 2 feature.
        return {"items": users, "total": total, "page": page, "limit": limit}

    @staticmethod
    async def get_pending_signup_requests():
        # Using built-in Beanie joins using Links (fetch_links=True) if configured, 
        # or just standard querying.
        reqs = await SignupRequest.find(SignupRequest.status == ApprovalStatus.pending, fetch_links=True).to_list()
        
        # We need to format them or return Native objects
        return [
            {
                "id": str(r.id),
                "email": r.user.email,
                "created_at": r.created_at,
                "role": r.role
            } for r in reqs
        ]

admin_service = AdminService()
