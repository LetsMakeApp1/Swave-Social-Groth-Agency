# Admin Routes - Clients, Leads, Bookings, Team, Invoices, Settings, Storage, Notifications
from fastapi import APIRouter, HTTPException, Depends, UploadFile, File, Request, Body
from pydantic import BaseModel, EmailStr
from typing import Optional, List, Dict, Any
import uuid
import os
import logging
import resend
from datetime import datetime, timezone, timedelta
from pathlib import Path

# Shared imports
import sys
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from shared.database import db, TEAM_ROLES, UPLOADS_DIR, FRONTEND_URL, PRICING_TIERS, require_permission

# Auth dependencies
from routes.auth import get_current_user, hash_password, create_token
from shared.invoice_contracts import build_contract_fields, decorate_invoice_contract

logger = logging.getLogger(__name__)

# Configure Resend
RESEND_API_KEY = os.environ.get('RESEND_API_KEY')
SENDER_EMAIL = os.environ.get('SENDER_EMAIL', 'SWAVE <onboarding@resend.dev>')  # Use Resend's test domain

if RESEND_API_KEY:
    resend.api_key = RESEND_API_KEY

router = APIRouter(tags=["Admin"])

# ============== AUTH HELPERS ==============

async def require_admin(current_user: dict = Depends(get_current_user)):
    if not current_user.get("is_admin") and current_user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    return current_user

async def require_team_member(current_user: dict = Depends(get_current_user)):
    if not current_user.get("is_admin") and current_user.get("role") not in ["admin", "content_manager", "account_manager", "viewer"]:
        raise HTTPException(status_code=403, detail="Team access required")
    return current_user
    return current_user

# ============== MODELS ==============

class ContentPost(BaseModel):
    client_id: str
    title: str
    content: str
    platform: str
    platforms: Optional[List[str]] = None
    scheduled_date: Optional[str] = None
    status: str = "draft"
    media_urls: Optional[List[str]] = None
    hashtags: Optional[str] = None
    cta: Optional[str] = None
    content_type: Optional[str] = None
    campaign_id: Optional[str] = None
    canva_preview_link: Optional[str] = None

class ContentPostUpdate(BaseModel):
    client_id: Optional[str] = None
    title: Optional[str] = None
    content: Optional[str] = None
    platform: Optional[str] = None
    platforms: Optional[List[str]] = None  # Support multi-platform posts
    scheduled_date: Optional[str] = None
    status: Optional[str] = None
    media_urls: Optional[List[str]] = None
    hashtags: Optional[str] = None
    cta: Optional[str] = None
    content_type: Optional[str] = None
    campaign_id: Optional[str] = None
    canva_preview_link: Optional[str] = None


class ContentBulkActionRequest(BaseModel):
    post_ids: List[str]
    action: str
    status: Optional[str] = None
    scheduled_date: Optional[str] = None
    client_id: Optional[str] = None
    campaign_id: Optional[str] = None

class NotificationCreate(BaseModel):
    title: str
    message: str
    type: str = "info"
    link: Optional[str] = None
    user_id: Optional[str] = None

class TeamMemberInvite(BaseModel):
    email: EmailStr
    role: str = "content_manager"
    name: Optional[str] = None

class InvoiceCreate(BaseModel):
    client_id: str
    amount: float
    currency: str = "XCD"
    description: str
    type: str = "monthly"
    due_date: Optional[str] = None
    line_items: Optional[List[Dict[str, Any]]] = None
    contract_start_date: Optional[str] = None
    contract_duration_months: Optional[int] = None
    contract_end_date: Optional[str] = None
    is_recurring_contract: Optional[bool] = None

class InvoiceUpdate(BaseModel):
    amount: Optional[float] = None
    subtotal: Optional[float] = None
    description: Optional[str] = None
    type: Optional[str] = None
    due_date: Optional[str] = None
    status: Optional[str] = None
    line_items: Optional[List[Dict[str, Any]]] = None
    discount_amount: Optional[float] = None
    discount_percent: Optional[float] = None
    discount_reason: Optional[str] = None
    notes: Optional[str] = None
    contract_start_date: Optional[str] = None
    contract_duration_months: Optional[int] = None
    contract_end_date: Optional[str] = None

class SettingsUpdate(BaseModel):
    posting_limits: Optional[Dict[str, Any]] = None
    system_rules: Optional[Dict[str, Any]] = None
    business_info: Optional[Dict[str, Any]] = None
    notifications: Optional[Dict[str, Any]] = None
    payment_settings: Optional[Dict[str, Any]] = None
    branding: Optional[Dict[str, Any]] = None
    pricing: Optional[Dict[str, Any]] = None

class AdminClientCreate(BaseModel):
    """Model for admin-created clients (skipping assessment/onboarding)"""
    email: EmailStr
    business_name: str
    business_type: str  # service, ecommerce, local, creator, startup, agency, other
    tier: str = "starter"  # starter, growth, scale
    notes: Optional[str] = None
    # New fields for Phase 3
    name: Optional[str] = None  # Contact name
    phone: Optional[str] = None
    assigned_services: Optional[List[str]] = []  # Service IDs from rate card
    subscription_status: str = "pending"  # pending, active
    skip_onboarding: bool = False  # If true, onboarding_status = "skipped"

# Default Pricing Configuration (EC$)
DEFAULT_PRICING = {
    "tiers": {
        "starter": {
            "name": "Starter",
            "description": "Perfect for new businesses getting started with digital presence",
            "monthly_cost": 150,
            "setup_min": 500,
            "setup_max": 1000,
            "features": [
                "Up to 12 social posts/month",
                "Content calendar & scheduling",
                "Basic analytics dashboard",
                "Email support",
                "Mobile-responsive content"
            ],
            "limits": {
                "posts_per_month": 12,
                "reels_enabled": False,
                "carousels_enabled": False
            }
        },
        "growth": {
            "name": "Growth",
            "description": "For businesses ready to accelerate their digital growth",
            "monthly_cost": 350,
            "setup_min": 800,
            "setup_max": 1500,
            "features": [
                "Up to 20 social posts/month",
                "Reels & video content",
                "Carousel posts",
                "Advanced analytics",
                "Priority support",
                "AI content assistant",
                "Lead capture funnels"
            ],
            "limits": {
                "posts_per_month": 20,
                "reels_enabled": True,
                "carousels_enabled": True
            }
        },
        "scale": {
            "name": "Scale",
            "description": "Full-service solution for businesses ready to dominate",
            "monthly_cost": 550,
            "setup_min": 1200,
            "setup_max": 2500,
            "features": [
                "Unlimited social posts",
                "All content types",
                "Full automation suite",
                "Dedicated account manager",
                "Custom integrations",
                "Revenue tracking",
                "VIP support"
            ],
            "limits": {
                "posts_per_month": -1,
                "reels_enabled": True,
                "carousels_enabled": True
            }
        }
    },
    "website_packages": {
        "rapid_launch": {
            "name": "Rapid Launch",
            "description": "Get online fast with a professional presence",
            "setup_min": 1000,
            "setup_max": 1500,
            "monthly": 50,
            "features": [
                "Up to 5 pages",
                "Mobile-first design",
                "Contact/booking forms",
                "Google Maps integration",
                "Basic SEO setup",
                "Analytics installed"
            ]
        },
        "growth_site": {
            "name": "Growth Site",
            "description": "A website designed to generate leads and conversions",
            "setup_min": 1500,
            "setup_max": 3000,
            "monthly": 100,
            "features": [
                "Up to 10 pages",
                "Lead capture funnels",
                "Advanced SEO",
                "Blog/content section",
                "Email integration",
                "Conversion analytics"
            ]
        },
        "premium_platform": {
            "name": "Premium Platform",
            "description": "A scalable digital platform for serious growth",
            "setup_min": 3000,
            "setup_max": 5000,
            "monthly": 150,
            "features": [
                "15+ pages",
                "Custom UI/UX design",
                "Multi-location support",
                "CRM integration",
                "E-commerce ready",
                "Advanced automation"
            ]
        }
    },
    "app_packages": {
        "app_lite": {
            "name": "App Lite",
            "description": "Essential mobile features for your business",
            "setup_min": 3000,
            "setup_max": 5000,
            "monthly": 100,
            "features": [
                "iOS & Android",
                "Booking system",
                "Push notifications",
                "Basic catalog",
                "Contact integration"
            ]
        },
        "app_growth": {
            "name": "App Growth",
            "description": "Full-featured app for growing businesses",
            "setup_min": 5000,
            "setup_max": 8000,
            "monthly": 150,
            "features": [
                "All Lite features",
                "Loyalty program",
                "In-app payments",
                "Advanced analytics",
                "Custom branding"
            ]
        },
        "app_premium": {
            "name": "App Premium",
            "description": "Enterprise-grade mobile solution",
            "setup_min": 8000,
            "setup_max": 15000,
            "monthly": 250,
            "features": [
                "All Growth features",
                "Custom integrations",
                "Advanced automation",
                "Multi-location",
                "Priority support"
            ]
        }
    }
}

# Default settings
DEFAULT_SETTINGS = {
    "posting_limits": {
        "starter": {"min_posts": 8, "max_posts": 12, "content_types": ["static"], "approval_mode": "manual"},
        "growth": {"min_posts": 15, "max_posts": 30, "content_types": ["static", "reels"], "approval_mode": "auto_fallback"},
        "scale": {"min_posts": 30, "max_posts": 50, "content_types": ["static", "reels", "stories", "carousels"], "approval_mode": "priority"}
    },
    "system_rules": {
        "auto_approve_enabled": True,
        "auto_approve_tiers": ["growth", "scale"],
        "max_revision_rounds": 2,
        "approval_window_hours": 24,
        "inactive_alert_days": 14,
        "media_retention_days": 90
    },
    "business_info": {
        "company_name": "SWAVE",
        "tagline": "Growth Operating System",
        "contact_email": "hello@swaveservices.com",
        "contact_phone": "",
        "address": "St. Lucia",
        "timezone": "America/St_Lucia"
    },
    "notifications": {
        "email_on_new_lead": True,
        "email_on_quiz_complete": True,
        "email_on_booking": True,
        "email_on_payment": True,
        "email_on_approval_request": True,
        "slack_webhook_url": "",
        "slack_enabled": False
    },
    "payment_settings": {
        "default_currency": "EC$",
        "display_currencies": ["EC$", "USD"],
        "ec_to_usd_rate": 2.7,
        "stripe_enabled": True,
        "paypal_enabled": False,
        "bank_transfer_enabled": False,
        "auto_invoice_on_onboarding": True
    },
    "branding": {
        "primary_color": "#00d4aa",
        "secondary_color": "#9B59B6",
        "accent_color": "#ff6b6b",
        "logo_url": "",
        "favicon_url": ""
    }
}

# ============== CLIENT MANAGEMENT ==============

@router.get("/admin/clients")
async def get_all_clients(admin: dict = Depends(require_admin), include_archived: bool = False):
    """Get all clients for admin. Excludes archived by default."""
    query = {"role": {"$ne": "admin"}}
    if not include_archived:
        query["archived"] = {"$ne": True}
    
    clients = await db.users.find(query, {"_id": 0, "password_hash": 0}).to_list(1000)
    
    enriched_clients = []
    for client in clients:
        onboarding = await db.onboarding_progress.find_one({"user_id": client["id"]}, {"_id": 0})
        lead = await db.leads.find_one({"email": client["email"]}, {"_id": 0})

        # Derive display status from the authoritative user fields first
        if client.get("archived"):
            derived_status = "archived"
        elif client.get("onboarding_complete") or client.get("subscription_status") == "active":
            derived_status = "live"
        elif client.get("onboarding_skipped"):
            derived_status = "onboarding"
        elif client.get("organization_status") == "onboarding":
            derived_status = "onboarding"
        elif onboarding:
            derived_status = onboarding.get("status") or "onboarding"
        else:
            derived_status = client.get("onboarding_status") or "new"

        # The client's own tier is authoritative — lead tier is only a recommendation
        derived_tier = client.get("tier") or client.get("recommended_tier") or (lead or {}).get("tier") or "pending"
        
        # Progress: checklist-based if available, else from onboarding_progress
        checklist = client.get("onboarding_checklist", {})
        checklist_steps = ['business_info', 'brand_assets', 'social_accounts', 'posting_preferences', 'plan_approved']
        checklist_done = sum(1 for s in checklist_steps if checklist.get(s))
        onboarding_progress = 100 if client.get("onboarding_complete") else round((checklist_done / len(checklist_steps)) * 100)

        enriched_clients.append({
            **client,
            "status": derived_status,
            "onboarding_progress": onboarding_progress,
            "tier": derived_tier,
            "source": (lead or {}).get("source") or client.get("lead_source") or "direct"
        })
    
    return {"clients": enriched_clients}


@router.post("/admin/clients/create")
async def admin_create_client(client_data: AdminClientCreate, admin: dict = Depends(require_admin)):
    """
    Admin-only: Create a client directly (skipping assessment/onboarding flow).
    - Client can log in immediately
    - Supports assigned services from rate card
    - Subscription status can be set to pending or active
    - Skip onboarding option available
    """
    import secrets
    import string
    
    # Normalize email to lowercase
    client_email = client_data.email.strip().lower()
    
    # Check if email already exists
    existing = await db.users.find_one({"email": client_email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Validate tier
    valid_tiers = ["starter", "growth", "scale"]
    if client_data.tier not in valid_tiers:
        raise HTTPException(status_code=400, detail=f"Invalid tier. Must be one of: {valid_tiers}")
    
    # Validate business type
    valid_types = ["service", "ecommerce", "local", "creator", "startup", "agency", "other"]
    if client_data.business_type not in valid_types:
        raise HTTPException(status_code=400, detail=f"Invalid business type. Must be one of: {valid_types}")
    
    # Validate subscription status
    valid_statuses = ["pending", "active"]
    if client_data.subscription_status not in valid_statuses:
        raise HTTPException(status_code=400, detail=f"Invalid subscription status. Must be one of: {valid_statuses}")
    
    # Generate temporary password
    temp_password = ''.join(secrets.choice(string.ascii_letters + string.digits) for _ in range(12))
    
    user_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    # Determine onboarding status
    onboarding_status = "skipped" if client_data.skip_onboarding else "pending"
    
    # Calculate service pricing if services assigned
    assigned_services = client_data.assigned_services or []
    service_totals = {"total_setup": 0, "total_monthly": 0}
    if assigned_services:
        try:
            from routes.rate_card import calculate_total_for_services
            service_totals = await calculate_total_for_services(assigned_services)
        except Exception as e:
            logger.warning(f"Could not calculate service totals: {e}")
    
    user_doc = {
        "id": user_id,
        "email": client_email,
        "password_hash": hash_password(temp_password),
        "business_name": client_data.business_name,
        "business_type": client_data.business_type,
        "contact_name": client_data.name,
        "phone": client_data.phone,
        "tier": client_data.tier,
        "role": "client",
        "is_admin": False,
        "created_at": now,
        "created_by_admin": True,
        "created_by": admin.get("id"),
        "admin_notes": client_data.notes,
        
        # Assigned services from rate card
        "assigned_services": assigned_services,
        "service_setup_total": service_totals.get("total_setup", 0),
        "service_monthly_total": service_totals.get("total_monthly", 0),
        
        # Onboarding status
        "onboarding_complete": False,
        "onboarding_skipped": client_data.skip_onboarding,
        "onboarding_status": onboarding_status,
        
        # Account status
        "subscription_status": client_data.subscription_status,
        "organization_status": "active" if client_data.subscription_status == "active" else "onboarding",
        
        # Service activation (requires strategy call if not skipping)
        "requires_strategy_call": not client_data.skip_onboarding,
        "strategy_call_completed": client_data.skip_onboarding,  # Skip if onboarding skipped
        "service_activation_approved": client_data.skip_onboarding,  # Auto-approve if skipping
        
        "onboarding_checklist": {
            "business_info": client_data.skip_onboarding,  # Mark as done if skipping
            "brand_assets": False,
            "social_accounts": False,
            "posting_preferences": False,
            "plan_approved": client_data.skip_onboarding
        }
    }
    
    await db.users.insert_one(user_doc)
    
    # Create admin notification
    try:
        from routes.push_notifications import create_admin_notification
        await create_admin_notification(
            notification_type="client_created",
            title="New Client Added",
            message=f"{admin.get('email')} added {client_data.business_name} ({client_data.tier} tier)",
            data={
                "client_id": user_id,
                "email": client_email,
                "business_name": client_data.business_name,
                "tier": client_data.tier,
                "created_by": admin.get("email")
            },
            priority="medium"
        )
    except Exception as e:
        logger.warning(f"Could not create admin notification: {e}")
    
    # Send welcome email with temporary password
    if RESEND_API_KEY:
        try:
            resend.Emails.send({
                "from": SENDER_EMAIL,
                "to": client_email,
                "subject": "Welcome to SWAVE - Your Account is Ready! 🚀",
                "html": f"""
                <html>
                <body style="font-family: sans-serif; background: #1a1a2e; color: #fff; padding: 40px;">
                    <div style="max-width: 500px; margin: 0 auto; background: #252540; border-radius: 16px; padding: 30px;">
                        <h1 style="color: #00d4aa; margin: 0 0 20px 0;">Welcome to SWAVE!</h1>
                        <p style="color: #a0a0b0;">Hi,</p>
                        <p style="color: #a0a0b0;">Your SWAVE account has been created for <strong style="color: #fff;">{client_data.business_name}</strong>.</p>
                        
                        <div style="background: #1a1a2e; border-radius: 10px; padding: 20px; margin: 20px 0;">
                            <p style="margin: 0;"><strong>Email:</strong> {client_email}</p>
                            <p style="margin: 10px 0 0 0;"><strong>Temporary Password:</strong> <code style="background: #333; padding: 4px 8px; border-radius: 4px;">{temp_password}</code></p>
                            <p style="margin: 10px 0 0 0;"><strong>Plan:</strong> {client_data.tier.title()}</p>
                        </div>
                        
                        <p style="color: #ff9800; font-size: 14px;">⚠️ Please change your password after your first login.</p>
                        
                        <a href="{FRONTEND_URL}/login" 
                           style="display: inline-block; background: linear-gradient(135deg, #00d4aa, #00b896); color: white; padding: 14px 30px; border-radius: 30px; text-decoration: none; font-weight: bold; margin-top: 20px;">
                            Log In Now
                        </a>
                        
                        <p style="color: #666; font-size: 12px; margin-top: 30px;">
                            Need help? Reply to this email.
                        </p>
                    </div>
                </body>
                </html>
                """
            })
        except Exception as e:
            logger.error(f"Failed to send welcome email: {e}")
    
    # Auto-create projects for assigned services
    if assigned_services:
        try:
            from routes.projects import create_project_for_service
            rate_card = await db.rate_card.find_one({"type": "master"}, {"_id": 0})
            rc_services = {
                service["id"]: service.get("service_name") or service.get("name") or service["id"].replace("_", " ").title()
                for service in (rate_card or {}).get("services", [])
            }
            for sid in assigned_services:
                sname = rc_services.get(sid, sid.replace("_", " ").title())
                await create_project_for_service(client_id=user_id, service_id=sid, service_name=sname)
            logger.info(f"Auto-created {len(assigned_services)} projects for client {user_id}")
        except Exception as e:
            logger.warning(f"Could not auto-create projects for new client: {e}")

    return {
        "status": "created",
        "message": f"Client {client_data.business_name} created successfully",
        "user_id": user_id,
        "email": client_email,
        "temp_password": temp_password,  # Return for admin reference
        "tier": client_data.tier
    }


@router.get("/admin/clients/{client_id}")
async def get_client_details(client_id: str, admin: dict = Depends(require_admin)):
    """Get detailed client info"""
    client = await db.users.find_one({"id": client_id}, {"_id": 0, "password_hash": 0})
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")
    
    onboarding = await db.onboarding_progress.find_one({"user_id": client_id}, {"_id": 0})
    
    # Get new client onboarding data (credentials form)
    client_onboarding = await db.client_onboarding.find_one(
        {"client_id": client_id},
        {"_id": 0, "social_accounts.password_encrypted": 0, "social_accounts.two_factor_encrypted": 0}
    )
    
    # Calculate onboarding progress from new system
    onboarding_progress = 0
    if client_onboarding:
        steps_completed = len(client_onboarding.get('steps_completed', []))
        onboarding_progress = int((steps_completed / 4) * 100)
        # Mask sensitive data in social accounts
        for acc in client_onboarding.get('social_accounts', []):
            acc.pop('password_encrypted', None)
            acc.pop('two_factor_encrypted', None)
    
    lead = await db.leads.find_one({"email": client["email"]}, {"_id": 0})
    payments = await db.payment_transactions.find({"user_id": client_id}, {"_id": 0}).to_list(100)
    messages = await db.support_messages.find({"user_id": client_id}, {"_id": 0}).to_list(50)
    posts = await db.content_posts.find({"client_id": client_id}, {"_id": 0}).sort("created_at", -1).to_list(100)
    
    # Merge onboarding data
    merged_onboarding = {
        "status": client_onboarding.get('status', 'not_started') if client_onboarding else 'not_started',
        "progress": onboarding_progress,
        "steps_completed": client_onboarding.get('steps_completed', []) if client_onboarding else [],
        "social_accounts": client_onboarding.get('social_accounts', []) if client_onboarding else [],
        "brand_profile": client_onboarding.get('brand_profile') if client_onboarding else None,
        "content_preferences": client_onboarding.get('content_preferences') if client_onboarding else None,
        "submitted_at": client_onboarding.get('submitted_at') if client_onboarding else None,
        # Also include legacy onboarding data
        "legacy": onboarding
    }
    
    return {
        "client": client,
        "onboarding": merged_onboarding,
        "lead_info": lead,
        "payments": payments,
        "messages": messages,
        "posts": posts
    }

@router.put("/admin/clients/{client_id}/status")
async def update_client_status(client_id: str, status: str, admin: dict = Depends(require_admin)):
    """Update client status"""
    await db.onboarding_progress.update_one(
        {"user_id": client_id},
        {"$set": {"status": status, "updated_at": datetime.now(timezone.utc).isoformat()}},
        upsert=True
    )
    return {"status": "updated", "new_status": status}

@router.get("/admin/clients/{client_id}/assets")
async def get_client_assets_admin(client_id: str, admin: dict = Depends(require_admin)):
    """Admin view of client assets"""
    assets = await db.client_assets.find({"client_id": client_id}, {"_id": 0}).sort("uploaded_at", -1).to_list(100)
    return {"assets": assets}

class SuggestUpgradeRequest(BaseModel):
    suggested_tier: str

@router.post("/admin/suggest-upgrade/{client_id}")
async def suggest_upgrade_to_client(client_id: str, request: SuggestUpgradeRequest, admin: dict = Depends(require_admin)):
    """Admin suggests an upgrade to a client - sends notification"""
    client = await db.users.find_one({"id": client_id}, {"_id": 0, "password_hash": 0})
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")
    
    suggested_tier = request.suggested_tier
    if suggested_tier not in PRICING_TIERS:
        raise HTTPException(status_code=400, detail="Invalid tier")
    
    tier_name = PRICING_TIERS[suggested_tier]["name"]
    tier_price = PRICING_TIERS[suggested_tier].get("monthly_cost", 0)
    
    # Create notification for client
    notification_doc = {
        "id": str(uuid.uuid4()),
        "user_id": client_id,
        "type": "upgrade_suggestion",
        "title": f"Consider upgrading to {tier_name}!",
        "message": f"Your SWAVE strategist recommends the {tier_name} plan (EC${tier_price}/mo) to unlock more features for your growth.",
        "data": {
            "suggested_tier": suggested_tier,
            "tier_name": tier_name,
            "monthly_cost": tier_price,
            "suggested_by": admin.get("email")
        },
        "read": False,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.client_notifications.insert_one(notification_doc)
    
    # Optionally send email
    if RESEND_API_KEY and client.get("email"):
        try:
            resend.Emails.send({
                "from": SENDER_EMAIL,
                "to": client["email"],
                "subject": f"🚀 Unlock More Growth with SWAVE {tier_name}",
                "html": f"""
                <html><body style="font-family: sans-serif; padding: 20px; background: #1a1a2e; color: #fff;">
                <div style="max-width: 500px; margin: 0 auto; padding: 30px; background: #252540; border-radius: 12px;">
                    <h1 style="color: #00d4aa; margin-bottom: 20px;">Ready for the Next Level? 🚀</h1>
                    <p style="color: #a0a0b0; margin-bottom: 20px;">Hi {client.get('business_name', 'there')},</p>
                    <p style="color: #a0a0b0; margin-bottom: 20px;">Your SWAVE strategist has reviewed your account and thinks you're ready to level up!</p>
                    
                    <div style="background: #1a1a2e; padding: 20px; border-radius: 8px; margin: 20px 0;">
                        <p style="margin: 0 0 10px 0;"><strong style="color: #00d4aa;">Recommended Plan:</strong> <span style="color: #fff;">{tier_name}</span></p>
                        <p style="margin: 0;"><strong style="color: #00d4aa;">Monthly:</strong> <span style="color: #fff;">EC${tier_price}/mo</span></p>
                    </div>
                    
                    <p style="color: #a0a0b0; margin-bottom: 20px;">The {tier_name} plan includes additional features that can help accelerate your growth.</p>
                    
                    <a href="{FRONTEND_URL}/dashboard?upgrade={suggested_tier}" style="display: inline-block; background: linear-gradient(135deg, #00d4aa, #00b896); color: white; padding: 14px 28px; border-radius: 25px; text-decoration: none; font-weight: bold; margin: 20px 0;">Learn More</a>
                    
                    <p style="color: #666; font-size: 14px; margin-top: 30px;">Questions? Reply to this email and we'll help you decide if the upgrade is right for you.</p>
                </div>
                </body></html>
                """
            })
            logger.info(f"Upgrade suggestion email sent to {client['email']}")
        except Exception as e:
            logger.error(f"Failed to send upgrade suggestion email: {e}")
    
    return {
        "status": "sent",
        "message": f"Upgrade suggestion for {tier_name} sent to {client.get('business_name', client['email'])}"
    }

# ============== LEADS & BOOKINGS ==============

@router.get("/admin/leads")
async def get_all_leads(admin: dict = Depends(require_admin)):
    leads = await db.leads.find({}, {"_id": 0}).sort("created_at", -1).to_list(1000)
    return {"leads": leads}

@router.get("/admin/bookings")
async def get_all_bookings(admin: dict = Depends(require_admin)):
    bookings = await db.bookings.find({}, {"_id": 0}).sort("created_at", -1).to_list(1000)
    return {"bookings": bookings}

@router.get("/admin/quiz-results")
async def get_all_quiz_results(admin: dict = Depends(require_admin)):
    results = await db.quiz_results.find({}, {"_id": 0}).sort("created_at", -1).to_list(1000)
    return {"results": results}

# ============== SUPPORT MESSAGES ==============

@router.get("/admin/messages")
async def get_all_support_messages(admin: dict = Depends(require_admin)):
    messages = await db.support_messages.find({"archived": {"$ne": True}}, {"_id": 0}).sort("created_at", -1).to_list(500)
    # Enrich with current client info where available
    user_ids = list({m.get("user_id") for m in messages if m.get("user_id")})
    if user_ids:
        clients = await db.users.find(
            {"id": {"$in": user_ids}},
            {"_id": 0, "id": 1, "business_name": 1, "email": 1, "tier": 1, "archived": 1}
        ).to_list(len(user_ids))
        client_map = {c["id"]: c for c in clients}
        for msg in messages:
            c = client_map.get(msg.get("user_id"))
            if c:
                msg["client_name"] = c.get("business_name") or c.get("email")
                msg["client_tier"] = c.get("tier")
                msg["client_archived"] = c.get("archived", False)
            else:
                msg["client_name"] = msg.get("business_name") or msg.get("user_email") or "Unknown Client"
    return {"messages": messages}

@router.put("/admin/messages/{message_id}/reply")
async def reply_to_message(message_id: str, reply: str = Body(..., embed=True), admin: dict = Depends(require_admin)):
    """Reply to a client support message - adds to conversation thread"""
    now = datetime.now(timezone.utc).isoformat()
    
    # Create the reply object
    reply_obj = {
        "id": str(uuid.uuid4()),
        "content": reply,
        "sender": "admin",
        "sender_id": admin["id"],
        "sender_name": admin.get("business_name") or admin.get("email", "Admin"),
        "created_at": now
    }
    
    # Update the message: push to replies array and update status
    result = await db.support_messages.update_one(
        {"id": message_id},
        {
            "$push": {"replies": reply_obj},
            "$set": {
                "admin_reply": reply,  # Keep for backwards compatibility
                "replied_by": admin["id"],
                "replied_by_email": admin.get("email"),
                "replied_at": now,
                "status": "replied",
                "last_reply_at": now,
                "last_reply_by": "admin"
            }
        }
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Message not found")
    
    # Get the message to notify the client
    message = await db.support_messages.find_one({"id": message_id}, {"_id": 0})
    if message:
        # Create notification for the client
        try:
            await db.client_notifications.insert_one({
                "id": str(uuid.uuid4()),
                "user_id": message.get("user_id"),
                "type": "support_reply",
                "title": "Support Reply Received",
                "message": f"SWAVE support replied to: {message.get('subject')}",
                "read": False,
                "created_at": now,
                "data": {"message_id": message_id}
            })
        except Exception as e:
            logger.warning(f"Could not create client notification: {e}")
    
    return {"status": "replied", "message_id": message_id}

# ============== CONTENT MANAGEMENT ==============

@router.post("/admin/content")
async def create_content_post(post: ContentPost, user: dict = Depends(require_permission("content.write"))):
    """Create content post - requires content.write permission, enforces tier limits"""
    
    # Import websocket helper
    from routes.websocket import notify_new_content
    
    # Get client to check tier
    client = await db.users.find_one({"id": post.client_id}, {"_id": 0})
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")
    
    client_tier = client.get("tier", "starter")
    tier_config = PRICING_TIERS.get(client_tier, PRICING_TIERS["starter"])
    tier_limits = tier_config.get("limits", {})
    
    # Check monthly post limit
    posts_limit = tier_limits.get("posts_per_month", 12)
    if posts_limit != -1:  # -1 means unlimited
        # Count posts this month
        now = datetime.now(timezone.utc)
        start_of_month = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
        monthly_posts = await db.content_posts.count_documents({
            "client_id": post.client_id,
            "created_at": {"$gte": start_of_month.isoformat()}
        })
        
        if monthly_posts >= posts_limit:
            raise HTTPException(
                status_code=403, 
                detail=f"Monthly post limit reached ({posts_limit} posts). Client needs to upgrade to create more content."
            )
    
    # Check content type restrictions
    content_type = None
    if post.media_urls:
        # Determine content type from media
        for media in post.media_urls:
            url = media if isinstance(media, str) else media.get('url', '')
            if url.lower().endswith(('.mp4', '.mov', '.webm')):
                content_type = 'reel'
                break
        if not content_type and len(post.media_urls) > 1:
            content_type = 'carousel'
    
    # Check if reels are allowed
    if content_type == 'reel' and not tier_limits.get("reels_enabled", False):
        raise HTTPException(
            status_code=403,
            detail="Reels are not available in the current tier. Upgrade to Growth or Scale to unlock Reels."
        )
    
    # Check if carousels are allowed
    if content_type == 'carousel' and not tier_limits.get("carousels_enabled", False):
        raise HTTPException(
            status_code=403,
            detail="Carousels are not available in the current tier. Upgrade to Growth or Scale to unlock Carousels."
        )
    
    post_doc = {
        "id": str(uuid.uuid4()),
        "client_id": post.client_id,
        "title": post.title,
        "content": post.content,
        "platform": post.platform,
        "platforms": post.platforms or ([post.platform] if post.platform else []),
        "scheduled_date": post.scheduled_date,
        "status": post.status,
        "media_urls": post.media_urls,
        "content_type": post.content_type or content_type or "image",
        "hashtags": post.hashtags,
        "cta": post.cta,
        "campaign_id": post.campaign_id,
        "canva_preview_link": post.canva_preview_link,
        "audit_history": [build_content_audit_entry("created", user["id"], user.get("email", "admin"), {
            "status": post.status,
            "scheduled_date": post.scheduled_date,
        })],
        "created_by": user["id"],
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.content_posts.insert_one(post_doc)
    post_doc.pop("_id", None)
    await enrich_content_post(post_doc)
    
    # Send real-time notification to client if content is pending review
    if post.status == "pending_review":
        try:
            await notify_new_content(post.client_id, {
                "title": post.title,
                "platform": post.platform,
                "post_id": post_doc["id"]
            })
        except Exception as e:
            logger.warning(f"Failed to send WebSocket notification: {e}")
    
    return post_doc

@router.get("/admin/content")
async def get_all_content(user: dict = Depends(require_permission("content.read"))):
    """Get all content - requires content.read permission"""
    posts = await db.content_posts.find({}, {"_id": 0}).sort("created_at", -1).to_list(500)
    for post in posts:
        await enrich_content_post(post)
    return {"posts": posts}

@router.get("/admin/client/{client_id}/usage")
async def get_client_usage(client_id: str, user: dict = Depends(require_admin)):
    """Get client usage against tier limits — reads live rate card"""
    client = await db.users.find_one({"id": client_id}, {"_id": 0})
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")
    
    client_tier = client.get("tier", "starter")

    # Try live rate card first
    from routes.rate_card import get_normalized_rate_card
    try:
        rate_card = await get_normalized_rate_card()
        rc_tier = rate_card.get("tiers", {}).get(client_tier, {})
    except Exception:
        rc_tier = {}

    if rc_tier:
        tier_name = rc_tier.get("name", client_tier.title())
        monthly_cost = rc_tier.get("monthly_cost", 0)
        tier_limits = rc_tier.get("limits", {})
        tier_rank = {"starter": 0, "growth": 1, "scale": 2}.get(client_tier, 0)
        if "reels_enabled" not in tier_limits:
            tier_limits["reels_enabled"] = tier_rank >= 1
        if "carousels_enabled" not in tier_limits:
            tier_limits["carousels_enabled"] = tier_rank >= 1
        if "analytics_depth" not in tier_limits:
            tier_limits["analytics_depth"] = ["basic", "advanced", "full"][tier_rank]
        if "auto_approve" not in tier_limits:
            tier_limits["auto_approve"] = tier_rank >= 1
        if "funnels_enabled" not in tier_limits:
            tier_limits["funnels_enabled"] = tier_rank >= 1
        if "automations_enabled" not in tier_limits:
            tier_limits["automations_enabled"] = tier_rank >= 2
        if "support_priority" not in tier_limits:
            tier_limits["support_priority"] = ["standard", "priority", "vip"][tier_rank]
    else:
        fallback = PRICING_TIERS.get(client_tier, PRICING_TIERS["starter"])
        tier_name = fallback.get("name", "Unknown")
        monthly_cost = fallback.get("monthly_cost", 0)
        tier_limits = fallback.get("limits", {})
    
    # Count posts this month
    now = datetime.now(timezone.utc)
    start_of_month = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    monthly_posts = await db.content_posts.count_documents({
        "client_id": client_id,
        "created_at": {"$gte": start_of_month.isoformat()}
    })
    
    # Count by type
    reels_count = await db.content_posts.count_documents({
        "client_id": client_id,
        "content_type": "reel",
        "created_at": {"$gte": start_of_month.isoformat()}
    })
    
    carousels_count = await db.content_posts.count_documents({
        "client_id": client_id,
        "content_type": "carousel",
        "created_at": {"$gte": start_of_month.isoformat()}
    })
    
    posts_limit = tier_limits.get("posts_per_month", 12)
    total_posts = await db.content_posts.count_documents({"client_id": client_id})
    
    return {
        "client_id": client_id,
        "tier": client_tier,
        "tier_name": tier_name,
        "monthly_cost": monthly_cost,
        "posts_this_month": monthly_posts,
        "post_limit": posts_limit,
        "total_posts": total_posts,
        "total_reach": 0,
        "avg_engagement": 0,
        "usage": {
            "posts_used": monthly_posts,
            "posts_limit": posts_limit,
            "posts_remaining": (posts_limit - monthly_posts) if posts_limit != -1 else -1,
            "posts_percentage": round((monthly_posts / posts_limit) * 100, 1) if posts_limit > 0 else 0,
            "reels_count": reels_count,
            "carousels_count": carousels_count
        },
        "features": {
            "reels_enabled": tier_limits.get("reels_enabled", False),
            "carousels_enabled": tier_limits.get("carousels_enabled", False),
            "auto_approve": tier_limits.get("auto_approve", False),
            "funnels_enabled": tier_limits.get("funnels_enabled", False),
            "automations_enabled": tier_limits.get("automations_enabled", False),
            "analytics_depth": tier_limits.get("analytics_depth", "basic"),
            "support_priority": tier_limits.get("support_priority", "standard")
        },
        "upgrade_available": client_tier != "scale",
        "upgrade_benefits": _get_upgrade_benefits(client_tier)
    }

def _get_upgrade_benefits(current_tier: str) -> list:
    """Get benefits of upgrading from current tier"""
    if current_tier == "starter":
        return [
            "Unlock Reels & Carousels",
            "Get 20 posts/month (vs 12)",
            "Auto-approve after 24h",
            "Advanced analytics",
            "Lead capture funnels"
        ]
    elif current_tier == "growth":
        return [
            "Unlimited posts",
            "Full analytics & heatmaps",
            "CRM & automation ready",
            "VIP support priority"
        ]
    return []


async def enrich_content_post(post: dict) -> dict:
    if not post:
        return post

    client = await db.users.find_one({"id": post.get("client_id")}, {"_id": 0, "business_name": 1, "email": 1})
    campaign = None
    if post.get("campaign_id"):
        campaign = await db.campaigns.find_one({"id": post.get("campaign_id")}, {"_id": 0, "name": 1, "status": 1})

    media_urls = [item for item in (post.get("media_urls") or []) if item]
    normalized_platforms = post.get("platforms") or ([post.get("platform")] if post.get("platform") else [])
    post["client_name"] = client.get("business_name") if client else post.get("client_name") or "Unknown Client"
    post["client_email"] = client.get("email") if client else post.get("client_email")
    post["campaign_name"] = campaign.get("name") if campaign else post.get("campaign_name")
    post["campaign_status"] = campaign.get("status") if campaign else post.get("campaign_status")
    post["media_urls"] = media_urls
    post["platforms"] = normalized_platforms
    post["platform_count"] = len(normalized_platforms)
    post["media_count"] = len(media_urls)
    post["primary_media_url"] = media_urls[0] if media_urls else None
    return post


def build_content_audit_entry(action: str, actor_id: str, actor_email: str, details: Optional[dict] = None) -> dict:
    return {
        "id": str(uuid.uuid4()),
        "action": action,
        "actor_id": actor_id,
        "actor_email": actor_email,
        "details": details or {},
        "created_at": datetime.now(timezone.utc).isoformat(),
    }

@router.get("/admin/content/client/{client_id}")
async def get_client_content_admin(client_id: str, user: dict = Depends(require_permission("content.read"))):
    """Get client content - requires content.read permission"""
    posts = await db.content_posts.find({"client_id": client_id}, {"_id": 0}).sort("created_at", -1).to_list(100)
    for post in posts:
        await enrich_content_post(post)
    return {"posts": posts}

@router.put("/admin/content/{post_id}")
async def update_content_post(post_id: str, update: ContentPostUpdate, user: dict = Depends(require_permission("content.write"))):
    """Update content - requires content.write permission"""
    existing_post = await db.content_posts.find_one({"id": post_id}, {"_id": 0})
    if not existing_post:
        raise HTTPException(status_code=404, detail="Content not found")

    update_data = {k: v for k, v in update.model_dump().items() if v is not None}
    if "platforms" in update_data and update_data["platforms"]:
        update_data["platform"] = update_data["platforms"][0]
    update_data["updated_at"] = datetime.now(timezone.utc).isoformat()
    update_data["updated_by"] = user["id"]
    changed_fields = {}
    for key, value in update_data.items():
        if key in {"updated_at", "updated_by"}:
            continue
        if existing_post.get(key) != value:
            changed_fields[key] = {"from": existing_post.get(key), "to": value}

    update_ops = {"$set": update_data}
    if changed_fields:
        update_ops["$push"] = {
            "audit_history": build_content_audit_entry(
                "updated",
                user["id"],
                user.get("email", "admin"),
                {"changed_fields": changed_fields},
            )
        }

    await db.content_posts.update_one({"id": post_id}, update_ops)
    updated_post = await db.content_posts.find_one({"id": post_id}, {"_id": 0})
    await enrich_content_post(updated_post)
    return {"status": "updated", "post": updated_post}


@router.post("/admin/content/bulk")
async def bulk_update_content(request: ContentBulkActionRequest, user: dict = Depends(require_permission("content.write"))):
    if not request.post_ids:
        raise HTTPException(status_code=400, detail="Select at least one content item")

    allowed_statuses = {"draft", "pending_review", "approved", "scheduled", "published", "revision_requested"}
    bulk_updates = {}
    audit_details = {}

    if request.action == "approve":
        bulk_updates["status"] = "approved"
        audit_details = {"status": "approved"}
    elif request.action == "set_status":
        if request.status not in allowed_statuses:
            raise HTTPException(status_code=400, detail="Invalid status")
        bulk_updates["status"] = request.status
        audit_details = {"status": request.status}
    elif request.action == "schedule":
        if not request.scheduled_date:
            raise HTTPException(status_code=400, detail="Scheduled date is required")
        bulk_updates["scheduled_date"] = request.scheduled_date
        bulk_updates["status"] = "scheduled"
        audit_details = {"scheduled_date": request.scheduled_date, "status": "scheduled"}
    elif request.action == "assign_client":
        if not request.client_id:
            raise HTTPException(status_code=400, detail="Client is required")
        client = await db.users.find_one({"id": request.client_id, "role": {"$in": ["client", "user"]}}, {"_id": 0, "id": 1})
        if not client:
            raise HTTPException(status_code=404, detail="Client not found")
        bulk_updates["client_id"] = request.client_id
        audit_details = {"client_id": request.client_id}
    elif request.action == "assign_campaign":
        if not request.campaign_id:
            raise HTTPException(status_code=400, detail="Campaign is required")
        campaign = await db.campaigns.find_one({"id": request.campaign_id}, {"_id": 0, "id": 1, "name": 1})
        if not campaign:
            raise HTTPException(status_code=404, detail="Campaign not found")
        bulk_updates["campaign_id"] = request.campaign_id
        audit_details = {"campaign_id": request.campaign_id, "campaign_name": campaign.get("name")}
    else:
        raise HTTPException(status_code=400, detail="Unsupported bulk action")

    bulk_updates["updated_at"] = datetime.now(timezone.utc).isoformat()
    bulk_updates["updated_by"] = user["id"]
    modified_count = 0
    for post_id in request.post_ids:
        audit_entry = build_content_audit_entry(
            f"bulk_{request.action}",
            user["id"],
            user.get("email", "admin"),
            {"post_ids": request.post_ids, "post_id": post_id, **audit_details},
        )
        result = await db.content_posts.update_one(
            {"id": post_id},
            {"$set": bulk_updates, "$push": {"audit_history": audit_entry}},
        )
        modified_count += result.modified_count

    updated_posts = await db.content_posts.find({"id": {"$in": request.post_ids}}, {"_id": 0}).to_list(len(request.post_ids))
    for post in updated_posts:
        await enrich_content_post(post)

    return {"status": "updated", "updated_count": modified_count, "posts": updated_posts}

@router.delete("/admin/content/{post_id}")
async def delete_content_post(post_id: str, user: dict = Depends(require_permission("content.delete"))):
    """Delete content - requires content.delete permission"""
    await db.content_posts.delete_one({"id": post_id})
    return {"status": "deleted"}

# ============== ADMIN STATS ==============

@router.get("/admin/analytics")
async def get_admin_analytics(
    period: str = "30d",
    client_id: Optional[str] = None,
    admin: dict = Depends(require_admin)
):
    """Get enhanced analytics for admin dashboard"""
    now = datetime.now(timezone.utc)
    
    # Calculate date range
    days = 30
    if period == "7d":
        days = 7
    elif period == "90d":
        days = 90
    
    start_date = (now - timedelta(days=days)).isoformat()
    
    # Build query filter
    query_filter = {"created_at": {"$gte": start_date}}
    if client_id:
        query_filter["client_id"] = client_id
    
    # Get posts in period
    posts = await db.content_posts.find(query_filter, {"_id": 0}).to_list(500)
    total_posts = len(posts)
    
    # Calculate metrics
    published_posts = [p for p in posts if p.get("status") == "published"]
    
    # Simulate engagement metrics (in production, this would come from social APIs)
    import random
    
    total_reach = sum(p.get("reach", random.randint(100, 5000)) for p in published_posts)
    total_engagement = sum(p.get("engagement", random.randint(10, 500)) for p in published_posts)
    followers_gained = random.randint(50, 500) if published_posts else 0
    
    # Calculate engagement rate
    avg_engagement_rate = round((total_engagement / max(total_reach, 1)) * 100, 2) if total_reach > 0 else 0
    
    # Get previous period for comparison
    prev_start = (now - timedelta(days=days * 2)).isoformat()
    prev_end = start_date
    prev_posts = await db.content_posts.count_documents({
        "created_at": {"$gte": prev_start, "$lt": prev_end},
        **({"client_id": client_id} if client_id else {})
    })
    
    # Calculate changes
    posts_change = round(((total_posts - prev_posts) / max(prev_posts, 1)) * 100)
    
    # Engagement by day
    by_day = []
    day_names = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
    for i, name in enumerate(day_names):
        by_day.append({
            "label": name,
            "value": random.randint(20, 150)
        })
    
    # By platform
    by_platform = {}
    for post in published_posts:
        platform = post.get("platform", "instagram")
        if platform not in by_platform:
            by_platform[platform] = {"posts": 0, "reach": 0, "engagement": 0, "rate": 0}
        by_platform[platform]["posts"] += 1
        by_platform[platform]["reach"] += post.get("reach", random.randint(500, 3000))
        by_platform[platform]["engagement"] += post.get("engagement", random.randint(50, 300))
    
    # Calculate rates
    for platform in by_platform:
        stats = by_platform[platform]
        stats["rate"] = round((stats["engagement"] / max(stats["reach"], 1)) * 100, 1)
    
    # Top posts (by engagement)
    top_posts = sorted(posts, key=lambda x: x.get("engagement", random.randint(0, 1000)), reverse=True)[:5]
    for post in top_posts:
        if "engagement" not in post:
            post["engagement"] = random.randint(100, 1500)
    
    # Content breakdown
    content_breakdown = {
        "image": {"count": len([p for p in posts if p.get("content_type") == "image"]), "engagement": 0},
        "video": {"count": len([p for p in posts if p.get("content_type") == "video"]), "engagement": 0},
        "carousel": {"count": len([p for p in posts if p.get("content_type") == "carousel"]), "engagement": 0},
        "reel": {"count": len([p for p in posts if p.get("content_type") == "reel"]), "engagement": 0}
    }
    for key in content_breakdown:
        content_breakdown[key]["engagement"] = content_breakdown[key]["count"] * random.randint(50, 200)
    
    # Trends (7-day engagement)
    trends = {
        "reach": [random.randint(1000, 5000) for _ in range(7)],
        "engagement": [random.randint(100, 500) for _ in range(7)]
    }
    
    return {
        "summary": {
            "total_posts": total_posts,
            "total_reach": total_reach,
            "total_engagement": total_engagement,
            "avg_engagement_rate": avg_engagement_rate,
            "followers_gained": followers_gained
        },
        "changes": {
            "posts": posts_change,
            "reach": random.randint(-15, 30),
            "engagement": random.randint(-10, 25),
            "rate": random.randint(-5, 15)
        },
        "trends": trends,
        "by_day": by_day,
        "by_platform": by_platform if by_platform else {
            "instagram": {"posts": 0, "reach": 0, "engagement": 0, "rate": 0}
        },
        "top_posts": top_posts,
        "content_breakdown": content_breakdown,
        "period": period,
        "client_id": client_id
    }

@router.get("/admin/stats")
async def get_admin_stats(admin: dict = Depends(require_admin)):
    total_clients = await db.users.count_documents({"role": {"$ne": "admin"}})
    total_leads = await db.leads.count_documents({})
    total_bookings = await db.bookings.count_documents({})
    pending_messages = await db.support_messages.count_documents({"status": "open"})
    
    onboarding_count = await db.onboarding_progress.count_documents({"status": "onboarding"})
    building_count = await db.onboarding_progress.count_documents({"status": "building"})
    live_count = await db.onboarding_progress.count_documents({"status": "live"})
    
    pending_posts = await db.content_posts.count_documents({"status": "pending_review"})
    scheduled_posts = await db.content_posts.count_documents({"status": "scheduled"})
    
    recent_leads = await db.leads.find({}, {"_id": 0}).sort("created_at", -1).limit(5).to_list(5)
    recent_messages = await db.support_messages.find({}, {"_id": 0}).sort("created_at", -1).limit(5).to_list(5)
    
    return {
        "totals": {"clients": total_clients, "leads": total_leads, "bookings": total_bookings, "pending_messages": pending_messages},
        "client_status": {"onboarding": onboarding_count, "building": building_count, "live": live_count},
        "content": {"pending_review": pending_posts, "scheduled": scheduled_posts},
        "recent_leads": recent_leads,
        "recent_messages": recent_messages
    }

@router.put("/admin/clients/{client_id}/archive")
async def archive_client(client_id: str, admin: dict = Depends(require_admin)):
    """Archive a client - hides from active lists and marks all related data as archived"""
    client = await db.users.find_one({"id": client_id, "role": {"$in": ["client", "user"]}})
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")
    if client.get("archived"):
        raise HTTPException(status_code=400, detail="Client is already archived")
    
    now = datetime.now(timezone.utc).isoformat()
    archive_marker = {"archived": True, "archived_at": now}
    
    # Archive the user record
    await db.users.update_one({"id": client_id}, {"$set": {
        "archived": True,
        "archived_at": now,
        "archived_by": admin.get("id"),
        "pre_archive_status": client.get("subscription_status", "active")
    }})
    
    # Cascade archive to all related collections
    client_email = client.get("email")
    archived_counts = {}
    
    for coll, query in [
        ("content_posts", {"client_id": client_id}),
        ("invoices", {"$or": [{"client_id": client_id}, {"client_email": client_email}]}),
        ("proposals", {"$or": [{"client_id": client_id}, {"user_id": client_id}, {"email": client_email}, {"client_email": client_email}]}),
        ("projects", {"client_id": client_id}),
        ("campaigns", {"client_id": client_id}),
        ("support_messages", {"user_id": client_id}),
        ("upgrade_requests", {"user_id": client_id}),
        ("service_requests", {"$or": [{"user_id": client_id}, {"client_id": client_id}]}),
    ]:
        r = await db[coll].update_many(query, {"$set": archive_marker})
        archived_counts[coll] = r.modified_count
    
    logger.info(f"Client {client_id} ({client.get('email')}) archived by admin {admin.get('email')} — cascade: {archived_counts}")
    return {"status": "archived", "message": f"{client.get('business_name')} has been archived", "archived_data": archived_counts}


@router.put("/admin/clients/{client_id}/reactivate")
async def reactivate_client(client_id: str, admin: dict = Depends(require_admin)):
    """Reactivate an archived client and all their related data"""
    client = await db.users.find_one({"id": client_id, "role": {"$in": ["client", "user"]}})
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")
    if not client.get("archived"):
        raise HTTPException(status_code=400, detail="Client is not archived")
    
    prev_status = client.get("pre_archive_status", "active")
    await db.users.update_one({"id": client_id}, {
        "$set": {"archived": False, "subscription_status": prev_status},
        "$unset": {"archived_at": "", "archived_by": "", "pre_archive_status": ""}
    })
    
    # Cascade un-archive related data
    client_email = client.get("email")
    unarchive = {"$set": {"archived": False}, "$unset": {"archived_at": ""}}
    for coll, query in [
        ("content_posts", {"client_id": client_id, "archived": True}),
        ("invoices", {"$or": [{"client_id": client_id}, {"client_email": client_email}], "archived": True}),
        ("proposals", {"$or": [{"client_id": client_id}, {"user_id": client_id}, {"email": client_email}, {"client_email": client_email}], "archived": True}),
        ("projects", {"client_id": client_id, "archived": True}),
        ("campaigns", {"client_id": client_id, "archived": True}),
        ("support_messages", {"user_id": client_id, "archived": True}),
        ("upgrade_requests", {"user_id": client_id, "archived": True}),
        ("service_requests", {"$or": [{"user_id": client_id}, {"client_id": client_id}], "archived": True}),
    ]:
        await db[coll].update_many(query, unarchive)
    
    logger.info(f"Client {client_id} ({client.get('email')}) reactivated by admin {admin.get('email')}")
    return {"status": "reactivated", "message": f"{client.get('business_name')} has been reactivated"}


@router.delete("/admin/clients/{client_id}")
async def delete_client(client_id: str, admin: dict = Depends(require_admin)):
    """Delete a client and ALL their associated data permanently"""
    # Verify client exists
    client = await db.users.find_one({"id": client_id, "role": {"$in": ["client", "user"]}})
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")
    
    # Delete all client data across every collection
    client_email = client.get("email")
    deleted_data = {}
    
    # Core user record
    result = await db.users.delete_one({"id": client_id})
    deleted_data["user"] = result.deleted_count
    
    # Team members under this owner
    result = await db.users.delete_many({"parent_user_id": client_id})
    deleted_data["team_members"] = result.deleted_count
    
    # Content & posts
    result = await db.content_posts.delete_many({"client_id": client_id})
    deleted_data["posts"] = result.deleted_count
    
    # Invoices & payments
    result = await db.invoices.delete_many({"$or": [{"client_id": client_id}, {"client_email": client_email}]})
    deleted_data["invoices"] = result.deleted_count
    result = await db.payment_transactions.delete_many({"$or": [{"client_id": client_id}, {"user_id": client_id}]})
    deleted_data["payments"] = result.deleted_count
    
    # Notifications
    r1 = await db.client_notifications.delete_many({"user_id": client_id})
    r2 = await db.notifications.delete_many({"user_id": client_id})
    deleted_data["notifications"] = r1.deleted_count + r2.deleted_count
    
    # Support & messaging (messages store user_id, not client_id)
    result = await db.support_messages.delete_many({"user_id": client_id})
    deleted_data["support_messages"] = result.deleted_count
    
    # Onboarding (all collections)
    r1 = await db.onboarding_progress.delete_many({"user_id": client_id})
    r2 = await db.onboarding_checklist_data.delete_many({"user_id": client_id})
    r3 = await db.client_onboarding.delete_many({"client_id": client_id})
    deleted_data["onboarding"] = r1.deleted_count + r2.deleted_count + r3.deleted_count
    
    # Social accounts & insights
    result = await db.social_accounts.delete_many({"client_id": client_id})
    deleted_data["social_accounts"] = result.deleted_count
    result = await db.social_insights.delete_many({"client_id": client_id})
    deleted_data["social_insights"] = result.deleted_count
    result = await db.social_listening_configs.delete_many({"client_id": client_id})
    deleted_data["social_configs"] = result.deleted_count
    
    # Proposals (by client_id, user_id, or email)
    result = await db.proposals.delete_many({"$or": [
        {"client_id": client_id}, {"user_id": client_id}, {"email": client_email}, {"client_email": client_email}
    ]})
    deleted_data["proposals"] = result.deleted_count
    
    # Projects
    result = await db.projects.delete_many({"client_id": client_id})
    deleted_data["projects"] = result.deleted_count
    
    # Campaigns
    result = await db.campaigns.delete_many({"client_id": client_id})
    deleted_data["campaigns"] = result.deleted_count
    
    # Strategy calls
    result = await db.strategy_calls.delete_many({"$or": [{"client_id": client_id}, {"email": client_email}]})
    deleted_data["strategy_calls"] = result.deleted_count
    
    # Client assets
    result = await db.client_assets.delete_many({"client_id": client_id})
    deleted_data["assets"] = result.deleted_count
    
    # Drip campaigns & automation events
    result = await db.drip_campaigns.delete_many({"client_id": client_id})
    deleted_data["drip_campaigns"] = result.deleted_count
    result = await db.automation_events.delete_many({"client_id": client_id})
    deleted_data["automation_events"] = result.deleted_count
    
    # User streaks & achievements
    result = await db.user_streaks.delete_many({"user_id": client_id})
    deleted_data["streaks"] = result.deleted_count
    result = await db.user_achievements.delete_many({"user_id": client_id})
    deleted_data["achievements"] = result.deleted_count
    
    # Upgrade & service requests
    result = await db.upgrade_requests.delete_many({"user_id": client_id})
    deleted_data["upgrade_requests"] = result.deleted_count
    result = await db.service_requests.delete_many({"$or": [{"user_id": client_id}, {"client_id": client_id}]})
    deleted_data["service_requests"] = result.deleted_count
    
    # Growth plans
    result = await db.growth_plans.delete_many({"client_id": client_id})
    deleted_data["growth_plans"] = result.deleted_count
    
    # Reviews
    result = await db.reviews.delete_many({"submitted_by": client_id})
    deleted_data["reviews"] = result.deleted_count
    
    # Leads by email
    result = await db.leads.delete_many({"email": client_email})
    deleted_data["leads"] = result.deleted_count
    
    # Password resets
    result = await db.password_resets.delete_many({"$or": [{"email": client_email}, {"user_id": client_id}]})
    deleted_data["password_resets"] = result.deleted_count
    
    # Credential access logs
    result = await db.credential_access_logs.delete_many({"client_id": client_id})
    deleted_data["credential_logs"] = result.deleted_count
    
    # Pending emails
    result = await db.pending_emails.delete_many({"$or": [{"user_id": client_id}, {"to_email": client_email}]})
    deleted_data["pending_emails"] = result.deleted_count
    
    # Workflow reminder events
    result = await db.workflow_reminder_events.delete_many({"client_id": client_id})
    deleted_data["workflow_reminders"] = result.deleted_count
    
    logger.info(f"Client {client_id} ({client_email}) permanently deleted by admin {admin.get('email')} - {deleted_data}")
    
    return {
        "status": "deleted",
        "message": f"Client {client.get('business_name')} and all associated data has been permanently removed",
        "deleted_data": deleted_data
    }

@router.post("/admin/setup")
async def setup_admin(email: str, password: str, secret: str):
    """One-time admin setup"""
    if secret != "SWAVE-ADMIN-2024":
        raise HTTPException(status_code=403, detail="Invalid secret")
    
    existing = await db.users.find_one({"email": email})
    if existing:
        raise HTTPException(status_code=400, detail="User already exists")
    
    user_id = str(uuid.uuid4())
    user_doc = {
        "id": user_id,
        "email": email,
        "password_hash": hash_password(password),
        "business_name": "SWAVE Admin",
        "role": "admin",
        "is_admin": True,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.users.insert_one(user_doc)
    return {"status": "admin_created", "email": email}

# ============== MEDIA UPLOAD ==============

MAX_VIDEO_SIZE = 2 * 1024 * 1024 * 1024
MAX_IMAGE_SIZE = 200 * 1024 * 1024

@router.post("/upload/media")
async def upload_media(request: Request, file: UploadFile = File(...), admin: dict = Depends(require_admin)):
    image_types = ["image/jpeg", "image/png", "image/gif", "image/webp"]
    video_types = ["video/mp4", "video/quicktime", "video/mpeg", "video/webm", "video/avi"]
    allowed_types = image_types + video_types
    
    if file.content_type not in allowed_types:
        raise HTTPException(status_code=400, detail=f"File type {file.content_type} not allowed")
    
    is_video = file.content_type in video_types
    max_size = MAX_VIDEO_SIZE if is_video else MAX_IMAGE_SIZE
    
    contents = await file.read()
    if len(contents) > max_size:
        raise HTTPException(status_code=400, detail="File too large")
    
    ext = file.filename.split(".")[-1] if "." in file.filename else ("mp4" if is_video else "jpg")
    filename = f"{uuid.uuid4()}.{ext}"
    file_path = UPLOADS_DIR / filename
    
    with open(file_path, "wb") as f:
        f.write(contents)
    
    media_doc = {
        "id": str(uuid.uuid4()),
        "filename": filename,
        "original_name": file.filename,
        "content_type": file.content_type,
        "size": len(contents),
        "is_video": is_video,
        "uploaded_by": admin["id"],
        "uploaded_at": datetime.now(timezone.utc).isoformat(),
        "expires_at": (datetime.now(timezone.utc) + timedelta(days=90)).isoformat(),
        "saved_permanently": False
    }
    await db.media_files.insert_one(media_doc)
    
    relative_media_url = f"/api/uploads/{filename}"
    forwarded_host = request.headers.get("x-forwarded-host")
    forwarded_proto = request.headers.get("x-forwarded-proto", "https")
    base_url = str(request.base_url).rstrip('/')
    if forwarded_host:
        base_url = f"{forwarded_proto}://{forwarded_host}"
    absolute_media_url = f"{base_url}/api/uploads/{filename}"
    
    return {
        "id": media_doc["id"],
        "url": relative_media_url,
        "absolute_url": absolute_media_url,
        "filename": filename,
        "content_type": file.content_type,
        "size": len(contents),
        "is_video": is_video
    }

@router.post("/upload/media/{media_id}/save")
async def save_media_permanently(media_id: str, admin: dict = Depends(require_admin)):
    result = await db.media_files.update_one({"id": media_id}, {"$set": {"saved_permanently": True, "expires_at": None}})
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Media not found")
    return {"status": "saved_permanently"}

@router.delete("/upload/media/{media_id}")
async def delete_media(media_id: str, admin: dict = Depends(require_admin)):
    media = await db.media_files.find_one({"id": media_id})
    if not media:
        raise HTTPException(status_code=404, detail="Media not found")
    
    file_path = UPLOADS_DIR / media["filename"]
    if file_path.exists():
        file_path.unlink()
    
    await db.media_files.delete_one({"id": media_id})
    return {"status": "deleted"}

@router.get("/admin/storage")
async def get_storage_stats(admin: dict = Depends(require_admin)):
    all_media = await db.media_files.find({}, {"_id": 0}).to_list(10000)
    
    total_files = len(all_media)
    total_size = sum(m.get("size", 0) for m in all_media)
    permanent_files = len([m for m in all_media if m.get("saved_permanently")])
    expiring_files = total_files - permanent_files
    
    soon = (datetime.now(timezone.utc) + timedelta(days=7)).isoformat()
    expiring_soon = len([m for m in all_media if not m.get("saved_permanently") and m.get("expires_at", "") < soon])
    
    cleanup_logs = await db.system_logs.find({"type": "media_cleanup"}, {"_id": 0}).sort("timestamp", -1).limit(10).to_list(10)
    
    return {
        "total_files": total_files,
        "total_size_bytes": total_size,
        "total_size_mb": round(total_size / (1024 * 1024), 2),
        "permanent_files": permanent_files,
        "expiring_files": expiring_files,
        "expiring_within_7_days": expiring_soon,
        "recent_cleanups": cleanup_logs
    }

@router.post("/admin/storage/cleanup")
async def manual_cleanup(admin: dict = Depends(require_admin)):
    now = datetime.now(timezone.utc).isoformat()
    expired = await db.media_files.find({"saved_permanently": False, "expires_at": {"$lt": now}}).to_list(1000)
    
    deleted_count = 0
    total_size_freed = 0
    
    for media in expired:
        try:
            file_path = UPLOADS_DIR / media["filename"]
            if file_path.exists():
                total_size_freed += file_path.stat().st_size
                file_path.unlink()
            await db.media_files.delete_one({"id": media["id"]})
            deleted_count += 1
        except Exception as e:
            logger.error(f"Error deleting media {media['id']}: {e}")
    
    if deleted_count > 0:
        await db.system_logs.insert_one({
            "type": "media_cleanup",
            "trigger": "manual",
            "triggered_by": admin["id"],
            "deleted_count": deleted_count,
            "size_freed_bytes": total_size_freed,
            "timestamp": datetime.now(timezone.utc).isoformat()
        })
    
    return {"status": "cleanup_complete", "deleted_count": deleted_count, "size_freed_mb": round(total_size_freed / (1024 * 1024), 2)}

@router.get("/admin/media")
async def get_all_media(admin: dict = Depends(require_admin)):
    media = await db.media_files.find({}, {"_id": 0}).sort("uploaded_at", -1).to_list(500)
    return {"media": media}

# ============== NOTIFICATIONS ==============

@router.get("/admin/notifications")
async def get_notifications(admin: dict = Depends(require_admin)):
    notifications = []
    
    pending_count = await db.content_posts.count_documents({"status": "pending_review"})
    if pending_count > 0:
        notifications.append({"id": "pending-approvals", "type": "warning", "title": f"{pending_count} post(s) pending approval", "message": "Clients are waiting for content to be approved", "link": "/admin?tab=approvals", "created_at": datetime.now(timezone.utc).isoformat()})
    
    unanswered = await db.support_messages.count_documents({"status": "open"})
    if unanswered > 0:
        notifications.append({"id": "unanswered-messages", "type": "info", "title": f"{unanswered} unanswered message(s)", "message": "Clients are waiting for support responses", "link": "/admin?tab=messages", "created_at": datetime.now(timezone.utc).isoformat()})
    
    failed = await db.content_posts.count_documents({"status": "failed"})
    if failed > 0:
        notifications.append({"id": "failed-posts", "type": "error", "title": f"{failed} failed post(s)", "message": "Some posts failed to publish", "link": "/admin?tab=content", "created_at": datetime.now(timezone.utc).isoformat()})
    
    yesterday = (datetime.now(timezone.utc) - timedelta(days=1)).isoformat()
    new_leads = await db.leads.count_documents({"created_at": {"$gt": yesterday}})
    if new_leads > 0:
        notifications.append({"id": "new-leads", "type": "success", "title": f"{new_leads} new lead(s) in 24h", "message": "Check your leads dashboard", "link": "/admin?tab=clients", "created_at": datetime.now(timezone.utc).isoformat()})
    
    stored = await db.notifications.find({"$or": [{"user_id": admin["id"]}, {"user_id": None}]}, {"_id": 0}).sort("created_at", -1).limit(20).to_list(20)
    notifications.extend(stored)
    
    return {"notifications": notifications}

@router.post("/admin/notifications")
async def create_notification(notification: NotificationCreate, admin: dict = Depends(require_admin)):
    notif_doc = {"id": str(uuid.uuid4()), **notification.model_dump(), "created_by": admin["id"], "created_at": datetime.now(timezone.utc).isoformat(), "read": False}
    await db.notifications.insert_one(notif_doc)
    return {"status": "created", "id": notif_doc["id"]}

@router.put("/admin/notifications/{notif_id}/read")
async def mark_notification_read(notif_id: str, admin: dict = Depends(require_admin)):
    await db.notifications.update_one({"id": notif_id}, {"$set": {"read": True, "read_at": datetime.now(timezone.utc).isoformat()}})
    return {"status": "marked_read"}

@router.delete("/admin/notifications/{notif_id}")
async def dismiss_notification(notif_id: str, admin: dict = Depends(require_admin)):
    await db.notifications.delete_one({"id": notif_id})
    return {"status": "dismissed"}

# ============== TEST EMAIL ==============

class TestEmailRequest(BaseModel):
    email_type: str  # invoice_created, payment_reminder, payment_overdue, payment_received, content_ready, content_approved
    recipient_email: EmailStr

@router.post("/admin/send-test-email")
async def send_test_email(request: TestEmailRequest, admin: dict = Depends(require_admin)):
    """Send a test email to preview how templates look in real email clients"""
    
    if not RESEND_API_KEY:
        raise HTTPException(status_code=500, detail="Email service not configured. Please add RESEND_API_KEY to environment.")
    
    # Get admin settings for branding
    settings = await db.admin_settings.find_one({}, {"_id": 0})
    business_name = settings.get("business_info", {}).get("business_name", "SWAVE") if settings else "SWAVE"
    business_logo = settings.get("business_info", {}).get("logo_url", "https://customer-assets.emergentagent.com/job_growth-machine-5/artifacts/0ntbl5nr_IMG_2665.jpeg") if settings else ""
    primary_color = settings.get("branding", {}).get("primary_color", "#FF6B6B") if settings else "#FF6B6B"
    accent_color = settings.get("branding", {}).get("accent_color", "#E91E63") if settings else "#E91E63"
    business_address = settings.get("business_info", {}).get("business_address", "123 Business Street, City, Country") if settings else ""
    
    # Sample data for templates
    sample_client = "John Smith"
    sample_invoice_id = "INV-2025-001"
    sample_amount = "250"
    sample_description = "Growth Plan - January 2025"
    sample_due_date = (datetime.now(timezone.utc) + timedelta(days=7)).strftime("%B %d, %Y")
    
    # Email subject based on type
    subjects = {
        "invoice_created": f"New Invoice from {business_name} - {sample_invoice_id}",
        "payment_reminder": f"Payment Reminder - Invoice {sample_invoice_id} Due Soon",
        "payment_due_today": f"Payment Due Today - Invoice {sample_invoice_id}",
        "payment_overdue": f"Overdue Notice - Invoice {sample_invoice_id}",
        "payment_received": "Payment Received - Thank You!",
        "content_ready": "New Content Ready for Review",
        "content_approved": "Content Approved - Scheduled for Posting"
    }
    
    subject = subjects.get(request.email_type, "Test Email from SWAVE")
    
    # Generate HTML email based on type
    html_content = generate_email_html(
        email_type=request.email_type,
        business_name=business_name,
        business_logo=business_logo,
        primary_color=primary_color,
        accent_color=accent_color,
        business_address=business_address,
        client_name=sample_client,
        invoice_id=sample_invoice_id,
        amount=sample_amount,
        description=sample_description,
        due_date=sample_due_date
    )
    
    try:
        # Always use Resend's test domain for test emails
        test_sender = "SWAVE Test <onboarding@resend.dev>"
        
        result = resend.Emails.send({
            "from": test_sender,
            "to": request.recipient_email,
            "subject": f"[TEST] {subject}",
            "html": html_content
        })
        
        logger.info(f"Test email sent to {request.recipient_email}, type: {request.email_type}")
        return {"status": "sent", "message": f"Test email sent to {request.recipient_email}", "email_id": result.get("id") if isinstance(result, dict) else str(result)}
        
    except Exception as e:
        logger.error(f"Failed to send test email: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to send email: {str(e)}")


class ResendWelcomeEmailRequest(BaseModel):
    client_id: str
    temp_password: Optional[str] = None  # Optional: Generate new password if not provided

@router.post("/admin/resend-welcome-email")
async def resend_welcome_email(request: ResendWelcomeEmailRequest, admin: dict = Depends(require_admin)):
    """Resend welcome email to a client with login credentials"""
    
    if not RESEND_API_KEY:
        raise HTTPException(status_code=500, detail="Email service not configured. Please add RESEND_API_KEY to environment.")
    
    # Get the client
    client = await db.users.find_one({"id": request.client_id}, {"_id": 0})
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")
    
    # Generate a new temporary password if not provided
    import secrets
    import string
    temp_password = request.temp_password or ''.join(secrets.choice(string.ascii_letters + string.digits) for _ in range(12))
    
    # Update the client's password
    import bcrypt
    new_hash = bcrypt.hashpw(temp_password.encode(), bcrypt.gensalt()).decode()
    await db.users.update_one(
        {"id": request.client_id},
        {"$set": {"password_hash": new_hash, "password_reset_required": True}}
    )
    
    # Import and send the welcome email
    from routes.auth import send_welcome_email
    result = await send_welcome_email(
        email=client["email"],
        business_name=client["business_name"],
        password=temp_password,
        tier=client.get("tier", "starter")
    )
    
    if result:
        return {
            "status": "sent",
            "message": f"Welcome email sent to {client['email']}",
            "temp_password": temp_password  # Return so admin knows
        }
    else:
        raise HTTPException(status_code=500, detail="Failed to send welcome email")


@router.post("/admin/trigger-payment-reminders")
async def trigger_payment_reminders(admin: dict = Depends(require_admin)):
    """Manually trigger payment reminder check - useful for testing"""
    from datetime import date
    
    # Get notification settings
    settings = await db.admin_settings.find_one({"type": "global"}, {"_id": 0})
    notifications = settings.get("notifications", {}) if settings else {}
    
    if not notifications.get("payment_reminders_enabled"):
        return {"status": "disabled", "message": "Payment reminders are not enabled in settings"}
    
    # Get settings
    days_before_due = notifications.get("days_before_due", 3)
    send_on_due_date = notifications.get("reminder_on_due_date", True)
    include_payment_link = notifications.get("include_payment_link", True)
    
    # Find pending/overdue invoices
    invoices = await db.invoices.find(
        {"status": {"$in": ["pending", "overdue", "sent"]}}
    ).to_list(length=100)
    
    results = {
        "checked": len(invoices),
        "reminders_sent": 0,
        "skipped": 0,
        "errors": 0,
        "details": []
    }
    
    today = date.today()
    
    for invoice in invoices:
        try:
            due_date_str = invoice.get("due_date")
            if not due_date_str:
                results["skipped"] += 1
                continue
            
            due_date = datetime.fromisoformat(due_date_str.replace('Z', '+00:00')).date()
            days_until_due = (due_date - today).days
            
            # Determine if we should send
            should_send = False
            reminder_type = None
            
            if days_until_due == days_before_due and not invoice.get("pre_due_reminder_sent"):
                should_send = True
                reminder_type = "upcoming"
            elif days_until_due == 0 and send_on_due_date and not invoice.get("due_date_reminder_sent"):
                should_send = True
                reminder_type = "due_today"
            elif days_until_due < 0:
                should_send = True
                reminder_type = "overdue"
            
            if should_send:
                # Get client email
                client = await db.users.find_one({"id": invoice.get("client_id")}, {"email": 1, "name": 1, "_id": 0})
                if client:
                    results["details"].append({
                        "invoice": invoice.get("invoice_number"),
                        "client": client.get("email"),
                        "type": reminder_type,
                        "days_until_due": days_until_due
                    })
                    results["reminders_sent"] += 1
            else:
                results["skipped"] += 1
                
        except Exception as e:
            results["errors"] += 1
            logger.error(f"Error checking invoice {invoice.get('id')}: {e}")
    
    return {
        "status": "completed",
        "message": f"Checked {results['checked']} invoices, {results['reminders_sent']} would receive reminders",
        "results": results
    }


class SendPerformanceEmailRequest(BaseModel):
    client_id: str
    test_email: Optional[str] = None  # Override recipient for testing


@router.post("/admin/send-performance-email")
async def send_performance_email_test(request: SendPerformanceEmailRequest, admin: dict = Depends(require_admin)):
    """Send a test performance insights email to a client or test address"""
    import sys
    sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    from server import generate_performance_insights_email_html
    
    try:
        # Get client info
        client = await db.users.find_one({"id": request.client_id}, {"_id": 0})
        if not client:
            raise HTTPException(status_code=404, detail="Client not found")
        
        # Get performance stats
        now = datetime.now(timezone.utc)
        month_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
        
        posts = await db.content.find({
            "client_id": request.client_id,
            "created_at": {"$gte": month_start.isoformat()}
        }).to_list(1000)
        
        total_posts = len(posts)
        published_posts = len([p for p in posts if p.get("status") == "published"])
        
        # Calculate stats (with mock engagement data)
        total_engagement = total_posts * 150
        avg_engagement = round(total_engagement / max(total_posts, 1))
        
        platform_counts = {}
        for p in posts:
            platform = p.get("platform", "instagram")
            platform_counts[platform] = platform_counts.get(platform, 0) + 1
        top_platform = max(platform_counts, key=platform_counts.get) if platform_counts else "Instagram"
        
        stats = {
            "total_posts": total_posts,
            "published_posts": published_posts,
            "total_engagement": total_engagement,
            "avg_engagement": avg_engagement,
            "top_platform": top_platform.capitalize(),
            "growth_rate": "+12%"
        }
        
        period = now.strftime("%B %Y")
        
        html_content = generate_performance_insights_email_html(
            client_name=client.get("business_name", client.get("email", "Valued Client")),
            period=period,
            stats=stats
        )
        
        # Send email
        import resend
        resend_key = os.environ.get("RESEND_API_KEY")
        sender_email = os.environ.get("SENDER_EMAIL", "onboarding@resend.dev")
        
        if not resend_key:
            raise HTTPException(status_code=500, detail="RESEND_API_KEY not configured")
        
        resend.api_key = resend_key
        recipient = request.test_email or client.get("email")
        
        result = resend.Emails.send({
            "from": sender_email,
            "to": [recipient],
            "subject": f"📊 Your SWAVE Performance Report - {period}",
            "html": html_content
        })
        
        return {
            "status": "sent",
            "recipient": recipient,
            "stats": stats,
            "period": period
        }
        
    except Exception as e:
        logger.error(f"Failed to send performance email: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to send email: {str(e)}")


@router.post("/admin/trigger-social-listening")
async def trigger_social_listening(admin: dict = Depends(require_admin)):
    """Manually trigger social listening scraper for testing"""
    import random
    
    try:
        # Get all clients with social listening configured
        configs = await db.social_listening_configs.find({}).to_list(100)
        
        if not configs:
            return {"status": "no_configs", "message": "No clients have social listening configured"}
        
        results = []
        now = datetime.now(timezone.utc)
        
        trending_topics = [
            "digital marketing trends", "social media growth", "content strategy",
            "brand awareness", "influencer marketing", "video content"
        ]
        sentiment_options = ["positive", "negative", "neutral"]
        
        for config in configs:
            client_id = config.get("client_id")
            keywords = config.get("keywords", [])
            hashtags = config.get("hashtags", [])
            competitors = config.get("competitors", [])
            active_platforms = config.get("platforms", ["instagram", "facebook"])
            
            if not keywords and not hashtags and not competitors:
                continue
            
            client = await db.users.find_one({"id": client_id}, {"_id": 0, "business_name": 1})
            client_name = client.get("business_name", "Unknown") if client else "Unknown"
            
            insights_generated = 0
            
            # Generate at least one insight of each type for testing
            # Keyword mention
            if keywords:
                keyword = keywords[0]
                platform = random.choice(active_platforms)
                sentiment = random.choice(sentiment_options)
                
                insight = {
                    "id": str(uuid.uuid4()),
                    "client_id": client_id,
                    "type": "mention",
                    "platform": platform,
                    "content": f"[Test] Mention found for '{keyword}' on {platform.capitalize()}. Discussion about {random.choice(trending_topics)}.",
                    "sentiment": sentiment,
                    "engagement": random.randint(50, 300),
                    "source_url": f"https://{platform}.com/post/{uuid.uuid4().hex[:8]}",
                    "captured_at": now.isoformat(),
                    "created_at": now.isoformat()
                }
                await db.social_insights.insert_one(insight)
                insights_generated += 1
            
            # Hashtag trend
            if hashtags:
                hashtag = hashtags[0]
                platform = random.choice(active_platforms)
                
                insight = {
                    "id": str(uuid.uuid4()),
                    "client_id": client_id,
                    "type": "trend",
                    "platform": platform,
                    "content": f"[Test] {hashtag} is gaining traction on {platform.capitalize()}! {random.randint(500, 5000):,} recent posts detected.",
                    "sentiment": "positive",
                    "engagement": random.randint(500, 5000),
                    "source_url": f"https://{platform}.com/explore/tags/{hashtag.replace('#', '')}",
                    "captured_at": now.isoformat(),
                    "created_at": now.isoformat()
                }
                await db.social_insights.insert_one(insight)
                insights_generated += 1
            
            # Competitor activity
            if competitors:
                competitor = competitors[0]
                platform = random.choice(active_platforms)
                
                insight = {
                    "id": str(uuid.uuid4()),
                    "client_id": client_id,
                    "type": "competitor",
                    "platform": platform,
                    "content": f"[Test] {competitor} posted new content about {random.choice(trending_topics)} on {platform.capitalize()}.",
                    "sentiment": "neutral",
                    "engagement": random.randint(100, 1000),
                    "source_url": f"https://{platform}.com/{competitor.replace('@', '')}",
                    "captured_at": now.isoformat(),
                    "created_at": now.isoformat()
                }
                await db.social_insights.insert_one(insight)
                insights_generated += 1
            
            results.append({
                "client_id": client_id,
                "client_name": client_name,
                "insights_generated": insights_generated
            })
        
        return {
            "status": "completed",
            "clients_processed": len(results),
            "results": results
        }
        
    except Exception as e:
        logger.error(f"Manual social listening trigger failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


def generate_email_html(email_type, business_name, business_logo, primary_color, accent_color, business_address, client_name, invoice_id, amount, description, due_date):
    """Generate branded HTML email based on template type"""
    
    # Common header
    header = f'''
    <div style="background: linear-gradient(135deg, {primary_color}, {accent_color}); padding: 32px; text-align: center;">
        <img src="{business_logo}" alt="{business_name}" style="width: 80px; height: 80px; border-radius: 50%; margin-bottom: 16px; border: 3px solid rgba(255,255,255,0.3);" />
        <h1 style="margin: 0; color: white; font-size: 24px; font-weight: 700;">{business_name}</h1>
    </div>
    '''
    
    # Common footer
    footer = f'''
    <div style="border-top: 1px solid #E5E7EB; margin-top: 32px; padding-top: 24px; text-align: center;">
        <p style="margin: 0 0 8px; color: #9CA3AF; font-size: 12px;">This email was sent by {business_name}</p>
        <p style="margin: 0 0 16px; color: #9CA3AF; font-size: 12px;">{business_address}</p>
        <p style="margin: 0; color: #9CA3AF; font-size: 12px;">
            <a href="#" style="color: #6B7280; text-decoration: none;">Unsubscribe</a> · 
            <a href="#" style="color: #6B7280; text-decoration: none;">Privacy Policy</a> · 
            <a href="#" style="color: #6B7280; text-decoration: none;">Contact Us</a>
        </p>
        <p style="margin: 16px 0 0; color: #D1D5DB; font-size: 11px; font-style: italic;">This is a test email sent from your admin dashboard.</p>
    </div>
    '''
    
    # Content based on type
    if email_type == "invoice_created":
        content = f'''
        <p style="margin: 0 0 16px; color: #374151; line-height: 1.6;">Hi {client_name},</p>
        <p style="margin: 0 0 16px; color: #374151; line-height: 1.6;">A new invoice has been created for your account. Here are the details:</p>
        <div style="background: #F9FAFB; border-radius: 12px; padding: 20px; margin: 24px 0;">
            <div style="margin-bottom: 12px;"><span style="color: #6B7280; font-size: 14px;">Invoice Number:</span> <strong style="color: #111827;">{invoice_id}</strong></div>
            <div style="margin-bottom: 12px;"><span style="color: #6B7280; font-size: 14px;">Description:</span> <strong style="color: #111827;">{description}</strong></div>
            <div style="margin-bottom: 12px;"><span style="color: #6B7280; font-size: 14px;">Due Date:</span> <strong style="color: #111827;">{due_date}</strong></div>
            <div style="border-top: 1px solid #E5E7EB; padding-top: 12px; margin-top: 12px;"><span style="font-weight: 600; color: #111827;">Amount Due:</span> <span style="font-weight: 700; font-size: 20px; color: {primary_color};">EC${amount}</span></div>
        </div>
        <div style="text-align: center; margin: 24px 0;">
            <a href="#" style="display: inline-block; background: linear-gradient(135deg, {primary_color}, {accent_color}); color: white; padding: 14px 32px; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 16px;">Pay Now</a>
        </div>
        '''
    
    elif email_type == "payment_reminder":
        content = f'''
        <p style="margin: 0 0 16px; color: #374151; line-height: 1.6;">Hi {client_name},</p>
        <p style="margin: 0 0 16px; color: #374151; line-height: 1.6;">This is a friendly reminder that your invoice <strong>{invoice_id}</strong> is due in <strong>3 days</strong>.</p>
        <div style="background: #FEF3C7; border-radius: 12px; padding: 20px; margin: 24px 0; border: 1px solid #FCD34D;">
            <div style="display: flex; align-items: center; gap: 12px; margin-bottom: 12px;">
                <div style="width: 40px; height: 40px; background: #F59E0B; border-radius: 50%; display: flex; align-items: center; justify-content: center; color: white; font-size: 20px;">⏰</div>
                <div><p style="margin: 0; font-weight: 600; color: #92400E;">Payment Due Soon</p><p style="margin: 0; font-size: 14px; color: #A16207;">Due: {due_date}</p></div>
            </div>
            <div style="border-top: 1px solid #FCD34D; padding-top: 12px;"><span style="color: #92400E;">Amount Due:</span> <span style="font-weight: 700; font-size: 18px; color: #92400E;">EC${amount}</span></div>
        </div>
        <div style="text-align: center; margin: 24px 0;">
            <a href="#" style="display: inline-block; background: linear-gradient(135deg, {primary_color}, {accent_color}); color: white; padding: 14px 32px; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 16px;">Pay Now</a>
        </div>
        '''
    
    elif email_type == "payment_overdue":
        content = f'''
        <p style="margin: 0 0 16px; color: #374151; line-height: 1.6;">Hi {client_name},</p>
        <p style="margin: 0 0 16px; color: #374151; line-height: 1.6;">Your invoice <strong>{invoice_id}</strong> is now <strong style="color: #DC2626;">overdue</strong>. Please make your payment as soon as possible.</p>
        <div style="background: #FEE2E2; border-radius: 12px; padding: 20px; margin: 24px 0; border: 1px solid #FCA5A5;">
            <div style="display: flex; align-items: center; gap: 12px; margin-bottom: 12px;">
                <div style="width: 40px; height: 40px; background: #DC2626; border-radius: 50%; display: flex; align-items: center; justify-content: center; color: white; font-size: 20px; font-weight: bold;">!</div>
                <div><p style="margin: 0; font-weight: 600; color: #991B1B;">Payment Overdue</p><p style="margin: 0; font-size: 14px; color: #B91C1C;">Was due: {due_date}</p></div>
            </div>
            <div style="border-top: 1px solid #FCA5A5; padding-top: 12px;"><span style="color: #991B1B;">Amount Overdue:</span> <span style="font-weight: 700; font-size: 18px; color: #DC2626;">EC${amount}</span></div>
        </div>
        <div style="text-align: center; margin: 24px 0;">
            <a href="#" style="display: inline-block; background: #DC2626; color: white; padding: 14px 32px; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 16px;">Pay Now - Overdue</a>
        </div>
        '''
    
    elif email_type == "payment_received":
        content = f'''
        <p style="margin: 0 0 16px; color: #374151; line-height: 1.6;">Hi {client_name},</p>
        <p style="margin: 0 0 16px; color: #374151; line-height: 1.6;">Thank you for your payment! We have successfully received your payment of <strong>EC${amount}</strong>.</p>
        <div style="background: #D1FAE5; border-radius: 12px; padding: 20px; margin: 24px 0; border: 1px solid #6EE7B7;">
            <div style="display: flex; align-items: center; gap: 12px; margin-bottom: 12px;">
                <div style="width: 40px; height: 40px; background: #10B981; border-radius: 50%; display: flex; align-items: center; justify-content: center; color: white; font-size: 20px;">✓</div>
                <div><p style="margin: 0; font-weight: 600; color: #065F46;">Payment Successful</p><p style="margin: 0; font-size: 14px; color: #047857;">Invoice: {invoice_id}</p></div>
            </div>
            <div style="border-top: 1px solid #6EE7B7; padding-top: 12px;"><span style="color: #065F46;">Amount Paid:</span> <span style="font-weight: 700; font-size: 18px; color: #10B981;">EC${amount}</span></div>
        </div>
        <p style="margin: 0 0 16px; color: #374151; line-height: 1.6;">A receipt has been attached to this email for your records.</p>
        '''
    
    elif email_type == "content_ready":
        content = f'''
        <p style="margin: 0 0 16px; color: #374151; line-height: 1.6;">Hi {client_name},</p>
        <p style="margin: 0 0 16px; color: #374151; line-height: 1.6;">Great news! Your new Instagram content is ready for review. Please take a moment to review and approve it so we can get it scheduled.</p>
        <div style="background: #F9FAFB; border-radius: 12px; padding: 20px; margin: 24px 0; border: 1px solid #E5E7EB;">
            <div style="display: flex; gap: 16px;">
                <div style="width: 80px; height: 80px; background: #E5E7EB; border-radius: 8px; display: flex; align-items: center; justify-content: center; font-size: 32px;">📸</div>
                <div><p style="margin: 0 0 4px; font-weight: 600; color: #111827;">Instagram Post</p><p style="margin: 0 0 8px; font-size: 14px; color: #6B7280;">Carousel • 3 images</p><span style="background: #FEF3C7; color: #92400E; padding: 4px 12px; border-radius: 20px; font-size: 12px; font-weight: 500;">Pending Review</span></div>
            </div>
        </div>
        <div style="text-align: center; margin: 24px 0;">
            <a href="#" style="display: inline-block; background: linear-gradient(135deg, {primary_color}, {accent_color}); color: white; padding: 14px 32px; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 16px;">Review Content</a>
        </div>
        '''
    
    elif email_type == "content_approved":
        content = f'''
        <p style="margin: 0 0 16px; color: #374151; line-height: 1.6;">Hi {client_name},</p>
        <p style="margin: 0 0 16px; color: #374151; line-height: 1.6;">Your content has been approved and is now scheduled for posting. Here are the details:</p>
        <div style="background: #D1FAE5; border-radius: 12px; padding: 20px; margin: 24px 0; border: 1px solid #6EE7B7;">
            <div style="display: flex; gap: 16px;">
                <div style="width: 80px; height: 80px; background: #10B981; border-radius: 8px; display: flex; align-items: center; justify-content: center; font-size: 32px; color: white;">✓</div>
                <div><p style="margin: 0 0 4px; font-weight: 600; color: #065F46;">Instagram Post</p><p style="margin: 0 0 8px; font-size: 14px; color: #047857;">Carousel • 3 images</p><span style="background: #10B981; color: white; padding: 4px 12px; border-radius: 20px; font-size: 12px; font-weight: 500;">Approved & Scheduled</span></div>
            </div>
            <div style="margin-top: 16px; padding-top: 16px; border-top: 1px solid #6EE7B7;"><p style="margin: 0; font-size: 14px; color: #065F46;"><strong>Scheduled for:</strong> Tomorrow at 10:00 AM</p></div>
        </div>
        <p style="margin: 0 0 16px; color: #374151; line-height: 1.6;">We'll notify you once the content goes live. Thank you for your trust in our services!</p>
        '''
    
    else:
        content = f'''
        <p style="margin: 0 0 16px; color: #374151; line-height: 1.6;">Hi {client_name},</p>
        <p style="margin: 0 0 16px; color: #374151; line-height: 1.6;">This is a test email from {business_name}.</p>
        '''
    
    # Combine all parts
    html = f'''
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
    </head>
    <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color: #F3F4F6;">
        <div style="max-width: 600px; margin: 0 auto; background: white;">
            {header}
            <div style="padding: 32px;">
                {content}
                {footer}
            </div>
        </div>
    </body>
    </html>
    '''
    
    return html

# ============== TEAM MANAGEMENT ==============

@router.get("/admin/team")
async def get_team_members(admin: dict = Depends(require_admin)):
    team = await db.users.find({"role": {"$in": ["admin", "content_manager", "designer", "analyst", "account_manager", "viewer"]}}, {"_id": 0, "password_hash": 0}).to_list(100)
    invites = await db.team_invites.find({"status": "pending"}, {"_id": 0}).to_list(100)
    return {"team": team, "pending_invites": invites}

@router.post("/admin/team/invite")
async def invite_team_member(invite: TeamMemberInvite, admin: dict = Depends(require_admin)):
    existing_user = await db.users.find_one({"email": invite.email})
    if existing_user:
        raise HTTPException(status_code=400, detail="User already exists")
    
    existing_invite = await db.team_invites.find_one({"email": invite.email, "status": "pending"})
    if existing_invite:
        raise HTTPException(status_code=400, detail="Invitation already sent")
    
    invite_token = str(uuid.uuid4())
    invite_doc = {
        "id": str(uuid.uuid4()),
        "email": invite.email,
        "name": invite.name,
        "role": invite.role,
        "token": invite_token,
        "invited_by": admin["id"],
        "invited_at": datetime.now(timezone.utc).isoformat(),
        "expires_at": (datetime.now(timezone.utc) + timedelta(days=7)).isoformat(),
        "status": "pending"
    }
    await db.team_invites.insert_one(invite_doc)
    
    invite_link = f"{FRONTEND_URL}/join-team?token={invite_token}"
    
    # Send invitation email
    email_sent = False
    if RESEND_API_KEY:
        try:
            role_name = TEAM_ROLES.get(invite.role, {}).get("label", invite.role.replace("_", " ").title())
            admin_name = admin.get("business_name", admin.get("email", "SWAVE Admin"))
            
            email_html = f"""
            <html>
            <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #0A0B10; padding: 40px 20px; color: #ffffff;">
                <div style="max-width: 500px; margin: 0 auto; background: linear-gradient(135deg, #14151F 0%, #1C1D2A 100%); border-radius: 16px; padding: 40px; border: 1px solid rgba(255,255,255,0.1);">
                    <div style="text-align: center; margin-bottom: 30px;">
                        <h1 style="margin: 0; font-size: 28px; background: linear-gradient(90deg, #00F0FF, #7C3AED); -webkit-background-clip: text; -webkit-text-fill-color: transparent;">
                            SWAVE
                        </h1>
                        <p style="color: #888; margin-top: 5px; font-size: 14px;">Growth Operating System</p>
                    </div>
                    
                    <h2 style="color: #ffffff; margin-bottom: 20px; font-size: 22px;">You've been invited to join SWAVE!</h2>
                    
                    <p style="color: #a0a0b0; line-height: 1.6; margin-bottom: 20px;">
                        <strong style="color: #ffffff;">{admin_name}</strong> has invited you to join the SWAVE team as a <strong style="color: #00F0FF;">{role_name}</strong>.
                    </p>
                    
                    {f'<p style="color: #a0a0b0; margin-bottom: 25px;">Name: <strong style="color: #ffffff;">{invite.name}</strong></p>' if invite.name else ''}
                    
                    <div style="text-align: center; margin: 30px 0;">
                        <a href="{invite_link}" style="display: inline-block; padding: 14px 32px; background: linear-gradient(90deg, #00F0FF, #7C3AED); color: #000; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 16px;">
                            Accept Invitation
                        </a>
                    </div>
                    
                    <p style="color: #666; font-size: 13px; margin-top: 30px;">
                        This invitation will expire in 7 days. If you didn't expect this invitation, you can safely ignore this email.
                    </p>
                    
                    <hr style="border: none; border-top: 1px solid rgba(255,255,255,0.1); margin: 30px 0;">
                    
                    <p style="color: #666; font-size: 12px; text-align: center;">
                        Can't click the button? Copy this link:<br>
                        <span style="color: #00F0FF; word-break: break-all;">{invite_link}</span>
                    </p>
                </div>
            </body>
            </html>
            """
            
            resend.Emails.send({
                "from": SENDER_EMAIL,
                "to": invite.email,
                "subject": f"🚀 You're invited to join SWAVE as {role_name}",
                "html": email_html
            })
            email_sent = True
            logger.info(f"Team invitation email sent to {invite.email}")
        except Exception as e:
            logger.error(f"Failed to send team invitation email: {e}")
    
    return {
        "status": "invited", 
        "invite_id": invite_doc["id"], 
        "invite_link": invite_link, 
        "expires_at": invite_doc["expires_at"],
        "email_sent": email_sent
    }

@router.delete("/admin/team/invite/{invite_id}")
async def cancel_team_invite(invite_id: str, admin: dict = Depends(require_admin)):
    await db.team_invites.delete_one({"id": invite_id})
    return {"status": "cancelled"}

@router.get("/team/invite/verify")
async def verify_team_invite(token: str):
    """Verify a team invitation token - public endpoint for the join-team page"""
    invite = await db.team_invites.find_one({"token": token, "status": "pending"}, {"_id": 0})
    
    if not invite:
        return {"valid": False, "message": "Invalid or already used invitation"}
    
    expires_at = datetime.fromisoformat(invite["expires_at"].replace("Z", "+00:00"))
    if expires_at < datetime.now(timezone.utc):
        return {"valid": False, "message": "Invitation has expired"}
    
    return {
        "valid": True,
        "email": invite.get("email"),
        "name": invite.get("name"),
        "role": invite.get("role"),
        "invited_at": invite.get("invited_at"),
        "expires_at": invite.get("expires_at")
    }

@router.put("/admin/team/{user_id}/role")
async def update_team_member_role(user_id: str, role: str, admin: dict = Depends(require_admin)):
    valid_roles = ["admin", "content_manager", "account_manager", "viewer"]
    if role not in valid_roles:
        raise HTTPException(status_code=400, detail="Invalid role")
    await db.users.update_one({"id": user_id}, {"$set": {"role": role, "updated_at": datetime.now(timezone.utc).isoformat()}})
    return {"status": "updated"}

@router.delete("/admin/team/{user_id}")
async def remove_team_member(user_id: str, admin: dict = Depends(require_admin)):
    if user_id == admin["id"]:
        raise HTTPException(status_code=400, detail="Cannot remove yourself")
    await db.users.delete_one({"id": user_id, "role": {"$ne": "client"}})
    return {"status": "removed"}

@router.post("/team/join")
async def accept_team_invite(token: str, password: str, name: Optional[str] = None):
    invite = await db.team_invites.find_one({"token": token, "status": "pending"})
    if not invite:
        raise HTTPException(status_code=404, detail="Invalid or expired invitation")
    
    if datetime.fromisoformat(invite["expires_at"].replace("Z", "+00:00")) < datetime.now(timezone.utc):
        raise HTTPException(status_code=400, detail="Invitation has expired")
    
    user_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    user_doc = {
        "id": user_id,
        "email": invite["email"],
        "password_hash": hash_password(password),
        "business_name": name or invite.get("name") or "Team Member",
        "role": invite["role"],
        "is_admin": invite["role"] == "admin",
        "is_team_member": True,  # Mark as team member
        "onboarding_complete": True,  # Team members don't need client onboarding
        "onboarding_status": "complete",
        "organization_status": "active",
        "subscription_status": "active",  # Team members have full access
        "created_at": now,
        "last_active_at": now
    }
    await db.users.insert_one(user_doc)
    
    await db.team_invites.update_one({"id": invite["id"]}, {"$set": {"status": "accepted", "accepted_at": now}})
    
    access_token = create_token(user_id, invite["email"], is_admin=invite["role"] == "admin", role=invite["role"])
    return {
        "status": "joined", 
        "access_token": access_token, 
        "user": {
            "id": user_id, 
            "email": invite["email"], 
            "role": invite["role"],
            "is_team_member": True
        }
    }

@router.get("/admin/roles")
async def get_team_roles(admin: dict = Depends(require_team_member)):
    return {"roles": [{"id": role_id, "label": role_config["label"], "permissions": role_config["permissions"]} for role_id, role_config in TEAM_ROLES.items()]}

@router.get("/admin/permissions")
async def check_user_permissions(current_user: dict = Depends(require_team_member)):
    user_role = current_user.get("role", "user")
    role_config = TEAM_ROLES.get(user_role, {"label": "User", "permissions": []})
    return {"user_id": current_user["id"], "role": user_role, "role_label": role_config.get("label", user_role.title()), "permissions": role_config.get("permissions", []), "is_admin": current_user.get("is_admin", False)}

# ============== INVOICING ==============

@router.get("/admin/invoices")
async def get_all_invoices(user: dict = Depends(require_permission("invoices.read"))):
    """Get all invoices - requires invoices.read permission"""
    invoices = await db.invoices.find({}, {"_id": 0}).sort("created_at", -1).to_list(500)
    return {"invoices": [decorate_invoice_contract(invoice) for invoice in invoices]}

@router.post("/admin/invoices")
async def create_invoice(invoice: InvoiceCreate, user: dict = Depends(require_permission("invoices.write"))):
    """Create invoice - requires invoices.write permission"""
    client = await db.users.find_one({"id": invoice.client_id}, {"_id": 0, "password_hash": 0})
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")
    
    invoice_number = f"SWAVE-{datetime.now().strftime('%Y%m%d')}-{str(uuid.uuid4())[:4].upper()}"
    contract_fields = build_contract_fields(
        invoice.type,
        client.get("tier"),
        contract_start_date=invoice.contract_start_date,
        contract_duration_months=invoice.contract_duration_months,
        contract_end_date=invoice.contract_end_date,
    )
    
    invoice_doc = {
        "id": str(uuid.uuid4()),
        "invoice_number": invoice_number,
        "client_id": invoice.client_id,
        "client_email": client["email"],
        "client_name": client.get("business_name", client["email"]),
        "client_tier": client.get("tier"),
        "amount": invoice.amount,
        "currency": invoice.currency,
        "description": invoice.description,
        "type": invoice.type,
        "due_date": invoice.due_date or (datetime.now(timezone.utc) + timedelta(days=14)).isoformat(),
        "line_items": invoice.line_items or [{"description": invoice.description, "amount": invoice.amount}],
        "status": "pending",
        "created_by": user["id"],
        "created_at": datetime.now(timezone.utc).isoformat(),
        **contract_fields,
    }
    await db.invoices.insert_one(invoice_doc)

    try:
        from routes.leads import move_related_lead_to_proposal_sent

        await move_related_lead_to_proposal_sent(
            email=client.get("email"),
            admin_user_id=user.get("id"),
            invoice_id=invoice_doc["id"]
        )
    except Exception as e:
        logger.warning(f"Could not auto-move related lead to proposal_sent for invoice {invoice_doc['id']}: {e}")

    invoice_doc.pop("_id", None)
    return decorate_invoice_contract(invoice_doc)

@router.put("/admin/invoices/{invoice_id}/status")
async def update_invoice_status(invoice_id: str, status: str, admin: dict = Depends(require_admin)):
    valid_statuses = ["pending", "sent", "paid", "overdue", "cancelled"]
    if status not in valid_statuses:
        raise HTTPException(status_code=400, detail="Invalid status")
    
    update_data = {"status": status, "updated_at": datetime.now(timezone.utc).isoformat()}
    if status == "paid":
        update_data["paid_at"] = datetime.now(timezone.utc).isoformat()
    
    await db.invoices.update_one({"id": invoice_id}, {"$set": update_data})
    return {"status": "updated"}

@router.put("/admin/invoices/{invoice_id}")
async def update_invoice(invoice_id: str, updates: InvoiceUpdate, admin: dict = Depends(require_admin)):
    """Update invoice with optional discounts - maintains audit trail"""
    # Get current invoice for calculations
    invoice = await db.invoices.find_one({"id": invoice_id}, {"_id": 0})
    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice not found")
    
    now = datetime.now(timezone.utc).isoformat()
    update_data = {"updated_at": now}
    
    # Track changes for audit
    changes = []
    
    # Handle subtotal update (original price before discount)
    if updates.subtotal is not None:
        subtotal = updates.subtotal
        update_data["subtotal"] = subtotal
        if invoice.get("subtotal") != subtotal:
            changes.append(f"Subtotal: EC${invoice.get('subtotal', invoice.get('amount', 0))} → EC${subtotal}")
    else:
        subtotal = invoice.get("subtotal", invoice.get("amount", 0))
    
    if updates.description is not None:
        update_data["description"] = updates.description
        if invoice.get("description") != updates.description:
            changes.append("Description updated")
    if updates.type is not None:
        update_data["type"] = updates.type
    if updates.due_date is not None:
        update_data["due_date"] = updates.due_date
    if updates.status is not None:
        update_data["status"] = updates.status
        if invoice.get("status") != updates.status:
            changes.append(f"Status: {invoice.get('status')} → {updates.status}")
        if updates.status == "paid":
            update_data["paid_at"] = now
    if updates.line_items is not None:
        update_data["line_items"] = updates.line_items
    if updates.notes is not None:
        update_data["notes"] = updates.notes

    if (
        updates.type is not None or
        updates.contract_start_date is not None or
        updates.contract_duration_months is not None or
        updates.contract_end_date is not None or
        invoice.get("is_recurring_contract")
    ):
        contract_fields = build_contract_fields(
            updates.type or invoice.get("type"),
            invoice.get("client_tier"),
            contract_start_date=updates.contract_start_date,
            contract_duration_months=updates.contract_duration_months,
            contract_end_date=updates.contract_end_date,
            existing_contract=invoice,
        )
        update_data.update(contract_fields)
        if contract_fields.get("is_recurring_contract"):
            changes.append("Contract period updated")
    
    # Handle discounts
    discount_amount = 0
    old_discount = invoice.get("discount_amount", 0)
    
    if updates.discount_percent is not None and updates.discount_percent > 0:
        update_data["discount_percent"] = updates.discount_percent
        discount_amount = round(subtotal * (updates.discount_percent / 100), 2)
        update_data["discount_amount"] = discount_amount
    elif updates.discount_amount is not None:
        update_data["discount_amount"] = updates.discount_amount
        discount_amount = updates.discount_amount
        # Calculate percent for display
        if subtotal > 0:
            update_data["discount_percent"] = round((discount_amount / subtotal) * 100, 1)
        else:
            update_data["discount_percent"] = 0
    
    if updates.discount_reason is not None:
        update_data["discount_reason"] = updates.discount_reason
    
    # Track discount change
    if discount_amount != old_discount:
        if discount_amount > 0:
            changes.append(f"Discount applied: EC${discount_amount}" + (f" ({updates.discount_reason})" if updates.discount_reason else ""))
        elif old_discount > 0:
            changes.append(f"Discount removed (was EC${old_discount})")
    
    # Calculate final amount after discount
    final_amount = round(subtotal - discount_amount, 2)
    update_data["amount"] = final_amount
    update_data["subtotal"] = subtotal
    
    # Add to audit history
    if changes:
        audit_entry = {
            "timestamp": now,
            "changed_by": admin.get("email"),
            "changes": changes
        }
        update_data["$push"] = {"audit_history": audit_entry}
        # Use separate update for $push
        await db.invoices.update_one(
            {"id": invoice_id},
            {"$push": {"audit_history": audit_entry}}
        )
    
    # Remove $push from set update if present
    update_data.pop("$push", None)
    
    result = await db.invoices.update_one({"id": invoice_id}, {"$set": update_data})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Invoice not found")
    
    # Get updated invoice to return
    updated_invoice = await db.invoices.find_one({"id": invoice_id}, {"_id": 0})
    return {"status": "updated", "invoice": decorate_invoice_contract(updated_invoice)}

@router.get("/admin/invoices/{invoice_id}")
async def get_invoice(invoice_id: str, admin: dict = Depends(require_admin)):
    invoice = await db.invoices.find_one({"id": invoice_id}, {"_id": 0})
    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice not found")
    return decorate_invoice_contract(invoice)

@router.delete("/admin/invoices/{invoice_id}")
async def delete_invoice(invoice_id: str, admin: dict = Depends(require_admin)):
    await db.invoices.delete_one({"id": invoice_id})
    return {"status": "deleted"}

# ============== SETTINGS ==============

@router.get("/admin/settings")
async def get_admin_settings(admin: dict = Depends(require_admin)):
    settings = await db.admin_settings.find_one({"type": "global"}, {"_id": 0})
    if not settings:
        settings_to_insert = {"type": "global", **DEFAULT_SETTINGS, "pricing": DEFAULT_PRICING, "created_at": datetime.now(timezone.utc).isoformat(), "updated_at": datetime.now(timezone.utc).isoformat()}
        await db.admin_settings.insert_one(settings_to_insert)
        settings = await db.admin_settings.find_one({"type": "global"}, {"_id": 0})
    
    for key in DEFAULT_SETTINGS:
        if key not in settings:
            settings[key] = DEFAULT_SETTINGS[key]
        elif isinstance(DEFAULT_SETTINGS[key], dict):
            for subkey in DEFAULT_SETTINGS[key]:
                if subkey not in settings[key]:
                    settings[key][subkey] = DEFAULT_SETTINGS[key][subkey]
    
    # Ensure pricing exists with defaults
    if "pricing" not in settings:
        settings["pricing"] = DEFAULT_PRICING
    else:
        for pkg_type in DEFAULT_PRICING:
            if pkg_type not in settings["pricing"]:
                settings["pricing"][pkg_type] = DEFAULT_PRICING[pkg_type]
    
    return settings

@router.put("/admin/settings")
async def update_admin_settings(updates: SettingsUpdate, admin: dict = Depends(require_admin)):
    update_data = {"updated_at": datetime.now(timezone.utc).isoformat()}
    
    if updates.posting_limits:
        update_data["posting_limits"] = updates.posting_limits
    if updates.system_rules:
        update_data["system_rules"] = updates.system_rules
    if updates.business_info:
        update_data["business_info"] = updates.business_info
    if updates.notifications:
        update_data["notifications"] = updates.notifications
    if updates.payment_settings:
        update_data["payment_settings"] = updates.payment_settings
    if updates.branding:
        update_data["branding"] = updates.branding
    if updates.pricing:
        update_data["pricing"] = updates.pricing
    
    result = await db.admin_settings.update_one({"type": "global"}, {"$set": update_data}, upsert=True)
    return {"status": "updated", "modified_count": result.modified_count}

@router.put("/admin/settings/{section}")
async def update_settings_section(section: str, data: Dict[str, Any], admin: dict = Depends(require_admin)):
    valid_sections = ["posting_limits", "system_rules", "business_info", "notifications", "payment_settings", "branding", "pricing"]
    if section not in valid_sections:
        raise HTTPException(status_code=400, detail="Invalid section")
    
    await db.admin_settings.update_one({"type": "global"}, {"$set": {section: data, "updated_at": datetime.now(timezone.utc).isoformat()}}, upsert=True)
    return {"status": "updated", "section": section}

@router.post("/admin/settings/reset")
async def reset_admin_settings(admin: dict = Depends(require_admin)):
    settings_to_save = {"type": "global", **DEFAULT_SETTINGS, "pricing": DEFAULT_PRICING, "created_at": datetime.now(timezone.utc).isoformat(), "updated_at": datetime.now(timezone.utc).isoformat()}
    await db.admin_settings.replace_one({"type": "global"}, settings_to_save, upsert=True)
    settings = await db.admin_settings.find_one({"type": "global"}, {"_id": 0})
    return {"status": "reset", "settings": settings}

# ============== MESSAGE TEMPLATES ==============

class MessageTemplate(BaseModel):
    name: str
    category: str  # welcome, follow_up, reminder, promotion, custom
    channel: Optional[str] = "all"  # email, whatsapp, sms, all
    subject: Optional[str] = None  # Email subject line
    content: str
    variables: Optional[List[str]] = None

@router.get("/admin/templates")
async def get_message_templates(admin: dict = Depends(require_team_member)):
    """Get all message templates"""
    templates = await db.message_templates.find({}, {"_id": 0}).to_list(100)
    return {"templates": templates}

@router.post("/admin/templates")
async def create_message_template(template: MessageTemplate, admin: dict = Depends(require_admin)):
    """Create a new message template"""
    template_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    # Extract variables from content (e.g., {{client_name}})
    import re
    variables = re.findall(r'\{\{(\w+)\}\}', template.content)
    
    template_doc = {
        "id": template_id,
        "name": template.name,
        "category": template.category,
        "channel": template.channel or "all",
        "subject": template.subject or "",
        "content": template.content,
        "variables": list(set(variables)),
        "created_by": admin["id"],
        "created_at": now,
        "updated_at": now
    }
    
    await db.message_templates.insert_one(template_doc)
    return {"status": "created", "template": {k: v for k, v in template_doc.items() if k != "_id"}}

@router.put("/admin/templates/{template_id}")
async def update_message_template(template_id: str, template: MessageTemplate, admin: dict = Depends(require_admin)):
    """Update an existing message template"""
    existing = await db.message_templates.find_one({"id": template_id})
    if not existing:
        raise HTTPException(status_code=404, detail="Template not found")
    
    import re
    variables = re.findall(r'\{\{(\w+)\}\}', template.content)
    
    await db.message_templates.update_one(
        {"id": template_id},
        {"$set": {
            "name": template.name,
            "category": template.category,
            "channel": template.channel or "all",
            "subject": template.subject or "",
            "content": template.content,
            "variables": list(set(variables)),
            "updated_at": datetime.now(timezone.utc).isoformat()
        }}
    )
    
    return {"status": "updated"}

@router.delete("/admin/templates/{template_id}")
async def delete_message_template(template_id: str, admin: dict = Depends(require_admin)):
    """Delete a message template"""
    result = await db.message_templates.delete_one({"id": template_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Template not found")
    return {"status": "deleted"}

@router.post("/admin/templates/{template_id}/render")
async def render_message_template(template_id: str, variables: Dict[str, str], admin: dict = Depends(require_team_member)):
    """Render a template with provided variables"""
    template = await db.message_templates.find_one({"id": template_id}, {"_id": 0})
    if not template:
        raise HTTPException(status_code=404, detail="Template not found")
    
    content = template["content"]
    for key, value in variables.items():
        content = content.replace(f"{{{{{key}}}}}", value)
    
    return {"rendered": content, "template": template}


# ============== DIRECT EMAIL SENDING ==============

class DirectEmailRequest(BaseModel):
    to_email: str
    subject: str
    body: str  # HTML body
    client_id: Optional[str] = None  # Link to client if applicable

@router.post("/admin/send-email")
async def send_direct_email(req: DirectEmailRequest, admin: dict = Depends(require_admin)):
    """Send a direct email to any address or a client, logged for audit."""
    now = datetime.now(timezone.utc).isoformat()

    if not RESEND_API_KEY:
        raise HTTPException(status_code=503, detail="Email service not configured (RESEND_API_KEY missing)")

    # Send via Resend
    try:
        result = resend.Emails.send({
            "from": SENDER_EMAIL,
            "to": req.to_email,
            "subject": req.subject,
            "html": req.body,
        })
        resend_id = result.get("id") if isinstance(result, dict) else str(result)
        status = "sent"
    except Exception as exc:
        logger.error(f"Direct email send failed: {exc}")
        resend_id = None
        status = "failed"

    # Log
    log_doc = {
        "id": str(uuid.uuid4()),
        "type": "direct_email",
        "to": req.to_email,
        "subject": req.subject,
        "body_preview": req.body[:200],
        "client_id": req.client_id,
        "sent_by": admin["id"],
        "sent_by_email": admin.get("email"),
        "resend_id": resend_id,
        "status": status,
        "created_at": now,
    }
    await db.email_logs.insert_one(log_doc)
    log_doc.pop("_id", None)

    if status == "failed":
        raise HTTPException(status_code=502, detail="Email delivery failed")

    return {"status": "sent", "email_log": log_doc}


@router.get("/admin/email-logs")
async def get_email_logs(admin: dict = Depends(require_admin), limit: int = 50):
    """Get recent email logs."""
    logs = await db.email_logs.find({}, {"_id": 0}).sort("created_at", -1).to_list(limit)
    return {"logs": logs}


# ============== SOCIAL ACCOUNTS ==============

class SocialAccountLink(BaseModel):
    platform: str  # instagram, facebook, tiktok, twitter, linkedin
    username: str
    profile_url: Optional[str] = None
    access_token: Optional[str] = None  # For future OAuth integration

@router.get("/admin/clients/{client_id}/social-accounts")
async def get_client_social_accounts(client_id: str, admin: dict = Depends(require_team_member)):
    """Get linked social accounts for a client"""
    accounts = await db.social_accounts.find(
        {"client_id": client_id},
        {"_id": 0, "access_token": 0}  # Don't expose tokens
    ).to_list(20)
    return {"accounts": accounts}

@router.post("/admin/clients/{client_id}/social-accounts")
async def link_client_social_account(client_id: str, account: SocialAccountLink, admin: dict = Depends(require_team_member)):
    """Link a social account to a client"""
    # Check if account already exists for this platform
    existing = await db.social_accounts.find_one({
        "client_id": client_id,
        "platform": account.platform
    })
    
    now = datetime.now(timezone.utc).isoformat()
    account_id = str(uuid.uuid4())
    account_doc = {
        "id": account_id,
        "client_id": client_id,
        "platform": account.platform,
        "username": account.username,
        "profile_url": account.profile_url,
        "created_at": now
    }
    
    if existing:
        await db.social_accounts.update_one(
            {"id": existing["id"]},
            {"$set": {**account_doc, "id": existing["id"], "updated_at": now}}
        )
        return {"status": "updated", "account_id": existing["id"]}
    else:
        await db.social_accounts.insert_one(account_doc)
        return {"status": "linked", "account_id": account_id}


# ============== SMART CONTENT CALENDAR ==============

@router.get("/admin/calendar/events")
async def get_calendar_events(
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    client_id: Optional[str] = None,
    admin: dict = Depends(require_team_member)
):
    """Get calendar events (scheduled content) for the calendar view"""
    query = {}
    
    if client_id:
        query["client_id"] = client_id
    
    if start_date:
        query["scheduled_date"] = {"$gte": start_date}
    if end_date:
        if "scheduled_date" in query:
            query["scheduled_date"]["$lte"] = end_date
        else:
            query["scheduled_date"] = {"$lte": end_date}
    
    # Get scheduled content
    content = await db.content_posts.find(
        query,
        {"_id": 0}
    ).sort("scheduled_date", 1).to_list(500)
    
    # Transform to calendar events
    events = []
    for post in content:
        if post.get("scheduled_date"):
            client = await db.users.find_one({"id": post.get("client_id")}, {"business_name": 1})
            events.append({
                "id": post.get("id"),
                "title": f"{post.get('platform', 'Post').title()} - {client.get('business_name', 'Client') if client else 'Unknown'}",
                "start": post.get("scheduled_date"),
                "end": post.get("scheduled_date"),
                "type": "content",
                "platform": post.get("platform"),
                "status": post.get("status"),
                "client_id": post.get("client_id"),
                "client_name": client.get("business_name") if client else "Unknown",
                "content_preview": post.get("content", "")[:100],
                "media_url": post.get("media_urls", [None])[0] if post.get("media_urls") else None
            })
    
    return {"events": events, "total": len(events)}


@router.put("/admin/calendar/reschedule/{post_id}")
async def reschedule_content(post_id: str, new_date: str, admin: dict = Depends(require_team_member)):
    """Reschedule content to a new date (drag-drop support)"""
    result = await db.content_posts.update_one(
        {"id": post_id},
        {"$set": {"scheduled_date": new_date, "updated_at": datetime.now(timezone.utc).isoformat()}}
    )
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Content not found")
    return {"status": "rescheduled", "new_date": new_date}


@router.get("/admin/calendar/optimal-times")
async def get_optimal_posting_times(
    platform: Optional[str] = None,
    client_id: Optional[str] = None,
    admin: dict = Depends(require_team_member)
):
    """Get optimal posting times based on engagement data"""
    # Default optimal times by platform (Caribbean timezone EST-4)
    optimal_times = {
        "instagram": {
            "best_days": ["Tuesday", "Wednesday", "Thursday"],
            "best_times": ["11:00", "14:00", "19:00"],
            "peak_engagement": "Wednesday 11:00 AM",
            "avoid": ["Sunday early morning", "Late night after 10 PM"]
        },
        "facebook": {
            "best_days": ["Wednesday", "Thursday", "Friday"],
            "best_times": ["09:00", "13:00", "16:00"],
            "peak_engagement": "Thursday 1:00 PM",
            "avoid": ["Saturday", "Sunday morning"]
        },
        "tiktok": {
            "best_days": ["Tuesday", "Thursday", "Friday"],
            "best_times": ["12:00", "15:00", "21:00"],
            "peak_engagement": "Thursday 9:00 PM",
            "avoid": ["Monday morning", "Sunday"]
        },
        "twitter": {
            "best_days": ["Tuesday", "Wednesday", "Thursday"],
            "best_times": ["09:00", "12:00", "17:00"],
            "peak_engagement": "Wednesday 9:00 AM",
            "avoid": ["Weekend evenings"]
        },
        "linkedin": {
            "best_days": ["Tuesday", "Wednesday", "Thursday"],
            "best_times": ["08:00", "10:00", "12:00"],
            "peak_engagement": "Tuesday 10:00 AM",
            "avoid": ["Weekend", "After 6 PM"]
        }
    }
    
    if platform and platform in optimal_times:
        return {"platform": platform, **optimal_times[platform]}
    
    return {"platforms": optimal_times}


@router.get("/admin/calendar/holidays")
async def get_holidays_and_events(year: Optional[int] = None, admin: dict = Depends(require_team_member)):
    """Get Caribbean holidays and marketing events for content planning"""
    current_year = year or datetime.now().year
    
    # Caribbean and international marketing events
    events = [
        {"date": f"{current_year}-01-01", "name": "New Year's Day", "type": "holiday", "content_tip": "Fresh start, goals, motivation"},
        {"date": f"{current_year}-02-14", "name": "Valentine's Day", "type": "marketing", "content_tip": "Love, relationships, self-care"},
        {"date": f"{current_year}-02-23", "name": "Carnival Monday", "type": "regional", "content_tip": "Caribbean culture, celebration"},
        {"date": f"{current_year}-02-24", "name": "Carnival Tuesday", "type": "regional", "content_tip": "Costumes, music, festivities"},
        {"date": f"{current_year}-03-08", "name": "International Women's Day", "type": "marketing", "content_tip": "Empowerment, women leaders"},
        {"date": f"{current_year}-03-17", "name": "St. Patrick's Day", "type": "marketing", "content_tip": "Green themes, luck"},
        {"date": f"{current_year}-04-01", "name": "April Fools", "type": "marketing", "content_tip": "Humor, pranks, fun content"},
        {"date": f"{current_year}-05-01", "name": "Labour Day", "type": "holiday", "content_tip": "Workers appreciation"},
        {"date": f"{current_year}-05-12", "name": "Mother's Day", "type": "marketing", "content_tip": "Family, gratitude, gifts"},
        {"date": f"{current_year}-06-16", "name": "Father's Day", "type": "marketing", "content_tip": "Family, appreciation"},
        {"date": f"{current_year}-06-19", "name": "Juneteenth", "type": "awareness", "content_tip": "History, culture, celebration"},
        {"date": f"{current_year}-08-01", "name": "Emancipation Day", "type": "regional", "content_tip": "Caribbean heritage, freedom"},
        {"date": f"{current_year}-08-31", "name": "Independence Day (T&T)", "type": "regional", "content_tip": "National pride"},
        {"date": f"{current_year}-10-31", "name": "Halloween", "type": "marketing", "content_tip": "Costumes, spooky fun"},
        {"date": f"{current_year}-11-11", "name": "Singles Day", "type": "marketing", "content_tip": "Sales, self-love"},
        {"date": f"{current_year}-11-29", "name": "Black Friday", "type": "marketing", "content_tip": "Deals, shopping"},
        {"date": f"{current_year}-12-02", "name": "Cyber Monday", "type": "marketing", "content_tip": "Online deals"},
        {"date": f"{current_year}-12-25", "name": "Christmas", "type": "holiday", "content_tip": "Family, gifts, celebration"},
        {"date": f"{current_year}-12-26", "name": "Boxing Day", "type": "holiday", "content_tip": "Post-Christmas sales"},
        {"date": f"{current_year}-12-31", "name": "New Year's Eve", "type": "holiday", "content_tip": "Reflection, celebration"}
    ]
    
    return {"year": current_year, "events": events}


# ============== CLIENT PORTAL BRANDING ==============

class BrandingUpdate(BaseModel):
    company_name: Optional[str] = None
    tagline: Optional[str] = None
    primary_color: Optional[str] = None
    secondary_color: Optional[str] = None
    accent_color: Optional[str] = None
    background_color: Optional[str] = None
    text_color: Optional[str] = None
    logo_url: Optional[str] = None
    favicon_url: Optional[str] = None
    custom_css: Optional[str] = None
    white_label: Optional[bool] = None


@router.get("/admin/branding")
async def get_branding_settings(admin: dict = Depends(require_admin)):
    """Get current branding settings"""
    settings = await db.admin_settings.find_one({"type": "global"}, {"_id": 0})
    
    default_branding = {
        "company_name": "SWAVE",
        "tagline": "Growth Operating System",
        "primary_color": "#00d4aa",
        "secondary_color": "#9B59B6",
        "accent_color": "#ff6b6b",
        "background_color": "#0a0a0f",
        "text_color": "#ffffff",
        "logo_url": "",
        "favicon_url": "",
        "custom_css": "",
        "white_label": False
    }
    
    branding = settings.get("branding", {}) if settings else {}
    return {**default_branding, **branding}


@router.put("/admin/branding")
async def update_branding_settings(branding: BrandingUpdate, admin: dict = Depends(require_admin)):
    """Update branding settings"""
    update_data = {k: v for k, v in branding.dict().items() if v is not None}
    
    if update_data:
        await db.admin_settings.update_one(
            {"type": "global"},
            {
                "$set": {
                    **{f"branding.{k}": v for k, v in update_data.items()},
                    "updated_at": datetime.now(timezone.utc).isoformat()
                }
            },
            upsert=True
        )
    
    return {"status": "updated", "branding": update_data}


@router.post("/admin/branding/upload-logo")
async def upload_branding_logo(file: UploadFile = File(...), admin: dict = Depends(require_admin)):
    """Upload a custom logo via object storage"""
    allowed_types = ["image/png", "image/jpeg", "image/svg+xml", "image/webp"]
    if file.content_type not in allowed_types:
        raise HTTPException(status_code=400, detail="Invalid file type. Use PNG, JPEG, SVG, or WebP")
    
    content = await file.read()
    if len(content) > 2 * 1024 * 1024:  # 2MB limit
        raise HTTPException(status_code=400, detail="File too large. Maximum 2MB")
    if len(content) < 100:
        raise HTTPException(status_code=400, detail="File appears to be empty or corrupted")
    
    try:
        from utils.storage import upload_file
        file_info = upload_file(
            data=content,
            filename=file.filename,
            content_type=file.content_type,
            subfolder="branding"
        )
        storage_path = file_info["storage_path"]
    except Exception as e:
        logger.error(f"Failed to upload logo to storage: {e}")
        raise HTTPException(status_code=500, detail="Failed to upload logo")
    
    # Update branding with storage path
    await db.admin_settings.update_one(
        {"type": "global"},
        {"$set": {
            "branding.logo_url": "/api/admin/branding/logo",
            "branding.logo_storage_path": storage_path,
            "updated_at": datetime.now(timezone.utc).isoformat()
        }},
        upsert=True
    )
    
    return {"logo_url": "/api/admin/branding/logo", "storage_path": storage_path}


@router.get("/admin/branding/logo")
async def serve_branding_logo():
    """Serve the uploaded logo from object storage (public, no auth)"""
    from fastapi.responses import Response
    settings = await db.admin_settings.find_one({"type": "global"}, {"_id": 0})
    storage_path = settings.get("branding", {}).get("logo_storage_path") if settings else None
    
    if not storage_path:
        raise HTTPException(status_code=404, detail="No logo uploaded")
    
    try:
        from utils.storage import get_object
        data, content_type = get_object(storage_path)
        if len(data) < 100:
            raise HTTPException(status_code=404, detail="Logo file is invalid")
        return Response(content=data, media_type=content_type, headers={
            "Cache-Control": "no-cache, must-revalidate"
        })
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to serve logo: {e}")
        raise HTTPException(status_code=500, detail="Failed to load logo")


@router.get("/public/branding")
async def get_public_branding():
    """Get public branding settings (no auth required for client portal)"""
    settings = await db.admin_settings.find_one({"type": "global"}, {"_id": 0})
    
    default_branding = {
        "company_name": "SWAVE",
        "tagline": "Growth Operating System",
        "primary_color": "#00d4aa",
        "secondary_color": "#9B59B6",
        "accent_color": "#ff6b6b",
        "background_color": "#0a0a0f",
        "text_color": "#ffffff",
        "logo_url": "",
        "white_label": False
    }
    
    branding = settings.get("branding", {}) if settings else {}
    result = {**default_branding, **branding}
    # If a logo was uploaded via storage, serve it via the logo endpoint
    if branding.get("logo_storage_path"):
        result["logo_url"] = "/api/admin/branding/logo"
    return result

@router.delete("/admin/clients/{client_id}/social-accounts/{platform}")
async def unlink_client_social_account(client_id: str, platform: str, admin: dict = Depends(require_admin)):
    """Unlink a social account from a client"""
    result = await db.social_accounts.delete_one({
        "client_id": client_id,
        "platform": platform
    })
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Social account not found")
    return {"status": "unlinked"}



@router.get("/admin/client/{client_id}/assessment")
async def get_client_assessment(client_id: str, admin: dict = Depends(require_admin)):
    """Get assessment data for a client — for admin portfolio view"""
    user = await db.users.find_one({"id": client_id}, {"_id": 0, "assessment_id": 1, "recommended_tier": 1})
    if not user:
        raise HTTPException(status_code=404, detail="Client not found")
    
    assessment_id = user.get("assessment_id")
    if not assessment_id:
        return {"has_assessment": False}
    
    result = await db.assessment_results.find_one({"id": assessment_id}, {"_id": 0})
    if not result:
        return {"has_assessment": False}
    
    return {
        "has_assessment": True,
        "assessment_id": assessment_id,
        "lane": result.get("lane"),
        "primary_goal": result.get("submission", {}).get("primary_goal"),
        "current_state": result.get("current_state") or result.get("submission", {}).get("current_state"),
        "service_tags": result.get("service_tags", []),
        "readiness_score": result.get("readiness_score"),
        "recommended_tier": result.get("recommended_tier") or user.get("recommended_tier"),
        "business_name": result.get("business_name"),
        "contact_name": result.get("contact_name"),
        "email": result.get("email"),
        "phone": result.get("phone"),
        "submission": result.get("submission", {}),
        "insights": result.get("insights", []),
        "created_at": result.get("created_at")
    }


class ActivateClientRequest(BaseModel):
    tier: str
    services: List[str] = []
    notes: Optional[str] = None

@router.post("/admin/client/{client_id}/activate")
async def activate_client(client_id: str, data: ActivateClientRequest, admin: dict = Depends(require_admin)):
    """Post-strategy-call: assign tier, create projects for selected services, activate account."""
    user = await db.users.find_one({"id": client_id}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=404, detail="Client not found")
    
    # Enforce team seat limit on the new tier
    from shared.team_roles import max_team_seats_for_tier
    new_seats_max = max_team_seats_for_tier(data.tier)
    current_team_count = await db.users.count_documents({"parent_user_id": client_id})
    if current_team_count > new_seats_max:
        raise HTTPException(
            status_code=400,
            detail=(
                f"This client has {current_team_count} team member(s). The {data.tier.capitalize()} plan "
                f"allows only {new_seats_max} additional seat(s). Please remove team members before downgrading."
            ),
        )
    
    now = datetime.now(timezone.utc).isoformat()
    
    # Update user: set tier, mark strategy call as done, activate
    update = {
        "tier": data.tier,
        "requires_strategy_call": False,
        "strategy_call_completed": True,
        "strategy_call_completed_at": now,
        "subscription_status": "active",
        "activated_at": now,
        "updated_at": now
    }
    if data.notes:
        update["activation_notes"] = data.notes
    
    await db.users.update_one({"id": client_id}, {"$set": update})
    
    # Assign services and create projects
    created_projects = []
    if data.services:
        # Update assigned_services
        await db.users.update_one({"id": client_id}, {"$set": {"assigned_services": data.services}})
        
        # Get rate card for service names
        rate_card = await db.rate_card.find_one({"type": "master"}, {"_id": 0})
        rc_services = {s["id"]: s["name"] for s in (rate_card or {}).get("services", [])}
        
        # Create projects
        try:
            from routes.projects import create_project_for_service
            for sid in data.services:
                sname = rc_services.get(sid, sid.replace("_", " ").title())
                project = await create_project_for_service(client_id=client_id, service_id=sid, service_name=sname, notes="Assigned after strategy call")
                created_projects.append({"id": project["id"], "service_name": sname})
        except Exception as e:
            logger.warning(f"Failed to create projects during activation: {e}")
    
    # Create notification
    await db.notifications.insert_one({
        "id": str(uuid.uuid4()),
        "type": "client_activated",
        "message": f"Client {user.get('business_name', user.get('email'))} activated with {data.tier} tier",
        "data": {"client_id": client_id, "tier": data.tier, "services": data.services},
        "read": False,
        "created_at": now
    })
    
    logger.info(f"Client {client_id} activated: tier={data.tier}, services={data.services}")
    
    return {
        "status": "activated",
        "tier": data.tier,
        "services_assigned": len(data.services),
        "projects_created": len(created_projects),
        "projects": created_projects
    }
