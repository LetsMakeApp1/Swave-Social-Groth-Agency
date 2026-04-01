# Client Onboarding Routes - Secure collection of client details and credentials
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from pydantic import BaseModel, Field, EmailStr
from typing import Optional, List, Dict, Any
from datetime import datetime, timezone
from motor.motor_asyncio import AsyncIOMotorClient
import os
import uuid
import logging
import base64

from routes.auth import get_current_user
from utils.encryption import encrypt_credential, decrypt_credential, mask_credential

logger = logging.getLogger(__name__)
router = APIRouter()

# Database connection
MONGO_URL = os.environ.get('MONGO_URL', 'mongodb://localhost:27017')
DB_NAME = os.environ.get('DB_NAME', 'swave_db')
client = AsyncIOMotorClient(MONGO_URL)
db = client[DB_NAME]

# Supported platforms
SUPPORTED_PLATFORMS = ['instagram', 'facebook', 'tiktok', 'youtube', 'linkedin', 'twitter']

# Pydantic Models
class BrandProfile(BaseModel):
    brand_name: Optional[str] = None
    tagline: Optional[str] = None
    primary_color: Optional[str] = "#FF6B6B"
    secondary_color: Optional[str] = "#4ECDC4"
    brand_voice: Optional[str] = None  # professional, casual, playful, luxury, etc.
    target_audience: Optional[str] = None
    industry: Optional[str] = None
    unique_selling_point: Optional[str] = None

class SocialAccountCredentials(BaseModel):
    platform: str
    username: str
    profile_url: Optional[str] = None
    account_type: Optional[str] = "business"  # personal, business, creator
    # Credentials (will be encrypted)
    password: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    two_factor_backup: Optional[str] = None
    notes: Optional[str] = None

class ContentPreferences(BaseModel):
    posting_frequency: Optional[str] = "3-5 times per week"
    best_posting_times: Optional[List[str]] = []
    content_pillars: Optional[List[str]] = []  # e.g., ["Educational", "Behind the scenes", "Promotions"]
    hashtag_strategy: Optional[str] = None
    competitor_accounts: Optional[List[str]] = []
    content_dos: Optional[List[str]] = []  # Things to include
    content_donts: Optional[List[str]] = []  # Things to avoid
    approval_preference: Optional[str] = "review_all"  # review_all, trust_team, review_promos_only

class OnboardingSubmission(BaseModel):
    brand_profile: Optional[BrandProfile] = None
    social_accounts: Optional[List[SocialAccountCredentials]] = []
    content_preferences: Optional[ContentPreferences] = None
    additional_notes: Optional[str] = None
    step_completed: Optional[str] = None  # Track which step was completed

class OnboardingProgressUpdate(BaseModel):
    step: str
    status: str  # 'completed', 'skipped', 'in_progress'
    data: Optional[Dict[str, Any]] = None


# Helper functions
def calculate_onboarding_progress(onboarding_data: dict) -> int:
    """Calculate onboarding completion percentage"""
    total_steps = 4  # brand, accounts, content, review
    completed = 0
    
    if onboarding_data.get('brand_profile'):
        bp = onboarding_data['brand_profile']
        if bp.get('brand_name') and bp.get('target_audience'):
            completed += 1
    
    if onboarding_data.get('social_accounts') and len(onboarding_data['social_accounts']) > 0:
        completed += 1
    
    if onboarding_data.get('content_preferences'):
        cp = onboarding_data['content_preferences']
        if cp.get('posting_frequency') or cp.get('content_pillars'):
            completed += 1
    
    if onboarding_data.get('submitted'):
        completed += 1
    
    return int((completed / total_steps) * 100)


def recommend_tier_from_onboarding(checklist_data: dict) -> dict:
    """Map onboarding answers to the best-fit rate-card tier.
    
    Scoring heuristic (simple and deterministic):
      - 3+ social platforms connected  → +2 points
      - daily or 3x_week posting       → +2 points
      - reels / video content selected  → +1 point
      - carousel content selected       → +1 point
    
    ≥4 → Scale, ≥2 → Growth, else Starter.
    """
    score = 0

    # Social accounts
    social = checklist_data.get("social_accounts") or {}
    connected = sum(1 for v in social.values() if isinstance(v, dict) and v.get("handle"))
    if connected >= 3:
        score += 2
    elif connected >= 1:
        score += 1

    # Posting frequency
    prefs = checklist_data.get("posting_preferences") or {}
    freq = prefs.get("frequency", "")
    if freq in ("daily", "3x_week"):
        score += 2
    elif freq in ("2x_week",):
        score += 1

    # Content types
    content_types = prefs.get("content_types") or []
    if "reel" in content_types or "video" in content_types:
        score += 1
    if "carousel" in content_types:
        score += 1

    if score >= 4:
        tier_id = "scale"
    elif score >= 2:
        tier_id = "growth"
    else:
        tier_id = "starter"

    return {"tier_id": tier_id, "score": score}


@router.get("/onboarding/recommended-plan")
async def get_recommended_plan(current_user: dict = Depends(get_current_user)):
    """Return a rate-card-driven tier recommendation based on the client's onboarding answers."""
    user_id = current_user["id"]

    # Gather saved checklist step data
    checklist_data = await db.onboarding_checklist_data.find_one(
        {"user_id": user_id}, {"_id": 0}
    ) or {}

    recommendation = recommend_tier_from_onboarding(checklist_data)
    tier_id = recommendation["tier_id"]

    # Fetch the matching tier from the rate card
    from routes.rate_card import get_normalized_rate_card
    rate_card = await get_normalized_rate_card()
    tiers = rate_card.get("tiers", {})
    tier = tiers.get(tier_id, {})

    return {
        "recommended_tier": tier_id,
        "tier_name": tier.get("name", tier_id.title()),
        "tier_description": tier.get("description", ""),
        "monthly_cost": tier.get("monthly_cost", 0),
        "setup_cost_min": tier.get("setup_cost_min", 0),
        "setup_cost_max": tier.get("setup_cost_max", 0),
        "features": tier.get("features", []),
        "limits": tier.get("limits", {}),
        "currency": rate_card.get("currency", "XCD"),
        "score": recommendation["score"],
        "all_tiers": {
            tid: {
                "name": t.get("name", tid.title()),
                "description": t.get("description", ""),
                "monthly_cost": t.get("monthly_cost", 0),
                "features": t.get("features", []),
            }
            for tid, t in tiers.items()
        },
    }



# API Endpoints

@router.get("/onboarding/status")
async def get_onboarding_status(current_user: dict = Depends(get_current_user)):
    """Get current onboarding status and progress"""
    user_id = current_user["id"]
    
    # Get onboarding data
    onboarding = await db.client_onboarding.find_one(
        {"client_id": user_id},
        {"_id": 0, "social_accounts.password_encrypted": 0, "social_accounts.two_factor_encrypted": 0}
    )
    
    if not onboarding:
        return {
            "status": "not_started",
            "progress": 0,
            "steps_completed": [],
            "data": None
        }
    
    # Mask any sensitive data in social accounts
    if onboarding.get('social_accounts'):
        for account in onboarding['social_accounts']:
            if account.get('has_credentials'):
                account['credentials_status'] = 'stored_securely'
    
    progress = calculate_onboarding_progress(onboarding)
    
    return {
        "status": onboarding.get('status', 'in_progress'),
        "progress": progress,
        "steps_completed": onboarding.get('steps_completed', []),
        "data": {
            "brand_profile": onboarding.get('brand_profile'),
            "social_accounts": onboarding.get('social_accounts', []),
            "content_preferences": onboarding.get('content_preferences'),
            "additional_notes": onboarding.get('additional_notes')
        },
        "submitted_at": onboarding.get('submitted_at'),
        "last_updated": onboarding.get('updated_at')
    }


@router.post("/onboarding/brand-profile")
async def save_brand_profile(
    profile: BrandProfile,
    current_user: dict = Depends(get_current_user)
):
    """Save brand profile information"""
    user_id = current_user["id"]
    now = datetime.now(timezone.utc).isoformat()
    
    # Upsert onboarding document
    await db.client_onboarding.update_one(
        {"client_id": user_id},
        {
            "$set": {
                "brand_profile": profile.dict(),
                "updated_at": now
            },
            "$addToSet": {"steps_completed": "brand_profile"},
            "$setOnInsert": {
                "client_id": user_id,
                "created_at": now,
                "status": "in_progress"
            }
        },
        upsert=True
    )
    
    # Update user's onboarding status
    await db.users.update_one(
        {"id": user_id},
        {"$set": {"onboarding_status": "in_progress", "updated_at": now}}
    )
    
    return {"status": "saved", "step": "brand_profile"}


@router.post("/onboarding/social-account")
async def add_social_account(
    account: SocialAccountCredentials,
    current_user: dict = Depends(get_current_user)
):
    """Add or update a social media account with encrypted credentials"""
    user_id = current_user["id"]
    now = datetime.now(timezone.utc).isoformat()
    
    if account.platform not in SUPPORTED_PLATFORMS:
        raise HTTPException(status_code=400, detail=f"Unsupported platform. Supported: {SUPPORTED_PLATFORMS}")
    
    # Prepare account document
    account_doc = {
        "id": str(uuid.uuid4()),
        "platform": account.platform,
        "username": account.username,
        "profile_url": account.profile_url,
        "account_type": account.account_type,
        "email": account.email,
        "phone": account.phone,
        "notes": account.notes,
        "has_credentials": False,
        "oauth_connected": False,
        "added_at": now,
        "updated_at": now
    }
    
    # Encrypt sensitive credentials if provided
    if account.password:
        account_doc["password_encrypted"] = encrypt_credential(account.password)
        account_doc["has_credentials"] = True
    
    if account.two_factor_backup:
        account_doc["two_factor_encrypted"] = encrypt_credential(account.two_factor_backup)
    
    # Check if account for this platform already exists
    existing = await db.client_onboarding.find_one({
        "client_id": user_id,
        "social_accounts.platform": account.platform
    })
    
    if existing:
        # Update existing account
        await db.client_onboarding.update_one(
            {"client_id": user_id, "social_accounts.platform": account.platform},
            {
                "$set": {
                    "social_accounts.$": account_doc,
                    "updated_at": now
                }
            }
        )
    else:
        # Add new account
        await db.client_onboarding.update_one(
            {"client_id": user_id},
            {
                "$push": {"social_accounts": account_doc},
                "$set": {"updated_at": now},
                "$addToSet": {"steps_completed": "social_accounts"},
                "$setOnInsert": {
                    "client_id": user_id,
                    "created_at": now,
                    "status": "in_progress"
                }
            },
            upsert=True
        )
    
    logger.info(f"Social account saved for client {user_id}: {account.platform}")
    
    return {
        "status": "saved",
        "platform": account.platform,
        "credentials_stored": account_doc["has_credentials"],
        "message": "Credentials stored securely with AES-256 encryption" if account_doc["has_credentials"] else "Account added without credentials"
    }


@router.delete("/onboarding/social-account/{platform}")
async def remove_social_account(
    platform: str,
    current_user: dict = Depends(get_current_user)
):
    """Remove a social media account"""
    user_id = current_user["id"]
    
    result = await db.client_onboarding.update_one(
        {"client_id": user_id},
        {
            "$pull": {"social_accounts": {"platform": platform}},
            "$set": {"updated_at": datetime.now(timezone.utc).isoformat()}
        }
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Account not found")
    
    return {"status": "removed", "platform": platform}


@router.post("/onboarding/content-preferences")
async def save_content_preferences(
    preferences: ContentPreferences,
    current_user: dict = Depends(get_current_user)
):
    """Save content preferences"""
    user_id = current_user["id"]
    now = datetime.now(timezone.utc).isoformat()
    
    await db.client_onboarding.update_one(
        {"client_id": user_id},
        {
            "$set": {
                "content_preferences": preferences.dict(),
                "updated_at": now
            },
            "$addToSet": {"steps_completed": "content_preferences"},
            "$setOnInsert": {
                "client_id": user_id,
                "created_at": now,
                "status": "in_progress"
            }
        },
        upsert=True
    )
    
    return {"status": "saved", "step": "content_preferences"}


@router.post("/onboarding/submit")
async def submit_onboarding(
    additional_notes: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    """Submit completed onboarding for admin review"""
    user_id = current_user["id"]
    now = datetime.now(timezone.utc).isoformat()
    
    # Get current onboarding data
    onboarding = await db.client_onboarding.find_one({"client_id": user_id})
    
    if not onboarding:
        raise HTTPException(status_code=400, detail="No onboarding data found. Please complete the form first.")
    
    # Check minimum requirements
    if not onboarding.get('brand_profile') or not onboarding.get('brand_profile', {}).get('brand_name'):
        raise HTTPException(status_code=400, detail="Please complete your brand profile first.")
    
    if not onboarding.get('social_accounts') or len(onboarding.get('social_accounts', [])) == 0:
        raise HTTPException(status_code=400, detail="Please add at least one social media account.")
    
    # Update onboarding status
    await db.client_onboarding.update_one(
        {"client_id": user_id},
        {
            "$set": {
                "status": "submitted",
                "submitted": True,
                "submitted_at": now,
                "additional_notes": additional_notes,
                "updated_at": now
            },
            "$addToSet": {"steps_completed": "submitted"}
        }
    )
    
    # Update user's onboarding status
    await db.users.update_one(
        {"id": user_id},
        {
            "$set": {
                "onboarding_status": "completed",
                "onboarding_complete": True,
                "onboarding_completed_at": now,
                "updated_at": now
            }
        }
    )
    
    # Create notification for admin
    try:
        from routes.push_notifications import create_admin_notification
        user = await db.users.find_one({"id": user_id}, {"business_name": 1, "email": 1})
        await create_admin_notification(
            notification_type="onboarding_complete",
            title="Client Onboarding Submitted",
            message=f"{user.get('business_name', 'A client')} has completed their onboarding and is ready for account setup.",
            data={
                "client_id": user_id,
                "business_name": user.get('business_name'),
                "email": user.get('email'),
                "accounts_count": len(onboarding.get('social_accounts', []))
            },
            priority="high"
        )
    except Exception as e:
        logger.error(f"Failed to create admin notification: {e}")
    
    return {
        "status": "submitted",
        "message": "Your onboarding has been submitted! Our team will review your information and set up your accounts.",
        "submitted_at": now
    }


@router.post("/onboarding/upload-asset")
async def upload_brand_asset(
    file: UploadFile = File(...),
    asset_type: str = Form(...),  # logo, brand_photo, product_image
    current_user: dict = Depends(get_current_user)
):
    """Upload brand assets (logo, photos, etc.)"""
    user_id = current_user["id"]
    now = datetime.now(timezone.utc).isoformat()
    
    # Validate file type
    allowed_types = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
    if file.content_type not in allowed_types:
        raise HTTPException(status_code=400, detail="Invalid file type. Allowed: JPEG, PNG, WebP, GIF")
    
    # Read and encode file
    contents = await file.read()
    if len(contents) > 10 * 1024 * 1024:  # 10MB limit
        raise HTTPException(status_code=400, detail="File too large. Maximum size: 10MB")
    
    # Encode to base64
    base64_data = base64.b64encode(contents).decode()
    
    # Create data URL for immediate display
    data_url = f"data:{file.content_type};base64,{base64_data}"
    
    # Store as base64 (in production, use cloud storage like S3)
    file_data = {
        "id": str(uuid.uuid4()),
        "type": asset_type,
        "filename": file.filename,
        "content_type": file.content_type,
        "size": len(contents),
        "data": base64_data,
        "url": data_url,  # Store URL for later retrieval
        "uploaded_at": now
    }
    
    # Add to onboarding assets
    await db.client_onboarding.update_one(
        {"client_id": user_id},
        {
            "$push": {"brand_assets": file_data},
            "$set": {"updated_at": now},
            "$setOnInsert": {
                "client_id": user_id,
                "created_at": now,
                "status": "in_progress"
            }
        },
        upsert=True
    )
    
    return {
        "status": "uploaded",
        "asset_id": file_data["id"],
        "filename": file.filename,
        "type": asset_type,
        "url": data_url  # Return URL for frontend display
    }


@router.delete("/onboarding/asset/{asset_id}")
async def delete_brand_asset(
    asset_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Delete a brand asset"""
    user_id = current_user["id"]
    
    result = await db.client_onboarding.update_one(
        {"client_id": user_id},
        {
            "$pull": {"brand_assets": {"id": asset_id}},
            "$set": {"updated_at": datetime.now(timezone.utc).isoformat()}
        }
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Asset not found")
    
    return {"status": "deleted", "asset_id": asset_id}


# Admin endpoints for viewing client onboarding data

@router.get("/admin/client/{client_id}/onboarding")
async def get_client_onboarding_admin(
    client_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Admin: Get client onboarding details (credentials masked)"""
    if current_user.get("role") not in ["admin", "team_member"]:
        raise HTTPException(status_code=403, detail="Admin access required")
    
    onboarding = await db.client_onboarding.find_one(
        {"client_id": client_id},
        {"_id": 0}
    )
    
    if not onboarding:
        return {"status": "not_started", "data": None}
    
    # Mask credentials in social accounts
    if onboarding.get('social_accounts'):
        for account in onboarding['social_accounts']:
            # Remove encrypted fields, show only status
            account.pop('password_encrypted', None)
            account.pop('two_factor_encrypted', None)
            if account.get('has_credentials'):
                account['credentials_status'] = '🔒 Stored securely'
    
    # Don't send full asset data, just metadata
    if onboarding.get('brand_assets'):
        for asset in onboarding['brand_assets']:
            asset.pop('data', None)
            asset['has_data'] = True
    
    return {
        "status": onboarding.get('status', 'in_progress'),
        "progress": calculate_onboarding_progress(onboarding),
        "data": onboarding,
        "submitted_at": onboarding.get('submitted_at')
    }


@router.get("/admin/client/{client_id}/credentials/{platform}")
async def get_client_credentials_admin(
    client_id: str,
    platform: str,
    current_user: dict = Depends(get_current_user)
):
    """Admin: Get decrypted credentials for a specific platform (audit logged)"""
    if current_user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    
    onboarding = await db.client_onboarding.find_one({"client_id": client_id})
    
    if not onboarding:
        raise HTTPException(status_code=404, detail="Client onboarding not found")
    
    # Find the account
    account = None
    for acc in onboarding.get('social_accounts', []):
        if acc['platform'] == platform:
            account = acc
            break
    
    if not account:
        raise HTTPException(status_code=404, detail=f"No {platform} account found")
    
    if not account.get('has_credentials'):
        raise HTTPException(status_code=404, detail="No credentials stored for this account")
    
    # Decrypt credentials
    credentials = {
        "platform": platform,
        "username": account.get('username'),
        "email": account.get('email'),
        "phone": account.get('phone'),
        "password": None,
        "two_factor_backup": None
    }
    
    if account.get('password_encrypted'):
        credentials['password'] = decrypt_credential(account['password_encrypted'])
    
    if account.get('two_factor_encrypted'):
        credentials['two_factor_backup'] = decrypt_credential(account['two_factor_encrypted'])
    
    # Log access for audit trail
    await db.credential_access_logs.insert_one({
        "id": str(uuid.uuid4()),
        "client_id": client_id,
        "platform": platform,
        "accessed_by": current_user["id"],
        "accessed_by_email": current_user.get("email"),
        "accessed_at": datetime.now(timezone.utc).isoformat(),
        "ip_address": None  # Would be populated from request in production
    })
    
    logger.info(f"Credentials accessed for client {client_id}, platform {platform}, by admin {current_user['email']}")
    
    return credentials


# ============== ONBOARDING CHECKLIST ENDPOINTS ==============

class ChecklistStepData(BaseModel):
    step_id: str
    data: Dict[str, Any]
    completed: bool = True

@router.get("/onboarding/checklist")
async def get_onboarding_checklist(current_user: dict = Depends(get_current_user)):
    """Get the client's onboarding checklist status and data"""
    user_id = current_user["id"]
    
    # Get user's checklist status
    user = await db.users.find_one({"id": user_id}, {"_id": 0})
    checklist = user.get("onboarding_checklist", {
        "business_info": False,
        "brand_assets": False,
        "social_accounts": False,
        "posting_preferences": False,
        "plan_approved": False
    })
    
    # Get any saved onboarding data
    onboarding_data = await db.onboarding_checklist_data.find_one(
        {"user_id": user_id},
        {"_id": 0}
    )
    
    return {
        "checklist": checklist,
        "onboarding_complete": user.get("onboarding_complete", False),
        "business_info": onboarding_data.get("business_info") if onboarding_data else None,
        "brand_assets": onboarding_data.get("brand_assets") if onboarding_data else None,
        "social_accounts": onboarding_data.get("social_accounts") if onboarding_data else None,
        "posting_preferences": onboarding_data.get("posting_preferences") if onboarding_data else None
    }

@router.post("/onboarding/checklist/step")
async def save_checklist_step(
    step_data: ChecklistStepData,
    current_user: dict = Depends(get_current_user)
):
    """Save a single checklist step"""
    user_id = current_user["id"]
    now = datetime.now(timezone.utc).isoformat()
    
    valid_steps = ['business_info', 'brand_assets', 'social_accounts', 'posting_preferences', 'plan_approved']
    if step_data.step_id not in valid_steps:
        raise HTTPException(status_code=400, detail=f"Invalid step_id. Valid steps: {valid_steps}")
    
    # Update the checklist data
    await db.onboarding_checklist_data.update_one(
        {"user_id": user_id},
        {
            "$set": {
                step_data.step_id: step_data.data,
                "updated_at": now
            },
            "$setOnInsert": {
                "user_id": user_id,
                "created_at": now
            }
        },
        upsert=True
    )
    
    # Update user's checklist progress
    if step_data.completed:
        await db.users.update_one(
            {"id": user_id},
            {
                "$set": {
                    f"onboarding_checklist.{step_data.step_id}": True,
                    "updated_at": now
                }
            }
        )
    
    return {
        "status": "saved",
        "step_id": step_data.step_id,
        "completed": step_data.completed
    }

@router.post("/onboarding/complete")
async def complete_onboarding_checklist(current_user: dict = Depends(get_current_user)):
    """Mark the onboarding checklist as complete"""
    user_id = current_user["id"]
    now = datetime.now(timezone.utc).isoformat()
    
    # Auto-mark all checklist steps as complete when the user finishes the wizard.
    # The frontend already walked them through every step; this avoids blocking
    # completion due to a previously failed step-save network call.
    required_steps = ['business_info', 'brand_assets', 'social_accounts', 'posting_preferences', 'plan_approved']
    checklist_set = {f"onboarding_checklist.{s}": True for s in required_steps}
    
    # Update user status + force-complete all steps in one write
    await db.users.update_one(
        {"id": user_id},
        {
            "$set": {
                **checklist_set,
                "onboarding_complete": True,
                "onboarding_status": "onboarding_complete",
                "organization_status": "active",
                "subscription_status": "active",
                "onboarding_completed_at": now,
                "updated_at": now
            }
        }
    )
    
    # Re-fetch for notification context
    user = await db.users.find_one({"id": user_id}, {"_id": 0, "business_name": 1, "email": 1})
    
    # Create notification for admin
    try:
        from routes.push_notifications import create_admin_notification
        await create_admin_notification(
            notification_type="onboarding_complete",
            title="Client Onboarding Complete",
            message=f"{user.get('business_name', 'A client')} has completed their onboarding checklist and is ready to go!",
            data={
                "client_id": user_id,
                "business_name": user.get('business_name'),
                "email": user.get('email')
            },
            priority="high"
        )
    except Exception as e:
        logger.error(f"Failed to create admin notification: {e}")
    
    # Create welcome notification for user
    await db.client_notifications.insert_one({
        "id": str(uuid.uuid4()),
        "user_id": user_id,
        "type": "onboarding_complete",
        "title": "Welcome to SWAVE! 🎉",
        "message": "Your account setup is complete. Explore your dashboard and see your growth plan!",
        "read": False,
        "created_at": now
    })
    
    return {
        "status": "complete",
        "message": "Onboarding complete! Welcome to SWAVE!",
        "redirect_to": "/app/dashboard"
    }


@router.post("/onboarding/skip")
async def skip_onboarding_checklist(current_user: dict = Depends(get_current_user)):
    """Allow client to skip onboarding for now - will see reminder on every login"""
    user_id = current_user["id"]
    now = datetime.now(timezone.utc).isoformat()
    
    # Update user status to skipped
    await db.users.update_one(
        {"id": user_id},
        {
            "$set": {
                "onboarding_complete": False,
                "onboarding_skipped": True,
                "onboarding_status": "skipped",
                "organization_status": "active",  # Allow dashboard access
                "onboarding_skipped_at": now,
                "updated_at": now
            }
        }
    )
    
    # Log the skip for tracking
    logger.info(f"User {user_id} ({current_user.get('email')}) skipped onboarding")
    
    return {
        "status": "skipped",
        "message": "Onboarding skipped. You can complete it anytime from your dashboard.",
        "redirect_to": "/app/billing"
    }

