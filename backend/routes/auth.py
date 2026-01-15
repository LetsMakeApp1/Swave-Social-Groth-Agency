# Authentication Routes
from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel, EmailStr
from typing import Optional
import uuid
from datetime import datetime, timezone

from ..utils import db, hash_password, verify_password, create_token, get_current_user

router = APIRouter(prefix="/auth")

class UserRegister(BaseModel):
    email: EmailStr
    password: str
    business_name: Optional[str] = None
    phone: Optional[str] = None
    tier: str = "starter"

class UserLogin(BaseModel):
    email: EmailStr
    password: str

@router.post("/register")
async def register(user: UserRegister):
    # Check if user exists
    existing = await db.users.find_one({"email": user.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user_id = str(uuid.uuid4())
    user_doc = {
        "id": user_id,
        "email": user.email,
        "password_hash": hash_password(user.password),
        "business_name": user.business_name,
        "phone": user.phone,
        "tier": user.tier,
        "role": "user",
        "is_admin": False,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "onboarding_complete": False,
        "payment_settings": {"auto_pay": True}
    }
    
    await db.users.insert_one(user_doc)
    
    # Create welcome notification
    await db.client_notifications.insert_one({
        "id": str(uuid.uuid4()),
        "user_id": user_id,
        "type": "welcome",
        "message": f"Welcome to SWAVE! Let's get your {user.tier} system set up.",
        "read": False,
        "created_at": datetime.now(timezone.utc).isoformat()
    })
    
    token = create_token(user_id, user.email)
    return {"access_token": token, "user_id": user_id, "tier": user.tier}

@router.post("/login")
async def login(creds: UserLogin):
    user = await db.users.find_one({"email": creds.email})
    if not user or not verify_password(creds.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    token = create_token(
        user["id"], 
        user["email"], 
        is_admin=user.get("is_admin", False),
        role=user.get("role", "user")
    )
    
    return {
        "access_token": token,
        "user_id": user["id"],
        "email": user["email"],
        "is_admin": user.get("is_admin", False),
        "role": user.get("role", "user"),
        "tier": user.get("tier", "starter"),
        "business_name": user.get("business_name")
    }

@router.get("/me")
async def get_me(current_user: dict = Depends(get_current_user)):
    return current_user
