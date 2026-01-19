# Shared Database Connection Module
# All route modules should import db from here to avoid duplicate connections

import os
from pathlib import Path
from dotenv import load_dotenv
from motor.motor_asyncio import AsyncIOMotorClient

# Load environment variables
ROOT_DIR = Path(__file__).parent.parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection (singleton)
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Config
JWT_SECRET = os.environ.get('JWT_SECRET', 'fallback-secret')
JWT_ALGORITHM = os.environ.get('JWT_ALGORITHM', 'HS256')
JWT_EXPIRATION = int(os.environ.get('JWT_EXPIRATION_HOURS', '24'))

# Stripe Config
STRIPE_API_KEY = os.environ.get('STRIPE_API_KEY')

# PayPal Config
PAYPAL_MODE = os.environ.get("PAYPAL_MODE", "sandbox")
PAYPAL_CLIENT_ID = os.environ.get("PAYPAL_CLIENT_ID", "")
PAYPAL_SECRET = os.environ.get("PAYPAL_SECRET", "")

# Resend Config
RESEND_API_KEY = os.environ.get("RESEND_API_KEY", "")
SENDER_EMAIL = os.environ.get("SENDER_EMAIL", "onboarding@resend.dev")
FRONTEND_URL = os.environ.get("FRONTEND_URL", "http://localhost:3000")

# File upload config
UPLOADS_DIR = ROOT_DIR / "uploads"
UPLOADS_DIR.mkdir(exist_ok=True)

# Team Roles and Permissions
TEAM_ROLES = {
    "admin": {
        "label": "Administrator",
        "permissions": ["all"]
    },
    "content_manager": {
        "label": "Content Manager",
        "permissions": ["content.read", "content.write", "content.delete", "clients.read", "approvals.read", "approvals.write"]
    },
    "account_manager": {
        "label": "Account Manager",
        "permissions": ["clients.read", "clients.write", "invoices.read", "invoices.write", "support.read", "support.write"]
    },
    "viewer": {
        "label": "Viewer",
        "permissions": ["dashboard.read", "clients.read", "content.read", "analytics.read"]
    }
}

def has_permission(user_role: str, required_permission: str) -> bool:
    """Check if a user role has a specific permission"""
    if user_role == "admin":
        return True
    
    role_config = TEAM_ROLES.get(user_role, {})
    permissions = role_config.get("permissions", [])
    
    if "all" in permissions:
        return True
    
    permission_category = required_permission.split(".")[0]
    return required_permission in permissions or f"{permission_category}.all" in permissions

def require_permission(permission: str):
    """Factory function that creates a dependency to check for a specific permission.
    
    Usage in routes:
        @router.get("/admin/content")
        async def get_content(user = Depends(require_permission("content.read"))):
    """
    from fastapi import HTTPException, Depends
    from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
    import jwt
    
    security = HTTPBearer()
    
    async def permission_checker(credentials: HTTPAuthorizationCredentials = Depends(security)):
        try:
            token = credentials.credentials
            payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
            user = await db.users.find_one({"id": payload["user_id"]}, {"_id": 0, "password_hash": 0})
            
            if not user:
                raise HTTPException(status_code=401, detail="User not found")
            
            user_role = user.get("role", "client")
            
            # Admins always have permission
            if user.get("is_admin") or user_role == "admin":
                return user
            
            # Check specific permission
            if not has_permission(user_role, permission):
                raise HTTPException(
                    status_code=403, 
                    detail=f"Permission denied: {permission} required"
                )
            
            return user
        except jwt.ExpiredSignatureError:
            raise HTTPException(status_code=401, detail="Token expired")
        except jwt.InvalidTokenError:
            raise HTTPException(status_code=401, detail="Invalid token")
    
    return permission_checker

# Pricing Tiers (EC$ - Eastern Caribbean Dollars)
PRICING_TIERS = {
    "starter": {
        "name": "Rapid Launch",
        "description": "Best for new & small businesses",
        "setup_cost_min": 1000,
        "setup_cost_max": 1500,
        "onboarding_min": 200,
        "onboarding_max": 400,
        "monthly_cost": 150,
        "currency": "EC$",
        "features": [
            "Up to 5 pages",
            "Mobile-first design",
            "Booking, WhatsApp or contact forms",
            "Google Maps & location",
            "Basic SEO setup",
            "Analytics installed",
            "AI-assisted copywriting"
        ],
        "outcome": "Professional online presence that starts generating inquiries.",
        # Tier Limits
        "limits": {
            "posts_per_month": 12,
            "reels_enabled": False,
            "carousels_enabled": False,
            "auto_approve": False,
            "approval_window_hours": 48,
            "analytics_depth": "basic",
            "support_priority": "standard",
            "funnels_enabled": False,
            "automations_enabled": False
        }
    },
    "growth": {
        "name": "Growth Business",
        "description": "Most Popular - For businesses ready to grow",
        "setup_cost_min": 1500,
        "setup_cost_max": 3000,
        "onboarding_min": 300,
        "onboarding_max": 500,
        "monthly_cost": 250,
        "currency": "EC$",
        "features": [
            "Up to 10 pages",
            "Gallery, testimonials & team sections",
            "Lead capture & booking funnels",
            "Advanced SEO",
            "Conversion & funnel analytics",
            "Optional light e-commerce"
        ],
        "outcome": "A website designed to generate leads and bookings consistently.",
        # Tier Limits
        "limits": {
            "posts_per_month": 20,
            "reels_enabled": True,
            "carousels_enabled": True,
            "auto_approve": True,
            "approval_window_hours": 24,
            "analytics_depth": "advanced",
            "support_priority": "priority",
            "funnels_enabled": True,
            "automations_enabled": False
        }
    },
    "scale": {
        "name": "Premium Brand",
        "description": "For serious operators ready to scale",
        "setup_cost_min": 3000,
        "setup_cost_max": 5000,
        "onboarding_min": 400,
        "onboarding_max": 600,
        "monthly_cost": 350,
        "currency": "EC$",
        "features": [
            "15+ pages or custom structure",
            "Brand-aligned UI/UX",
            "Multi-service or multi-location setup",
            "Conversion optimization planning",
            "Advanced analytics, funnels & heatmaps",
            "CRM & automation-ready",
            "Priority support"
        ],
        "outcome": "A scalable digital platform built for growth.",
        # Tier Limits
        "limits": {
            "posts_per_month": -1,  # Unlimited
            "reels_enabled": True,
            "carousels_enabled": True,
            "auto_approve": True,
            "approval_window_hours": 24,
            "analytics_depth": "full",
            "support_priority": "vip",
            "funnels_enabled": True,
            "automations_enabled": True
        }
    }
}
