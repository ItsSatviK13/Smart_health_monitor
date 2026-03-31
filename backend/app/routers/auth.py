from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from datetime import datetime

from app.schemas.auth import PatientSignupRequest, ConsultantSignupRequest, TokenResponse, LoginRequest
from app.models.user import User, Role
from app.models.patient_profile import PatientProfile
from app.models.consultant_profile import ConsultantProfile, ApprovalStatus
from app.models.signup_request import SignupRequest
from app.dependencies.auth import get_password_hash, verify_password, create_access_token, create_refresh_token, get_current_user
from app.redis_client import redis_client
from app.config import settings

router = APIRouter(prefix="/auth", tags=["auth"])

@router.post("/signup/patient", status_code=status.HTTP_201_CREATED)
async def signup_patient(request: PatientSignupRequest):
    if await User.find_one(User.email == request.email):
        raise HTTPException(status_code=400, detail="Email already registered")
        
    user = User(
        email=request.email,
        password_hash=get_password_hash(request.password),
        role=Role.patient,
        is_active=True
    )
    await user.insert()
    
    # Calculate BMI: weight / (height_m^2)
    bmi = request.weight_kg / ((request.height_cm / 100) ** 2)
    
    profile = PatientProfile(
        user=user,
        name=request.name,
        dob=request.dob,
        gender=request.gender,
        height_cm=request.height_cm,
        weight_kg=request.weight_kg,
        bmi=bmi
    )
    await profile.insert()
    
    return {"message": "Patient registered successfully"}

@router.post("/signup/consultant", status_code=status.HTTP_201_CREATED)
async def signup_consultant(request: ConsultantSignupRequest):
    if await User.find_one(User.email == request.email):
        raise HTTPException(status_code=400, detail="Email already registered")
        
    user = User(
        email=request.email,
        password_hash=get_password_hash(request.password),
        role=Role.consultant,
        is_active=False
    )
    await user.insert()
    
    profile = ConsultantProfile(
        user=user,
        name=request.name,
        specialization=request.specialization,
        license_number=request.license_number,
        bio=request.bio,
        approval_status=ApprovalStatus.pending
    )
    await profile.insert()
    
    signup_req = SignupRequest(user=user, role=Role.consultant)
    await signup_req.insert()
    
    return {"message": "Consultant registered successfully and is pending approval"}

@router.post("/login", response_model=TokenResponse)
async def login(form_data: OAuth2PasswordRequestForm = Depends()):
    user = await User.find_one(User.email == form_data.username)
    if not user or not verify_password(form_data.password, user.password_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Incorrect email or password")
        
    if not user.is_active:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Account is not active or pending approval")
        
    access_token = create_access_token(data={"sub": str(user.id), "role": user.role})
    refresh_token = create_refresh_token(data={"sub": str(user.id)})
    
    user_data = {
        "id": str(user.id),
        "email": user.email,
        "role": user.role
    }
    
    return {
        "access_token": access_token, 
        "refresh_token": refresh_token, 
        "token_type": "bearer",
        "user": user_data
    }

@router.post("/logout")
async def logout(current_user: User = Depends(get_current_user), token: str = Depends(OAuth2PasswordRequestForm)):
    # Assuming the token is passed to logout; in reality we might extract token from the Authorization header using oauth2_scheme inside a dependency.
    # We will just fetch the token directly through a standard dependency for logout
    pass 
    # Proper token blocklisting handled below with the right dependencies

from fastapi import Header

@router.post("/logout/secure")
async def secure_logout(authorization: str = Header(None)):
    if authorization and authorization.startswith("Bearer "):
        token = authorization.split(" ")[1]
        
        # Blacklist the token in Redis up to its expiry
        await redis_client.setex(f"blacklist:{token}", settings.jwt_access_expire_minutes * 60, "true")
        return {"message": "Successfully logged out"}
    
    raise HTTPException(status_code=400, detail="Invalid token")

