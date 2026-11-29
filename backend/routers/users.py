from typing import Optional
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from backend.database import db_manager

router = APIRouter(prefix="/api/v1", tags=["Users & Auth"])


class RegisterRequest(BaseModel):
    username: str
    email: str = ""
    password: str


class LoginRequest(BaseModel):
    username: str
    password: str


class UpdateProfileRequest(BaseModel):
    user_id: str
    username: Optional[str] = None
    email: Optional[str] = None
    avatar: Optional[str] = None
    country: Optional[str] = None
    bio: Optional[str] = None


class ChangePasswordRequest(BaseModel):
    user_id: str
    old_password: str
    new_password: str


@router.post("/users/register")
def register_user(req: RegisterRequest):
    if not req.username.strip() or not req.password:
        raise HTTPException(status_code=400, detail="Username and password are required")
    try:
        user = db_manager.register_user(req.username, req.email, req.password)
        return {"user": user}
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/users/login")
def login_user(req: LoginRequest):
    try:
        user = db_manager.login_user(req.username, req.password)
        return {"user": user}
    except ValueError as e:
        raise HTTPException(status_code=401, detail=str(e))


@router.put("/users/profile")
def update_profile(req: UpdateProfileRequest):
    try:
        updated = db_manager.update_user_profile(
            user_id=req.user_id,
            username=req.username,
            email=req.email,
            avatar=req.avatar,
            country=req.country,
            bio=req.bio,
        )
        return {"user": updated}
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.put("/users/password")
def change_password(req: ChangePasswordRequest):
    try:
        result = db_manager.change_user_password(
            user_id=req.user_id,
            old_password=req.old_password,
            new_password=req.new_password,
        )
        return result
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.get("/users/profile")
def get_profile(user_id: str = "guest"):
    return {
        "profile": db_manager.get_user_profile(user_id),
        "db_status": db_manager.get_db_status(),
    }


@router.get("/system/health")
def system_health():
    return {
        "status": "online",
        "database": db_manager.get_db_status(),
    }
