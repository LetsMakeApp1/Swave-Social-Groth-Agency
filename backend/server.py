from fastapi import FastAPI, APIRouter, HTTPException, Depends, Request, UploadFile, File, Form, BackgroundTasks
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
import asyncio
import shutil
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr, ConfigDict
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta
import jwt
import bcrypt
import resend
import base64
import paypalrestsdk
from emergentintegrations.payments.stripe.checkout import (
    StripeCheckout, CheckoutSessionResponse, CheckoutStatusResponse, CheckoutSessionRequest
)

# Import modular routers
from routes.quiz import router as quiz_router
from routes.reviews import router as reviews_router

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Config
JWT_SECRET = os.environ.get('JWT_SECRET', 'fallback-secret')
JWT_ALGORITHM = os.environ.get('JWT_ALGORITHM', 'HS256')

# PayPal Config
paypalrestsdk.configure({
    "mode": os.environ.get("PAYPAL_MODE", "sandbox"),
    "client_id": os.environ.get("PAYPAL_CLIENT_ID", ""),
    "client_secret": os.environ.get("PAYPAL_SECRET", "")
})
JWT_EXPIRATION = int(os.environ.get('JWT_EXPIRATION_HOURS', '24'))

# Stripe Config
STRIPE_API_KEY = os.environ.get('STRIPE_API_KEY')

# Resend Config
RESEND_API_KEY = os.environ.get('RESEND_API_KEY')
SENDER_EMAIL = os.environ.get('SENDER_EMAIL', 'onboarding@resend.dev')
FRONTEND_URL = os.environ.get('FRONTEND_URL', 'http://localhost:3000')
if RESEND_API_KEY:
    resend.api_key = RESEND_API_KEY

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
    
    # Check exact permission or category permission
    permission_category = required_permission.split(".")[0]
    return required_permission in permissions or f"{permission_category}.all" in permissions

# Email Templates
def send_invoice_email(to_email: str, client_name: str, invoice_number: str, amount: float, currency: str, due_date: str, description: str):
    """Send invoice notification email to client"""
    if not RESEND_API_KEY:
        logger.warning("Resend API key not configured, skipping email")
        return False
    
    try:
        html_content = f"""
        <!DOCTYPE html>
        <html>
        <head>
            <style>
                body {{ font-family: 'Segoe UI', Arial, sans-serif; background: #0a0a0a; color: #fff; padding: 40px; }}
                .container {{ max-width: 600px; margin: 0 auto; background: #1a1a2e; border-radius: 16px; padding: 40px; }}
                .logo {{ text-align: center; margin-bottom: 30px; }}
                .logo img {{ height: 50px; }}
                h1 {{ color: #00d4aa; margin: 0 0 10px 0; font-size: 24px; }}
                .invoice-box {{ background: #0f0f1a; border-radius: 12px; padding: 24px; margin: 20px 0; }}
                .row {{ display: flex; justify-content: space-between; padding: 12px 0; border-bottom: 1px solid #2a2a3e; }}
                .row:last-child {{ border-bottom: none; }}
                .label {{ color: #888; }}
                .value {{ font-weight: 600; }}
                .amount {{ font-size: 32px; color: #00d4aa; text-align: center; margin: 20px 0; }}
                .btn {{ display: inline-block; background: linear-gradient(135deg, #ff6b6b, #ee5a24); color: #fff; padding: 14px 32px; border-radius: 8px; text-decoration: none; font-weight: 600; margin-top: 20px; }}
                .footer {{ text-align: center; margin-top: 30px; color: #666; font-size: 12px; }}
            </style>
        </head>
        <body>
            <div class="container">
                <div class="logo">
                    <h1>SWAVE</h1>
                </div>
                <h1>New Invoice</h1>
                <p>Hi {client_name},</p>
                <p>A new invoice has been created for your account.</p>
                
                <div class="invoice-box">
                    <div class="row">
                        <span class="label">Invoice Number</span>
                        <span class="value">{invoice_number}</span>
                    </div>
                    <div class="row">
                        <span class="label">Description</span>
                        <span class="value">{description}</span>
                    </div>
                    <div class="row">
                        <span class="label">Due Date</span>
                        <span class="value">{due_date}</span>
                    </div>
                </div>
                
                <div class="amount">{currency}${amount:.2f}</div>
                
                <center>
                    <a href="{FRONTEND_URL}/dashboard" class="btn">View in Dashboard</a>
                </center>
                
                <div class="footer">
                    <p>SWAVE Growth Services • St. Lucia</p>
                    <p>Questions? Reply to this email or contact us through your dashboard.</p>
                </div>
            </div>
        </body>
        </html>
        """
        
        resend.emails.send({
            "from": SENDER_EMAIL,
            "to": to_email,
            "subject": f"New Invoice {invoice_number} - {currency}${amount:.2f}",
            "html": html_content
        })
        logger.info(f"Invoice email sent to {to_email}")
        return True
    except Exception as e:
        logger.error(f"Failed to send invoice email: {e}")
        return False

def send_team_invite_email(to_email: str, inviter_name: str, role: str, invite_link: str):
    """Send team invitation email"""
    if not RESEND_API_KEY:
        logger.warning("Resend API key not configured, skipping email")
        return False
    
    role_display = role.replace('_', ' ').title()
    
    try:
        html_content = f"""
        <!DOCTYPE html>
        <html>
        <head>
            <style>
                body {{ font-family: 'Segoe UI', Arial, sans-serif; background: #0a0a0a; color: #fff; padding: 40px; }}
                .container {{ max-width: 600px; margin: 0 auto; background: #1a1a2e; border-radius: 16px; padding: 40px; }}
                .logo {{ text-align: center; margin-bottom: 30px; }}
                h1 {{ color: #00d4aa; margin: 0 0 10px 0; font-size: 24px; }}
                .role-badge {{ display: inline-block; background: #6366f1; color: #fff; padding: 6px 16px; border-radius: 20px; font-size: 14px; margin: 10px 0; }}
                .btn {{ display: inline-block; background: linear-gradient(135deg, #00d4aa, #00b894); color: #fff; padding: 16px 40px; border-radius: 8px; text-decoration: none; font-weight: 600; margin-top: 20px; }}
                .expire-note {{ color: #888; font-size: 12px; margin-top: 20px; }}
                .footer {{ text-align: center; margin-top: 30px; color: #666; font-size: 12px; }}
            </style>
        </head>
        <body>
            <div class="container">
                <div class="logo">
                    <h1>SWAVE</h1>
                </div>
                <h1>You're Invited to Join SWAVE!</h1>
                <p>Hi there,</p>
                <p>You've been invited to join the SWAVE team as a:</p>
                
                <center>
                    <span class="role-badge">{role_display}</span>
                </center>
                
                <p>Click the button below to accept your invitation and create your account.</p>
                
                <center>
                    <a href="{invite_link}" class="btn">Accept Invitation</a>
                </center>
                
                <p class="expire-note">This invitation expires in 7 days.</p>
                
                <div class="footer">
                    <p>SWAVE Growth Services • St. Lucia</p>
                    <p>If you didn't expect this invitation, you can safely ignore this email.</p>
                </div>
            </div>
        </body>
        </html>
        """
        
        resend.emails.send({
            "from": SENDER_EMAIL,
            "to": to_email,
            "subject": f"You're Invited to Join SWAVE as {role_display}",
            "html": html_content
        })
        logger.info(f"Team invite email sent to {to_email}")
        return True
    except Exception as e:
        logger.error(f"Failed to send team invite email: {e}")
        return False

def send_welcome_email(to_email: str, client_name: str):
    """Send welcome email when client completes onboarding"""
    if not RESEND_API_KEY:
        return False
    
    try:
        html_content = f"""
        <!DOCTYPE html>
        <html>
        <head>
            <style>
                body {{ font-family: 'Segoe UI', Arial, sans-serif; background: #0a0a0a; color: #fff; padding: 40px; }}
                .container {{ max-width: 600px; margin: 0 auto; background: #1a1a2e; border-radius: 16px; padding: 40px; }}
                h1 {{ color: #00d4aa; margin: 0 0 10px 0; font-size: 28px; }}
                .highlight {{ background: linear-gradient(135deg, #ff6b6b, #ee5a24); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }}
                .steps {{ background: #0f0f1a; border-radius: 12px; padding: 24px; margin: 20px 0; }}
                .step {{ display: flex; align-items: center; padding: 12px 0; }}
                .step-num {{ width: 30px; height: 30px; background: #00d4aa; color: #000; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: bold; margin-right: 15px; }}
                .btn {{ display: inline-block; background: linear-gradient(135deg, #ff6b6b, #ee5a24); color: #fff; padding: 14px 32px; border-radius: 8px; text-decoration: none; font-weight: 600; }}
                .footer {{ text-align: center; margin-top: 30px; color: #666; font-size: 12px; }}
            </style>
        </head>
        <body>
            <div class="container">
                <h1>Welcome to <span class="highlight">SWAVE</span>! 🚀</h1>
                <p>Hi {client_name},</p>
                <p>Congratulations! You're officially part of the SWAVE family. We're excited to help grow your business.</p>
                
                <div class="steps">
                    <h3 style="margin-top: 0;">What's Next?</h3>
                    <div class="step">
                        <span class="step-num">1</span>
                        <span>Complete your business profile in the dashboard</span>
                    </div>
                    <div class="step">
                        <span class="step-num">2</span>
                        <span>Upload your brand assets (logo, photos)</span>
                    </div>
                    <div class="step">
                        <span class="step-num">3</span>
                        <span>Review and approve content we create for you</span>
                    </div>
                </div>
                
                <center>
                    <a href="{FRONTEND_URL}/dashboard" class="btn">Go to Dashboard</a>
                </center>
                
                <div class="footer">
                    <p>SWAVE Growth Services • St. Lucia</p>
                    <p>Questions? Just reply to this email!</p>
                </div>
            </div>
        </body>
        </html>
        """
        
        resend.emails.send({
            "from": SENDER_EMAIL,
            "to": to_email,
            "subject": "Welcome to SWAVE! 🚀 Let's Grow Your Business",
            "html": html_content
        })
        logger.info(f"Welcome email sent to {to_email}")
        return True
    except Exception as e:
        logger.error(f"Failed to send welcome email: {e}")
        return False

# Security
security = HTTPBearer(auto_error=False)

# Create the main app
app = FastAPI(title="SWAVE Growth API")

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Include modular routers under /api prefix
api_router.include_router(quiz_router)
api_router.include_router(reviews_router)

# Setup uploads directory
UPLOADS_DIR = ROOT_DIR / "uploads"
UPLOADS_DIR.mkdir(exist_ok=True)

# Mount static files for serving uploads
app.mount("/uploads", StaticFiles(directory=str(UPLOADS_DIR)), name="uploads")

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# ============== MODELS ==============

# Auth Models
class UserCreate(BaseModel):
    email: EmailStr
    password: str
    business_name: str
    phone: Optional[str] = None
    role: str = "client"  # client or admin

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

# Quiz Models
class QuizAnswer(BaseModel):
    question_id: str
    answer: Any

class QuizSubmission(BaseModel):
    # Section 1: Business Profile
    business_type: Optional[List[str]] = None
    years_operating: Optional[str] = None
    contact_channels: Optional[List[str]] = None
    # Section 2: What You Need (Service Type)
    service_interest: Optional[List[str]] = None
    primary_goal: Optional[str] = None
    # Section 3: Online Presence
    has_website: Optional[str] = None
    brand_quality: Optional[str] = None
    collects_info: Optional[str] = None
    # Section 4: Sales & Growth
    biggest_challenge: Optional[str] = None
    what_helps: Optional[List[str]] = None
    # Section 5: Bookings & Operations
    relies_on_bookings: Optional[str] = None
    system_features: Optional[List[str]] = None
    # Section 6: Marketing
    runs_promotions: Optional[str] = None
    has_graphics: Optional[str] = None
    # Section 7: Growth Intent
    growth_seriousness: Optional[str] = None
    monthly_budget: Optional[str] = None
    investment_mindset: Optional[str] = None
    # Contact
    email: Optional[EmailStr] = None
    business_name: Optional[str] = None
    phone: Optional[str] = None

class QuizResult(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    tier: str
    tier_name: str
    score: int
    setup_cost_min: float
    setup_cost_max: float
    onboarding_min: float
    onboarding_max: float
    monthly_cost: float
    currency: str
    features: List[str]
    outcome: str
    business_analysis: Dict[str, Any]
    recommended_addons: List[Dict[str, Any]]
    created_at: str
    email: Optional[str] = None

# Lead Models
class LeadCreate(BaseModel):
    email: EmailStr
    business_name: Optional[str] = None
    phone: Optional[str] = None
    source: str = "quiz"
    quiz_result_id: Optional[str] = None
    tier: Optional[str] = None
    notes: Optional[str] = None

class Lead(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    email: str
    business_name: Optional[str] = None
    phone: Optional[str] = None
    source: str
    tier: Optional[str] = None
    status: str = "new"
    quiz_result_id: Optional[str] = None
    notes: Optional[str] = None
    created_at: str

# Booking Models
class BookingCreate(BaseModel):
    lead_id: Optional[str] = None
    user_id: Optional[str] = None
    date: str
    time_slot: str
    notes: Optional[str] = None

class Booking(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    lead_id: Optional[str] = None
    user_id: Optional[str] = None
    date: str
    time_slot: str
    status: str = "scheduled"
    notes: Optional[str] = None
    created_at: str

# Payment Models
class PaymentRequest(BaseModel):
    package_id: str
    origin_url: str

class OnboardingPaymentRequest(BaseModel):
    origin_url: str
    tier: str

# ============== PRICING TIERS (EC$ - Eastern Caribbean Dollars) ==============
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
        "outcome": "Professional online presence that starts generating inquiries."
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
        "outcome": "A website designed to generate leads and bookings consistently."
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
        "outcome": "A scalable digital platform built for growth."
    }
}

# Add-on recommendations based on quiz answers
ADDONS = {
    "logo_brand_kit": {
        "name": "Logo + Brand Kit",
        "description": "Professional logo and complete brand identity",
        "setup_min": 600,
        "setup_max": 1200,
        "currency": "EC$"
    },
    "social_graphics": {
        "name": "Social Media Graphics Pack",
        "description": "10-30 branded templates for marketing",
        "setup_min": 300,
        "setup_max": 800,
        "currency": "EC$"
    },
    "lead_automation": {
        "name": "Smart Lead & Client Automation",
        "description": "CRM, follow-ups, booking reminders",
        "setup_min": 300,
        "setup_max": 1200,
        "monthly_min": 50,
        "monthly_max": 150,
        "currency": "EC$"
    },
    "sales_funnel": {
        "name": "Sales & Marketing Funnel",
        "description": "Landing pages, lead magnets, email sequences",
        "setup_min": 600,
        "setup_max": 2000,
        "currency": "EC$"
    },
    "business_ops": {
        "name": "Business Operations Automation",
        "description": "Invoicing, customer records, dashboards",
        "setup_min": 1000,
        "setup_max": 3500,
        "currency": "EC$"
    }
}

# ============== AUTH HELPERS ==============

async def send_lead_notification_email(email: str, business_name: str, tier: str, result_id: str):
    """Send email notification when a lead proceeds after quiz results"""
    if not RESEND_API_KEY:
        logger.warning("Resend API key not configured, skipping email")
        return
    
    tier_info = PRICING_TIERS.get(tier, PRICING_TIERS["growth"])
    
    html_content = f"""
    <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; background-color: #0A0A0F; color: #ffffff; padding: 40px;">
        <div style="text-align: center; margin-bottom: 30px;">
            <h1 style="color: #9B59B6; margin: 0;">SWAVE</h1>
            <p style="color: #94A3B8; margin: 5px 0;">Growth Operating System</p>
        </div>
        
        <h2 style="color: #E67E22;">Welcome to SWAVE, {business_name or 'there'}!</h2>
        
        <p style="color: #94A3B8; line-height: 1.6;">
            Thank you for taking our Smart Estimate quiz! Based on your answers, we've recommended the 
            <strong style="color: #9B59B6;">{tier_info['name']} Plan</strong> for your business.
        </p>
        
        <div style="background-color: #13131A; border: 1px solid #2D2D3A; border-radius: 12px; padding: 20px; margin: 20px 0;">
            <h3 style="color: #ffffff; margin-top: 0;">Your Recommended Plan</h3>
            <p style="color: #E67E22; font-size: 24px; margin: 10px 0;">
                ${tier_info['monthly_cost']}/month
            </p>
            <p style="color: #94A3B8;">Setup: ${tier_info['setup_cost']}</p>
            <ul style="color: #94A3B8; padding-left: 20px;">
                {"".join(f"<li>{feature}</li>" for feature in tier_info['features'][:4])}
            </ul>
        </div>
        
        <p style="color: #94A3B8; line-height: 1.6;">
            Our team will be in touch shortly to discuss your growth goals and answer any questions.
        </p>
        
        <div style="text-align: center; margin-top: 30px;">
            <p style="color: #94A3B8; font-size: 12px;">
                © 2025 SWAVE Online Growth Agency
            </p>
        </div>
    </div>
    """
    
    try:
        params = {
            "from": SENDER_EMAIL,
            "to": [email],
            "subject": f"Your SWAVE Growth Plan is Ready - {tier_info['name']} Recommended",
            "html": html_content
        }
        email_response = await asyncio.to_thread(resend.Emails.send, params)
        logger.info(f"Email sent to {email}, ID: {email_response.get('id')}")
        return email_response
    except Exception as e:
        logger.error(f"Failed to send email to {email}: {str(e)}")
        return None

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

def decode_token(token: str) -> dict:
    try:
        return jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    if not credentials:
        raise HTTPException(status_code=401, detail="Not authenticated")
    payload = decode_token(credentials.credentials)
    user = await db.users.find_one({"id": payload["user_id"]}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    return user

async def get_optional_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    if not credentials:
        return None
    try:
        payload = decode_token(credentials.credentials)
        user = await db.users.find_one({"id": payload["user_id"]}, {"_id": 0})
        return user
    except:
        return None

# ============== AUTH ROUTES ==============

@api_router.post("/auth/register", response_model=TokenResponse)
async def register(user_data: UserCreate):
    existing = await db.users.find_one({"email": user_data.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user_id = str(uuid.uuid4())
    user_doc = {
        "id": user_id,
        "email": user_data.email,
        "password_hash": hash_password(user_data.password),
        "business_name": user_data.business_name,
        "phone": user_data.phone,
        "tier": None,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.users.insert_one(user_doc)
    
    token = create_token(user_id, user_data.email)
    user_response = UserResponse(
        id=user_id,
        email=user_data.email,
        business_name=user_data.business_name,
        phone=user_data.phone,
        created_at=user_doc["created_at"]
    )
    
    return TokenResponse(access_token=token, user=user_response)

@api_router.post("/auth/login", response_model=TokenResponse)
async def login(credentials: UserLogin):
    user = await db.users.find_one({"email": credentials.email}, {"_id": 0})
    if not user or not verify_password(credentials.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    token = create_token(
        user["id"], 
        user["email"],
        is_admin=user.get("is_admin", False),
        role=user.get("role", "client")
    )
    user_response = UserResponse(
        id=user["id"],
        email=user["email"],
        business_name=user["business_name"],
        phone=user.get("phone"),
        created_at=user["created_at"],
        tier=user.get("tier"),
        role=user.get("role", "client")
    )
    
    return TokenResponse(access_token=token, user=user_response)

@api_router.get("/auth/me", response_model=UserResponse)
async def get_me(current_user: dict = Depends(get_current_user)):
    return UserResponse(
        id=current_user["id"],
        email=current_user["email"],
        business_name=current_user["business_name"],
        phone=current_user.get("phone"),
        created_at=current_user["created_at"],
        tier=current_user.get("tier"),
        role=current_user.get("role", "client")
    )

# ============== QUIZ ROUTES ==============

def calculate_tier_score(submission: QuizSubmission) -> tuple:
    """Calculate score and recommended tier based on quiz answers with detailed insights"""
    score = 0
    recommended_addons = []
    insights = []  # Detailed insights explaining the recommendation
    score_breakdown = {}  # Breakdown of scoring by category
    
    # Service interest analysis (NEW)
    service_interest = submission.service_interest or []
    if 'all_in_one' in service_interest:
        score += 4
        insights.append({
            "category": "Service Needs",
            "icon": "target",
            "text": "You're looking for a complete growth system - this requires comprehensive features",
            "impact": "high"
        })
        score_breakdown["service_needs"] = 4
    elif len(service_interest) >= 3:
        score += 3
        insights.append({
            "category": "Service Needs",
            "icon": "layers",
            "text": f"You need multiple services ({len(service_interest)} selected) - a bundled solution offers better value",
            "impact": "medium"
        })
        score_breakdown["service_needs"] = 3
    elif 'website' in service_interest or 'app' in service_interest:
        score += 2
        insights.append({
            "category": "Service Needs",
            "icon": "globe",
            "text": "You need a website or app - this is a foundational investment for growth",
            "impact": "medium"
        })
        score_breakdown["service_needs"] = 2
    elif 'graphic_design' in service_interest or 'video_content' in service_interest:
        score += 1
        insights.append({
            "category": "Service Needs",
            "icon": "image",
            "text": "You're focused on visual content - great for building brand presence",
            "impact": "low"
        })
        score_breakdown["service_needs"] = 1
    
    # Budget analysis (NEW)
    budget_tier_map = {
        "budget_100_500": ("starter", 0, "Your budget aligns with our Starter tier"),
        "budget_550_1500": ("growth", 2, "Your budget range is ideal for our Growth tier"),
        "budget_1500_3000": ("growth", 3, "Your budget allows for comprehensive growth features"),
        "budget_3000_plus": ("scale", 4, "Your investment level matches our Scale tier for maximum growth")
    }
    if submission.monthly_budget and submission.monthly_budget in budget_tier_map:
        budget_info = budget_tier_map[submission.monthly_budget]
        score += budget_info[1]
        insights.append({
            "category": "Budget Alignment",
            "icon": "dollar",
            "text": budget_info[2],
            "impact": "high" if budget_info[1] >= 3 else "medium" if budget_info[1] >= 2 else "low",
            "suggested_tier": budget_info[0]
        })
        score_breakdown["budget"] = budget_info[1]
    
    # Website status scoring (+2 for no/weak website)
    website_scores = {
        "no": 2,
        "outdated": 2,
        "no_leads": 1,
        "works_well": 0
    }
    website_score = website_scores.get(submission.has_website, 1)
    score += website_score
    score_breakdown["website_status"] = website_score
    
    if submission.has_website in ["no", "outdated"]:
        insights.append({
            "category": "Online Presence",
            "icon": "alert",
            "text": "Your website needs significant improvement to compete effectively",
            "impact": "high"
        })
    elif submission.has_website == "no_leads":
        insights.append({
            "category": "Online Presence",
            "icon": "trending-down",
            "text": "Your website exists but isn't converting visitors - optimization needed",
            "impact": "medium"
        })
    
    # Brand quality scoring (+2 for unprofessional/inconsistent)
    brand_scores = {
        "unprofessional": 2,
        "basic": 2,
        "clean_inconsistent": 1,
        "strong": 0
    }
    brand_score = brand_scores.get(submission.brand_quality, 1)
    score += brand_score
    score_breakdown["brand_quality"] = brand_score
    
    # Recommend branding add-on
    if submission.brand_quality in ["unprofessional", "basic"]:
        recommended_addons.append("logo_brand_kit")
        insights.append({
            "category": "Branding",
            "icon": "palette",
            "text": "Professional branding will help you stand out and build trust",
            "impact": "high"
        })
    
    # Graphics scoring and add-on
    if submission.has_graphics in ["no", "inconsistent"]:
        recommended_addons.append("social_graphics")
    
    # Challenge scoring (+3 for wanting more customers/scaling)
    challenge_scores = {
        "not_enough_customers": 3,
        "inquire_no_book": 2,
        "unprofessional_brand": 2,
        "busy_not_growing": 2,
        "want_to_scale": 3
    }
    challenge_score = challenge_scores.get(submission.biggest_challenge, 2)
    score += challenge_score
    score_breakdown["challenge"] = challenge_score
    
    if submission.biggest_challenge == "not_enough_customers":
        insights.append({
            "category": "Growth Challenge",
            "icon": "users",
            "text": "Customer acquisition is your priority - you need lead generation systems",
            "impact": "high"
        })
    elif submission.biggest_challenge == "want_to_scale":
        insights.append({
            "category": "Growth Challenge",
            "icon": "trending-up",
            "text": "You're ready to scale - advanced automation and systems will help",
            "impact": "high"
        })
    elif submission.biggest_challenge == "inquire_no_book":
        insights.append({
            "category": "Growth Challenge",
            "icon": "phone-missed",
            "text": "Converting inquiries to bookings requires better follow-up systems",
            "impact": "medium"
        })
    
    # Bookings/rentals/payments need (+3)
    booking_scores = {
        "yes_heavily": 3,
        "sometimes": 1,
        "not_really": 0
    }
    booking_score = booking_scores.get(submission.relies_on_bookings, 1)
    score += booking_score
    score_breakdown["booking_needs"] = booking_score
    
    if submission.relies_on_bookings == "yes_heavily":
        insights.append({
            "category": "Operations",
            "icon": "calendar",
            "text": "Your business depends on bookings - automated scheduling is essential",
            "impact": "high"
        })
    
    # System features wanted (+3 for automation needs)
    system_features = submission.system_features or []
    if len(system_features) >= 3:
        score += 3
        score_breakdown["automation_needs"] = 3
        insights.append({
            "category": "Automation",
            "icon": "zap",
            "text": f"You want {len(system_features)} automation features - a robust system will save you hours",
            "impact": "high"
        })
    elif len(system_features) >= 1:
        score += 1
        score_breakdown["automation_needs"] = 1
    else:
        score_breakdown["automation_needs"] = 0
    
    # Recommend automation add-ons based on features
    automation_triggers = ["booking_reminders", "auto_followup", "online_payments", "track_customers"]
    if any(f in system_features for f in automation_triggers):
        recommended_addons.append("lead_automation")
    
    # Promotions scoring and funnel add-on
    if submission.runs_promotions in ["regularly", "want_to"]:
        recommended_addons.append("sales_funnel")
        score += 1
        score_breakdown["marketing"] = 1
    else:
        score_breakdown["marketing"] = 0
    
    # Business ops add-on
    if "track_customers" in system_features:
        recommended_addons.append("business_ops")
    
    # Growth seriousness (+4 for serious)
    growth_scores = {
        "simple": 0,
        "steady": 2,
        "real_brand": 4
    }
    growth_score = growth_scores.get(submission.growth_seriousness, 1)
    score += growth_score
    score_breakdown["growth_mindset"] = growth_score
    
    if submission.growth_seriousness == "real_brand":
        insights.append({
            "category": "Ambition",
            "icon": "star",
            "text": "You want to build a real brand - this requires comprehensive investment",
            "impact": "high"
        })
    elif submission.growth_seriousness == "steady":
        insights.append({
            "category": "Ambition",
            "icon": "bar-chart",
            "text": "Steady growth is achievable with the right foundation and systems",
            "impact": "medium"
        })
    
    # Investment mindset
    invest_scores = {
        "affordable": 0,
        "works": 1,
        "invest_to_scale": 3
    }
    invest_score = invest_scores.get(submission.investment_mindset, 1)
    score += invest_score
    score_breakdown["investment_mindset"] = invest_score
    
    if submission.investment_mindset == "invest_to_scale":
        insights.append({
            "category": "Investment Mindset",
            "icon": "rocket",
            "text": "You understand growth requires investment - you're ready for results",
            "impact": "high"
        })
    
    # Determine tier (adjusted thresholds with new scoring)
    if score <= 10:
        tier = "starter"
    elif score <= 18:
        tier = "growth"
    else:
        tier = "scale"
    
    # Add tier summary insight
    tier_summaries = {
        "starter": "Based on your needs and budget, our Starter tier gives you a solid foundation to begin your growth journey.",
        "growth": "Your answers indicate you're ready for serious growth. The Growth tier provides the systems and support you need.",
        "scale": "You're thinking big and ready to invest. The Scale tier gives you everything needed to dominate your market."
    }
    insights.insert(0, {
        "category": "Recommendation",
        "icon": "check-circle",
        "text": tier_summaries[tier],
        "impact": "summary"
    })
    
    # Remove duplicates from addons
    recommended_addons = list(set(recommended_addons))
    
    return score, tier, recommended_addons, insights, score_breakdown

@api_router.post("/quiz/submit")
async def submit_quiz(submission: QuizSubmission):
    score, tier, addon_keys, insights, score_breakdown = calculate_tier_score(submission)
    tier_info = PRICING_TIERS[tier]
    
    result_id = str(uuid.uuid4())
    
    # Build recommended addons list
    recommended_addons = []
    for key in addon_keys:
        if key in ADDONS:
            addon = ADDONS[key].copy()
            addon["id"] = key
            recommended_addons.append(addon)
    
    # Build business analysis
    business_types = submission.business_type or ["business"]
    business_analysis = {
        "business_type": ", ".join([b.replace("_", " ").title() for b in business_types]),
        "website_status": {
            "no": "You don't have a website yet",
            "outdated": "Your website needs updating",
            "no_leads": "Your website isn't generating leads",
            "works_well": "Your website is performing well"
        }.get(submission.has_website, "Website assessment pending"),
        "brand_status": {
            "unprofessional": "Your brand needs professional design",
            "basic": "Your brand could use improvement",
            "clean_inconsistent": "Your brand is clean but needs consistency",
            "strong": "Your brand is strong and recognizable"
        }.get(submission.brand_quality, "Brand assessment pending"),
        "growth_intent": {
            "simple": "You want something simple to start",
            "steady": "You're ready for steady growth",
            "real_brand": "You're serious about building a real brand"
        }.get(submission.growth_seriousness, "Growth intent noted"),
        "recommendation": f"Based on your profile, we recommend {tier_info['name']}"
    }
    
    result_doc = {
        "id": result_id,
        "tier": tier,
        "tier_name": tier_info["name"],
        "score": score,
        "setup_cost_min": tier_info["setup_cost_min"],
        "setup_cost_max": tier_info["setup_cost_max"],
        "onboarding_min": tier_info["onboarding_min"],
        "onboarding_max": tier_info["onboarding_max"],
        "monthly_cost": tier_info["monthly_cost"],
        "currency": tier_info["currency"],
        "features": tier_info["features"],
        "outcome": tier_info["outcome"],
        "business_analysis": business_analysis,
        "recommended_addons": recommended_addons,
        "insights": insights,  # NEW: Detailed insights explaining recommendation
        "score_breakdown": score_breakdown,  # NEW: Scoring breakdown by category
        "submission": submission.model_dump(),
        "email": submission.email,
        "business_name": submission.business_name,
        "phone": submission.phone,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.quiz_results.insert_one(result_doc)
    
    # Remove _id before returning (MongoDB adds it)
    result_doc.pop("_id", None)
    
    return result_doc

@api_router.get("/quiz/result/{result_id}")
async def get_quiz_result(result_id: str):
    result = await db.quiz_results.find_one({"id": result_id}, {"_id": 0})
    if not result:
        raise HTTPException(status_code=404, detail="Quiz result not found")
    return result

# ============== LEAD ROUTES ==============

@api_router.post("/leads", response_model=Lead)
async def create_lead(lead_data: LeadCreate):
    lead_id = str(uuid.uuid4())
    lead_doc = {
        "id": lead_id,
        "email": lead_data.email,
        "business_name": lead_data.business_name,
        "phone": lead_data.phone,
        "source": lead_data.source,
        "tier": lead_data.tier,
        "status": "new",
        "quiz_result_id": lead_data.quiz_result_id,
        "notes": lead_data.notes,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.leads.insert_one(lead_doc)
    
    # Send email notification when lead proceeds (books call or starts onboarding)
    if lead_data.email and lead_data.tier:
        asyncio.create_task(send_lead_notification_email(
            email=lead_data.email,
            business_name=lead_data.business_name or "Business Owner",
            tier=lead_data.tier,
            result_id=lead_data.quiz_result_id or ""
        ))
    
    return Lead(**lead_doc)

@api_router.get("/leads", response_model=List[Lead])
async def get_leads(current_user: dict = Depends(get_current_user)):
    leads = await db.leads.find({}, {"_id": 0}).to_list(1000)
    return [Lead(**lead) for lead in leads]

# ============== BOOKING ROUTES ==============

@api_router.post("/bookings", response_model=Booking)
async def create_booking(booking_data: BookingCreate):
    booking_id = str(uuid.uuid4())
    booking_doc = {
        "id": booking_id,
        "lead_id": booking_data.lead_id,
        "user_id": booking_data.user_id,
        "date": booking_data.date,
        "time_slot": booking_data.time_slot,
        "status": "scheduled",
        "notes": booking_data.notes,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.bookings.insert_one(booking_doc)
    
    return Booking(**booking_doc)

@api_router.get("/bookings", response_model=List[Booking])
async def get_bookings(current_user: dict = Depends(get_current_user)):
    bookings = await db.bookings.find({}, {"_id": 0}).to_list(1000)
    return [Booking(**b) for b in bookings]

# ============== PAYMENT ROUTES ==============

@api_router.post("/payments/checkout")
async def create_checkout(request: Request, payment_data: OnboardingPaymentRequest):
    if payment_data.tier not in PRICING_TIERS:
        raise HTTPException(status_code=400, detail="Invalid tier")
    
    tier_info = PRICING_TIERS[payment_data.tier]
    # Use onboarding fee (EC$ converted to USD at ~2.7 rate for Stripe)
    onboarding_fee_ec = tier_info.get("onboarding_min", 300)
    # Convert EC$ to USD (EC$2.70 = US$1)
    onboarding_fee_usd = round(onboarding_fee_ec / 2.7, 2)
    
    host_url = str(request.base_url).rstrip('/')
    webhook_url = f"{host_url}/api/webhook/stripe"
    
    stripe_checkout = StripeCheckout(api_key=STRIPE_API_KEY, webhook_url=webhook_url)
    
    success_url = f"{payment_data.origin_url}/onboarding/success?session_id={{CHECKOUT_SESSION_ID}}"
    cancel_url = f"{payment_data.origin_url}/onboarding?cancelled=true"
    
    checkout_request = CheckoutSessionRequest(
        amount=float(onboarding_fee_usd),
        currency="usd",
        success_url=success_url,
        cancel_url=cancel_url,
        metadata={
            "tier": payment_data.tier,
            "type": "onboarding_deposit"
        },
        payment_methods=["card"]
    )
    
    session: CheckoutSessionResponse = await stripe_checkout.create_checkout_session(checkout_request)
    
    # Store payment transaction
    transaction_doc = {
        "id": str(uuid.uuid4()),
        "session_id": session.session_id,
        "amount": onboarding_fee_usd,
        "amount_ec": onboarding_fee_ec,
        "currency": "usd",
        "tier": payment_data.tier,
        "type": "onboarding_deposit",
        "status": "initiated",
        "payment_status": "pending",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.payment_transactions.insert_one(transaction_doc)
    
    return {"url": session.url, "session_id": session.session_id}

@api_router.get("/payments/status/{session_id}")
async def get_payment_status(request: Request, session_id: str):
    host_url = str(request.base_url).rstrip('/')
    webhook_url = f"{host_url}/api/webhook/stripe"
    
    stripe_checkout = StripeCheckout(api_key=STRIPE_API_KEY, webhook_url=webhook_url)
    
    status: CheckoutStatusResponse = await stripe_checkout.get_checkout_status(session_id)
    
    # Update transaction in database
    await db.payment_transactions.update_one(
        {"session_id": session_id},
        {"$set": {
            "status": status.status,
            "payment_status": status.payment_status,
            "updated_at": datetime.now(timezone.utc).isoformat()
        }}
    )
    
    return {
        "status": status.status,
        "payment_status": status.payment_status,
        "amount_total": status.amount_total,
        "currency": status.currency
    }

@api_router.post("/webhook/stripe")
async def stripe_webhook(request: Request):
    body = await request.body()
    signature = request.headers.get("Stripe-Signature", "")
    
    host_url = str(request.base_url).rstrip('/')
    webhook_url = f"{host_url}/api/webhook/stripe"
    
    stripe_checkout = StripeCheckout(api_key=STRIPE_API_KEY, webhook_url=webhook_url)
    
    try:
        webhook_response = await stripe_checkout.handle_webhook(body, signature)
        
        await db.payment_transactions.update_one(
            {"session_id": webhook_response.session_id},
            {"$set": {
                "status": "completed" if webhook_response.payment_status == "paid" else webhook_response.payment_status,
                "payment_status": webhook_response.payment_status,
                "event_id": webhook_response.event_id,
                "updated_at": datetime.now(timezone.utc).isoformat()
            }}
        )
        
        return {"status": "success"}
    except Exception as e:
        logger.error(f"Webhook error: {e}")
        return {"status": "error", "message": str(e)}

# ============== PRICING ROUTES ==============

@api_router.get("/pricing/tiers")
async def get_pricing_tiers():
    return PRICING_TIERS

# ============== PAYPAL PAYMENT ROUTES ==============

class PayPalOrderCreate(BaseModel):
    invoice_id: str
    amount: float
    currency: str = "USD"
    description: str = ""
    return_url: str
    cancel_url: str

@api_router.post("/payments/paypal/create")
async def create_paypal_order(order_data: PayPalOrderCreate, current_user: dict = Depends(get_current_user)):
    """Create a PayPal payment order for an invoice"""
    try:
        # Convert EC$ to USD if needed (EC$ is pegged at 2.70 to 1 USD)
        amount = order_data.amount
        if order_data.currency == "EC$":
            amount = round(amount / 2.70, 2)
        
        payment = paypalrestsdk.Payment({
            "intent": "sale",
            "payer": {
                "payment_method": "paypal"
            },
            "redirect_urls": {
                "return_url": order_data.return_url,
                "cancel_url": order_data.cancel_url
            },
            "transactions": [{
                "item_list": {
                    "items": [{
                        "name": order_data.description or "SWAVE Invoice Payment",
                        "sku": order_data.invoice_id,
                        "price": str(amount),
                        "currency": "USD",
                        "quantity": 1
                    }]
                },
                "amount": {
                    "total": str(amount),
                    "currency": "USD"
                },
                "description": f"SWAVE Invoice Payment - {order_data.invoice_id}"
            }]
        })
        
        if payment.create():
            # Store payment record
            payment_doc = {
                "id": str(uuid.uuid4()),
                "paypal_payment_id": payment.id,
                "invoice_id": order_data.invoice_id,
                "user_id": current_user["id"],
                "amount": order_data.amount,
                "amount_usd": amount,
                "currency": order_data.currency,
                "status": "created",
                "created_at": datetime.now(timezone.utc).isoformat()
            }
            await db.paypal_payments.insert_one(payment_doc)
            
            # Get approval URL
            approval_url = None
            for link in payment.links:
                if link.rel == "approval_url":
                    approval_url = link.href
                    break
            
            return {
                "payment_id": payment.id,
                "approval_url": approval_url,
                "status": "created"
            }
        else:
            raise HTTPException(status_code=400, detail=f"PayPal error: {payment.error}")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"PayPal payment creation failed: {str(e)}")

@api_router.post("/payments/paypal/execute")
async def execute_paypal_payment(payment_id: str, payer_id: str):
    """Execute/capture a PayPal payment after user approval"""
    try:
        payment = paypalrestsdk.Payment.find(payment_id)
        
        if payment.execute({"payer_id": payer_id}):
            # Update payment record
            await db.paypal_payments.update_one(
                {"paypal_payment_id": payment_id},
                {"$set": {
                    "status": "completed",
                    "payer_id": payer_id,
                    "executed_at": datetime.now(timezone.utc).isoformat()
                }}
            )
            
            # Get invoice_id from our records and mark invoice as paid
            payment_record = await db.paypal_payments.find_one({"paypal_payment_id": payment_id})
            if payment_record:
                await db.invoices.update_one(
                    {"id": payment_record["invoice_id"]},
                    {"$set": {
                        "status": "paid",
                        "paid_at": datetime.now(timezone.utc).isoformat(),
                        "payment_method": "paypal",
                        "paypal_payment_id": payment_id
                    }}
                )
            
            return {
                "status": "completed",
                "payment_id": payment_id,
                "message": "Payment successful"
            }
        else:
            await db.paypal_payments.update_one(
                {"paypal_payment_id": payment_id},
                {"$set": {"status": "failed", "error": payment.error}}
            )
            raise HTTPException(status_code=400, detail=f"PayPal execution failed: {payment.error}")
    except paypalrestsdk.ResourceNotFound:
        raise HTTPException(status_code=404, detail="Payment not found")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"PayPal execution failed: {str(e)}")

@api_router.get("/payments/paypal/status/{payment_id}")
async def get_paypal_payment_status(payment_id: str):
    """Get PayPal payment status"""
    try:
        payment = paypalrestsdk.Payment.find(payment_id)
        
        return {
            "payment_id": payment.id,
            "state": payment.state,
            "created_at": payment.create_time,
            "amount": payment.transactions[0].amount.total if payment.transactions else None,
            "currency": payment.transactions[0].amount.currency if payment.transactions else None
        }
    except paypalrestsdk.ResourceNotFound:
        raise HTTPException(status_code=404, detail="Payment not found")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/payments/config")
async def get_payment_config():
    """Get PayPal client ID for frontend"""
    return {
        "paypal_client_id": os.environ.get("PAYPAL_CLIENT_ID", ""),
        "stripe_enabled": True,
        "paypal_enabled": bool(os.environ.get("PAYPAL_CLIENT_ID"))
    }

# ============== DASHBOARD ROUTES ==============

@api_router.get("/dashboard/stats")
async def get_dashboard_stats(current_user: dict = Depends(get_current_user)):
    leads_count = await db.leads.count_documents({})
    bookings_count = await db.bookings.count_documents({})
    quiz_count = await db.quiz_results.count_documents({})
    
    # Get weekly data for charts
    now = datetime.now(timezone.utc)
    week_ago = now - timedelta(days=7)
    
    # Daily leads for the past week
    daily_leads = []
    daily_bookings = []
    for i in range(7):
        day = now - timedelta(days=6-i)
        day_start = day.replace(hour=0, minute=0, second=0, microsecond=0)
        day_end = day_start + timedelta(days=1)
        
        leads_day = await db.leads.count_documents({
            "created_at": {"$gte": day_start.isoformat(), "$lt": day_end.isoformat()}
        })
        bookings_day = await db.bookings.count_documents({
            "created_at": {"$gte": day_start.isoformat(), "$lt": day_end.isoformat()}
        })
        
        daily_leads.append({"day": day.strftime("%a"), "value": leads_day})
        daily_bookings.append({"day": day.strftime("%a"), "value": bookings_day})
    
    return {
        "total_leads": leads_count,
        "total_bookings": bookings_count,
        "total_quiz_completions": quiz_count,
        "conversion_rate": round((bookings_count / max(leads_count, 1)) * 100, 1),
        "daily_leads": daily_leads,
        "daily_bookings": daily_bookings
    }

@api_router.get("/dashboard/analytics")
async def get_analytics(current_user: dict = Depends(get_current_user)):
    """Comprehensive analytics for the dashboard"""
    now = datetime.now(timezone.utc)
    month_ago = now - timedelta(days=30)
    
    # Monthly totals
    monthly_leads = await db.leads.count_documents({
        "created_at": {"$gte": month_ago.isoformat()}
    })
    monthly_bookings = await db.bookings.count_documents({
        "created_at": {"$gte": month_ago.isoformat()}
    })
    monthly_quiz = await db.quiz_results.count_documents({
        "created_at": {"$gte": month_ago.isoformat()}
    })
    
    # Tier distribution
    tier_distribution = []
    for tier in ["starter", "growth", "scale"]:
        count = await db.quiz_results.count_documents({"tier": tier})
        tier_distribution.append({"tier": tier, "count": count})
    
    # Lead sources
    sources = ["quiz", "strategy_call", "onboarding", "direct"]
    source_distribution = []
    for source in sources:
        count = await db.leads.count_documents({"source": source})
        source_distribution.append({"source": source, "count": count})
    
    # Recent activity
    recent_leads = await db.leads.find({}, {"_id": 0}).sort("created_at", -1).limit(5).to_list(5)
    recent_bookings = await db.bookings.find({}, {"_id": 0}).sort("created_at", -1).limit(5).to_list(5)
    
    return {
        "monthly_summary": {
            "leads": monthly_leads,
            "bookings": monthly_bookings,
            "quiz_completions": monthly_quiz,
            "conversion_rate": round((monthly_bookings / max(monthly_leads, 1)) * 100, 1)
        },
        "tier_distribution": tier_distribution,
        "source_distribution": source_distribution,
        "recent_leads": recent_leads,
        "recent_bookings": recent_bookings
    }

# ============== CLIENT/USER MANAGEMENT ==============

class ClientStatus(BaseModel):
    status: str  # onboarding, building, live

class OnboardingItem(BaseModel):
    id: str
    title: str
    description: str
    status: str  # pending, submitted, approved
    category: str

@api_router.get("/client/profile")
async def get_client_profile(current_user: dict = Depends(get_current_user)):
    """Get client profile with status and system overview"""
    user_id = current_user["id"]
    
    # Get onboarding progress
    onboarding = await db.onboarding_progress.find_one({"user_id": user_id}, {"_id": 0})
    if not onboarding:
        # Create default onboarding checklist
        onboarding = {
            "user_id": user_id,
            "status": "onboarding",
            "checklist": [
                {"id": "business_info", "title": "Business Information", "description": "Basic details about your business", "status": "pending", "category": "info"},
                {"id": "branding", "title": "Branding Assets", "description": "Logo, colors, fonts", "status": "pending", "category": "branding"},
                {"id": "content", "title": "Content Inputs", "description": "About text, services, photos", "status": "pending", "category": "content"},
                {"id": "access", "title": "Access & Logins", "description": "Domain, hosting, social accounts", "status": "pending", "category": "access"},
                {"id": "approval", "title": "Final Approval", "description": "Review and approve to start build", "status": "pending", "category": "approval"}
            ],
            "progress": 0,
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.onboarding_progress.insert_one(onboarding)
    
    # Calculate progress
    completed = sum(1 for item in onboarding.get("checklist", []) if item["status"] == "approved")
    total = len(onboarding.get("checklist", []))
    progress = round((completed / max(total, 1)) * 100)
    
    # Get payment info
    payments = await db.payment_transactions.find(
        {"user_id": user_id}, {"_id": 0}
    ).to_list(100)
    
    return {
        "user": {
            "id": current_user["id"],
            "email": current_user["email"],
            "business_name": current_user["business_name"],
            "tier": current_user.get("tier", "growth")
        },
        "status": onboarding.get("status", "onboarding"),
        "onboarding": {
            "progress": progress,
            "checklist": onboarding.get("checklist", [])
        },
        "system": {
            "website": {"status": "building" if progress < 100 else "live", "included": True},
            "app": {"status": "pending", "included": current_user.get("tier") in ["growth", "scale"]},
            "social": {"status": "pending", "included": current_user.get("tier") in ["growth", "scale"]},
            "analytics": {"status": "active", "included": True}
        },
        "payments": payments
    }

@api_router.post("/client/onboarding/{item_id}")
async def update_onboarding_item(item_id: str, status: str, current_user: dict = Depends(get_current_user)):
    """Update onboarding checklist item status"""
    user_id = current_user["id"]
    
    result = await db.onboarding_progress.update_one(
        {"user_id": user_id, "checklist.id": item_id},
        {"$set": {"checklist.$.status": status, "updated_at": datetime.now(timezone.utc).isoformat()}}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Item not found")
    
    return {"status": "updated", "item_id": item_id, "new_status": status}

@api_router.get("/client/invoices")
async def get_client_invoices(current_user: dict = Depends(get_current_user)):
    """Get client payment history and upcoming charges"""
    user_id = current_user["id"]
    
    payments = await db.payment_transactions.find(
        {}, {"_id": 0}
    ).sort("created_at", -1).to_list(100)
    
    tier = current_user.get("tier", "growth")
    tier_info = PRICING_TIERS.get(tier, PRICING_TIERS["growth"])
    
    return {
        "payments": payments,
        "upcoming": {
            "monthly_charge": tier_info["monthly_cost"],
            "next_charge_date": (datetime.now(timezone.utc) + timedelta(days=30)).isoformat()
        },
        "plan": {
            "tier": tier,
            "name": tier_info["name"],
            "monthly_cost": tier_info["monthly_cost"]
        }
    }

# ============== REPORTS ==============

@api_router.get("/reports/monthly")
async def get_monthly_report(current_user: dict = Depends(get_current_user)):
    """Generate monthly growth report"""
    now = datetime.now(timezone.utc)
    month_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    prev_month_start = (month_start - timedelta(days=1)).replace(day=1)
    
    # Current month stats
    current_leads = await db.leads.count_documents({
        "created_at": {"$gte": month_start.isoformat()}
    })
    current_bookings = await db.bookings.count_documents({
        "created_at": {"$gte": month_start.isoformat()}
    })
    
    # Previous month stats
    prev_leads = await db.leads.count_documents({
        "created_at": {"$gte": prev_month_start.isoformat(), "$lt": month_start.isoformat()}
    })
    prev_bookings = await db.bookings.count_documents({
        "created_at": {"$gte": prev_month_start.isoformat(), "$lt": month_start.isoformat()}
    })
    
    # Calculate growth
    leads_growth = round(((current_leads - prev_leads) / max(prev_leads, 1)) * 100, 1)
    bookings_growth = round(((current_bookings - prev_bookings) / max(prev_bookings, 1)) * 100, 1)
    
    tier = current_user.get("tier", "growth")
    
    return {
        "period": now.strftime("%B %Y"),
        "summary": "Your SWAVE system performance this month",
        "results": {
            "leads": {"current": current_leads, "previous": prev_leads, "growth": leads_growth},
            "bookings": {"current": current_bookings, "previous": prev_bookings, "growth": bookings_growth},
            "conversion_rate": round((current_bookings / max(current_leads, 1)) * 100, 1)
        },
        "insights": [
            f"You captured {current_leads} new leads this month",
            f"Bookings {'increased' if bookings_growth >= 0 else 'decreased'} by {abs(bookings_growth)}%",
            "Your booking flow is optimized for conversions"
        ],
        "next_focus": [
            "Continue optimizing your booking page",
            "Consider adding more social proof",
            "Review analytics weekly for trends"
        ],
        "recommendation": {
            "show": tier != "scale",
            "message": f"To increase your results further, consider upgrading to {'Growth' if tier == 'starter' else 'Scale'}",
            "upgrade_tier": "growth" if tier == "starter" else "scale"
        }
    }

# ============== SUPPORT/MESSAGES ==============

class SupportMessage(BaseModel):
    subject: str
    message: str
    category: str = "general"

@api_router.post("/support/message")
async def send_support_message(msg: SupportMessage, current_user: dict = Depends(get_current_user)):
    """Send a support message"""
    message_doc = {
        "id": str(uuid.uuid4()),
        "user_id": current_user["id"],
        "user_email": current_user["email"],
        "business_name": current_user["business_name"],
        "subject": msg.subject,
        "message": msg.message,
        "category": msg.category,
        "status": "open",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.support_messages.insert_one(message_doc)
    
    return {"status": "sent", "message_id": message_doc["id"]}

@api_router.get("/support/messages")
async def get_support_messages(current_user: dict = Depends(get_current_user)):
    """Get user's support messages"""
    messages = await db.support_messages.find(
        {"user_id": current_user["id"]}, {"_id": 0}
    ).sort("created_at", -1).to_list(50)
    
    return {"messages": messages}

# ============== CLIENT CONTENT ROUTES ==============

class ContentFeedback(BaseModel):
    feedback: str

@api_router.get("/client/content")
async def get_client_content(current_user: dict = Depends(get_current_user)):
    """Get content posts for the authenticated client"""
    posts = await db.content_posts.find(
        {"client_id": current_user["id"]}, {"_id": 0}
    ).sort("created_at", -1).to_list(100)
    
    return {"posts": posts}

@api_router.post("/client/content/{post_id}/approve")
async def approve_content_post(post_id: str, current_user: dict = Depends(get_current_user)):
    """Client approves a content post"""
    # Verify post belongs to client
    post = await db.content_posts.find_one({"id": post_id, "client_id": current_user["id"]})
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
    
    result = await db.content_posts.update_one(
        {"id": post_id},
        {"$set": {
            "status": "approved",
            "approved_by": current_user["id"],
            "approved_at": datetime.now(timezone.utc).isoformat()
        }}
    )
    
    return {"status": "approved", "message": "Post approved successfully"}

@api_router.post("/client/content/{post_id}/feedback")
async def submit_content_feedback(post_id: str, feedback: ContentFeedback, current_user: dict = Depends(get_current_user)):
    """Client requests changes to a content post"""
    # Verify post belongs to client
    post = await db.content_posts.find_one({"id": post_id, "client_id": current_user["id"]})
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
    
    result = await db.content_posts.update_one(
        {"id": post_id},
        {"$set": {
            "client_feedback": feedback.feedback,
            "feedback_at": datetime.now(timezone.utc).isoformat(),
            "status": "draft"  # Move back to draft for revision
        }}
    )
    
    return {"status": "feedback_submitted", "message": "Feedback sent to SWAVE team"}

# ============== CLIENT ASSET UPLOAD ==============

@api_router.post("/client/assets/upload")
async def upload_client_asset(
    file: UploadFile = File(...),
    asset_type: str = Form("general"),  # logo, photo, video, document, general
    current_user: dict = Depends(get_current_user)
):
    """Client uploads brand assets during onboarding"""
    # Validate file type based on asset type
    image_types = ["image/jpeg", "image/png", "image/gif", "image/webp", "image/svg+xml"]
    video_types = ["video/mp4", "video/quicktime", "video/mpeg", "video/webm"]
    document_types = ["application/pdf", "application/msword", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"]
    
    allowed_types = image_types + video_types + document_types
    
    if file.content_type not in allowed_types:
        raise HTTPException(status_code=400, detail=f"File type {file.content_type} not allowed")
    
    # Size limits: 2GB for videos, 200MB for images/documents
    is_video = file.content_type in video_types
    max_size = 2 * 1024 * 1024 * 1024 if is_video else 200 * 1024 * 1024  # 2GB for videos, 200MB for images
    
    contents = await file.read()
    if len(contents) > max_size:
        raise HTTPException(status_code=400, detail=f"File too large (max {'2GB' if is_video else '200MB'})")
    
    # Save to client-specific folder
    client_folder = UPLOADS_DIR / "clients" / current_user["id"]
    client_folder.mkdir(parents=True, exist_ok=True)
    
    ext = file.filename.split(".")[-1] if "." in file.filename else "bin"
    filename = f"{asset_type}_{uuid.uuid4()}.{ext}"
    file_path = client_folder / filename
    
    with open(file_path, "wb") as f:
        f.write(contents)
    
    # Store metadata
    asset_doc = {
        "id": str(uuid.uuid4()),
        "client_id": current_user["id"],
        "filename": filename,
        "original_name": file.filename,
        "asset_type": asset_type,
        "content_type": file.content_type,
        "size": len(contents),
        "uploaded_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.client_assets.insert_one(asset_doc)
    
    backend_url = os.environ.get("BACKEND_URL", "")
    asset_url = f"{backend_url}/uploads/clients/{current_user['id']}/{filename}"
    
    return {
        "id": asset_doc["id"],
        "url": asset_url,
        "filename": filename,
        "asset_type": asset_type,
        "size": len(contents)
    }

@api_router.get("/client/assets")
async def get_client_assets(current_user: dict = Depends(get_current_user)):
    """Get all assets uploaded by the client"""
    assets = await db.client_assets.find(
        {"client_id": current_user["id"]},
        {"_id": 0}
    ).sort("uploaded_at", -1).to_list(100)
    
    return {"assets": assets}

@api_router.delete("/client/assets/{asset_id}")
async def delete_client_asset(asset_id: str, current_user: dict = Depends(get_current_user)):
    """Delete a client asset"""
    asset = await db.client_assets.find_one({"id": asset_id, "client_id": current_user["id"]})
    if not asset:
        raise HTTPException(status_code=404, detail="Asset not found")
    
    # Delete file
    file_path = UPLOADS_DIR / "clients" / current_user["id"] / asset["filename"]
    if file_path.exists():
        file_path.unlink()
    
    await db.client_assets.delete_one({"id": asset_id})
    return {"status": "deleted"}

@api_router.get("/admin/clients/{client_id}/assets")
async def get_client_assets_admin(client_id: str, admin: dict = Depends(get_current_user)):
    """Admin view of client assets"""
    if admin.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    
    assets = await db.client_assets.find(
        {"client_id": client_id},
        {"_id": 0}
    ).sort("uploaded_at", -1).to_list(100)
    
    return {"assets": assets}

# ============== CLIENT SETTINGS & NOTIFICATIONS ==============

@api_router.get("/client/notifications")
async def get_client_notifications(current_user: dict = Depends(get_current_user)):
    """Get notifications for client"""
    notifications = []
    
    # Check for pending content approvals
    pending_content = await db.content_posts.count_documents({
        "client_id": current_user["id"],
        "status": "pending_review"
    })
    if pending_content > 0:
        notifications.append({
            "id": "pending-content",
            "type": "approval",
            "title": f"{pending_content} post(s) need your approval",
            "message": "Review and approve content before it's scheduled",
            "created_at": datetime.now(timezone.utc).isoformat()
        })
    
    # Check for upcoming invoices
    upcoming = await db.invoices.find_one({
        "client_id": current_user["id"],
        "status": "pending"
    }, {"_id": 0})
    if upcoming:
        notifications.append({
            "id": "upcoming-invoice",
            "type": "payment",
            "title": "Invoice pending",
            "message": f"You have an outstanding invoice for EC${upcoming.get('amount', 0)}",
            "created_at": datetime.now(timezone.utc).isoformat()
        })
    
    # Check onboarding status
    onboarding = await db.onboarding_progress.find_one({"user_id": current_user["id"]})
    if onboarding and onboarding.get("progress", 0) < 80:
        notifications.append({
            "id": "complete-onboarding",
            "type": "system",
            "title": "Complete your onboarding",
            "message": f"Your onboarding is {onboarding.get('progress', 0)}% complete",
            "created_at": datetime.now(timezone.utc).isoformat()
        })
    
    # Get stored notifications
    stored = await db.client_notifications.find(
        {"user_id": current_user["id"]},
        {"_id": 0}
    ).sort("created_at", -1).limit(10).to_list(10)
    
    notifications.extend(stored)
    
    return {"notifications": notifications}

@api_router.delete("/client/notifications/{notif_id}")
async def dismiss_client_notification(notif_id: str, current_user: dict = Depends(get_current_user)):
    """Dismiss a client notification"""
    await db.client_notifications.delete_one({"id": notif_id, "user_id": current_user["id"]})
    return {"status": "dismissed"}

@api_router.put("/client/settings/auto-pay")
async def update_auto_pay(enabled: bool, current_user: dict = Depends(get_current_user)):
    """Update auto-pay setting for client"""
    await db.users.update_one(
        {"id": current_user["id"]},
        {"$set": {"auto_pay": enabled, "updated_at": datetime.now(timezone.utc).isoformat()}}
    )
    return {"status": "updated", "auto_pay": enabled}

@api_router.post("/payments/upgrade")
async def upgrade_plan(tier: str = "scale", current_user: dict = Depends(get_current_user)):
    """Request plan upgrade - creates a checkout session or notifies admin"""
    valid_tiers = ["growth", "scale"]
    if tier not in valid_tiers:
        raise HTTPException(status_code=400, detail=f"Invalid tier. Must be one of: {valid_tiers}")
    
    # Create upgrade request record
    upgrade_doc = {
        "id": str(uuid.uuid4()),
        "user_id": current_user["id"],
        "user_email": current_user["email"],
        "current_tier": current_user.get("tier", "starter"),
        "requested_tier": tier,
        "status": "pending",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.upgrade_requests.insert_one(upgrade_doc)
    
    # Create notification for admin
    admin_notif = {
        "id": str(uuid.uuid4()),
        "type": "upgrade_request",
        "title": f"Upgrade request from {current_user.get('business_name', current_user['email'])}",
        "message": f"Requesting upgrade to {tier.title()} plan",
        "user_id": None,  # For all admins
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.notifications.insert_one(admin_notif)
    
    # Update user's requested tier
    await db.users.update_one(
        {"id": current_user["id"]},
        {"$set": {"requested_tier": tier, "upgrade_requested_at": datetime.now(timezone.utc).isoformat()}}
    )
    
    return {
        "status": "upgrade_requested",
        "message": f"Your upgrade request to {tier.title()} has been submitted. Our team will contact you shortly.",
        "request_id": upgrade_doc["id"]
    }

# ============== ADMIN ROUTES ==============

async def require_admin(current_user: dict = Depends(get_current_user)):
    """Verify user is admin"""
    if current_user.get("role") != "admin" and not current_user.get("is_admin"):
        raise HTTPException(status_code=403, detail="Admin access required")
    return current_user

async def require_team_member(current_user: dict = Depends(get_current_user)):
    """Require user to be an admin or team member"""
    valid_roles = ["admin", "content_manager", "account_manager", "viewer"]
    if not current_user.get("is_admin") and current_user.get("role") not in valid_roles:
        raise HTTPException(status_code=403, detail="Team access required")
    return current_user

def require_permission(permission: str):
    """Dependency factory to require specific permission"""
    async def permission_checker(current_user: dict = Depends(require_team_member)):
        user_role = current_user.get("role", "user")
        if not has_permission(user_role, permission):
            raise HTTPException(
                status_code=403, 
                detail=f"Permission '{permission}' required. Your role: {user_role}"
            )
        return current_user
    return permission_checker

# Content/Post Models
class ContentPost(BaseModel):
    client_id: str
    title: str
    content: str
    platform: str  # instagram, facebook, etc
    scheduled_date: Optional[str] = None
    status: str = "draft"  # draft, pending_review, approved, scheduled, published
    media_urls: List[str] = []

class ContentPostUpdate(BaseModel):
    title: Optional[str] = None
    content: Optional[str] = None
    platform: Optional[str] = None
    scheduled_date: Optional[str] = None
    status: Optional[str] = None
    media_urls: Optional[List[str]] = None
    client_feedback: Optional[str] = None

@api_router.get("/admin/clients")
async def get_all_clients(admin: dict = Depends(require_admin)):
    """Get all clients for admin"""
    clients = await db.users.find({"role": {"$ne": "admin"}}, {"_id": 0, "password_hash": 0}).to_list(1000)
    
    # Enrich with onboarding status and recent activity
    enriched_clients = []
    for client in clients:
        onboarding = await db.onboarding_progress.find_one({"user_id": client["id"]}, {"_id": 0})
        lead = await db.leads.find_one({"email": client["email"]}, {"_id": 0})
        
        enriched_clients.append({
            **client,
            "status": onboarding.get("status", "new") if onboarding else "new",
            "onboarding_progress": onboarding.get("progress", 0) if onboarding else 0,
            "tier": lead.get("tier") if lead else client.get("tier"),
            "source": lead.get("source") if lead else "direct"
        })
    
    return {"clients": enriched_clients}

@api_router.get("/admin/clients/{client_id}")
async def get_client_details(client_id: str, admin: dict = Depends(require_admin)):
    """Get detailed client info"""
    client = await db.users.find_one({"id": client_id}, {"_id": 0, "password_hash": 0})
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")
    
    onboarding = await db.onboarding_progress.find_one({"user_id": client_id}, {"_id": 0})
    lead = await db.leads.find_one({"email": client["email"]}, {"_id": 0})
    payments = await db.payment_transactions.find({"user_id": client_id}, {"_id": 0}).to_list(100)
    messages = await db.support_messages.find({"user_id": client_id}, {"_id": 0}).to_list(50)
    posts = await db.content_posts.find({"client_id": client_id}, {"_id": 0}).sort("created_at", -1).to_list(100)
    
    return {
        "client": client,
        "onboarding": onboarding,
        "lead_info": lead,
        "payments": payments,
        "messages": messages,
        "posts": posts
    }

@api_router.put("/admin/clients/{client_id}/status")
async def update_client_status(client_id: str, status: str, admin: dict = Depends(require_admin)):
    """Update client status (onboarding, building, live)"""
    result = await db.onboarding_progress.update_one(
        {"user_id": client_id},
        {"$set": {"status": status, "updated_at": datetime.now(timezone.utc).isoformat()}},
        upsert=True
    )
    return {"status": "updated", "new_status": status}

@api_router.get("/admin/leads")
async def get_all_leads(admin: dict = Depends(require_admin)):
    """Get all leads for admin"""
    leads = await db.leads.find({}, {"_id": 0}).sort("created_at", -1).to_list(1000)
    return {"leads": leads}

@api_router.get("/admin/bookings")
async def get_all_bookings(admin: dict = Depends(require_admin)):
    """Get all bookings for admin"""
    bookings = await db.bookings.find({}, {"_id": 0}).sort("created_at", -1).to_list(1000)
    return {"bookings": bookings}

@api_router.get("/admin/quiz-results")
async def get_all_quiz_results(admin: dict = Depends(require_admin)):
    """Get all quiz results for admin"""
    results = await db.quiz_results.find({}, {"_id": 0}).sort("created_at", -1).to_list(1000)
    return {"results": results}

@api_router.get("/admin/messages")
async def get_all_support_messages(admin: dict = Depends(require_admin)):
    """Get all support messages for admin"""
    messages = await db.support_messages.find({}, {"_id": 0}).sort("created_at", -1).to_list(500)
    return {"messages": messages}

@api_router.put("/admin/messages/{message_id}/reply")
async def reply_to_message(message_id: str, reply: str, admin: dict = Depends(require_admin)):
    """Reply to a support message"""
    result = await db.support_messages.update_one(
        {"id": message_id},
        {"$set": {
            "admin_reply": reply,
            "replied_by": admin["id"],
            "replied_at": datetime.now(timezone.utc).isoformat(),
            "status": "replied"
        }}
    )
    return {"status": "replied"}

# Content Management
@api_router.post("/admin/content")
async def create_content_post(post: ContentPost, admin: dict = Depends(require_admin)):
    """Create a content post for a client"""
    post_doc = {
        "id": str(uuid.uuid4()),
        "client_id": post.client_id,
        "title": post.title,
        "content": post.content,
        "platform": post.platform,
        "scheduled_date": post.scheduled_date,
        "status": post.status,
        "media_urls": post.media_urls,
        "created_by": admin["id"],
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.content_posts.insert_one(post_doc)
    post_doc.pop("_id", None)
    
    return post_doc

@api_router.get("/admin/content")
async def get_all_content(admin: dict = Depends(require_admin)):
    """Get all content posts"""
    posts = await db.content_posts.find({}, {"_id": 0}).sort("created_at", -1).to_list(500)
    return {"posts": posts}

@api_router.get("/admin/content/client/{client_id}")
async def get_client_content(client_id: str, admin: dict = Depends(require_admin)):
    """Get content for specific client"""
    posts = await db.content_posts.find({"client_id": client_id}, {"_id": 0}).sort("created_at", -1).to_list(100)
    return {"posts": posts}

@api_router.put("/admin/content/{post_id}")
async def update_content_post(post_id: str, update: ContentPostUpdate, admin: dict = Depends(require_admin)):
    """Update a content post"""
    update_data = {k: v for k, v in update.model_dump().items() if v is not None}
    update_data["updated_at"] = datetime.now(timezone.utc).isoformat()
    update_data["updated_by"] = admin["id"]
    
    await db.content_posts.update_one({"id": post_id}, {"$set": update_data})
    return {"status": "updated"}

@api_router.delete("/admin/content/{post_id}")
async def delete_content_post(post_id: str, admin: dict = Depends(require_admin)):
    """Delete a content post"""
    await db.content_posts.delete_one({"id": post_id})
    return {"status": "deleted"}

# Client content view (for clients to see their posts)
@api_router.get("/client/content")
async def get_my_content(current_user: dict = Depends(get_current_user)):
    """Get content posts for current client"""
    posts = await db.content_posts.find(
        {"client_id": current_user["id"]}, 
        {"_id": 0}
    ).sort("created_at", -1).to_list(100)
    return {"posts": posts}

@api_router.post("/client/content/{post_id}/feedback")
async def submit_content_feedback(post_id: str, feedback: str, current_user: dict = Depends(get_current_user)):
    """Submit feedback on a content post"""
    await db.content_posts.update_one(
        {"id": post_id, "client_id": current_user["id"]},
        {"$set": {
            "client_feedback": feedback,
            "feedback_at": datetime.now(timezone.utc).isoformat(),
            "status": "pending_review"
        }}
    )
    return {"status": "feedback_submitted"}

@api_router.post("/client/content/{post_id}/approve")
async def approve_content(post_id: str, current_user: dict = Depends(get_current_user)):
    """Client approves content for publishing"""
    await db.content_posts.update_one(
        {"id": post_id, "client_id": current_user["id"]},
        {"$set": {
            "status": "approved",
            "approved_at": datetime.now(timezone.utc).isoformat()
        }}
    )
    return {"status": "approved"}

# Admin Stats/Overview
@api_router.get("/admin/stats")
async def get_admin_stats(admin: dict = Depends(require_admin)):
    """Get admin dashboard stats"""
    total_clients = await db.users.count_documents({"role": {"$ne": "admin"}})
    total_leads = await db.leads.count_documents({})
    total_bookings = await db.bookings.count_documents({})
    pending_messages = await db.support_messages.count_documents({"status": "open"})
    
    # Clients by status
    onboarding_count = await db.onboarding_progress.count_documents({"status": "onboarding"})
    building_count = await db.onboarding_progress.count_documents({"status": "building"})
    live_count = await db.onboarding_progress.count_documents({"status": "live"})
    
    # Content stats
    pending_posts = await db.content_posts.count_documents({"status": "pending_review"})
    scheduled_posts = await db.content_posts.count_documents({"status": "scheduled"})
    
    # Recent activity
    recent_leads = await db.leads.find({}, {"_id": 0}).sort("created_at", -1).limit(5).to_list(5)
    recent_messages = await db.support_messages.find({}, {"_id": 0}).sort("created_at", -1).limit(5).to_list(5)
    
    return {
        "totals": {
            "clients": total_clients,
            "leads": total_leads,
            "bookings": total_bookings,
            "pending_messages": pending_messages
        },
        "client_status": {
            "onboarding": onboarding_count,
            "building": building_count,
            "live": live_count
        },
        "content": {
            "pending_review": pending_posts,
            "scheduled": scheduled_posts
        },
        "recent_leads": recent_leads,
        "recent_messages": recent_messages
    }

# Create admin user endpoint (one-time setup)
@api_router.post("/admin/setup")
async def setup_admin(email: str, password: str, secret: str):
    """One-time admin setup - requires secret key"""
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
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.users.insert_one(user_doc)
    
    return {"status": "admin_created", "email": email}

# ============== FILE UPLOAD ==============

# Max file size: 2GB for videos, 200MB for images
MAX_VIDEO_SIZE = 2 * 1024 * 1024 * 1024  # 2GB
MAX_IMAGE_SIZE = 200 * 1024 * 1024   # 200MB

@api_router.post("/upload/media")
async def upload_media(
    request: Request,
    file: UploadFile = File(...),
    admin: dict = Depends(require_admin)
):
    """Upload media file for content posts - supports up to 2GB for videos, 200MB for images"""
    # Validate file type
    image_types = ["image/jpeg", "image/png", "image/gif", "image/webp"]
    video_types = ["video/mp4", "video/quicktime", "video/mpeg", "video/webm", "video/avi"]
    allowed_types = image_types + video_types
    
    if file.content_type not in allowed_types:
        raise HTTPException(status_code=400, detail=f"File type {file.content_type} not allowed. Supported: images (JPEG, PNG, GIF, WebP) and videos (MP4, MOV, MPEG, WebM, AVI)")
    
    # Determine max size based on file type
    is_video = file.content_type in video_types
    max_size = MAX_VIDEO_SIZE if is_video else MAX_IMAGE_SIZE
    max_size_label = "2GB" if is_video else "200MB"
    
    # Read file in chunks to handle large files
    contents = await file.read()
    if len(contents) > max_size:
        raise HTTPException(status_code=400, detail=f"File too large (max {max_size_label} for {'videos' if is_video else 'images'})")
    
    # Generate unique filename
    ext = file.filename.split(".")[-1] if "." in file.filename else ("mp4" if is_video else "jpg")
    filename = f"{uuid.uuid4()}.{ext}"
    file_path = UPLOADS_DIR / filename
    
    # Save file
    with open(file_path, "wb") as f:
        f.write(contents)
    
    # Store metadata in DB
    media_doc = {
        "id": str(uuid.uuid4()),
        "filename": filename,
        "original_name": file.filename,
        "content_type": file.content_type,
        "size": len(contents),
        "is_video": is_video,
        "uploaded_by": admin["id"],
        "uploaded_at": datetime.now(timezone.utc).isoformat(),
        "expires_at": (datetime.now(timezone.utc) + timedelta(days=90)).isoformat(),  # 3 months retention
        "saved_permanently": False
    }
    await db.media_files.insert_one(media_doc)
    
    # Build the full URL using request base URL
    # Extract base URL from request (handles both http and https)
    base_url = str(request.base_url).rstrip('/')
    # If behind a proxy, use the forwarded host
    forwarded_host = request.headers.get("x-forwarded-host")
    forwarded_proto = request.headers.get("x-forwarded-proto", "https")
    if forwarded_host:
        base_url = f"{forwarded_proto}://{forwarded_host}"
    
    media_url = f"{base_url}/uploads/{filename}"
    
    return {
        "id": media_doc["id"],
        "url": media_url,
        "filename": filename,
        "content_type": file.content_type,
        "size": len(contents),
        "is_video": is_video
    }

@api_router.post("/upload/media/{media_id}/save")
async def save_media_permanently(media_id: str, admin: dict = Depends(require_admin)):
    """Mark media as permanently saved (won't be auto-deleted)"""
    result = await db.media_files.update_one(
        {"id": media_id},
        {"$set": {"saved_permanently": True, "expires_at": None}}
    )
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Media not found")
    return {"status": "saved_permanently"}

@api_router.delete("/upload/media/{media_id}")
async def delete_media(media_id: str, admin: dict = Depends(require_admin)):
    """Delete a media file"""
    media = await db.media_files.find_one({"id": media_id})
    if not media:
        raise HTTPException(status_code=404, detail="Media not found")
    
    # Delete file from disk
    file_path = UPLOADS_DIR / media["filename"]
    if file_path.exists():
        file_path.unlink()
    
    # Delete from DB
    await db.media_files.delete_one({"id": media_id})
    return {"status": "deleted"}

@api_router.get("/admin/storage")
async def get_storage_stats(admin: dict = Depends(require_admin)):
    """Get storage usage statistics"""
    # Count files and total size
    all_media = await db.media_files.find({}, {"_id": 0}).to_list(10000)
    
    total_files = len(all_media)
    total_size = sum(m.get("size", 0) for m in all_media)
    permanent_files = len([m for m in all_media if m.get("saved_permanently")])
    expiring_files = total_files - permanent_files
    
    # Get files expiring soon (within 7 days)
    soon = (datetime.now(timezone.utc) + timedelta(days=7)).isoformat()
    expiring_soon = len([m for m in all_media if not m.get("saved_permanently") and m.get("expires_at", "") < soon])
    
    # Get recent cleanup logs
    cleanup_logs = await db.system_logs.find(
        {"type": "media_cleanup"}, {"_id": 0}
    ).sort("timestamp", -1).limit(10).to_list(10)
    
    return {
        "total_files": total_files,
        "total_size_bytes": total_size,
        "total_size_mb": round(total_size / (1024 * 1024), 2),
        "permanent_files": permanent_files,
        "expiring_files": expiring_files,
        "expiring_within_7_days": expiring_soon,
        "recent_cleanups": cleanup_logs
    }

@api_router.post("/admin/storage/cleanup")
async def manual_cleanup(admin: dict = Depends(require_admin)):
    """Manually trigger media cleanup"""
    now = datetime.now(timezone.utc).isoformat()
    
    expired = await db.media_files.find({
        "saved_permanently": False,
        "expires_at": {"$lt": now}
    }).to_list(1000)
    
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
    
    # Log cleanup
    if deleted_count > 0:
        await db.system_logs.insert_one({
            "type": "media_cleanup",
            "trigger": "manual",
            "triggered_by": admin["id"],
            "deleted_count": deleted_count,
            "size_freed_bytes": total_size_freed,
            "timestamp": datetime.now(timezone.utc).isoformat()
        })
    
    return {
        "status": "cleanup_complete",
        "deleted_count": deleted_count,
        "size_freed_mb": round(total_size_freed / (1024 * 1024), 2)
    }

@api_router.get("/admin/media")
async def get_all_media(admin: dict = Depends(require_admin)):
    """Get all media files for management"""
    media = await db.media_files.find({}, {"_id": 0}).sort("uploaded_at", -1).to_list(500)
    return {"media": media}

# ============== NOTIFICATIONS SYSTEM ==============

class NotificationCreate(BaseModel):
    title: str
    message: str
    type: str = "info"  # info, warning, success, error
    link: Optional[str] = None
    user_id: Optional[str] = None  # None = all admins

@api_router.get("/admin/notifications")
async def get_notifications(admin: dict = Depends(require_admin)):
    """Get notifications for admin"""
    # System-generated notifications from various events
    notifications = []
    
    # Pending approvals notification
    pending_count = await db.content_posts.count_documents({"status": "pending_review"})
    if pending_count > 0:
        notifications.append({
            "id": "pending-approvals",
            "type": "warning",
            "title": f"{pending_count} post(s) pending approval",
            "message": "Clients are waiting for content to be approved",
            "link": "/admin?tab=approvals",
            "created_at": datetime.now(timezone.utc).isoformat()
        })
    
    # Unanswered messages
    unanswered = await db.support_messages.count_documents({"status": "open"})
    if unanswered > 0:
        notifications.append({
            "id": "unanswered-messages",
            "type": "info",
            "title": f"{unanswered} unanswered message(s)",
            "message": "Clients are waiting for support responses",
            "link": "/admin?tab=messages",
            "created_at": datetime.now(timezone.utc).isoformat()
        })
    
    # Failed posts
    failed = await db.content_posts.count_documents({"status": "failed"})
    if failed > 0:
        notifications.append({
            "id": "failed-posts",
            "type": "error",
            "title": f"{failed} failed post(s)",
            "message": "Some posts failed to publish",
            "link": "/admin?tab=content",
            "created_at": datetime.now(timezone.utc).isoformat()
        })
    
    # New leads in last 24 hours
    yesterday = (datetime.now(timezone.utc) - timedelta(days=1)).isoformat()
    new_leads = await db.leads.count_documents({"created_at": {"$gt": yesterday}})
    if new_leads > 0:
        notifications.append({
            "id": "new-leads",
            "type": "success",
            "title": f"{new_leads} new lead(s) in 24h",
            "message": "Check your leads dashboard",
            "link": "/admin?tab=clients",
            "created_at": datetime.now(timezone.utc).isoformat()
        })
    
    # Get stored notifications
    stored = await db.notifications.find(
        {"$or": [{"user_id": admin["id"]}, {"user_id": None}]},
        {"_id": 0}
    ).sort("created_at", -1).limit(20).to_list(20)
    
    notifications.extend(stored)
    
    return {"notifications": notifications}

@api_router.post("/admin/notifications")
async def create_notification(notification: NotificationCreate, admin: dict = Depends(require_admin)):
    """Create a manual notification"""
    notif_doc = {
        "id": str(uuid.uuid4()),
        **notification.model_dump(),
        "created_by": admin["id"],
        "created_at": datetime.now(timezone.utc).isoformat(),
        "read": False
    }
    await db.notifications.insert_one(notif_doc)
    return {"status": "created", "id": notif_doc["id"]}

@api_router.put("/admin/notifications/{notif_id}/read")
async def mark_notification_read(notif_id: str, admin: dict = Depends(require_admin)):
    """Mark notification as read"""
    await db.notifications.update_one(
        {"id": notif_id},
        {"$set": {"read": True, "read_at": datetime.now(timezone.utc).isoformat()}}
    )
    return {"status": "marked_read"}

@api_router.delete("/admin/notifications/{notif_id}")
async def dismiss_notification(notif_id: str, admin: dict = Depends(require_admin)):
    """Dismiss/delete a notification"""
    await db.notifications.delete_one({"id": notif_id})
    return {"status": "dismissed"}

# ============== TEAM MANAGEMENT ==============

class TeamMemberInvite(BaseModel):
    email: EmailStr
    role: str = "content_manager"  # content_manager, designer, analyst, admin
    name: Optional[str] = None

@api_router.get("/admin/team")
async def get_team_members(admin: dict = Depends(require_admin)):
    """Get all team members"""
    # Get all users with admin-related roles
    team = await db.users.find(
        {"role": {"$in": ["admin", "content_manager", "designer", "analyst"]}},
        {"_id": 0, "password_hash": 0}
    ).to_list(100)
    
    # Get pending invites
    invites = await db.team_invites.find(
        {"status": "pending"},
        {"_id": 0}
    ).to_list(100)
    
    return {"team": team, "pending_invites": invites}

@api_router.post("/admin/team/invite")
async def invite_team_member(invite: TeamMemberInvite, admin: dict = Depends(require_admin)):
    """Send team member invitation"""
    # Check if already invited or exists
    existing_user = await db.users.find_one({"email": invite.email})
    if existing_user:
        raise HTTPException(status_code=400, detail="User already exists")
    
    existing_invite = await db.team_invites.find_one({"email": invite.email, "status": "pending"})
    if existing_invite:
        raise HTTPException(status_code=400, detail="Invitation already sent")
    
    # Create invite token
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
    
    # Send invitation email
    invite_link = f"{FRONTEND_URL}/join-team?token={invite_token}"
    send_team_invite_email(
        to_email=invite.email,
        inviter_name=admin.get("business_name", admin["email"]),
        role=invite.role,
        invite_link=invite_link
    )
    
    return {
        "status": "invited",
        "invite_id": invite_doc["id"],
        "invite_link": invite_link,
        "expires_at": invite_doc["expires_at"]
    }

@api_router.delete("/admin/team/invite/{invite_id}")
async def cancel_team_invite(invite_id: str, admin: dict = Depends(require_admin)):
    """Cancel a pending invitation"""
    await db.team_invites.delete_one({"id": invite_id})
    return {"status": "cancelled"}

@api_router.put("/admin/team/{user_id}/role")
async def update_team_member_role(user_id: str, role: str, admin: dict = Depends(require_admin)):
    """Update team member role"""
    valid_roles = ["admin", "content_manager", "designer", "analyst"]
    if role not in valid_roles:
        raise HTTPException(status_code=400, detail=f"Invalid role. Must be one of: {valid_roles}")
    
    await db.users.update_one(
        {"id": user_id},
        {"$set": {"role": role, "updated_at": datetime.now(timezone.utc).isoformat()}}
    )
    return {"status": "updated"}

@api_router.delete("/admin/team/{user_id}")
async def remove_team_member(user_id: str, admin: dict = Depends(require_admin)):
    """Remove a team member"""
    # Prevent removing yourself
    if user_id == admin["id"]:
        raise HTTPException(status_code=400, detail="Cannot remove yourself")
    
    await db.users.delete_one({"id": user_id, "role": {"$ne": "client"}})
    return {"status": "removed"}

# Accept team invite (public endpoint)
@api_router.post("/team/join")
async def accept_team_invite(token: str, password: str, name: Optional[str] = None):
    """Accept team invitation and create account"""
    invite = await db.team_invites.find_one({"token": token, "status": "pending"})
    if not invite:
        raise HTTPException(status_code=404, detail="Invalid or expired invitation")
    
    # Check if expired
    if datetime.fromisoformat(invite["expires_at"].replace("Z", "+00:00")) < datetime.now(timezone.utc):
        raise HTTPException(status_code=400, detail="Invitation has expired")
    
    # Create user
    user_id = str(uuid.uuid4())
    user_doc = {
        "id": user_id,
        "email": invite["email"],
        "password_hash": hash_password(password),
        "business_name": name or invite.get("name") or "Team Member",
        "role": invite["role"],
        "is_admin": invite["role"] == "admin",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.users.insert_one(user_doc)
    
    # Mark invite as accepted
    await db.team_invites.update_one(
        {"id": invite["id"]},
        {"$set": {"status": "accepted", "accepted_at": datetime.now(timezone.utc).isoformat()}}
    )
    
    # Generate token
    access_token = create_token(user_id, invite["email"], is_admin=invite["role"] == "admin", role=invite["role"])
    
    return {
        "status": "joined",
        "access_token": access_token,
        "user": {
            "id": user_id,
            "email": invite["email"],
            "role": invite["role"]
        }
    }

@api_router.get("/admin/roles")
async def get_team_roles(admin: dict = Depends(require_team_member)):
    """Get available team roles and their permissions"""
    return {
        "roles": [
            {
                "id": role_id,
                "label": role_config["label"],
                "permissions": role_config["permissions"]
            }
            for role_id, role_config in TEAM_ROLES.items()
        ]
    }

@api_router.get("/admin/permissions")
async def check_user_permissions(current_user: dict = Depends(require_team_member)):
    """Get current user's permissions"""
    user_role = current_user.get("role", "user")
    role_config = TEAM_ROLES.get(user_role, {"label": "User", "permissions": []})
    
    return {
        "user_id": current_user["id"],
        "role": user_role,
        "role_label": role_config.get("label", user_role.title()),
        "permissions": role_config.get("permissions", []),
        "is_admin": current_user.get("is_admin", False)
    }

# ============== INVOICING ==============

class InvoiceCreate(BaseModel):
    client_id: str
    amount: float
    currency: str = "XCD"
    description: str
    type: str = "monthly"  # onboarding, build_deposit, monthly, addon, campaign
    due_date: Optional[str] = None
    line_items: Optional[List[Dict[str, Any]]] = None

@api_router.get("/admin/invoices")
async def get_all_invoices(admin: dict = Depends(require_admin)):
    """Get all invoices"""
    invoices = await db.invoices.find({}, {"_id": 0}).sort("created_at", -1).to_list(500)
    return {"invoices": invoices}

@api_router.post("/admin/invoices")
async def create_invoice(invoice: InvoiceCreate, admin: dict = Depends(require_admin)):
    """Create a new invoice"""
    # Get client info
    client = await db.users.find_one({"id": invoice.client_id}, {"_id": 0, "password_hash": 0})
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")
    
    invoice_number = f"SWAVE-{datetime.now().strftime('%Y%m%d')}-{str(uuid.uuid4())[:4].upper()}"
    
    invoice_doc = {
        "id": str(uuid.uuid4()),
        "invoice_number": invoice_number,
        "client_id": invoice.client_id,
        "client_email": client["email"],
        "client_name": client.get("business_name", client["email"]),
        "amount": invoice.amount,
        "currency": invoice.currency,
        "description": invoice.description,
        "type": invoice.type,
        "due_date": invoice.due_date or (datetime.now(timezone.utc) + timedelta(days=14)).isoformat(),
        "line_items": invoice.line_items or [{"description": invoice.description, "amount": invoice.amount}],
        "status": "pending",
        "created_by": admin["id"],
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.invoices.insert_one(invoice_doc)
    invoice_doc.pop("_id", None)
    
    # Send invoice email to client
    due_date_formatted = datetime.fromisoformat(invoice_doc["due_date"].replace("Z", "+00:00")).strftime("%B %d, %Y")
    send_invoice_email(
        to_email=client["email"],
        client_name=client.get("business_name", client["email"]),
        invoice_number=invoice_number,
        amount=invoice.amount,
        currency=invoice.currency,
        due_date=due_date_formatted,
        description=invoice.description
    )
    
    return invoice_doc

@api_router.put("/admin/invoices/{invoice_id}/status")
async def update_invoice_status(invoice_id: str, status: str, admin: dict = Depends(require_admin)):
    """Update invoice status"""
    valid_statuses = ["pending", "sent", "paid", "overdue", "cancelled"]
    if status not in valid_statuses:
        raise HTTPException(status_code=400, detail=f"Invalid status. Must be one of: {valid_statuses}")
    
    update_data = {
        "status": status,
        "updated_at": datetime.now(timezone.utc).isoformat()
    }
    
    if status == "paid":
        update_data["paid_at"] = datetime.now(timezone.utc).isoformat()
    
    await db.invoices.update_one({"id": invoice_id}, {"$set": update_data})
    return {"status": "updated"}

class InvoiceUpdate(BaseModel):
    amount: Optional[float] = None
    description: Optional[str] = None
    type: Optional[str] = None
    due_date: Optional[str] = None
    status: Optional[str] = None
    line_items: Optional[List[Dict[str, Any]]] = None

@api_router.put("/admin/invoices/{invoice_id}")
async def update_invoice(invoice_id: str, updates: InvoiceUpdate, admin: dict = Depends(require_admin)):
    """Update an invoice (full edit)"""
    update_data = {"updated_at": datetime.now(timezone.utc).isoformat()}
    
    if updates.amount is not None:
        update_data["amount"] = updates.amount
    if updates.description is not None:
        update_data["description"] = updates.description
    if updates.type is not None:
        update_data["type"] = updates.type
    if updates.due_date is not None:
        update_data["due_date"] = updates.due_date
    if updates.status is not None:
        valid_statuses = ["pending", "sent", "paid", "overdue", "cancelled"]
        if updates.status not in valid_statuses:
            raise HTTPException(status_code=400, detail=f"Invalid status")
        update_data["status"] = updates.status
        if updates.status == "paid":
            update_data["paid_at"] = datetime.now(timezone.utc).isoformat()
    if updates.line_items is not None:
        update_data["line_items"] = updates.line_items
    
    result = await db.invoices.update_one({"id": invoice_id}, {"$set": update_data})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Invoice not found")
    
    return {"status": "updated"}

@api_router.get("/admin/invoices/{invoice_id}")
async def get_invoice(invoice_id: str, admin: dict = Depends(require_admin)):
    """Get single invoice details"""
    invoice = await db.invoices.find_one({"id": invoice_id}, {"_id": 0})
    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice not found")
    return invoice

@api_router.delete("/admin/invoices/{invoice_id}")
async def delete_invoice(invoice_id: str, admin: dict = Depends(require_admin)):
    """Delete an invoice"""
    await db.invoices.delete_one({"id": invoice_id})
    return {"status": "deleted"}

# Client invoice view
@api_router.get("/client/invoices")
async def get_my_invoices(current_user: dict = Depends(get_current_user)):
    """Get invoices for current client"""
    invoices = await db.invoices.find(
        {"client_id": current_user["id"]},
        {"_id": 0}
    ).sort("created_at", -1).to_list(100)
    return {"invoices": invoices}

# ============== ADMIN SETTINGS ==============

# Default settings structure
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

class SettingsUpdate(BaseModel):
    posting_limits: Optional[Dict[str, Any]] = None
    system_rules: Optional[Dict[str, Any]] = None
    business_info: Optional[Dict[str, Any]] = None
    notifications: Optional[Dict[str, Any]] = None
    payment_settings: Optional[Dict[str, Any]] = None
    branding: Optional[Dict[str, Any]] = None

@api_router.get("/admin/settings")
async def get_admin_settings(admin: dict = Depends(require_admin)):
    """Get all admin settings"""
    settings = await db.admin_settings.find_one({"type": "global"}, {"_id": 0})
    if not settings:
        # Initialize with defaults
        settings_to_insert = {
            "type": "global",
            **DEFAULT_SETTINGS,
            "created_at": datetime.now(timezone.utc).isoformat(),
            "updated_at": datetime.now(timezone.utc).isoformat()
        }
        await db.admin_settings.insert_one(settings_to_insert)
        # Re-fetch without _id
        settings = await db.admin_settings.find_one({"type": "global"}, {"_id": 0})
    
    # Merge with defaults to ensure all keys exist
    for key in DEFAULT_SETTINGS:
        if key not in settings:
            settings[key] = DEFAULT_SETTINGS[key]
        elif isinstance(DEFAULT_SETTINGS[key], dict):
            for subkey in DEFAULT_SETTINGS[key]:
                if subkey not in settings[key]:
                    settings[key][subkey] = DEFAULT_SETTINGS[key][subkey]
    
    return settings

@api_router.put("/admin/settings")
async def update_admin_settings(updates: SettingsUpdate, admin: dict = Depends(require_admin)):
    """Update admin settings"""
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
    
    result = await db.admin_settings.update_one(
        {"type": "global"},
        {"$set": update_data},
        upsert=True
    )
    
    return {"status": "updated", "modified_count": result.modified_count}

@api_router.put("/admin/settings/{section}")
async def update_settings_section(section: str, data: Dict[str, Any], admin: dict = Depends(require_admin)):
    """Update a specific settings section"""
    valid_sections = ["posting_limits", "system_rules", "business_info", "notifications", "payment_settings", "branding"]
    if section not in valid_sections:
        raise HTTPException(status_code=400, detail=f"Invalid section. Must be one of: {valid_sections}")
    
    result = await db.admin_settings.update_one(
        {"type": "global"},
        {
            "$set": {
                section: data,
                "updated_at": datetime.now(timezone.utc).isoformat()
            }
        },
        upsert=True
    )
    
    return {"status": "updated", "section": section}

@api_router.post("/admin/settings/reset")
async def reset_admin_settings(admin: dict = Depends(require_admin)):
    """Reset settings to defaults"""
    settings_to_save = {
        "type": "global",
        **DEFAULT_SETTINGS,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "updated_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.admin_settings.replace_one(
        {"type": "global"},
        settings_to_save,
        upsert=True
    )
    
    # Re-fetch without _id
    settings = await db.admin_settings.find_one({"type": "global"}, {"_id": 0})
    
    return {"status": "reset", "settings": settings}

# ============== REVIEWS & TESTIMONIALS ==============

class ReviewCreate(BaseModel):
    author_name: str
    business_name: Optional[str] = None
    rating: int = Field(ge=1, le=5)  # 1-5 stars
    review_text: str
    author_image_url: Optional[str] = None
    tier: Optional[str] = None  # starter, growth, scale

class ReviewUpdate(BaseModel):
    author_name: Optional[str] = None
    business_name: Optional[str] = None
    rating: Optional[int] = Field(None, ge=1, le=5)
    review_text: Optional[str] = None
    author_image_url: Optional[str] = None
    tier: Optional[str] = None
    featured: Optional[bool] = None
    display_order: Optional[int] = None

@api_router.get("/reviews")
async def get_public_reviews():
    """Get featured reviews for homepage (public endpoint, max 5)"""
    reviews = await db.reviews.find(
        {"featured": True},
        {"_id": 0}
    ).sort("display_order", 1).limit(5).to_list(5)
    return {"reviews": reviews}

@api_router.get("/admin/reviews")
async def get_all_reviews(admin: dict = Depends(require_admin)):
    """Get all reviews for admin management"""
    reviews = await db.reviews.find({}, {"_id": 0}).sort("created_at", -1).to_list(100)
    return {"reviews": reviews}

@api_router.post("/admin/reviews")
async def create_review(review: ReviewCreate, admin: dict = Depends(require_admin)):
    """Create a new review"""
    # Count existing featured reviews
    featured_count = await db.reviews.count_documents({"featured": True})
    
    review_doc = {
        "id": str(uuid.uuid4()),
        "author_name": review.author_name,
        "business_name": review.business_name,
        "rating": review.rating,
        "review_text": review.review_text,
        "author_image_url": review.author_image_url,
        "tier": review.tier,
        "featured": featured_count < 5,  # Auto-feature if less than 5
        "display_order": featured_count + 1 if featured_count < 5 else 999,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "created_by": admin["id"]
    }
    
    await db.reviews.insert_one(review_doc)
    review_doc.pop("_id", None)
    
    return {"status": "created", "review": review_doc}

@api_router.put("/admin/reviews/{review_id}")
async def update_review(review_id: str, updates: ReviewUpdate, admin: dict = Depends(require_admin)):
    """Update a review"""
    update_data = {"updated_at": datetime.now(timezone.utc).isoformat()}
    
    # Build update dict from non-None values
    if updates.author_name is not None:
        update_data["author_name"] = updates.author_name
    if updates.business_name is not None:
        update_data["business_name"] = updates.business_name
    if updates.rating is not None:
        update_data["rating"] = updates.rating
    if updates.review_text is not None:
        update_data["review_text"] = updates.review_text
    if updates.author_image_url is not None:
        update_data["author_image_url"] = updates.author_image_url
    if updates.tier is not None:
        update_data["tier"] = updates.tier
    if updates.display_order is not None:
        update_data["display_order"] = updates.display_order
    
    # Handle featured toggle with 5-review limit
    if updates.featured is not None:
        if updates.featured:
            # Check if we already have 5 featured
            featured_count = await db.reviews.count_documents({"featured": True, "id": {"$ne": review_id}})
            if featured_count >= 5:
                raise HTTPException(status_code=400, detail="Maximum 5 featured reviews allowed. Unfeature another review first.")
        update_data["featured"] = updates.featured
    
    result = await db.reviews.update_one(
        {"id": review_id},
        {"$set": update_data}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Review not found")
    
    return {"status": "updated"}

@api_router.delete("/admin/reviews/{review_id}")
async def delete_review(review_id: str, admin: dict = Depends(require_admin)):
    """Delete a review"""
    result = await db.reviews.delete_one({"id": review_id})
    
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Review not found")
    
    return {"status": "deleted"}

@api_router.put("/admin/reviews/reorder")
async def reorder_reviews(order: List[str], admin: dict = Depends(require_admin)):
    """Reorder featured reviews by providing list of review IDs in desired order"""
    for idx, review_id in enumerate(order):
        await db.reviews.update_one(
            {"id": review_id},
            {"$set": {"display_order": idx + 1}}
        )
    
    return {"status": "reordered"}

# ============== ROOT ROUTES ==============

@api_router.get("/")
async def root():
    return {"message": "SWAVE Growth API", "version": "1.0.0"}

@api_router.get("/health")
async def health():
    return {"status": "healthy"}

# Include the router
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# ============== SCHEDULED BACKGROUND TASKS ==============

# Global flag to control background task
cleanup_task_running = False

async def cleanup_expired_media_task():
    """Background task to clean up expired media files (runs every hour)"""
    global cleanup_task_running
    cleanup_task_running = True
    
    while cleanup_task_running:
        try:
            logger.info("Running scheduled media cleanup...")
            now = datetime.now(timezone.utc).isoformat()
            
            # Find expired media files (not saved permanently, past expiration)
            expired = await db.media_files.find({
                "saved_permanently": False,
                "expires_at": {"$lt": now}
            }).to_list(1000)
            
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
                size_mb = total_size_freed / (1024 * 1024)
                logger.info(f"Media cleanup complete: deleted {deleted_count} files, freed {size_mb:.2f} MB")
                
                # Log cleanup activity
                await db.system_logs.insert_one({
                    "type": "media_cleanup",
                    "deleted_count": deleted_count,
                    "size_freed_bytes": total_size_freed,
                    "timestamp": datetime.now(timezone.utc).isoformat()
                })
            
        except Exception as e:
            logger.error(f"Media cleanup task error: {e}")
        
        # Wait 1 hour before next cleanup
        await asyncio.sleep(3600)

async def check_overdue_invoices_task():
    """Background task to mark overdue invoices (runs every hour)"""
    global cleanup_task_running
    
    while cleanup_task_running:
        try:
            now = datetime.now(timezone.utc).isoformat()
            
            # Find pending invoices past due date
            result = await db.invoices.update_many(
                {
                    "status": "pending",
                    "due_date": {"$lt": now}
                },
                {"$set": {"status": "overdue"}}
            )
            
            if result.modified_count > 0:
                logger.info(f"Marked {result.modified_count} invoices as overdue")
                
        except Exception as e:
            logger.error(f"Overdue invoice check error: {e}")
        
        # Wait 1 hour before next check
        await asyncio.sleep(3600)

async def send_approval_reminders_task():
    """Background task to send reminders for pending approvals (runs every 6 hours)"""
    global cleanup_task_running
    
    while cleanup_task_running:
        try:
            # Find posts pending review for more than 24 hours
            cutoff = (datetime.now(timezone.utc) - timedelta(hours=24)).isoformat()
            
            pending_old = await db.content_posts.find({
                "status": "pending_review",
                "created_at": {"$lt": cutoff},
                "reminder_sent": {"$ne": True}
            }).to_list(100)
            
            for post in pending_old:
                # Mark as reminder sent (actual email sending would go here with Resend)
                await db.content_posts.update_one(
                    {"id": post["id"]},
                    {"$set": {"reminder_sent": True, "reminder_at": datetime.now(timezone.utc).isoformat()}}
                )
                logger.info(f"Would send approval reminder for post {post['id']} to client {post['client_id']}")
                
        except Exception as e:
            logger.error(f"Approval reminder task error: {e}")
        
        # Wait 6 hours before next check
        await asyncio.sleep(21600)

@app.on_event("startup")
async def startup_tasks():
    """Start background tasks on app startup"""
    logger.info("Starting background cleanup and monitoring tasks...")
    
    # Start cleanup task
    asyncio.create_task(cleanup_expired_media_task())
    
    # Start overdue invoice checker
    asyncio.create_task(check_overdue_invoices_task())
    
    # Start approval reminder task
    asyncio.create_task(send_approval_reminders_task())
    
    logger.info("Background tasks started successfully")

@app.on_event("shutdown")
async def shutdown_db_client():
    global cleanup_task_running
    cleanup_task_running = False
    client.close()
