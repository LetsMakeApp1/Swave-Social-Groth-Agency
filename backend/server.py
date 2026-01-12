from fastapi import FastAPI, APIRouter, HTTPException, Depends, Request
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
import asyncio
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr, ConfigDict
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta
import jwt
import bcrypt
import resend
from emergentintegrations.payments.stripe.checkout import (
    StripeCheckout, CheckoutSessionResponse, CheckoutStatusResponse, CheckoutSessionRequest
)

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Config
JWT_SECRET = os.environ.get('JWT_SECRET', 'fallback-secret')
JWT_ALGORITHM = os.environ.get('JWT_ALGORITHM', 'HS256')
JWT_EXPIRATION = int(os.environ.get('JWT_EXPIRATION_HOURS', '24'))

# Stripe Config
STRIPE_API_KEY = os.environ.get('STRIPE_API_KEY')

# Resend Config
RESEND_API_KEY = os.environ.get('RESEND_API_KEY')
SENDER_EMAIL = os.environ.get('SENDER_EMAIL', 'onboarding@resend.dev')
if RESEND_API_KEY:
    resend.api_key = RESEND_API_KEY

# Security
security = HTTPBearer(auto_error=False)

# Create the main app
app = FastAPI(title="SWAVE Growth API")

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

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

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse

# Quiz Models
class QuizAnswer(BaseModel):
    question_id: str
    answer: str

class QuizSubmission(BaseModel):
    business_type: str
    online_presence: str
    booking_needs: str
    growth_goals: str
    budget_mindset: str
    email: Optional[EmailStr] = None
    business_name: Optional[str] = None
    phone: Optional[str] = None

class QuizResult(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    tier: str
    score: int
    setup_cost: float
    monthly_cost: float
    features: List[str]
    business_analysis: Dict[str, str]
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

# ============== PRICING TIERS ==============
PRICING_TIERS = {
    "starter": {
        "name": "Starter",
        "setup_cost": 500.0,
        "monthly_cost": 99.0,
        "features": [
            "Professional Website",
            "Basic Booking System",
            "SWAVE Growth App Access",
            "Email Support"
        ]
    },
    "growth": {
        "name": "Growth",
        "setup_cost": 1500.0,
        "monthly_cost": 249.0,
        "features": [
            "Custom Website Design",
            "Advanced Booking & CRM",
            "Social Media Management",
            "SWAVE Growth App Access",
            "Priority Support",
            "Monthly Analytics Reports"
        ]
    },
    "scale": {
        "name": "Scale",
        "setup_cost": 3500.0,
        "monthly_cost": 499.0,
        "features": [
            "Premium Website & Custom App",
            "Full CRM & Automation",
            "Social Media + Content Creation",
            "SWAVE Growth App Access",
            "Dedicated Account Manager",
            "Weekly Strategy Calls",
            "A/B Testing & Optimization"
        ]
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

def create_token(user_id: str, email: str) -> str:
    payload = {
        "user_id": user_id,
        "email": email,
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
    
    token = create_token(user["id"], user["email"])
    user_response = UserResponse(
        id=user["id"],
        email=user["email"],
        business_name=user["business_name"],
        phone=user.get("phone"),
        created_at=user["created_at"],
        tier=user.get("tier")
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
        tier=current_user.get("tier")
    )

# ============== QUIZ ROUTES ==============

def calculate_tier_score(submission: QuizSubmission) -> tuple:
    """Calculate score and recommended tier based on quiz answers"""
    score = 0
    
    # Business type scoring
    business_scores = {
        "hair_beauty": 3,
        "fitness_wellness": 3,
        "rentals_services": 4,
        "growing_brand": 5,
        "other": 2
    }
    score += business_scores.get(submission.business_type, 2)
    
    # Online presence scoring
    presence_scores = {
        "none": 1,
        "basic": 2,
        "moderate": 3,
        "strong": 4
    }
    score += presence_scores.get(submission.online_presence, 2)
    
    # Booking needs scoring
    booking_scores = {
        "none": 1,
        "basic": 2,
        "advanced": 4,
        "full_automation": 5
    }
    score += booking_scores.get(submission.booking_needs, 2)
    
    # Growth goals scoring
    goals_scores = {
        "maintain": 1,
        "steady_growth": 2,
        "aggressive_growth": 4,
        "scale": 5
    }
    score += goals_scores.get(submission.growth_goals, 2)
    
    # Budget mindset scoring
    budget_scores = {
        "minimal": 1,
        "moderate": 2,
        "investment": 3,
        "premium": 4
    }
    score += budget_scores.get(submission.budget_mindset, 2)
    
    # Determine tier
    if score <= 8:
        tier = "starter"
    elif score <= 14:
        tier = "growth"
    else:
        tier = "scale"
    
    return score, tier

@api_router.post("/quiz/submit", response_model=QuizResult)
async def submit_quiz(submission: QuizSubmission):
    score, tier = calculate_tier_score(submission)
    tier_info = PRICING_TIERS[tier]
    
    result_id = str(uuid.uuid4())
    
    business_analysis = {
        "business_type": submission.business_type.replace("_", " ").title(),
        "online_presence": f"Your online presence is {submission.online_presence}",
        "booking_needs": f"You need {submission.booking_needs.replace('_', ' ')} booking capabilities",
        "growth_goals": f"Your growth goal is {submission.growth_goals.replace('_', ' ')}",
        "recommendation": f"Based on your profile, we recommend the {tier_info['name']} plan"
    }
    
    result_doc = {
        "id": result_id,
        "tier": tier,
        "score": score,
        "setup_cost": tier_info["setup_cost"],
        "monthly_cost": tier_info["monthly_cost"],
        "features": tier_info["features"],
        "business_analysis": business_analysis,
        "submission": submission.model_dump(),
        "email": submission.email,
        "business_name": submission.business_name,
        "phone": submission.phone,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.quiz_results.insert_one(result_doc)
    
    return QuizResult(
        id=result_id,
        tier=tier,
        score=score,
        setup_cost=tier_info["setup_cost"],
        monthly_cost=tier_info["monthly_cost"],
        features=tier_info["features"],
        business_analysis=business_analysis,
        created_at=result_doc["created_at"],
        email=submission.email
    )

@api_router.get("/quiz/result/{result_id}", response_model=QuizResult)
async def get_quiz_result(result_id: str):
    result = await db.quiz_results.find_one({"id": result_id}, {"_id": 0})
    if not result:
        raise HTTPException(status_code=404, detail="Quiz result not found")
    return QuizResult(**result)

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
    onboarding_fee = tier_info["setup_cost"] * 0.5  # 50% deposit
    
    host_url = str(request.base_url).rstrip('/')
    webhook_url = f"{host_url}/api/webhook/stripe"
    
    stripe_checkout = StripeCheckout(api_key=STRIPE_API_KEY, webhook_url=webhook_url)
    
    success_url = f"{payment_data.origin_url}/onboarding/success?session_id={{CHECKOUT_SESSION_ID}}"
    cancel_url = f"{payment_data.origin_url}/onboarding?cancelled=true"
    
    checkout_request = CheckoutSessionRequest(
        amount=float(onboarding_fee),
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
        "amount": onboarding_fee,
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

# ============== DASHBOARD ROUTES ==============

@api_router.get("/dashboard/stats")
async def get_dashboard_stats(current_user: dict = Depends(get_current_user)):
    leads_count = await db.leads.count_documents({})
    bookings_count = await db.bookings.count_documents({})
    quiz_count = await db.quiz_results.count_documents({})
    
    return {
        "total_leads": leads_count,
        "total_bookings": bookings_count,
        "total_quiz_completions": quiz_count,
        "conversion_rate": round((bookings_count / max(leads_count, 1)) * 100, 1)
    }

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

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
