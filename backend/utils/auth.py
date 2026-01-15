# Authentication utilities
from fastapi import HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
import jwt
import bcrypt
from datetime import datetime, timezone, timedelta
from .config import db, JWT_SECRET, JWT_ALGORITHM, has_permission

security = HTTPBearer()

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
        "exp": datetime.now(timezone.utc) + timedelta(days=7)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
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

async def require_admin(current_user: dict = Depends(get_current_user)):
    """Require user to be an admin"""
    if not current_user.get("is_admin") and current_user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    return current_user

async def require_team_member(current_user: dict = Depends(get_current_user)):
    """Require user to be an admin or team member"""
    if not current_user.get("is_admin") and current_user.get("role") not in ["admin", "content_manager", "account_manager", "viewer"]:
        raise HTTPException(status_code=403, detail="Team access required")
    return current_user

def require_permission(permission: str):
    """Decorator factory to require specific permission"""
    async def permission_checker(current_user: dict = Depends(require_team_member)):
        user_role = current_user.get("role", "user")
        if not has_permission(user_role, permission):
            raise HTTPException(
                status_code=403, 
                detail=f"Permission '{permission}' required. Your role: {user_role}"
            )
        return current_user
    return permission_checker
