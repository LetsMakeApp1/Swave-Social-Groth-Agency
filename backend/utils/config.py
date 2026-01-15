# Shared configuration and dependencies
import os
from pathlib import Path
from dotenv import load_dotenv
from motor.motor_asyncio import AsyncIOMotorClient
import paypalrestsdk

ROOT_DIR = Path(__file__).parent.parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Config
JWT_SECRET = os.environ.get('JWT_SECRET', 'fallback-secret')
JWT_ALGORITHM = os.environ.get('JWT_ALGORITHM', 'HS256')

# File upload config
UPLOADS_DIR = ROOT_DIR / "uploads"
UPLOADS_DIR.mkdir(exist_ok=True)
MAX_IMAGE_SIZE = 200 * 1024 * 1024  # 200MB
MAX_VIDEO_SIZE = 2 * 1024 * 1024 * 1024  # 2GB

# PayPal Config
paypalrestsdk.configure({
    "mode": os.environ.get("PAYPAL_MODE", "sandbox"),
    "client_id": os.environ.get("PAYPAL_CLIENT_ID", ""),
    "client_secret": os.environ.get("PAYPAL_SECRET", "")
})

# Resend Config
RESEND_API_KEY = os.environ.get("RESEND_API_KEY", "")
SENDER_EMAIL = os.environ.get("SENDER_EMAIL", "onboarding@resend.dev")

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
    
    # Check exact permission or category permission (e.g., "content" matches "content.read")
    permission_category = required_permission.split(".")[0]
    return required_permission in permissions or f"{permission_category}.all" in permissions
