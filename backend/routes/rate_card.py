# Rate Card Routes - System Authority for Pricing
# All pricing throughout the application reads from this configuration

from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from typing import Optional, List, Dict, Any
from datetime import datetime, timezone
import uuid
import os
import logging

from shared.database import db, PRICING_TIERS

router = APIRouter(prefix="/rate-card", tags=["Rate Card"])
logger = logging.getLogger(__name__)


# ============== MODELS ==============

class ServiceItem(BaseModel):
    id: str
    name: str
    description: str
    category: str  # "social_management", "content", "development", "advertising", "branding"
    service_tag: Optional[str] = None
    service_type: Optional[str] = "strategic"  # strategic | project | quick_win
    requires_strategy_call: bool = True
    setup_cost: float = 0
    monthly_cost: float = 0
    is_one_time: bool = False
    platforms: Optional[List[str]] = []
    features: Optional[List[str]] = []
    active: bool = True


class TierBundle(BaseModel):
    id: str
    name: str
    description: str
    setup_cost_min: float
    setup_cost_max: float
    monthly_cost: float
    onboarding_min: float = 0
    onboarding_max: float = 0
    included_services: List[str]  # Service IDs
    features: List[str]
    limits: Dict[str, Any]
    active: bool = True


class RateCardUpdate(BaseModel):
    services: Optional[List[Dict[str, Any]]] = None
    tiers: Optional[Dict[str, Dict[str, Any]]] = None
    one_time_services: Optional[List[Dict[str, Any]]] = None
    upgrade_pricing: Optional[Dict[str, Any]] = None
    currency: Optional[str] = None


# ============== AUTH HELPERS ==============

async def require_admin(current_user: dict):
    """Verify user is admin"""
    if not current_user.get("is_admin") and current_user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    return current_user


# ============== DEFAULT RATE CARD ==============

DEFAULT_SERVICES = [
    {
        "id": "social_management",
        "name": "Social Media Management",
        "description": "Consistent content & engagement across platforms",
        "category": "social_management",
        "service_tag": "social_management",
        "service_type": "strategic",
        "requires_strategy_call": True,
        "setup_cost": 0,
        "monthly_cost": 150,
        "is_one_time": False,
        "platforms": ["Instagram", "Facebook", "TikTok", "LinkedIn", "Twitter/X"],
        "features": [
            "Content calendar",
            "Daily posting",
            "Community management",
            "Hashtag strategy",
            "Monthly reports"
        ],
        "active": True
    },
    {
        "id": "content_creation",
        "name": "Content Creation",
        "description": "Professional photos, videos & graphics",
        "category": "content",
        "service_tag": "content_creation",
        "service_type": "project",
        "requires_strategy_call": False,
        "setup_cost": 0,
        "monthly_cost": 100,
        "is_one_time": False,
        "platforms": ["All platforms"],
        "features": [
            "Professional photos",
            "Video production",
            "Graphic design",
            "Brand templates"
        ],
        "active": True
    },
    {
        "id": "website_rapid",
        "name": "Website - Rapid Launch",
        "description": "Up to 5 pages, mobile-first design",
        "category": "development",
        "service_tag": "website_build",
        "service_type": "project",
        "requires_strategy_call": True,
        "setup_cost": 1000,
        "monthly_cost": 0,
        "is_one_time": True,
        "platforms": ["Web"],
        "features": [
            "Up to 5 pages",
            "Mobile-first design",
            "Contact forms",
            "Basic SEO"
        ],
        "active": True
    },
    {
        "id": "website_growth",
        "name": "Website - Growth",
        "description": "Up to 10 pages with lead capture",
        "category": "development",
        "service_tag": "website_build",
        "service_type": "strategic",
        "requires_strategy_call": True,
        "setup_cost": 1500,
        "monthly_cost": 0,
        "is_one_time": True,
        "platforms": ["Web"],
        "features": [
            "Up to 10 pages",
            "Lead capture funnels",
            "Advanced SEO",
            "Analytics integration"
        ],
        "active": True
    },
    {
        "id": "website_premium",
        "name": "Website - Premium",
        "description": "15+ pages, custom brand UI/UX",
        "category": "development",
        "service_tag": "website_build",
        "service_type": "strategic",
        "requires_strategy_call": True,
        "setup_cost": 3000,
        "monthly_cost": 0,
        "is_one_time": True,
        "platforms": ["Web"],
        "features": [
            "15+ pages",
            "Custom UI/UX",
            "CRM integration",
            "Full analytics"
        ],
        "active": True
    },
    {
        "id": "app_lite",
        "name": "Mobile App - Lite",
        "description": "Booking + push notifications",
        "category": "development",
        "service_tag": "app_development",
        "service_type": "project",
        "requires_strategy_call": True,
        "setup_cost": 500,
        "monthly_cost": 200,
        "is_one_time": False,
        "platforms": ["iOS", "Android"],
        "features": [
            "Online booking",
            "Push notifications",
            "Basic branding"
        ],
        "active": True
    },
    {
        "id": "app_growth",
        "name": "Mobile App - Growth",
        "description": "Full-featured with loyalty program",
        "category": "development",
        "service_tag": "app_development",
        "service_type": "strategic",
        "requires_strategy_call": True,
        "setup_cost": 1000,
        "monthly_cost": 350,
        "is_one_time": False,
        "platforms": ["iOS", "Android"],
        "features": [
            "Booking + loyalty",
            "In-app payments",
            "Push notifications",
            "Analytics"
        ],
        "active": True
    },
    {
        "id": "paid_ads_setup",
        "name": "Paid Advertising - Setup",
        "description": "Campaign strategy & creative",
        "category": "advertising",
        "service_tag": "paid_advertising",
        "service_type": "strategic",
        "requires_strategy_call": True,
        "setup_cost": 150,
        "monthly_cost": 0,
        "is_one_time": True,
        "platforms": ["Facebook", "Instagram", "Google"],
        "features": [
            "Campaign strategy",
            "Audience targeting",
            "Ad creative design"
        ],
        "active": True
    },
    {
        "id": "paid_ads_management",
        "name": "Paid Advertising - Management",
        "description": "Ongoing optimization & reporting",
        "category": "advertising",
        "service_tag": "paid_advertising",
        "service_type": "strategic",
        "requires_strategy_call": True,
        "setup_cost": 0,
        "monthly_cost": 100,
        "is_one_time": False,
        "platforms": ["Facebook", "Instagram", "Google"],
        "features": [
            "A/B testing",
            "Budget optimization",
            "Monthly reports"
        ],
        "active": True
    },
    {
        "id": "brand_logo",
        "name": "Logo Design",
        "description": "Logo + variations",
        "category": "branding",
        "service_tag": "brand_strategy",
        "service_type": "quick_win",
        "requires_strategy_call": False,
        "setup_cost": 150,
        "monthly_cost": 0,
        "is_one_time": True,
        "platforms": ["Print", "Digital"],
        "features": [
            "Logo design",
            "Multiple variations",
            "Source files"
        ],
        "active": True
    },
    {
        "id": "brand_full",
        "name": "Brand Identity Package",
        "description": "Complete brand kit",
        "category": "branding",
        "service_tag": "brand_strategy",
        "service_type": "strategic",
        "requires_strategy_call": True,
        "setup_cost": 500,
        "monthly_cost": 0,
        "is_one_time": True,
        "platforms": ["Print", "Digital", "Social"],
        "features": [
            "Logo + variations",
            "Color palette",
            "Typography",
            "Brand guidelines",
            "Social templates"
        ],
        "active": True
    },
    {
        "id": "video_reels",
        "name": "Video Reels Package",
        "description": "4 videos/month",
        "category": "content",
        "service_tag": "content_creation",
        "service_type": "project",
        "requires_strategy_call": False,
        "setup_cost": 0,
        "monthly_cost": 100,
        "is_one_time": False,
        "platforms": ["Instagram", "TikTok", "Facebook"],
        "features": [
            "4 videos/month",
            "Editing & optimization",
            "Trending audio"
        ],
        "active": True
    },
    {
        "id": "analytics_advanced",
        "name": "Advanced Analytics",
        "description": "Deep dive reports + competitor tracking",
        "category": "analytics",
        "service_tag": "conversion_optimization",
        "service_type": "strategic",
        "requires_strategy_call": True,
        "setup_cost": 0,
        "monthly_cost": 75,
        "is_one_time": False,
        "platforms": ["All platforms"],
        "features": [
            "Competitor benchmarking",
            "ROI analysis",
            "Custom reports"
        ],
        "active": True
    },
    {
        "id": "strategy_session",
        "name": "Strategy Session",
        "description": "1-hour consultation",
        "category": "consulting",
        "service_tag": "strategy_session",
        "service_type": "strategic",
        "requires_strategy_call": True,
        "setup_cost": 75,
        "monthly_cost": 0,
        "is_one_time": True,
        "platforms": [],
        "features": [
            "1-hour call",
            "Action plan",
            "Recommendations"
        ],
        "active": True
    }
]

DEFAULT_TIERS = {
    "starter": {
        "name": "Starter",
        "description": "Best for new & small businesses",
        "setup_cost_min": 200,
        "setup_cost_max": 400,
        "monthly_cost": 150,
        "onboarding_min": 200,
        "onboarding_max": 400,
        "currency": "XCD",
        "included_services": ["social_management"],
        "features": [
            "8-12 posts/month",
            "2 platforms",
            "Basic analytics",
            "48h approval window",
            "Standard support"
        ],
        "limits": {
            "posts_per_month": 12,
            "platforms": 2,
            "reels_enabled": False,
            "carousels_enabled": False,
            "analytics_depth": "basic"
        },
        "active": True
    },
    "growth": {
        "name": "Growth",
        "description": "Most Popular - For businesses ready to grow",
        "setup_cost_min": 300,
        "setup_cost_max": 500,
        "monthly_cost": 250,
        "onboarding_min": 300,
        "onboarding_max": 500,
        "currency": "XCD",
        "included_services": ["social_management", "content_creation"],
        "features": [
            "15-30 posts/month",
            "3 platforms",
            "Reels & carousels",
            "Advanced analytics",
            "24h approval window",
            "Priority support"
        ],
        "limits": {
            "posts_per_month": 30,
            "platforms": 3,
            "reels_enabled": True,
            "carousels_enabled": True,
            "analytics_depth": "advanced"
        },
        "active": True
    },
    "scale": {
        "name": "Scale",
        "description": "For serious operators ready to scale",
        "setup_cost_min": 400,
        "setup_cost_max": 600,
        "monthly_cost": 400,
        "onboarding_min": 400,
        "onboarding_max": 600,
        "currency": "XCD",
        "included_services": ["social_management", "content_creation", "video_reels", "analytics_advanced"],
        "features": [
            "Unlimited posts",
            "All platforms",
            "Full video production",
            "Full analytics suite",
            "VIP support",
            "Automations enabled"
        ],
        "limits": {
            "posts_per_month": -1,
            "platforms": -1,
            "reels_enabled": True,
            "carousels_enabled": True,
            "analytics_depth": "full"
        },
        "active": True
    }
}

DEFAULT_UPGRADE_PRICING = {
    "starter_to_growth": {
        "from_tier": "starter",
        "to_tier": "growth",
        "monthly_difference": 100,
        "setup_fee": 0
    },
    "growth_to_scale": {
        "from_tier": "growth",
        "to_tier": "scale",
        "monthly_difference": 150,
        "setup_fee": 0
    },
    "starter_to_scale": {
        "from_tier": "starter",
        "to_tier": "scale",
        "monthly_difference": 250,
        "setup_fee": 0
    }
}

SERVICE_METADATA_DEFAULTS = {
    "social_starter": {"service_tag": "social_management", "service_type": "strategic", "requires_strategy_call": True},
    "social_growth": {"service_tag": "social_management", "service_type": "strategic", "requires_strategy_call": True},
    "social_premium": {"service_tag": "social_management", "service_type": "strategic", "requires_strategy_call": True},
    "social_management": {"service_tag": "social_management", "service_type": "strategic", "requires_strategy_call": True},
    "content_creation": {"service_tag": "content_creation", "service_type": "project", "requires_strategy_call": False},
    "video_reels": {"service_tag": "content_creation", "service_type": "project", "requires_strategy_call": False},
    "website_rapid": {"service_tag": "website_build", "service_type": "project", "requires_strategy_call": True},
    "website_growth": {"service_tag": "website_build", "service_type": "strategic", "requires_strategy_call": True},
    "website_premium": {"service_tag": "website_build", "service_type": "strategic", "requires_strategy_call": True},
    "landing_page": {"service_tag": "conversion_optimization", "service_type": "project", "requires_strategy_call": True},
    "app_lite": {"service_tag": "app_development", "service_type": "project", "requires_strategy_call": True},
    "app_growth": {"service_tag": "app_development", "service_type": "strategic", "requires_strategy_call": True},
    "paid_ads_setup": {"service_tag": "paid_advertising", "service_type": "strategic", "requires_strategy_call": True},
    "paid_ads_management": {"service_tag": "paid_advertising", "service_type": "strategic", "requires_strategy_call": True},
    "brand_logo": {"service_tag": "brand_strategy", "service_type": "quick_win", "requires_strategy_call": False},
    "brand_full": {"service_tag": "brand_strategy", "service_type": "strategic", "requires_strategy_call": True},
    "ops_automation": {"service_tag": "automation_setup", "service_type": "strategic", "requires_strategy_call": True},
    "ops_admin_support": {"service_tag": "automation_setup", "service_type": "project", "requires_strategy_call": True},
    "ops_process_cleanup": {"service_tag": "automation_setup", "service_type": "project", "requires_strategy_call": True},
    "analytics_advanced": {"service_tag": "conversion_optimization", "service_type": "strategic", "requires_strategy_call": True},
    "strategy_session": {"service_tag": "strategy_session", "service_type": "strategic", "requires_strategy_call": True},
}


def normalize_service_metadata(service: Dict[str, Any]) -> Dict[str, Any]:
    defaults = SERVICE_METADATA_DEFAULTS.get(service.get("id"), {})
    normalized = {**service}
    normalized["service_tag"] = normalized.get("service_tag") or defaults.get("service_tag") or normalized.get("category") or normalized.get("id")
    normalized["service_type"] = normalized.get("service_type") or defaults.get("service_type") or ("project" if normalized.get("is_one_time") else "strategic")
    normalized["requires_strategy_call"] = normalized.get("requires_strategy_call") if normalized.get("requires_strategy_call") is not None else defaults.get("requires_strategy_call", True)
    return normalized


def normalize_rate_card_document(rate_card: Dict[str, Any]) -> Dict[str, Any]:
    if not rate_card:
        rate_card = {
            "services": DEFAULT_SERVICES,
            "tiers": DEFAULT_TIERS,
            "upgrade_pricing": DEFAULT_UPGRADE_PRICING,
            "currency": "XCD",
        }
    services = [normalize_service_metadata(service) for service in rate_card.get("services", DEFAULT_SERVICES)]
    return {
        **rate_card,
        "services": services,
        "tiers": rate_card.get("tiers", DEFAULT_TIERS),
        "upgrade_pricing": rate_card.get("upgrade_pricing", DEFAULT_UPGRADE_PRICING),
        "currency": rate_card.get("currency", "XCD"),
    }


async def get_normalized_rate_card() -> Dict[str, Any]:
    await ensure_rate_card_exists()
    rate_card = await db.rate_card.find_one({"type": "master"}, {"_id": 0})
    return normalize_rate_card_document(rate_card)


# ============== INITIALIZATION ==============

async def ensure_rate_card_exists():
    """Ensure rate card document exists in database"""
    existing = await db.rate_card.find_one({"type": "master"})
    if not existing:
        # Create default rate card
        now = datetime.now(timezone.utc).isoformat()
        rate_card = {
            "type": "master",
            "services": DEFAULT_SERVICES,
            "tiers": DEFAULT_TIERS,
            "upgrade_pricing": DEFAULT_UPGRADE_PRICING,
            "currency": "XCD",
            "created_at": now,
            "updated_at": now
        }
        await db.rate_card.insert_one(rate_card)
        logger.info("Rate card initialized with default values")
    return True


# ============== ENDPOINTS ==============

@router.get("/")
async def get_rate_card():
    """Get the current rate card configuration - PUBLIC endpoint for pricing pages"""
    return await get_normalized_rate_card()


@router.get("/services")
async def get_services():
    """Get all active services"""
    rate_card = await get_normalized_rate_card()
    services = rate_card.get("services", DEFAULT_SERVICES)
    # Filter active only
    active_services = [s for s in services if s.get("active", True)]
    return {"services": active_services}


@router.get("/services/{service_id}")
async def get_service(service_id: str):
    """Get a specific service"""
    rate_card = await get_normalized_rate_card()
    services = rate_card.get("services", DEFAULT_SERVICES)
    
    service = next((s for s in services if s["id"] == service_id), None)
    if not service:
        raise HTTPException(status_code=404, detail="Service not found")
    
    return service


@router.get("/tiers")
async def get_tiers():
    """Get all tier bundles"""
    rate_card = await get_normalized_rate_card()
    return {"tiers": rate_card.get("tiers", DEFAULT_TIERS)}


@router.get("/tiers/{tier_id}")
async def get_tier(tier_id: str):
    """Get a specific tier"""
    rate_card = await get_normalized_rate_card()
    tiers = rate_card.get("tiers", DEFAULT_TIERS)
    
    tier = tiers.get(tier_id)
    if not tier:
        raise HTTPException(status_code=404, detail="Tier not found")
    
    return {"id": tier_id, **tier}


@router.put("/", dependencies=[])
async def update_rate_card(update: RateCardUpdate, current_user: dict = Depends(require_admin)):
    """Update rate card configuration - ADMIN ONLY"""
    from routes.auth import get_current_user
    
    await ensure_rate_card_exists()
    
    now = datetime.now(timezone.utc).isoformat()
    update_data = {"updated_at": now}
    
    if update.services is not None:
        update_data["services"] = update.services
    if update.tiers is not None:
        update_data["tiers"] = update.tiers
    if update.one_time_services is not None:
        update_data["one_time_services"] = update.one_time_services
    if update.upgrade_pricing is not None:
        update_data["upgrade_pricing"] = update.upgrade_pricing
    if update.currency is not None:
        update_data["currency"] = update.currency
    
    await db.rate_card.update_one(
        {"type": "master"},
        {"$set": update_data}
    )
    
    logger.info(f"Rate card updated by {current_user.get('email')}")
    
    return {"status": "updated", "updated_at": now}


@router.put("/services/{service_id}")
async def update_service(service_id: str, service: Dict[str, Any], current_user: dict = Depends(require_admin)):
    """Update a specific service"""
    from routes.auth import get_current_user
    
    await ensure_rate_card_exists()
    
    rate_card = await db.rate_card.find_one({"type": "master"}, {"_id": 0})
    services = rate_card.get("services", DEFAULT_SERVICES)
    
    # Find and update the service
    updated = False
    for i, s in enumerate(services):
        if s["id"] == service_id:
            services[i] = {**s, **service, "id": service_id}
            updated = True
            break
    
    if not updated:
        raise HTTPException(status_code=404, detail="Service not found")
    
    now = datetime.now(timezone.utc).isoformat()
    await db.rate_card.update_one(
        {"type": "master"},
        {"$set": {"services": services, "updated_at": now}}
    )
    
    return {"status": "updated", "service_id": service_id}


@router.post("/services")
async def add_service(service: Dict[str, Any], current_user: dict = Depends(require_admin)):
    """Add a new service"""
    from routes.auth import get_current_user
    
    await ensure_rate_card_exists()
    
    rate_card = await db.rate_card.find_one({"type": "master"}, {"_id": 0})
    services = rate_card.get("services", DEFAULT_SERVICES).copy()
    
    # Generate ID if not provided
    if "id" not in service:
        service["id"] = str(uuid.uuid4())[:8]
    
    # Check for duplicates
    if any(s["id"] == service["id"] for s in services):
        raise HTTPException(status_code=400, detail="Service ID already exists")
    
    services.append(service)
    
    now = datetime.now(timezone.utc).isoformat()
    await db.rate_card.update_one(
        {"type": "master"},
        {"$set": {"services": services, "updated_at": now}}
    )
    
    return {"status": "created", "service_id": service["id"]}


@router.delete("/services/{service_id}")
async def delete_service(service_id: str, current_user: dict = Depends(require_admin)):
    """Delete (deactivate) a service"""
    from routes.auth import get_current_user
    
    await ensure_rate_card_exists()
    
    rate_card = await db.rate_card.find_one({"type": "master"}, {"_id": 0})
    services = rate_card.get("services", DEFAULT_SERVICES)
    
    # Soft delete - set active to False
    updated = False
    for i, s in enumerate(services):
        if s["id"] == service_id:
            services[i]["active"] = False
            updated = True
            break
    
    if not updated:
        raise HTTPException(status_code=404, detail="Service not found")
    
    now = datetime.now(timezone.utc).isoformat()
    await db.rate_card.update_one(
        {"type": "master"},
        {"$set": {"services": services, "updated_at": now}}
    )
    
    return {"status": "deleted", "service_id": service_id}


@router.put("/tiers/{tier_id}")
async def update_tier(tier_id: str, tier: Dict[str, Any], current_user: dict = Depends(require_admin)):
    """Update a specific tier"""
    from routes.auth import get_current_user
    
    await ensure_rate_card_exists()
    
    rate_card = await db.rate_card.find_one({"type": "master"}, {"_id": 0})
    tiers = rate_card.get("tiers", DEFAULT_TIERS)
    
    if tier_id not in tiers:
        raise HTTPException(status_code=404, detail="Tier not found")
    
    tiers[tier_id] = {**tiers[tier_id], **tier}
    
    now = datetime.now(timezone.utc).isoformat()
    await db.rate_card.update_one(
        {"type": "master"},
        {"$set": {"tiers": tiers, "updated_at": now}}
    )
    
    return {"status": "updated", "tier_id": tier_id}


# ============== HELPER FUNCTIONS FOR OTHER MODULES ==============

async def get_pricing_for_tier(tier_id: str) -> dict:
    """Get pricing for a specific tier - called by other modules"""
    rate_card = await get_normalized_rate_card()
    tiers = rate_card.get("tiers", DEFAULT_TIERS)
    
    tier = tiers.get(tier_id)
    if not tier:
        # Fallback to default
        tier = DEFAULT_TIERS.get(tier_id, DEFAULT_TIERS.get("starter"))
    
    return tier


async def get_service_pricing(service_id: str) -> dict:
    """Get pricing for a specific service - called by other modules"""
    rate_card = await get_normalized_rate_card()
    services = rate_card.get("services", DEFAULT_SERVICES)
    
    service = next((s for s in services if s["id"] == service_id), None)
    if not service:
        return {"setup_cost": 0, "monthly_cost": 0}
    
    return service


async def calculate_total_for_services(service_ids: List[str]) -> dict:
    """Calculate total setup and monthly cost for a list of services"""
    rate_card = await get_normalized_rate_card()
    services = rate_card.get("services", DEFAULT_SERVICES)
    
    total_setup = 0
    total_monthly = 0
    
    for service_id in service_ids:
        service = next((s for s in services if s["id"] == service_id), None)
        if service:
            total_setup += service.get("setup_cost", 0)
            total_monthly += service.get("monthly_cost", 0)
    
    currency = rate_card.get("currency", "XCD")
    
    return {
        "total_setup": total_setup,
        "total_monthly": total_monthly,
        "currency": currency
    }
