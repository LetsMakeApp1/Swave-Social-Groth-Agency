# SWAVE Growth API - Minimal Server
# Most routes have been moved to /routes/ directory for better maintainability

from fastapi import FastAPI, APIRouter, HTTPException, Depends, Request
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.staticfiles import StaticFiles
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
import asyncio
from pathlib import Path
from pydantic import BaseModel, EmailStr, ConfigDict
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
import jwt
import resend

# Import modular routers
from routes.quiz import router as quiz_router
from routes.reviews import router as reviews_router
from routes.auth import router as auth_router
from routes.payments import router as payments_router
from routes.client import router as client_router
from routes.admin import router as admin_router
from routes.whatsapp import router as whatsapp_router
from routes.websocket import router as websocket_router
from routes.ai_content import router as ai_content_router
from routes.workflows import router as workflows_router
from routes.assessment import router as assessment_router
from routes.client_intelligence import router as intelligence_router

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Config
JWT_SECRET = os.environ.get('JWT_SECRET', 'fallback-secret')
JWT_ALGORITHM = os.environ.get('JWT_ALGORITHM', 'HS256')

# Resend Config
RESEND_API_KEY = os.environ.get('RESEND_API_KEY')
SENDER_EMAIL = os.environ.get('SENDER_EMAIL', 'onboarding@resend.dev')
FRONTEND_URL = os.environ.get('FRONTEND_URL', 'http://localhost:3000')
if RESEND_API_KEY:
    resend.api_key = RESEND_API_KEY

# Configure logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# Security
security = HTTPBearer(auto_error=False)

# ============== MODELS (Lead & Booking only - rest moved to routes/) ==============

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

# ============== AUTH HELPERS ==============

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    if not credentials:
        raise HTTPException(status_code=401, detail="Not authenticated")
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

async def get_current_user_optional(credentials: HTTPAuthorizationCredentials = Depends(security)):
    if not credentials:
        return None
    try:
        token = credentials.credentials
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user = await db.users.find_one({"id": payload["user_id"]}, {"_id": 0, "password_hash": 0})
        return user
    except Exception:
        return None

# ============== EMAIL HELPERS ==============

async def send_lead_notification_email(email: str, business_name: str, tier: str, result_id: str):
    """Send notification when lead proceeds (non-blocking)"""
    if not RESEND_API_KEY:
        return
    try:
        resend.emails.send({
            "from": SENDER_EMAIL,
            "to": email,
            "subject": f"Thanks for your interest in SWAVE, {business_name}!",
            "html": f"""
            <html><body style="font-family: sans-serif; padding: 20px;">
            <h1 style="color: #00d4aa;">Thanks for choosing SWAVE!</h1>
            <p>Hi {business_name},</p>
            <p>We received your interest in our <strong>{tier}</strong> tier package.</p>
            <p>Our team will be in touch shortly to discuss next steps.</p>
            <p><a href="{FRONTEND_URL}/results/{result_id}" style="color: #00d4aa;">View your results</a></p>
            <p>- The SWAVE Team</p>
            </body></html>
            """
        })
        logger.info(f"Lead notification sent to {email}")
    except Exception as e:
        logger.error(f"Failed to send lead notification: {e}")

# ============== APP SETUP ==============

app = FastAPI(title="SWAVE Growth API")

# Create router with /api prefix
api_router = APIRouter(prefix="/api")

# Include modular routers
api_router.include_router(quiz_router)
api_router.include_router(reviews_router)
api_router.include_router(auth_router)
api_router.include_router(payments_router)
api_router.include_router(client_router)
api_router.include_router(admin_router)
api_router.include_router(whatsapp_router)
api_router.include_router(websocket_router)
api_router.include_router(ai_content_router)
api_router.include_router(workflows_router)
api_router.include_router(assessment_router)
api_router.include_router(intelligence_router)

# Setup uploads directory
UPLOADS_DIR = ROOT_DIR / "uploads"
UPLOADS_DIR.mkdir(exist_ok=True)

# Mount uploads under /api so it routes through the backend
app.mount("/api/uploads", StaticFiles(directory=str(UPLOADS_DIR)), name="uploads")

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

# ============== ROOT ROUTES ==============

@api_router.get("/")
async def root():
    return {"message": "SWAVE Growth API", "version": "2.0.0"}

@api_router.get("/health")
async def health():
    return {"status": "healthy"}

# Include the router
app.include_router(api_router)

# CORS Middleware
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# ============== BACKGROUND TASKS ==============

cleanup_task_running = False

async def cleanup_expired_media_task():
    """Background task to clean up expired media files"""
    global cleanup_task_running
    cleanup_task_running = True
    
    while cleanup_task_running:
        try:
            logger.info("Running scheduled media cleanup...")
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
            
            if deleted_count > 0:
                logger.info(f"Cleanup: deleted {deleted_count} files, freed {total_size_freed / (1024*1024):.2f} MB")
                await db.system_logs.insert_one({
                    "type": "media_cleanup",
                    "deleted_count": deleted_count,
                    "size_freed_bytes": total_size_freed,
                    "timestamp": datetime.now(timezone.utc).isoformat()
                })
        except Exception as e:
            logger.error(f"Media cleanup error: {e}")
        
        await asyncio.sleep(3600)

async def check_overdue_invoices_task():
    """Mark overdue invoices"""
    global cleanup_task_running
    
    while cleanup_task_running:
        try:
            now = datetime.now(timezone.utc).isoformat()
            result = await db.invoices.update_many(
                {"status": "pending", "due_date": {"$lt": now}},
                {"$set": {"status": "overdue"}}
            )
            if result.modified_count > 0:
                logger.info(f"Marked {result.modified_count} invoices as overdue")
        except Exception as e:
            logger.error(f"Overdue invoice check error: {e}")
        
        await asyncio.sleep(3600)

@app.on_event("startup")
async def startup_tasks():
    logger.info("Starting background tasks...")
    asyncio.create_task(cleanup_expired_media_task())
    asyncio.create_task(check_overdue_invoices_task())
    logger.info("Background tasks started")

@app.on_event("shutdown")
async def shutdown_db_client():
    global cleanup_task_running
    cleanup_task_running = False
    logger.info("Shutting down background tasks")
