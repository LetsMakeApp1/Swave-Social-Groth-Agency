# Rate Card Routes - System Authority for Pricing
# All pricing throughout the application reads from this configuration

from fastapi import APIRouter, HTTPException, Depends, UploadFile, File
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
from datetime import datetime, timezone
import uuid
import os
import io
import csv
import logging

from shared.database import db, PRICING_TIERS
from routes.auth import get_current_user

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


class PriceRange(BaseModel):
    min: float = 0
    max: float = 0


class RateCardServicePayload(BaseModel):
    id: str
    service_category: Optional[str] = ""
    service_name: Optional[str] = ""
    package_tier: Optional[str] = ""
    service_type: Optional[str] = "strategic"
    price_range_ec: PriceRange = Field(default_factory=PriceRange)
    setup_fee: float = 0
    commitment_period: Optional[str] = ""
    whats_included: List[str] = Field(default_factory=list)
    deliverables_output: List[str] = Field(default_factory=list)
    content_type: Optional[str] = ""
    platforms_covered: List[str] = Field(default_factory=list)
    not_included: List[str] = Field(default_factory=list)
    limitations: List[str] = Field(default_factory=list)
    add_ons_available: List[str] = Field(default_factory=list)
    purpose_goal: Optional[str] = ""
    best_for: Optional[str] = ""
    expected_outcome: Optional[str] = ""
    client_responsibilities: List[str] = Field(default_factory=list)
    delivery_timeline: Optional[str] = ""
    workflow_stage: Optional[str] = ""
    assigned_team_member: Optional[str] = ""
    payment_structure: Optional[str] = ""
    billing_cycle: Optional[str] = ""
    contract_length: Optional[str] = ""
    renewal_review_point: Optional[str] = ""
    service_tagging: List[str] = Field(default_factory=list)
    description: Optional[str] = ""
    active: bool = True
    requires_strategy_call: Optional[bool] = True
    name: Optional[str] = None
    category: Optional[str] = None
    setup_cost: Optional[float] = None
    monthly_cost: Optional[float] = None
    is_one_time: Optional[bool] = None
    platforms: Optional[List[str]] = None
    features: Optional[List[str]] = None
    service_tag: Optional[str] = None

    model_config = {"extra": "allow"}


# ============== AUTH HELPERS ==============

async def require_admin(current_user: dict = Depends(get_current_user)):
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

RATE_CARD_SERVICE_DEFAULTS = {
    "service_category": "",
    "service_name": "",
    "package_tier": "",
    "service_type": "strategic",
    "price_range_ec": {"min": 0, "max": 0},
    "setup_fee": 0,
    "commitment_period": "",
    "whats_included": [],
    "deliverables_output": [],
    "content_type": "",
    "platforms_covered": [],
    "not_included": [],
    "limitations": [],
    "add_ons_available": [],
    "purpose_goal": "",
    "best_for": "",
    "expected_outcome": "",
    "client_responsibilities": [],
    "delivery_timeline": "",
    "workflow_stage": "",
    "assigned_team_member": "",
    "payment_structure": "",
    "billing_cycle": "",
    "contract_length": "",
    "renewal_review_point": "",
    "service_tagging": [],
    "description": "",
    "active": True,
}


def ensure_list(value: Any) -> List[str]:
    if value is None:
        return []
    if isinstance(value, list):
        return [str(item).strip() for item in value if str(item).strip()]
    if isinstance(value, str):
        cleaned = value.replace("\r", "\n")
        return [item.strip() for item in cleaned.replace(",", "\n").split("\n") if item.strip()]
    return [str(value).strip()] if str(value).strip() else []


def ensure_price_range(value: Any, *, fallback_amount: float = 0) -> Dict[str, float]:
    if isinstance(value, dict):
        minimum = float(value.get("min") or 0)
        maximum = float(value.get("max") or minimum or 0)
        return {"min": minimum, "max": maximum}
    amount = float(value or fallback_amount or 0)
    return {"min": amount, "max": amount}


def derive_package_tier(name: str) -> str:
    if not name:
        return ""
    if " - " in name:
        return name.split(" - ", 1)[1].strip()
    return ""


def calculate_upgrade_pricing(tiers: Dict[str, Dict[str, Any]]) -> Dict[str, Dict[str, Any]]:
    def monthly_cost(tier_id: str) -> float:
        tier = tiers.get(tier_id, {})
        return float(tier.get("monthly_cost") or 0)

    return {
        "starter_to_growth": {
            "from_tier": "starter",
            "to_tier": "growth",
            "monthly_difference": max(0, monthly_cost("growth") - monthly_cost("starter")),
            "setup_fee": 0,
        },
        "growth_to_scale": {
            "from_tier": "growth",
            "to_tier": "scale",
            "monthly_difference": max(0, monthly_cost("scale") - monthly_cost("growth")),
            "setup_fee": 0,
        },
        "starter_to_scale": {
            "from_tier": "starter",
            "to_tier": "scale",
            "monthly_difference": max(0, monthly_cost("scale") - monthly_cost("starter")),
            "setup_fee": 0,
        },
    }


def service_to_rate_card_payload(service: Dict[str, Any]) -> Dict[str, Any]:
    validated = RateCardServicePayload(**service).model_dump()
    defaults = SERVICE_METADATA_DEFAULTS.get(validated.get("id"), {})
    normalized = {**RATE_CARD_SERVICE_DEFAULTS, **validated}

    service_name = normalized.get("service_name") or normalized.get("name") or ""
    service_category = normalized.get("service_category") or normalized.get("category") or ""
    is_one_time = normalized.get("is_one_time")
    monthly_cost = float(normalized.get("monthly_cost") or 0)
    setup_cost = float(normalized.get("setup_cost") or 0)

    if is_one_time is None:
        payment_structure = (normalized.get("payment_structure") or "").lower()
        billing_cycle = (normalized.get("billing_cycle") or "").lower()
        is_one_time = payment_structure in {"one_time", "project"} or billing_cycle in {"one_time", "project", "once"} or monthly_cost == 0

    fallback_price = monthly_cost if (not is_one_time and monthly_cost > 0) else setup_cost
    normalized["price_range_ec"] = ensure_price_range(normalized.get("price_range_ec"), fallback_amount=fallback_price)
    normalized["service_name"] = service_name
    normalized["service_category"] = service_category
    normalized["package_tier"] = normalized.get("package_tier") or derive_package_tier(service_name)
    normalized["setup_fee"] = float(normalized.get("setup_fee") if normalized.get("setup_fee") is not None else (0 if is_one_time else setup_cost))
    normalized["commitment_period"] = normalized.get("commitment_period") or normalized.get("contract_length") or ""
    normalized["contract_length"] = normalized.get("contract_length") or normalized.get("commitment_period") or ""
    normalized["description"] = normalized.get("description") or normalized.get("purpose_goal") or validated.get("description") or ""
    normalized["whats_included"] = ensure_list(normalized.get("whats_included") or normalized.get("features"))
    normalized["deliverables_output"] = ensure_list(normalized.get("deliverables_output") or normalized.get("features"))
    normalized["platforms_covered"] = ensure_list(normalized.get("platforms_covered") or normalized.get("platforms"))
    normalized["not_included"] = ensure_list(normalized.get("not_included"))
    normalized["limitations"] = ensure_list(normalized.get("limitations"))
    normalized["add_ons_available"] = ensure_list(normalized.get("add_ons_available"))
    normalized["client_responsibilities"] = ensure_list(normalized.get("client_responsibilities"))
    normalized["service_tagging"] = ensure_list(normalized.get("service_tagging") or normalized.get("service_tag") or defaults.get("service_tag") or service_category)
    normalized["content_type"] = normalized.get("content_type") or service_category
    normalized["purpose_goal"] = normalized.get("purpose_goal") or normalized.get("description") or ""
    normalized["best_for"] = normalized.get("best_for") or normalized.get("description") or ""
    normalized["expected_outcome"] = normalized.get("expected_outcome") or normalized.get("description") or ""
    normalized["payment_structure"] = normalized.get("payment_structure") or ("one_time" if is_one_time else "retainer")
    normalized["billing_cycle"] = normalized.get("billing_cycle") or ("one_time" if is_one_time else "monthly")

    normalized["name"] = service_name
    normalized["category"] = service_category
    normalized["features"] = normalized["whats_included"]
    normalized["platforms"] = normalized["platforms_covered"]
    normalized["service_tag"] = normalized.get("service_tag") or (normalized["service_tagging"][0] if normalized["service_tagging"] else defaults.get("service_tag") or service_category or normalized.get("id"))
    normalized["service_type"] = normalized.get("service_type") or defaults.get("service_type") or ("project" if is_one_time else "strategic")
    normalized["requires_strategy_call"] = normalized.get("requires_strategy_call") if normalized.get("requires_strategy_call") is not None else defaults.get("requires_strategy_call", True)
    normalized["active"] = normalized.get("active", True)
    normalized["is_one_time"] = bool(is_one_time)

    if normalized["is_one_time"]:
        normalized["setup_cost"] = float(setup_cost or normalized["price_range_ec"].get("max") or normalized["setup_fee"] or 0)
        normalized["monthly_cost"] = 0
    else:
        normalized["setup_cost"] = float(normalized["setup_fee"] or setup_cost or 0)
        normalized["monthly_cost"] = float(monthly_cost or normalized["price_range_ec"].get("max") or 0)

    return normalized


def normalize_service_metadata(service: Dict[str, Any]) -> Dict[str, Any]:
    return service_to_rate_card_payload(service)


def build_service_package(service: Optional[Dict[str, Any]], default_name: str, default_description: str = "") -> Dict[str, Any]:
    normalized = normalize_service_metadata(service or {"id": default_name.lower().replace(" ", "_"), "service_name": default_name, "description": default_description})
    price_range = normalized.get("price_range_ec", {"min": 0, "max": 0})
    return {
        "name": normalized.get("service_name") or default_name,
        "description": normalized.get("description") or default_description,
        "setup_min": float(price_range.get("min") or normalized.get("setup_cost") or 0),
        "setup_max": float(price_range.get("max") or normalized.get("setup_cost") or 0),
        "monthly": float(normalized.get("monthly_cost") or 0),
        "features": normalized.get("whats_included") or normalized.get("features") or [],
    }


def build_rate_card_pricing_config(rate_card: Optional[Dict[str, Any]]) -> Dict[str, Any]:
    normalized = normalize_rate_card_document(rate_card or {})
    services = normalized.get("services", [])
    service_map = {service.get("id"): service for service in services}
    tiers = normalized.get("tiers", DEFAULT_TIERS)

    exported_tiers = {}
    for tier_id in ["starter", "growth", "scale"]:
        tier = tiers.get(tier_id, DEFAULT_TIERS.get(tier_id, {}))
        exported_tiers[tier_id] = {
            "name": tier.get("name", tier_id.title()),
            "description": tier.get("description", ""),
            "monthly_cost": float(tier.get("monthly_cost") or 0),
            "setup_min": float(tier.get("setup_cost_min") or tier.get("setup_min") or 0),
            "setup_max": float(tier.get("setup_cost_max") or tier.get("setup_max") or 0),
            "features": tier.get("features", []),
            "limits": tier.get("limits", {}),
        }

    return {
        "tiers": exported_tiers,
        "website_packages": {
            "rapid_launch": build_service_package(service_map.get("website_rapid"), "Rapid Launch Website"),
            "growth_site": build_service_package(service_map.get("website_growth"), "Growth Website"),
            "premium_platform": build_service_package(service_map.get("website_premium"), "Premium Website"),
        },
        "app_packages": {
            "app_lite": build_service_package(service_map.get("app_lite"), "App Lite"),
            "app_growth": build_service_package(service_map.get("app_growth"), "App Growth"),
            "app_premium": build_service_package(service_map.get("app_premium"), "App Premium"),
        },
        "currency": normalized.get("currency", "XCD"),
    }


async def get_rate_card_pricing_config() -> Dict[str, Any]:
    rate_card = await get_normalized_rate_card()
    return build_rate_card_pricing_config(rate_card)


def normalize_rate_card_document(rate_card: Dict[str, Any]) -> Dict[str, Any]:
    if not rate_card:
        rate_card = {
            "services": DEFAULT_SERVICES,
            "tiers": DEFAULT_TIERS,
            "currency": "XCD",
        }
    tiers = rate_card.get("tiers", DEFAULT_TIERS)
    services = [normalize_service_metadata(service) for service in rate_card.get("services", DEFAULT_SERVICES)]
    return {
        **rate_card,
        "services": services,
        "tiers": tiers,
        "upgrade_pricing": calculate_upgrade_pricing(tiers),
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
            "upgrade_pricing": calculate_upgrade_pricing(DEFAULT_TIERS),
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
    await ensure_rate_card_exists()
    existing_rate_card = await get_normalized_rate_card()
    now = datetime.now(timezone.utc).isoformat()
    update_data = {"updated_at": now}
    
    if update.services is not None:
        update_data["services"] = [normalize_service_metadata(service) for service in update.services]
    if update.tiers is not None:
        update_data["tiers"] = update.tiers
    if update.one_time_services is not None:
        update_data["one_time_services"] = update.one_time_services
    if update.upgrade_pricing is not None:
        update_data["upgrade_pricing"] = update.upgrade_pricing
    if update.currency is not None:
        update_data["currency"] = update.currency

    merged_rate_card = normalize_rate_card_document({**existing_rate_card, **update_data})
    update_data["upgrade_pricing"] = calculate_upgrade_pricing(merged_rate_card.get("tiers", DEFAULT_TIERS))
    
    await db.rate_card.update_one(
        {"type": "master"},
        {"$set": update_data}
    )
    
    logger.info(f"Rate card updated by {current_user.get('email')}")
    
    return {"status": "updated", "updated_at": now, "rate_card": await get_normalized_rate_card()}


@router.put("/services/{service_id}")
async def update_service(service_id: str, service: RateCardServicePayload, current_user: dict = Depends(require_admin)):
    """Update a specific service"""
    await ensure_rate_card_exists()
    
    rate_card = await db.rate_card.find_one({"type": "master"}, {"_id": 0})
    services = rate_card.get("services", DEFAULT_SERVICES)
    normalized_service = normalize_service_metadata({**service.model_dump(), "id": service_id})
    
    # Find and update the service
    updated = False
    for i, s in enumerate(services):
        if s["id"] == service_id:
            services[i] = normalize_service_metadata({**s, **normalized_service, "id": service_id})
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
async def add_service(service: RateCardServicePayload, current_user: dict = Depends(require_admin)):
    """Add a new service"""
    await ensure_rate_card_exists()
    
    rate_card = await db.rate_card.find_one({"type": "master"}, {"_id": 0})
    services = rate_card.get("services", DEFAULT_SERVICES).copy()
    service_data = normalize_service_metadata(service.model_dump())
    
    # Generate ID if not provided
    if "id" not in service_data:
        service_data["id"] = str(uuid.uuid4())[:8]
    
    # Check for duplicates
    if any(s["id"] == service_data["id"] for s in services):
        raise HTTPException(status_code=400, detail="Service ID already exists")
    
    services.append(service_data)
    
    now = datetime.now(timezone.utc).isoformat()
    await db.rate_card.update_one(
        {"type": "master"},
        {"$set": {"services": services, "updated_at": now}}
    )
    
    return {"status": "created", "service_id": service_data["id"]}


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
    await ensure_rate_card_exists()
    
    rate_card = await db.rate_card.find_one({"type": "master"}, {"_id": 0})
    tiers = rate_card.get("tiers", DEFAULT_TIERS)
    
    if tier_id not in tiers:
        raise HTTPException(status_code=404, detail="Tier not found")
    
    tiers[tier_id] = {**tiers[tier_id], **tier}
    
    now = datetime.now(timezone.utc).isoformat()
    await db.rate_card.update_one(
        {"type": "master"},
        {"$set": {"tiers": tiers, "upgrade_pricing": calculate_upgrade_pricing(tiers), "updated_at": now}}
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



# ============== CSV EXPORT / IMPORT ==============

TIER_CSV_COLUMNS = [
    "tier_id", "name", "description", "monthly_cost", "setup_cost_min", "setup_cost_max",
    "onboarding_min", "onboarding_max", "posts_per_month", "platforms",
    "included_services", "features", "active"
]

SERVICE_CSV_COLUMNS = [
    "id", "service_name", "service_category", "service_type", "package_tier",
    "price_range_min", "price_range_max", "setup_fee", "monthly_cost",
    "commitment_period", "whats_included", "deliverables_output", "content_type",
    "platforms_covered", "not_included", "limitations", "add_ons_available",
    "purpose_goal", "best_for", "expected_outcome", "client_responsibilities",
    "delivery_timeline", "workflow_stage", "assigned_team_member",
    "payment_structure", "billing_cycle", "contract_length",
    "renewal_review_point", "service_tagging", "description", "active",
    "requires_strategy_call", "is_one_time"
]


def _list_to_csv_cell(items):
    if not items or not isinstance(items, list):
        return ""
    return " | ".join(str(i) for i in items)


def _csv_cell_to_list(cell):
    if not cell or not cell.strip():
        return []
    return [item.strip() for item in cell.split("|") if item.strip()]


def _safe_float(val, default=0.0):
    try:
        return float(val) if val not in (None, "", "None") else default
    except (ValueError, TypeError):
        return default


def _safe_int(val, default=0):
    try:
        return int(float(val)) if val not in (None, "", "None") else default
    except (ValueError, TypeError):
        return default


def _safe_bool(val, default=True):
    if isinstance(val, bool):
        return val
    if isinstance(val, str):
        return val.strip().lower() in ("true", "yes", "1", "y")
    return default


@router.get("/export-csv")
async def export_rate_card_csv(admin: dict = Depends(require_admin)):
    """Export the entire rate card as a single CSV file"""
    rate_card = await get_normalized_rate_card()
    tiers = rate_card.get("tiers", {})
    services = rate_card.get("services", [])
    currency = rate_card.get("currency", "XCD")

    output = io.StringIO()
    writer = csv.writer(output)

    # Header metadata
    writer.writerow(["# SWAVE Rate Card Export"])
    writer.writerow(["# Currency", currency])
    writer.writerow(["# Exported", datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC")])
    writer.writerow([])

    # --- TIERS SECTION ---
    writer.writerow(["[TIERS]"])
    writer.writerow(TIER_CSV_COLUMNS)
    for tier_id, tier in tiers.items():
        limits = tier.get("limits", {})
        writer.writerow([
            tier_id,
            tier.get("name", ""),
            tier.get("description", ""),
            tier.get("monthly_cost", 0),
            tier.get("setup_cost_min", 0),
            tier.get("setup_cost_max", 0),
            tier.get("onboarding_min", 0),
            tier.get("onboarding_max", 0),
            limits.get("posts_per_month", 0),
            limits.get("platforms", 0),
            _list_to_csv_cell(tier.get("included_services", [])),
            _list_to_csv_cell(tier.get("features", [])),
            tier.get("active", True),
        ])

    writer.writerow([])

    # --- SERVICES SECTION ---
    writer.writerow(["[SERVICES]"])
    writer.writerow(SERVICE_CSV_COLUMNS)
    for svc in services:
        price_range = svc.get("price_range_ec", {})
        writer.writerow([
            svc.get("id", ""),
            svc.get("service_name", svc.get("name", "")),
            svc.get("service_category", svc.get("category", "")),
            svc.get("service_type", ""),
            svc.get("package_tier", ""),
            price_range.get("min", 0) if isinstance(price_range, dict) else 0,
            price_range.get("max", 0) if isinstance(price_range, dict) else 0,
            svc.get("setup_fee", svc.get("setup_cost", 0)),
            svc.get("monthly_cost", 0),
            svc.get("commitment_period", ""),
            _list_to_csv_cell(svc.get("whats_included", svc.get("features", []))),
            _list_to_csv_cell(svc.get("deliverables_output", [])),
            svc.get("content_type", ""),
            _list_to_csv_cell(svc.get("platforms_covered", svc.get("platforms", []))),
            _list_to_csv_cell(svc.get("not_included", [])),
            _list_to_csv_cell(svc.get("limitations", [])),
            _list_to_csv_cell(svc.get("add_ons_available", [])),
            svc.get("purpose_goal", ""),
            svc.get("best_for", ""),
            svc.get("expected_outcome", ""),
            _list_to_csv_cell(svc.get("client_responsibilities", [])) if isinstance(svc.get("client_responsibilities"), list) else svc.get("client_responsibilities", ""),
            svc.get("delivery_timeline", ""),
            svc.get("workflow_stage", ""),
            svc.get("assigned_team_member", ""),
            svc.get("payment_structure", ""),
            svc.get("billing_cycle", ""),
            svc.get("contract_length", ""),
            svc.get("renewal_review_point", ""),
            _list_to_csv_cell(svc.get("service_tagging", svc.get("service_tag", []))) if isinstance(svc.get("service_tagging", svc.get("service_tag")), list) else svc.get("service_tagging", svc.get("service_tag", "")),
            svc.get("description", ""),
            svc.get("active", True),
            svc.get("requires_strategy_call", False),
            svc.get("is_one_time", False),
        ])

    output.seek(0)
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=swave_rate_card.csv"}
    )


@router.post("/import-csv")
async def import_rate_card_csv(file: UploadFile = File(...), admin: dict = Depends(require_admin)):
    """Import a CSV to update the full rate card (tiers + services)"""
    if not file.filename.endswith(".csv"):
        raise HTTPException(status_code=400, detail="File must be a CSV")

    content = (await file.read()).decode("utf-8-sig")
    reader = csv.reader(io.StringIO(content))
    rows = list(reader)

    parsed_tiers = {}
    parsed_services = []
    section = None
    headers = []

    for row in rows:
        if not row or all(c.strip() == "" for c in row):
            continue
        first = row[0].strip()
        if first.startswith("#"):
            continue
        if first == "[TIERS]":
            section = "tiers"
            continue
        if first == "[SERVICES]":
            section = "services"
            continue

        if section == "tiers":
            if first == "tier_id":
                headers = [c.strip() for c in row]
                continue
            data = dict(zip(headers, [c.strip() for c in row]))
            tid = data.get("tier_id", "").strip()
            if not tid:
                continue
            parsed_tiers[tid] = {
                "name": data.get("name", tid.title()),
                "description": data.get("description", ""),
                "monthly_cost": _safe_float(data.get("monthly_cost")),
                "setup_cost_min": _safe_float(data.get("setup_cost_min")),
                "setup_cost_max": _safe_float(data.get("setup_cost_max")),
                "onboarding_min": _safe_float(data.get("onboarding_min")),
                "onboarding_max": _safe_float(data.get("onboarding_max")),
                "currency": "XCD",
                "included_services": _csv_cell_to_list(data.get("included_services", "")),
                "features": _csv_cell_to_list(data.get("features", "")),
                "limits": {
                    "posts_per_month": _safe_int(data.get("posts_per_month")),
                    "platforms": _safe_int(data.get("platforms")),
                },
                "active": _safe_bool(data.get("active", "true")),
            }

        elif section == "services":
            if first == "id":
                headers = [c.strip() for c in row]
                continue
            data = dict(zip(headers, [c.strip() for c in row]))
            sid = data.get("id", "").strip() or str(uuid.uuid4())[:8]
            parsed_services.append({
                "id": sid,
                "service_name": data.get("service_name", ""),
                "name": data.get("service_name", ""),
                "service_category": data.get("service_category", ""),
                "category": data.get("service_category", ""),
                "service_type": data.get("service_type", ""),
                "package_tier": data.get("package_tier", ""),
                "price_range_ec": {
                    "min": _safe_float(data.get("price_range_min")),
                    "max": _safe_float(data.get("price_range_max")),
                },
                "setup_fee": _safe_float(data.get("setup_fee")),
                "setup_cost": _safe_float(data.get("setup_fee")),
                "monthly_cost": _safe_float(data.get("monthly_cost")),
                "commitment_period": data.get("commitment_period", ""),
                "whats_included": _csv_cell_to_list(data.get("whats_included", "")),
                "features": _csv_cell_to_list(data.get("whats_included", "")),
                "deliverables_output": _csv_cell_to_list(data.get("deliverables_output", "")),
                "content_type": data.get("content_type", ""),
                "platforms_covered": _csv_cell_to_list(data.get("platforms_covered", "")),
                "platforms": _csv_cell_to_list(data.get("platforms_covered", "")),
                "not_included": _csv_cell_to_list(data.get("not_included", "")),
                "limitations": _csv_cell_to_list(data.get("limitations", "")),
                "add_ons_available": _csv_cell_to_list(data.get("add_ons_available", "")),
                "purpose_goal": data.get("purpose_goal", ""),
                "best_for": data.get("best_for", ""),
                "expected_outcome": data.get("expected_outcome", ""),
                "client_responsibilities": _csv_cell_to_list(data.get("client_responsibilities", "")),
                "delivery_timeline": data.get("delivery_timeline", ""),
                "workflow_stage": data.get("workflow_stage", ""),
                "assigned_team_member": data.get("assigned_team_member", ""),
                "payment_structure": data.get("payment_structure", ""),
                "billing_cycle": data.get("billing_cycle", ""),
                "contract_length": data.get("contract_length", ""),
                "renewal_review_point": data.get("renewal_review_point", ""),
                "service_tagging": _csv_cell_to_list(data.get("service_tagging", "")),
                "service_tag": data.get("service_tagging", "").split("|")[0].strip() if data.get("service_tagging") else "",
                "description": data.get("description", ""),
                "active": _safe_bool(data.get("active", "true")),
                "requires_strategy_call": _safe_bool(data.get("requires_strategy_call", "false")),
                "is_one_time": _safe_bool(data.get("is_one_time", "false")),
            })

    if not parsed_tiers and not parsed_services:
        raise HTTPException(status_code=400, detail="CSV contained no valid tier or service rows. Ensure [TIERS] and [SERVICES] section headers are present.")

    now = datetime.now(timezone.utc).isoformat()
    update_fields = {"updated_at": now}
    if parsed_tiers:
        update_fields["tiers"] = parsed_tiers
        update_fields["upgrade_pricing"] = calculate_upgrade_pricing(parsed_tiers)
    if parsed_services:
        update_fields["services"] = parsed_services

    await ensure_rate_card_exists()
    await db.rate_card.update_one({"type": "master"}, {"$set": update_fields})

    return {
        "status": "imported",
        "tiers_imported": len(parsed_tiers),
        "services_imported": len(parsed_services),
    }
