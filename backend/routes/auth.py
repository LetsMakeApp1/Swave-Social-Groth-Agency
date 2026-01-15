# Authentication Routes
from fastapi import APIRouter, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel, EmailStr, ConfigDict
from typing import Optional
import uuid
import jwt
import bcrypt
from datetime import datetime, timezone, timedelta

from motor.motor_asyncio import AsyncIOMotorClient
from dotenv import load_dotenv
from pathlib import Path
import os

# Load environment variables
ROOT_DIR = Path(__file__).parent.parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Config
JWT_SECRET = os.environ.get('JWT_SECRET', 'fallback-secret')
JWT_ALGORITHM = os.environ.get('JWT_ALGORITHM', 'HS256')
JWT_EXPIRATION = int(os.environ.get('JWT_EXPIRATION_HOURS', '24'))

security = HTTPBearer(auto_error=False)

router = APIRouter(prefix="/auth", tags=["Authentication"])

# ============== MODELS ==============

class UserCreate(BaseModel):
    email: EmailStr
    password: str
    business_name: str
    phone: Optional[str] = None
    role: str = "client"
    tier: str = "starter"

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    email: str
    business_name: str
    phone: Optional[str] = None
    created_at: str
    tier: Optional[str] = None
    role: str = "client"

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse

# ============== AUTH HELPERS ==============

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode(), hashed.encode())

def create_token(user_id: str, email: str, is_admin: bool = False, role: str = "user") -> str:
    payload = {
        "user_id": user_id,
        "email": email,
        "is_admin": is_admin,
        "role": role,
        "exp": datetime.now(timezone.utc) + timedelta(hours=JWT_EXPIRATION)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    if not credentials:
        raise HTTPException(status_code=401, detail="Not authenticated")
    try:
        token = credentials.credentials
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user = await db.users.find_one({"id": payload["user_id"]}, {"_id": 0, "password_hash": 0})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

# ============== ROUTES ==============

@router.post("/register", response_model=TokenResponse)
async def register(user_data: UserCreate):
    # Check if user exists
    existing = await db.users.find_one({"email": user_data.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    user_doc = {
        "id": user_id,
        "email": user_data.email,
        "password_hash": hash_password(user_data.password),
        "business_name": user_data.business_name,
        "phone": user_data.phone,
        "tier": user_data.tier,
        "role": user_data.role,
        "is_admin": False,
        "created_at": now,
        "onboarding_complete": False,
        "payment_settings": {"auto_pay": True}
    }
    
    await db.users.insert_one(user_doc)
    
    # Create welcome notification
    await db.client_notifications.insert_one({
        "id": str(uuid.uuid4()),
        "user_id": user_id,
        "type": "welcome",
        "message": f"Welcome to SWAVE! Let's get your {user_data.tier} system set up.",
        "read": False,
        "created_at": now
    })
    
    token = create_token(user_id, user_data.email)
    
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "id": user_id,
            "email": user_data.email,
            "business_name": user_data.business_name,
            "phone": user_data.phone,
            "created_at": now,
            "tier": user_data.tier,
            "role": user_data.role
        }
    }

@router.post("/login", response_model=TokenResponse)
async def login(credentials: UserLogin):
    user = await db.users.find_one({"email": credentials.email})
    if not user or not verify_password(credentials.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    token = create_token(
        user["id"], 
        user["email"], 
        is_admin=user.get("is_admin", False),
        role=user.get("role", "user")
    )
    
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "id": user["id"],
            "email": user["email"],
            "business_name": user.get("business_name", ""),
            "phone": user.get("phone"),
            "created_at": user.get("created_at", ""),
            "tier": user.get("tier", "starter"),
            "role": user.get("role", "client")
        }
    }

@router.get("/me", response_model=UserResponse)
async def get_me(current_user: dict = Depends(get_current_user)):
    return {
        "id": current_user["id"],
        "email": current_user["email"],
        "business_name": current_user.get("business_name", ""),
        "phone": current_user.get("phone"),
        "created_at": current_user.get("created_at", ""),
        "tier": current_user.get("tier"),
        "role": current_user.get("role", "client")
    }
