# Authentication Routes
from fastapi import APIRouter, HTTPException, Depends, BackgroundTasks, Request
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel, EmailStr, ConfigDict
from typing import Optional
import uuid
import jwt
import bcrypt
import resend
import logging
from datetime import datetime, timezone, timedelta

# Rate limiting
from slowapi import Limiter
from slowapi.util import get_remote_address

from motor.motor_asyncio import AsyncIOMotorClient
from dotenv import load_dotenv
from pathlib import Path
import os

# Load environment variables
ROOT_DIR = Path(__file__).parent.parent
load_dotenv(ROOT_DIR / '.env')

logger = logging.getLogger(__name__)

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Config
JWT_SECRET = os.environ.get('JWT_SECRET', 'fallback-secret')
JWT_ALGORITHM = os.environ.get('JWT_ALGORITHM', 'HS256')
JWT_EXPIRATION = int(os.environ.get('JWT_EXPIRATION_HOURS', '24'))
JWT_REFRESH_THRESHOLD_HOURS = 4  # Refresh token if less than 4 hours remaining

# Rate limiter - 30 requests/minute per IP
limiter = Limiter(key_func=get_remote_address)

# Email Config
RESEND_API_KEY = os.environ.get('RESEND_API_KEY')
SENDER_EMAIL = os.environ.get('SENDER_EMAIL', 'onboarding@resend.dev')
FRONTEND_URL = os.environ.get('FRONTEND_URL', 'http://localhost:3000')
if RESEND_API_KEY:
    resend.api_key = RESEND_API_KEY

# ============== WELCOME EMAIL ==============

async def send_welcome_email(email: str, business_name: str, password: str, tier: str):
    """Send welcome email to new clients with login credentials"""
    if not RESEND_API_KEY:
        logger.warning("RESEND_API_KEY not set, skipping welcome email")
        return
    
    dashboard_url = f"{FRONTEND_URL}/login"
    
    # Create beautiful HTML email
    html_content = f"""
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
    </head>
    <body style="margin: 0; padding: 0; background-color: #0a0a0f; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;">
        <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #0a0a0f; padding: 40px 20px;">
            <tr>
                <td align="center">
                    <table width="600" cellpadding="0" cellspacing="0" style="background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%); border-radius: 16px; overflow: hidden; box-shadow: 0 20px 60px rgba(0,0,0,0.5);">
                        <!-- Header -->
                        <tr>
                            <td style="background: linear-gradient(135deg, #ff6b6b 0%, #ff8e53 100%); padding: 40px; text-align: center;">
                                <h1 style="color: white; margin: 0; font-size: 32px; font-weight: 700;">🚀 Welcome to SWAVE!</h1>
                                <p style="color: rgba(255,255,255,0.9); margin: 10px 0 0 0; font-size: 16px;">Your Growth Journey Starts Now</p>
                            </td>
                        </tr>
                        
                        <!-- Content -->
                        <tr>
                            <td style="padding: 40px;">
                                <p style="color: #ffffff; font-size: 18px; margin: 0 0 20px 0;">Hi <strong>{business_name}</strong>,</p>
                                <p style="color: #a0a0a0; font-size: 16px; line-height: 1.6; margin: 0 0 30px 0;">
                                    Thank you for choosing SWAVE! Your <strong style="color: #ff6b6b;">{tier.capitalize()} Plan</strong> account is ready. 
                                    Here are your login credentials to access your Growth Cockpit:
                                </p>
                                
                                <!-- Credentials Box -->
                                <table width="100%" cellpadding="0" cellspacing="0" style="background: rgba(255,107,107,0.1); border: 1px solid rgba(255,107,107,0.3); border-radius: 12px; margin-bottom: 30px;">
                                    <tr>
                                        <td style="padding: 25px;">
                                            <p style="color: #a0a0a0; font-size: 14px; margin: 0 0 8px 0; text-transform: uppercase; letter-spacing: 1px;">Email</p>
                                            <p style="color: #ffffff; font-size: 18px; margin: 0 0 20px 0; font-family: monospace; background: rgba(0,0,0,0.3); padding: 10px; border-radius: 6px;">{email}</p>
                                            <p style="color: #a0a0a0; font-size: 14px; margin: 0 0 8px 0; text-transform: uppercase; letter-spacing: 1px;">Password</p>
                                            <p style="color: #ffffff; font-size: 18px; margin: 0; font-family: monospace; background: rgba(0,0,0,0.3); padding: 10px; border-radius: 6px;">{password}</p>
                                        </td>
                                    </tr>
                                </table>
                                
                                <!-- CTA Button -->
                                <table width="100%" cellpadding="0" cellspacing="0">
                                    <tr>
                                        <td align="center">
                                            <a href="{dashboard_url}" style="display: inline-block; background: linear-gradient(135deg, #ff6b6b 0%, #ff8e53 100%); color: white; text-decoration: none; padding: 16px 40px; border-radius: 50px; font-size: 16px; font-weight: 600; box-shadow: 0 4px 15px rgba(255,107,107,0.4);">
                                                Access Your Dashboard →
                                            </a>
                                        </td>
                                    </tr>
                                </table>
                                
                                <!-- What's Next -->
                                <div style="margin-top: 40px; padding-top: 30px; border-top: 1px solid rgba(255,255,255,0.1);">
                                    <p style="color: #ffffff; font-size: 16px; font-weight: 600; margin: 0 0 15px 0;">What's Next?</p>
                                    <table cellpadding="0" cellspacing="0">
                                        <tr>
                                            <td style="padding: 8px 0;">
                                                <span style="color: #ff6b6b; margin-right: 10px;">✓</span>
                                                <span style="color: #a0a0a0;">Complete your onboarding tour</span>
                                            </td>
                                        </tr>
                                        <tr>
                                            <td style="padding: 8px 0;">
                                                <span style="color: #ff6b6b; margin-right: 10px;">✓</span>
                                                <span style="color: #a0a0a0;">Review and approve content from your team</span>
                                            </td>
                                        </tr>
                                        <tr>
                                            <td style="padding: 8px 0;">
                                                <span style="color: #ff6b6b; margin-right: 10px;">✓</span>
                                                <span style="color: #a0a0a0;">Track your growth analytics</span>
                                            </td>
                                        </tr>
                                    </table>
                                </div>
                            </td>
                        </tr>
                        
                        <!-- Footer -->
                        <tr>
                            <td style="background: rgba(0,0,0,0.3); padding: 25px; text-align: center;">
                                <p style="color: #666; font-size: 14px; margin: 0;">
                                    Questions? Reply to this email or reach out via your dashboard.
                                </p>
                                <p style="color: #444; font-size: 12px; margin: 15px 0 0 0;">
                                    © 2025 SWAVE Services. Growing businesses, one post at a time.
                                </p>
                            </td>
                        </tr>
                    </table>
                </td>
            </tr>
        </table>
    </body>
    </html>
    """
    
    try:
        result = resend.Emails.send({
            "from": SENDER_EMAIL,
            "to": [email],
            "subject": f"🚀 Welcome to SWAVE, {business_name}! Your Login Credentials",
            "html": html_content
        })
        logger.info(f"Welcome email sent to {email}: {result}")
        return result
    except Exception as e:
        logger.error(f"Failed to send welcome email to {email}: {e}")
        # Don't raise - we don't want registration to fail if email fails
        return None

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
    assessment_id: Optional[str] = None
    recommended_tier: Optional[str] = None
    requires_strategy_call: Optional[bool] = False  # Set to True for "Start Now" users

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
    # Onboarding fields for state-driven navigation
    onboarding_status: Optional[str] = "converted"
    onboarding_complete: Optional[bool] = False
    onboarding_skipped: Optional[bool] = False
    onboarding_checklist: Optional[dict] = {}
    subscription_status: Optional[str] = "pending"
    organization_status: Optional[str] = "onboarding"
    is_admin: Optional[bool] = False
    is_team_member: Optional[bool] = False
    is_client_team_member: Optional[bool] = False
    # Team access fields (populated when caller is a client team member)
    team_role: Optional[str] = None
    permissions: Optional[dict] = None
    member_id: Optional[str] = None
    member_email: Optional[str] = None
    member_name: Optional[str] = None
    must_change_password: Optional[bool] = False

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse

class ForgotPasswordRequest(BaseModel):
    email: EmailStr

class ResetPasswordRequest(BaseModel):
    token: str
    new_password: str

class ChangePasswordRequest(BaseModel):
    current_password: str
    new_password: str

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

        # Team member scoping: if this user is a client team member, merge owner's
        # account-scope fields so existing routes that use current_user["id"]
        # automatically read/write against the owner's data.
        if user.get("is_client_team_member") and user.get("parent_user_id"):
            if user.get("is_active") is False:
                raise HTTPException(status_code=403, detail="Your team access has been deactivated. Please contact the account owner.")
            owner = await db.users.find_one(
                {"id": user["parent_user_id"]},
                {"_id": 0, "password_hash": 0},
            )
            if not owner:
                raise HTTPException(status_code=401, detail="Owner account not found")
            # Preserve identity of the real signed-in user
            user["member_id"] = user["id"]
            user["member_email"] = user.get("email")
            user["member_name"] = user.get("business_name", "")
            # Re-scope to owner for data queries
            user["id"] = owner["id"]
            user["business_name"] = owner.get("business_name", "")
            user["tier"] = owner.get("tier")
            user["subscription_status"] = owner.get("subscription_status")
            user["organization_status"] = owner.get("organization_status")
            user["onboarding_status"] = owner.get("onboarding_status")
            user["onboarding_complete"] = owner.get("onboarding_complete", True)
            user["onboarding_skipped"] = owner.get("onboarding_skipped", False)
            user["onboarding_checklist"] = owner.get("onboarding_checklist", {})
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

# ============== ROUTES ==============


def require_permission(permission_key: str):
    """FastAPI dependency factory: ensure the caller has a permission.

    Owners (non client-team members) always pass. Client team members must have the key
    set to True in their stored permissions.
    """
    async def _checker(current_user: dict = Depends(get_current_user)):
        if not current_user.get("is_client_team_member"):
            return current_user
        perms = current_user.get("permissions") or {}
        if not perms.get(permission_key):
            raise HTTPException(
                status_code=403,
                detail=f"Your role doesn't have access to this action ({permission_key.replace('_', ' ')}).",
            )
        return current_user
    return _checker


def require_owner():
    """FastAPI dependency: ensure the caller is the account owner (not a client team member)."""
    async def _checker(current_user: dict = Depends(get_current_user)):
        if current_user.get("is_client_team_member"):
            raise HTTPException(
                status_code=403,
                detail="This action is reserved for the account owner.",
            )
        return current_user
    return _checker

@router.post("/register", response_model=TokenResponse)
@limiter.limit("30/minute")
async def register(request: Request, user_data: UserCreate, background_tasks: BackgroundTasks):
    # Normalize email to lowercase (industry standard)
    normalized_email = user_data.email.strip().lower()
    
    # Check if user exists
    existing = await db.users.find_one({"email": normalized_email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    # If strategy call is required, tier is "pending" until admin confirms
    # The recommended_tier is stored separately for reference
    if user_data.requires_strategy_call:
        tier = "pending"
    else:
        tier = user_data.recommended_tier or user_data.tier
    
    # Fetch assessment data if available to pre-populate onboarding
    assessment_data = None
    if user_data.assessment_id:
        assessment_data = await db.assessment_results.find_one({"id": user_data.assessment_id}, {"_id": 0})
    
    user_doc = {
        "id": user_id,
        "email": normalized_email,
        "password_hash": hash_password(user_data.password),
        "phone": user_data.phone,
        "tier": tier,
        "role": user_data.role,
        "is_admin": False,
        "created_at": now,
        # Assessment linkage
        "assessment_id": user_data.assessment_id,
        "recommended_tier": user_data.recommended_tier,  # Stored for strategy call reference
        # Strategy call requirement (for "Start Now" users)
        "requires_strategy_call": user_data.requires_strategy_call,
        "strategy_call_completed": False,
        "service_activation_approved": not user_data.requires_strategy_call,  # If no call required, auto-approve
        # Onboarding Status (quiz_started → quiz_completed → call_requested → converted → onboarding_complete)
        "onboarding_status": "converted",  # New users start as converted (they registered)
        "onboarding_complete": False,
        "onboarding_checklist": {
            "business_info": False,
            "brand_assets": False,
            "social_accounts": False,
            "posting_preferences": False,
            "plan_approved": False
        },
        # Subscription Status (pending → active → past_due → suspended → cancelled)
        "subscription_status": "pending",
        # Organization Status (lead → onboarding → active → paused → churned)
        "organization_status": "onboarding",
        "payment_settings": {"auto_pay": True}
    }
    
    await db.users.insert_one(user_doc)
    
    # If we have assessment data, pre-populate onboarding checklist data
    if assessment_data:
        submission = assessment_data.get("submission", {})
        business_types = submission.get("business_type", [])
        social_platforms = submission.get("social_platforms", [])
        
        # Pre-seed onboarding checklist data from assessment
        onboarding_seed = {
            "user_id": user_id,
            "created_at": now,
            "business_info": {
                "business_name": user_data.business_name,
                "industry": business_types[0] if business_types else "",
                "description": "",
                "website": "",
                "phone": user_data.phone or ""
            },
            "social_accounts": {p: {"handle": "", "connected": False} for p in social_platforms} if social_platforms else {},
            "source": "assessment",
            "assessment_id": user_data.assessment_id
        }
        await db.onboarding_checklist_data.insert_one(onboarding_seed)
        
        # Update lead status if exists
        await db.leads.update_one(
            {"email": normalized_email},
            {"$set": {"converted": True, "user_id": user_id, "converted_at": now}}
        )
    
    # Create welcome notification
    await db.client_notifications.insert_one({
        "id": str(uuid.uuid4()),
        "user_id": user_id,
        "type": "welcome",
        "message": f"Welcome to SWAVE! Let's get your {tier} system set up.",
        "read": False,
        "created_at": now
    })
    
    # Send welcome email in background (don't block registration)
    background_tasks.add_task(
        send_welcome_email,
        normalized_email,
        user_data.business_name,
        user_data.password,  # Send the plain password they used to register
        tier
    )
    
    token = create_token(user_id, normalized_email)
    
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "id": user_id,
            "email": normalized_email,
            "business_name": user_data.business_name,
            "phone": user_data.phone,
            "created_at": now,
            "tier": tier,
            "role": user_data.role,
            "onboarding_status": "converted",
            "onboarding_complete": False,
            "subscription_status": "pending",
            "organization_status": "onboarding"
        }
    }

@router.post("/login", response_model=TokenResponse)
@limiter.limit("30/minute")
async def login(request: Request, credentials: UserLogin):
    email = credentials.email.strip().lower()
    user = await db.users.find_one({"email": email})
    if not user or not verify_password(credentials.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    # Block deactivated client team members at login
    if user.get("is_client_team_member") and user.get("is_active") is False:
        raise HTTPException(status_code=403, detail="Your team access has been deactivated. Please contact the account owner.")
    
    # Update last login timestamp
    await db.users.update_one(
        {"id": user["id"]},
        {"$set": {"last_login_at": datetime.now(timezone.utc).isoformat()}}
    )
    
    token = create_token(
        user["id"], 
        user["email"], 
        is_admin=user.get("is_admin", False),
        role=user.get("role", "user")
    )
    
    # Build response: team members see the OWNER's business/tier/status but keep their own identity
    is_team = bool(user.get("is_client_team_member"))
    response_user = {
        "id": user["id"],
        "email": user["email"],
        "business_name": user.get("business_name", ""),
        "phone": user.get("phone"),
        "created_at": user.get("created_at", ""),
        "tier": user.get("tier", "starter"),
        "role": user.get("role", "client"),
        "is_admin": user.get("is_admin", False),
        "is_team_member": user.get("is_team_member", False),
        "is_client_team_member": is_team,
        "team_role": user.get("team_role"),
        "permissions": user.get("permissions"),
        "must_change_password": user.get("must_change_password", False),
        "onboarding_status": user.get("onboarding_status", "converted"),
        "onboarding_complete": user.get("onboarding_complete", False),
        "onboarding_skipped": user.get("onboarding_skipped", False),
        "onboarding_checklist": user.get("onboarding_checklist", {}),
        "subscription_status": user.get("subscription_status", "pending"),
        "organization_status": user.get("organization_status", "onboarding"),
    }
    
    if is_team and user.get("parent_user_id"):
        owner = await db.users.find_one(
            {"id": user["parent_user_id"]},
            {"_id": 0, "password_hash": 0},
        )
        if owner:
            # Re-scope display + data to owner account
            response_user["member_id"] = user["id"]
            response_user["member_email"] = user["email"]
            response_user["member_name"] = user.get("business_name", "")
            response_user["id"] = owner["id"]
            response_user["business_name"] = owner.get("business_name", "")
            response_user["tier"] = owner.get("tier", "starter")
            response_user["subscription_status"] = owner.get("subscription_status", "active")
            response_user["organization_status"] = owner.get("organization_status", "active")
            response_user["onboarding_status"] = owner.get("onboarding_status", "converted")
            response_user["onboarding_complete"] = owner.get("onboarding_complete", True)
            response_user["onboarding_skipped"] = owner.get("onboarding_skipped", False)
    
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": response_user,
    }

@router.get("/me", response_model=UserResponse)
async def get_me(current_user: dict = Depends(get_current_user)):
    return {
        "id": current_user["id"],
        "email": current_user.get("member_email") or current_user["email"],
        "business_name": current_user.get("business_name", ""),
        "phone": current_user.get("phone"),
        "created_at": current_user.get("created_at", ""),
        "tier": current_user.get("tier"),
        "role": current_user.get("role", "client"),
        "is_admin": current_user.get("is_admin", False),
        "is_team_member": current_user.get("is_team_member", False),
        "is_client_team_member": current_user.get("is_client_team_member", False),
        "team_role": current_user.get("team_role"),
        "permissions": current_user.get("permissions"),
        "member_id": current_user.get("member_id"),
        "member_email": current_user.get("member_email"),
        "member_name": current_user.get("member_name"),
        "must_change_password": current_user.get("must_change_password", False),
        "onboarding_status": current_user.get("onboarding_status", "converted"),
        "onboarding_complete": current_user.get("onboarding_complete", False),
        "onboarding_skipped": current_user.get("onboarding_skipped", False),
        "onboarding_checklist": current_user.get("onboarding_checklist", {}),
        "subscription_status": current_user.get("subscription_status", "pending"),
        "organization_status": current_user.get("organization_status", "onboarding")
    }

@router.post("/change-password")
async def change_password(
    body: ChangePasswordRequest,
    credentials: HTTPAuthorizationCredentials = Depends(security),
):
    """Authenticated password change. Verifies current password, updates hash,
    and clears the `must_change_password` flag (used by team members on first login).
    Operates on the real signed-in user (bypasses the team-member owner-scope merge).
    """
    if not credentials:
        raise HTTPException(status_code=401, detail="Not authenticated")
    try:
        payload = jwt.decode(credentials.credentials, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user_id = payload["user_id"]
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

    # Fetch raw user record (no owner-merge)
    user = await db.users.find_one({"id": user_id})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    if not verify_password(body.current_password, user["password_hash"]):
        raise HTTPException(status_code=400, detail="Current password is incorrect")

    if len(body.new_password) < 8:
        raise HTTPException(status_code=400, detail="New password must be at least 8 characters")
    if body.new_password == body.current_password:
        raise HTTPException(status_code=400, detail="New password must be different from the current password")

    await db.users.update_one(
        {"id": user_id},
        {
            "$set": {
                "password_hash": hash_password(body.new_password),
                "must_change_password": False,
                "password_changed_at": datetime.now(timezone.utc).isoformat(),
            }
        },
    )
    return {"status": "password_changed"}


# ============== PASSWORD RESET ==============

@router.post("/forgot-password")
@limiter.limit("10/minute")  # More restrictive for sensitive endpoint
async def forgot_password(request: Request, body: ForgotPasswordRequest, background_tasks: BackgroundTasks):
    """Send password reset email"""
    email = body.email.strip().lower()
    user = await db.users.find_one({"email": email})
    
    # Always return success to prevent email enumeration
    if not user:
        return {"message": "If that email exists, a reset link has been sent."}
    
    # Generate reset token (valid for 1 hour)
    reset_token = str(uuid.uuid4())
    expires_at = datetime.now(timezone.utc) + timedelta(hours=1)
    
    # Store reset token
    await db.password_resets.delete_many({"user_id": user["id"]})  # Remove old tokens
    await db.password_resets.insert_one({
        "id": str(uuid.uuid4()),
        "user_id": user["id"],
        "email": email,
        "token": reset_token,
        "expires_at": expires_at.isoformat(),
        "created_at": datetime.now(timezone.utc).isoformat(),
        "used": False
    })
    
    # Send reset email
    reset_link = f"{FRONTEND_URL}/reset-password?token={reset_token}"
    
    if RESEND_API_KEY:
        try:
            resend.Emails.send({
                "from": SENDER_EMAIL,
                "to": body.email,
                "subject": "Reset Your SWAVE Password",
                "html": f"""
                <html><body style="font-family: sans-serif; padding: 20px; background: #1a1a2e; color: #fff;">
                <div style="max-width: 500px; margin: 0 auto; padding: 30px; background: #252540; border-radius: 12px;">
                    <h1 style="color: #00d4aa; margin-bottom: 20px;">Reset Your Password</h1>
                    <p style="color: #a0a0b0; margin-bottom: 20px;">Hi {user.get('business_name', 'there')},</p>
                    <p style="color: #a0a0b0; margin-bottom: 20px;">We received a request to reset your SWAVE password. Click the button below to set a new password:</p>
                    <a href="{reset_link}" style="display: inline-block; background: linear-gradient(135deg, #ff6b6b, #ee5a5a); color: white; padding: 14px 28px; border-radius: 25px; text-decoration: none; font-weight: bold; margin: 20px 0;">Reset Password</a>
                    <p style="color: #666; font-size: 14px; margin-top: 30px;">This link expires in 1 hour. If you didn't request this, you can safely ignore this email.</p>
                    <p style="color: #a0a0b0; margin-top: 30px;">- The SWAVE Team</p>
                </div>
                </body></html>
                """
            })
            logger.info(f"Password reset email sent to {body.email}")
        except Exception as e:
            logger.error(f"Failed to send reset email: {e}")
    
    return {"message": "If that email exists, a reset link has been sent."}

@router.post("/reset-password")
async def reset_password(request: ResetPasswordRequest):
    """Reset password using token"""
    # Find the reset token
    reset_record = await db.password_resets.find_one({
        "token": request.token,
        "used": False
    })
    
    if not reset_record:
        raise HTTPException(status_code=400, detail="Invalid or expired reset token")
    
    # Check if token is expired
    expires_at = datetime.fromisoformat(reset_record["expires_at"].replace("Z", "+00:00"))
    if expires_at < datetime.now(timezone.utc):
        raise HTTPException(status_code=400, detail="Reset token has expired")
    
    # Validate new password
    if len(request.new_password) < 6:
        raise HTTPException(status_code=400, detail="Password must be at least 6 characters")
    
    # Update password
    new_hash = hash_password(request.new_password)
    await db.users.update_one(
        {"id": reset_record["user_id"]},
        {"$set": {"password_hash": new_hash, "updated_at": datetime.now(timezone.utc).isoformat()}}
    )
    
    # Mark token as used
    await db.password_resets.update_one(
        {"id": reset_record["id"]},
        {"$set": {"used": True, "used_at": datetime.now(timezone.utc).isoformat()}}
    )
    
    return {"message": "Password has been reset successfully. You can now log in."}

@router.get("/verify-reset-token/{token}")
async def verify_reset_token(token: str):
    """Verify if a reset token is valid"""
    reset_record = await db.password_resets.find_one({
        "token": token,
        "used": False
    })
    
    if not reset_record:
        return {"valid": False, "message": "Invalid reset token"}
    
    expires_at = datetime.fromisoformat(reset_record["expires_at"].replace("Z", "+00:00"))
    if expires_at < datetime.now(timezone.utc):
        return {"valid": False, "message": "Reset token has expired"}
    
    return {"valid": True, "email": reset_record["email"]}

# ============== TOKEN REFRESH ==============

@router.post("/refresh-token")
async def refresh_token(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """
    Refresh the JWT token if it's close to expiring.
    Returns a new token with extended expiration.
    """
    if not credentials:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    try:
        token = credentials.credentials
        # Decode without verification to check expiration time
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        
        user_id = payload.get("user_id")
        email = payload.get("email")
        is_admin = payload.get("is_admin", False)
        role = payload.get("role", "user")
        exp = payload.get("exp")
        
        # Check if token is valid but close to expiring
        if exp:
            exp_datetime = datetime.fromtimestamp(exp, tz=timezone.utc)
            time_remaining = exp_datetime - datetime.now(timezone.utc)
            hours_remaining = time_remaining.total_seconds() / 3600
            
            # Always issue a new token (extends session on activity)
            new_token = create_token(user_id, email, is_admin, role)
            
            # Update last activity in database
            await db.users.update_one(
                {"id": user_id},
                {"$set": {"last_active_at": datetime.now(timezone.utc).isoformat()}}
            )
            
            return {
                "access_token": new_token,
                "token_type": "bearer",
                "refreshed": hours_remaining < JWT_REFRESH_THRESHOLD_HOURS,
                "expires_in_hours": JWT_EXPIRATION
            }
        
        raise HTTPException(status_code=401, detail="Invalid token format")
        
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired - please login again")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

@router.get("/session-status")
async def get_session_status(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """
    Check the current session status and time remaining.
    Used by frontend to determine if token refresh is needed.
    """
    if not credentials:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    try:
        token = credentials.credentials
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        
        exp = payload.get("exp")
        if exp:
            exp_datetime = datetime.fromtimestamp(exp, tz=timezone.utc)
            time_remaining = exp_datetime - datetime.now(timezone.utc)
            hours_remaining = time_remaining.total_seconds() / 3600
            
            return {
                "valid": True,
                "hours_remaining": round(hours_remaining, 2),
                "needs_refresh": hours_remaining < JWT_REFRESH_THRESHOLD_HOURS,
                "user_id": payload.get("user_id"),
                "role": payload.get("role")
            }
        
        return {"valid": False, "message": "Invalid token format"}
        
    except jwt.ExpiredSignatureError:
        return {"valid": False, "message": "Token expired", "hours_remaining": 0}
    except jwt.InvalidTokenError:
        return {"valid": False, "message": "Invalid token"}
