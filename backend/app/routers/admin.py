from fastapi import APIRouter, Depends, HTTPException, status
from typing import Optional
from beanie import PydanticObjectId

from app.models.user import User, Role
from app.models.signup_request import SignupRequest
from app.models.consultant_profile import ConsultantProfile, ApprovalStatus
from app.models.audit_log import AuditLog
from app.models.admin_profile import AdminProfile
from app.models.connection import Connection
from app.schemas.admin import DashboardStats, PaginatedResponse, ReviewAction, AdminCreationRequest
from app.services.admin_service import admin_service
from app.dependencies.auth import require_admin, get_password_hash

router = APIRouter(prefix="/admin", tags=["admin"])

@router.get("/{id}/dashboard", response_model=DashboardStats)
async def get_dashboard(id: PydanticObjectId, current_user: User = Depends(require_admin)):
    if current_user.id != id:
        raise HTTPException(status_code=403, detail="Route mismatches token ID")
    return await admin_service.get_dashboard_stats()

@router.get("/{id}/users", response_model=PaginatedResponse)
async def get_users(id: PydanticObjectId, page: int = 1, limit: int = 15, role: Optional[str] = None, current_user: User = Depends(require_admin)):
    result = await admin_service.get_paginated_users(page, limit, role)
    return PaginatedResponse(items=result["items"], total=result["total"], page=page, limit=limit)

@router.patch("/{id}/users/{user_id}/toggle-status")
async def toggle_user_status(id: PydanticObjectId, user_id: PydanticObjectId, current_user: User = Depends(require_admin)):
    user = await User.get(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
        
    user.is_active = not user.is_active
    await user.save()
    
    # Audit log
    await AuditLog(
        admin_id=current_user.id,
        target_id=user.id,
        action="toggle_user_status",
        metadata_log=f"is_active changed to {user.is_active}"
    ).insert()
    
    return {"message": "Success", "user": user}

@router.get("/{id}/signup-requests")
async def get_signup_requests(id: PydanticObjectId, current_user: User = Depends(require_admin)):
    return await admin_service.get_pending_signup_requests()

@router.patch("/{id}/signup-requests/{req_id}/review")
async def review_signup_request(id: PydanticObjectId, req_id: PydanticObjectId, body: ReviewAction, current_user: User = Depends(require_admin)):
    req = await SignupRequest.get(req_id)
    if not req or req.status != ApprovalStatus.pending:
        raise HTTPException(status_code=404, detail="Valid pending request not found")
        
    if body.action == "approve":
        req.status = ApprovalStatus.approved
        
        # Approve user and profile
        user = await User.get(req.user.id)
        if user:
            user.is_active = True
            await user.save()
            
            profile = await ConsultantProfile.find_one(ConsultantProfile.user.id == user.id)
            if profile:
                profile.approval_status = ApprovalStatus.approved
                await profile.save()
                
    elif body.action == "reject":
        req.status = ApprovalStatus.rejected
    else:
        raise HTTPException(status_code=400, detail="Invalid action")
        
    await req.save()
    
    await AuditLog(
        admin_id=current_user.id,
        target_id=req.id,
        action=f"review_signup_{body.action}"
    ).insert()
    
    return {"message": f"Request {body.action}d successfully"}

@router.get("/{id}/connections")
async def get_connections(id: PydanticObjectId, page: int = 1, limit: int = 15, current_user: User = Depends(require_admin)):
    skip = (page - 1) * limit
    total = await Connection.count()
    connections = await Connection.find_all().skip(skip).limit(limit).to_list()
    
    return PaginatedResponse(items=connections, total=total, page=page, limit=limit)

@router.post("/{id}/admins", status_code=status.HTTP_201_CREATED)
async def create_admin(id: PydanticObjectId, request: AdminCreationRequest, current_user: User = Depends(require_admin)):
    if await User.find_one(User.email == request.email):
        raise HTTPException(status_code=400, detail="Email already taken")
        
    new_admin = User(
        email=request.email,
        password_hash=get_password_hash(request.password),
        role=Role.admin,
        is_active=True
    )
    await new_admin.insert()
    
    profile = AdminProfile(
        user=new_admin,
        name=request.name,
        permissions=["manage_users", "manage_rag", "view_analytics"]
    )
    await profile.insert()
    
    await AuditLog(
        admin_id=current_user.id,
        target_id=new_admin.id,
        action="create_admin"
    ).insert()
    
    return {"message": "Admin created successfully"}
