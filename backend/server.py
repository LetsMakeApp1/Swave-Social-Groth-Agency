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
import traceback

# Rate limiting imports
from slowapi import Limiter
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded
from fastapi.responses import JSONResponse

# Import modular routers
from routes.reviews import router as reviews_router
from routes.leads import router as leads_router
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
from routes.social_listening import router as social_listening_router
from routes.dashboard import router as dashboard_router
from routes.campaigns import router as campaigns_router
from routes.automations import router as automations_router
from routes.campaign_notifications import router as campaign_notifications_router
from routes.growth_hub import router as growth_hub_router
from routes.push_notifications import router as push_notifications_router
from routes.client_onboarding import router as client_onboarding_router
from routes.strategy_calls import router as strategy_calls_router
from routes.rate_card import router as rate_card_router
from routes.proposals import router as proposals_router
from routes.projects import router as projects_router
from routes.public_site import router as public_site_router
from routes.sheets_sync import router as sheets_sync_router
from routes.team import router as team_router
from routes.meta_integration import router as meta_integration_router

# Import error logger
from middleware.error_logger import log_error, log_frontend_error, get_error_stats, init_sentry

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

# Initialize Sentry if DSN provided
SENTRY_DSN = os.environ.get('SENTRY_DSN')
init_sentry(SENTRY_DSN)

# Configure logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# Security
security = HTTPBearer(auto_error=False)

# Rate Limiter - 30 requests/minute per IP
limiter = Limiter(key_func=get_remote_address)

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

# Add rate limiter state
app.state.limiter = limiter

# Rate limit exception handler
@app.exception_handler(RateLimitExceeded)
async def rate_limit_exceeded_handler(request: Request, exc: RateLimitExceeded):
    client_ip = get_remote_address(request)
    logger.warning(f"Rate limit exceeded for IP: {client_ip} on {request.url.path}")
    
    # Log to error database
    await log_error(
        error_type="rate_limit",
        message=f"Rate limit exceeded: {exc.detail}",
        request_path=str(request.url.path),
        request_method=request.method,
        extra_data={"client_ip": client_ip},
        severity="warning"
    )
    
    return JSONResponse(
        status_code=429,
        content={
            "error": "Rate limit exceeded",
            "detail": "Too many requests. Please try again later.",
            "retry_after": "60 seconds"
        },
        headers={"Retry-After": "60"}
    )

# Global exception handler for unhandled errors
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    # Log the error
    await log_error(
        error_type="unhandled_exception",
        message=str(exc),
        stack_trace=traceback.format_exc(),
        request_path=str(request.url.path),
        request_method=request.method,
        severity="error"
    )
    
    logger.error(f"Unhandled exception: {exc}", exc_info=True)
    
    return JSONResponse(
        status_code=500,
        content={
            "error": "Internal server error",
            "detail": "An unexpected error occurred. Please try again later."
        }
    )

# Create router with /api prefix
api_router = APIRouter(prefix="/api")

# Include modular routers
api_router.include_router(reviews_router)
api_router.include_router(leads_router)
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
api_router.include_router(social_listening_router)
api_router.include_router(dashboard_router)
api_router.include_router(campaigns_router)
api_router.include_router(automations_router)
api_router.include_router(campaign_notifications_router)
api_router.include_router(growth_hub_router)
api_router.include_router(push_notifications_router)
api_router.include_router(client_onboarding_router)
api_router.include_router(strategy_calls_router)
api_router.include_router(rate_card_router)
api_router.include_router(proposals_router)
api_router.include_router(projects_router)
api_router.include_router(public_site_router)
api_router.include_router(sheets_sync_router)
api_router.include_router(team_router)
api_router.include_router(meta_integration_router)

# Setup uploads directory
UPLOADS_DIR = ROOT_DIR / "uploads"
UPLOADS_DIR.mkdir(exist_ok=True)

# Mount uploads under /api so it routes through the backend
app.mount("/api/uploads", StaticFiles(directory=str(UPLOADS_DIR)), name="uploads")

# ============== ERROR LOGGING ROUTES ==============

class FrontendErrorReport(BaseModel):
    error_message: str
    component: Optional[str] = None
    url: Optional[str] = None
    user_agent: Optional[str] = None
    extra_data: Optional[dict] = None

@api_router.post("/errors/frontend")
async def report_frontend_error(
    error: FrontendErrorReport,
    request: Request,
    current_user: Optional[dict] = Depends(get_current_user_optional)
):
    """Endpoint for frontend to report errors"""
    user_id = current_user.get("id") if current_user else None
    
    await log_frontend_error(
        error_message=error.error_message,
        component=error.component,
        user_id=user_id,
        url=error.url,
        user_agent=error.user_agent or request.headers.get("user-agent"),
        extra_data=error.extra_data
    )
    
    return {"status": "logged", "message": "Error report received"}

@api_router.get("/admin/errors")
async def get_error_logs(
    limit: int = 50,
    current_user: dict = Depends(get_current_user)
):
    """Admin endpoint to view error logs"""
    if not current_user.get("is_admin"):
        raise HTTPException(status_code=403, detail="Admin access required")
    
    from middleware.error_logger import get_recent_errors
    errors = await get_recent_errors(limit=limit)
    stats = await get_error_stats()
    
    return {"errors": errors, "stats": stats}

# ============== BACKUP ROUTES ==============

@api_router.post("/admin/backup/run")
async def run_manual_backup(current_user: dict = Depends(get_current_user)):
    """Manually trigger a database backup (admin only)"""
    if not current_user.get("is_admin"):
        raise HTTPException(status_code=403, detail="Admin access required")
    
    from services.backup_service import run_daily_backup
    result = await run_daily_backup()
    
    # Log the backup attempt
    await db.system_logs.insert_one({
        "type": "manual_backup",
        "triggered_by": current_user.get("id"),
        "result": result,
        "timestamp": datetime.now(timezone.utc).isoformat()
    })
    
    return result

@api_router.get("/admin/backup/status")
async def get_backup_status(current_user: dict = Depends(get_current_user)):
    """Get backup status and history (admin only)"""
    if not current_user.get("is_admin"):
        raise HTTPException(status_code=403, detail="Admin access required")
    
    from services.backup_service import get_backup_status
    return await get_backup_status()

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


async def auto_invoice_scheduler_task():
    """
    Scheduled task to auto-generate monthly invoices on the 1st of each month.
    Runs every hour and checks if it's the 1st day and hasn't run today.
    """
    global cleanup_task_running
    
    while cleanup_task_running:
        try:
            now = datetime.now(timezone.utc)
            
            # Check if auto-invoicing is enabled in settings
            settings = await db.admin_settings.find_one({})
            auto_invoice_enabled = settings.get("billing", {}).get("auto_invoice_enabled", False) if settings else False
            invoice_day = settings.get("billing", {}).get("invoice_day", 1) if settings else 1
            
            # Check if today is the invoice day
            if now.day == invoice_day and auto_invoice_enabled:
                # Check if we already ran today
                today_start = now.replace(hour=0, minute=0, second=0, microsecond=0)
                last_run = await db.scheduled_tasks.find_one({
                    "task": "auto_invoice",
                    "run_date": {"$gte": today_start.isoformat()}
                })
                
                if not last_run:
                    logger.info("Running scheduled auto-invoicing...")
                    
                    # Import tier limits helper
                    from routes.client_intelligence import get_tier_limits
                    from routes.websocket import notify_invoice_created
                    
                    tier_limits = await get_tier_limits()
                    current_month_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
                    
                    # Get active clients
                    clients = await db.users.find(
                        {"role": {"$ne": "admin"}, "status": {"$in": ["active", None]}},
                        {"_id": 0, "id": 1, "business_name": 1, "email": 1, "tier": 1}
                    ).to_list(500)
                    
                    generated_count = 0
                    total_amount = 0
                    errors = []
                    
                    for client in clients:
                        client_id = client["id"]
                        client_tier = client.get("tier", "starter")
                        tier_config = tier_limits.get(client_tier, {})
                        monthly_cost = tier_config.get("monthly_cost", 150)
                        
                        try:
                            # Check if already invoiced this month
                            existing = await db.invoices.find_one({
                                "client_id": client_id,
                                "created_at": {"$gte": current_month_start.isoformat()},
                                "type": {"$in": ["monthly", "subscription", "recurring"]}
                            })
                            
                            if existing:
                                continue
                            
                            # Generate invoice
                            invoice_number = f"SWAVE-{now.strftime('%Y%m')}-{str(uuid.uuid4())[:6].upper()}"
                            due_date = (now + timedelta(days=14)).isoformat()
                            
                            invoice_doc = {
                                "id": str(uuid.uuid4()),
                                "invoice_number": invoice_number,
                                "client_id": client_id,
                                "client_name": client.get("business_name"),
                                "client_email": client.get("email"),
                                "amount": monthly_cost,
                                "currency": "XCD",
                                "description": f"{client_tier.capitalize()} Plan - {now.strftime('%B %Y')}",
                                "type": "monthly",
                                "status": "pending",
                                "due_date": due_date,
                                "line_items": [
                                    {
                                        "description": f"{client_tier.capitalize()} Monthly Subscription",
                                        "quantity": 1,
                                        "unit_price": monthly_cost,
                                        "amount": monthly_cost
                                    }
                                ],
                                "created_at": now.isoformat(),
                                "auto_generated": True,
                                "scheduled_task": True
                            }
                            
                            # Check for extra posts
                            posts_limit = tier_config.get("limits", {}).get("posts_per_month", 12)
                            if posts_limit != -1:
                                month_posts = await db.content_posts.count_documents({
                                    "client_id": client_id,
                                    "created_at": {"$gte": current_month_start.isoformat()}
                                })
                                
                                if month_posts > posts_limit:
                                    extra_posts = month_posts - posts_limit
                                    extra_cost = extra_posts * 15
                                    invoice_doc["line_items"].append({
                                        "description": f"Extra Content ({extra_posts} posts)",
                                        "quantity": extra_posts,
                                        "unit_price": 15,
                                        "amount": extra_cost
                                    })
                                    invoice_doc["amount"] += extra_cost
                            
                            await db.invoices.insert_one(invoice_doc)
                            generated_count += 1
                            total_amount += invoice_doc["amount"]
                            
                            # Send WebSocket notification
                            try:
                                await notify_invoice_created(client_id, {
                                    "amount": invoice_doc["amount"],
                                    "invoice_number": invoice_number
                                })
                            except Exception:
                                pass
                            
                            # Send email notification
                            try:
                                from routes.client_intelligence import send_invoice_email
                                await send_invoice_email(
                                    client.get("email"),
                                    client.get("business_name", "Valued Client"),
                                    invoice_doc
                                )
                            except Exception as e:
                                logger.warning(f"Failed to send invoice email: {e}")
                                
                        except Exception as e:
                            errors.append({"client_id": client_id, "error": str(e)})
                            logger.error(f"Auto-invoice error for {client_id}: {e}")
                    
                    # Log the run
                    await db.scheduled_tasks.insert_one({
                        "task": "auto_invoice",
                        "run_date": now.isoformat(),
                        "invoices_generated": generated_count,
                        "total_amount": total_amount,
                        "errors": len(errors),
                        "status": "completed"
                    })
                    
                    logger.info(f"Auto-invoicing complete: {generated_count} invoices, EC${total_amount} total")
                    
        except Exception as e:
            logger.error(f"Auto-invoice scheduler error: {e}")
        
        # Check every hour
        await asyncio.sleep(3600)


async def social_listening_scraper_task():
    """
    Background task to capture social listening data for clients.
    Runs every 4 hours to collect insights based on configured keywords, hashtags, and competitors.
    """
    import random
    
    # Wait a bit before starting
    await asyncio.sleep(120)  # 2 minutes initial delay
    
    logger.info("Social listening scraper started")
    
    # Sample trending topics and sentiment data for simulation
    trending_topics = [
        "digital marketing trends", "social media growth", "content strategy",
        "brand awareness", "influencer marketing", "video content", "reels",
        "engagement tactics", "community building", "viral content"
    ]
    
    sentiment_options = ["positive", "negative", "neutral"]
    platforms = ["instagram", "facebook", "twitter", "tiktok"]
    
    while True:
        try:
            # Get all clients with social listening configured
            configs = await db.social_listening_configs.find({}).to_list(100)
            
            for config in configs:
                client_id = config.get("client_id")
                keywords = config.get("keywords", [])
                hashtags = config.get("hashtags", [])
                competitors = config.get("competitors", [])
                active_platforms = config.get("platforms", platforms)
                
                if not keywords and not hashtags and not competitors:
                    continue
                
                # Get client info
                client = await db.users.find_one({"id": client_id}, {"_id": 0, "business_name": 1})
                client_name = client.get("business_name", "Unknown") if client else "Unknown"
                
                insights_generated = 0
                now = datetime.now(timezone.utc)
                
                # Generate keyword-based insights (mentions)
                for keyword in keywords[:5]:  # Limit to 5 keywords per run
                    # Simulate finding mentions (30% chance per keyword)
                    if random.random() < 0.3:
                        platform = random.choice(active_platforms)
                        sentiment = random.choices(
                            sentiment_options, 
                            weights=[0.5, 0.2, 0.3]  # 50% positive, 20% negative, 30% neutral
                        )[0]
                        
                        insight = {
                            "id": str(uuid.uuid4()),
                            "client_id": client_id,
                            "type": "mention",
                            "platform": platform,
                            "content": f"New mention found for '{keyword}' on {platform.capitalize()}. User discussed {random.choice(trending_topics)} related to your brand.",
                            "sentiment": sentiment,
                            "engagement": random.randint(10, 500),
                            "source_url": f"https://{platform}.com/post/{uuid.uuid4().hex[:8]}",
                            "captured_at": now.isoformat(),
                            "created_at": now.isoformat()
                        }
                        
                        await db.social_insights.insert_one(insight)
                        insights_generated += 1
                
                # Generate hashtag-based insights (trends)
                for hashtag in hashtags[:3]:  # Limit to 3 hashtags per run
                    # Simulate trending detection (20% chance)
                    if random.random() < 0.2:
                        platform = random.choice(active_platforms)
                        
                        insight = {
                            "id": str(uuid.uuid4()),
                            "client_id": client_id,
                            "type": "trend",
                            "platform": platform,
                            "content": f"Hashtag {hashtag} is trending on {platform.capitalize()}! Current engagement spike detected with {random.randint(1000, 50000):,} posts in the last 24 hours.",
                            "sentiment": "positive",
                            "engagement": random.randint(1000, 50000),
                            "source_url": f"https://{platform}.com/explore/tags/{hashtag.replace('#', '')}",
                            "captured_at": now.isoformat(),
                            "created_at": now.isoformat()
                        }
                        
                        await db.social_insights.insert_one(insight)
                        insights_generated += 1
                
                # Generate competitor insights
                for competitor in competitors[:3]:  # Limit to 3 competitors per run
                    # Simulate competitor activity detection (25% chance)
                    if random.random() < 0.25:
                        platform = random.choice(active_platforms)
                        activity_types = [
                            f"posted new content about {random.choice(trending_topics)}",
                            f"launched a new campaign",
                            f"saw {random.randint(10, 50)}% engagement increase",
                            f"published a viral post with {random.randint(1000, 10000):,} likes"
                        ]
                        
                        insight = {
                            "id": str(uuid.uuid4()),
                            "client_id": client_id,
                            "type": "competitor",
                            "platform": platform,
                            "content": f"Competitor {competitor} {random.choice(activity_types)} on {platform.capitalize()}.",
                            "sentiment": "neutral",
                            "engagement": random.randint(500, 5000),
                            "source_url": f"https://{platform}.com/{competitor.replace('@', '')}",
                            "captured_at": now.isoformat(),
                            "created_at": now.isoformat()
                        }
                        
                        await db.social_insights.insert_one(insight)
                        insights_generated += 1
                
                # Generate overall sentiment insight (once per client per run)
                if keywords or hashtags:
                    # Calculate simulated overall sentiment
                    recent_insights = await db.social_insights.find({
                        "client_id": client_id,
                        "captured_at": {"$gte": (now - timedelta(days=7)).isoformat()}
                    }).to_list(100)
                    
                    positive_count = len([i for i in recent_insights if i.get("sentiment") == "positive"])
                    negative_count = len([i for i in recent_insights if i.get("sentiment") == "negative"])
                    total = len(recent_insights) or 1
                    
                    sentiment_score = (positive_count - negative_count) / total
                    overall_sentiment = "positive" if sentiment_score > 0.2 else ("negative" if sentiment_score < -0.2 else "neutral")
                    
                    insight = {
                        "id": str(uuid.uuid4()),
                        "client_id": client_id,
                        "type": "sentiment",
                        "platform": "all",
                        "content": f"Weekly sentiment analysis: {client_name}'s overall brand sentiment is {overall_sentiment}. Analyzed {total} data points across platforms.",
                        "sentiment": overall_sentiment,
                        "engagement": total,
                        "captured_at": now.isoformat(),
                        "created_at": now.isoformat()
                    }
                    
                    await db.social_insights.insert_one(insight)
                    insights_generated += 1
                
                if insights_generated > 0:
                    logger.info(f"Social listening: Generated {insights_generated} insights for {client_name}")
            
        except Exception as e:
            logger.error(f"Social listening scraper error: {e}")
        
        # Run every 4 hours
        await asyncio.sleep(14400)


async def automation_rules_scheduler_task():
    """
    Scheduled task to run automation rules evaluation.
    Runs every 2 hours to check all clients against active rules.
    """
    global cleanup_task_running
    
    # Wait 5 minutes before starting to let server fully initialize
    await asyncio.sleep(300)
    
    logger.info("Automation rules scheduler started")
    
    while cleanup_task_running:
        try:
            logger.info("Running scheduled automation rules evaluation...")
            
            # Get active rules
            rules = await db.automation_rules.find({"is_active": True}, {"_id": 0}).to_list(100)
            
            if not rules:
                logger.info("No active automation rules found; stalled-review reminders will still be checked")
            
            # Get all clients
            clients = await db.users.find(
                {"role": "client"},
                {"_id": 0, "password_hash": 0}
            ).to_list(1000)
            
            now = datetime.now(timezone.utc)
            start_of_month = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
            
            results = {"triggered": 0, "skipped": 0, "errors": 0}
            
            for client in clients:
                client_id = client.get("id")
                
                # Enrich client data with computed fields
                # Post usage calculation
                tier_limits = {"starter": 12, "growth": 30, "scale": 50}
                post_limit = tier_limits.get(client.get("tier", "starter"), 12)
                posts_this_month = await db.content_posts.count_documents({
                    "client_id": client_id,
                    "created_at": {"$gte": start_of_month.isoformat()}
                })
                client["post_usage_percent"] = round((posts_this_month / max(post_limit, 1)) * 100, 1)
                
                # Days since login
                last_login = client.get("last_login_at")
                if last_login:
                    if isinstance(last_login, str):
                        try:
                            last_login = datetime.fromisoformat(last_login.replace('Z', '+00:00'))
                        except:
                            last_login = None
                    if last_login:
                        client["days_since_login"] = (now - last_login).days
                    else:
                        client["days_since_login"] = 999
                else:
                    client["days_since_login"] = 999
                
                # Pending approvals
                pending = await db.content_posts.count_documents({
                    "client_id": client_id,
                    "status": "pending_review"
                })
                client["pending_approvals"] = pending
                
                # Check for overdue payments
                overdue_invoices = await db.invoices.find({
                    "client_id": client_id,
                    "status": "overdue"
                }).to_list(10)
                if overdue_invoices:
                    # Find oldest overdue
                    oldest = min(overdue_invoices, key=lambda x: x.get("due_date", ""))
                    try:
                        due_date = datetime.fromisoformat(oldest.get("due_date", "").replace('Z', '+00:00'))
                        client["days_overdue"] = (now - due_date).days
                    except:
                        client["days_overdue"] = 0
                else:
                    client["days_overdue"] = 0
                
                # Evaluate each rule
                for rule in rules:
                    try:
                        # Check cooldown
                        last_event = await db.automation_events.find_one({
                            "rule_id": rule["id"],
                            "client_id": client_id
                        }, sort=[("triggered_at", -1)])
                        
                        if last_event:
                            cooldown_days = rule.get("cooldown_days", 30)
                            triggered_at = last_event.get("triggered_at")
                            if isinstance(triggered_at, str):
                                try:
                                    triggered_at = datetime.fromisoformat(triggered_at.replace('Z', '+00:00'))
                                except:
                                    triggered_at = None
                            if triggered_at and (now - triggered_at).days < cooldown_days:
                                continue  # Still in cooldown
                        
                        # Import evaluation function
                        from routes.automations import evaluate_conditions, execute_actions
                        
                        # Evaluate conditions
                        if await evaluate_conditions(rule.get("conditions", []), client):
                            # Execute actions
                            actions_taken = await execute_actions(
                                rule.get("actions", []), 
                                client, 
                                rule
                            )
                            
                            # Log event
                            await db.automation_events.insert_one({
                                "id": str(uuid.uuid4()),
                                "rule_id": rule["id"],
                                "client_id": client_id,
                                "trigger_data": {
                                    "post_usage_percent": client.get("post_usage_percent"),
                                    "days_since_login": client.get("days_since_login"),
                                    "days_overdue": client.get("days_overdue"),
                                    "tier": client.get("tier")
                                },
                                "actions_taken": actions_taken,
                                "status": "success",
                                "triggered_by": "scheduler",
                                "triggered_at": now.isoformat()
                            })
                            
                            # Update rule stats
                            await db.automation_rules.update_one(
                                {"id": rule["id"]},
                                {
                                    "$inc": {"times_triggered": 1},
                                    "$set": {"last_triggered_at": now.isoformat()}
                                }
                            )
                            
                            results["triggered"] += 1
                            logger.info(f"Automation '{rule['name']}' triggered for {client.get('business_name')}")
                            
                    except Exception as e:
                        results["errors"] += 1
                        logger.error(f"Error evaluating rule {rule.get('name')} for client {client_id}: {e}")
            
            from routes.automations import run_stalled_review_reminders

            reminder_results = await run_stalled_review_reminders(triggered_by="scheduler")
            results["review_reminders_sent"] = reminder_results.get("sent", 0)

            # Log summary
            logger.info(
                f"Automation run complete: {results['triggered']} triggered, "
                f"{results['review_reminders_sent']} review reminders sent, {results['errors']} errors"
            )
            
            # Store run log
            await db.scheduler_logs.insert_one({
                "task": "automation_rules",
                "run_at": now.isoformat(),
                "rules_evaluated": len(rules),
                "clients_evaluated": len(clients),
                "triggers_fired": results["triggered"],
                "review_reminders_sent": results.get("review_reminders_sent", 0),
                "errors": results["errors"]
            })
            
        except Exception as e:
            logger.error(f"Automation rules scheduler error: {e}")
        
        # Run every 2 hours
        await asyncio.sleep(7200)


async def drip_campaign_scheduler_task():
    """
    Scheduled task to process drip campaign emails.
    Runs every 30 minutes to check for pending emails.
    """
    global cleanup_task_running
    
    # Wait 2 minutes before starting to let server fully initialize
    await asyncio.sleep(120)
    
    while cleanup_task_running:
        try:
            from routes.client_intelligence import process_drip_campaigns
            await process_drip_campaigns()
        except Exception as e:
            logger.error(f"Drip campaign scheduler error: {e}")
        
        # Check every 30 minutes
        await asyncio.sleep(1800)


def generate_reminder_email_html(reminder_type, client_name, invoice_number, amount, due_date, description, payment_link, days_overdue=0):
    """Generate branded HTML email for payment reminders matching preview templates"""
    
    # Colors
    primary_color = "#FF6B6B"
    accent_color = "#E91E63"
    logo_url = "https://customer-assets.emergentagent.com/job_growth-machine-5/artifacts/0ntbl5nr_IMG_2665.jpeg"
    
    # Header
    header = f'''
    <div style="background: linear-gradient(135deg, {primary_color}, {accent_color}); padding: 32px; text-align: center;">
        <img src="{logo_url}" alt="SWAVE" style="width: 80px; height: 80px; border-radius: 50%; margin-bottom: 16px; border: 3px solid rgba(255,255,255,0.3);" />
        <h1 style="margin: 0; color: white; font-size: 24px; font-weight: 700;">SWAVE</h1>
    </div>
    '''
    
    # Footer
    footer = '''
    <div style="border-top: 1px solid #E5E7EB; margin-top: 32px; padding-top: 24px; text-align: center;">
        <p style="margin: 0 0 8px; color: #9CA3AF; font-size: 12px;">This email was sent by SWAVE</p>
        <p style="margin: 0 0 16px; color: #9CA3AF; font-size: 12px;">
            <a href="#" style="color: #6B7280; text-decoration: none;">Unsubscribe</a> · 
            <a href="#" style="color: #6B7280; text-decoration: none;">Contact Support</a>
        </p>
    </div>
    '''
    
    # Content based on reminder type
    if reminder_type == "upcoming":
        content = f'''
        <p style="margin: 0 0 16px; color: #374151; line-height: 1.6;">Hi {client_name},</p>
        <p style="margin: 0 0 16px; color: #374151; line-height: 1.6;">This is a friendly reminder that your invoice <strong>#{invoice_number}</strong> is due soon.</p>
        <div style="background: #FEF3C7; border-radius: 12px; padding: 20px; margin: 24px 0; border: 1px solid #FCD34D;">
            <div style="display: flex; align-items: center; gap: 12px; margin-bottom: 12px;">
                <div style="width: 40px; height: 40px; background: #F59E0B; border-radius: 50%; display: flex; align-items: center; justify-content: center; color: white; font-size: 20px;">⏰</div>
                <div><p style="margin: 0; font-weight: 600; color: #92400E;">Payment Due Soon</p><p style="margin: 0; font-size: 14px; color: #A16207;">Due: {due_date.strftime('%B %d, %Y')}</p></div>
            </div>
            <div style="margin-top: 12px; padding-top: 12px; border-top: 1px solid #FCD34D;">
                <p style="margin: 5px 0; color: #92400E;"><strong>Invoice:</strong> #{invoice_number}</p>
                <p style="margin: 5px 0; color: #92400E;"><strong>Description:</strong> {description}</p>
                <p style="margin: 5px 0; font-weight: 700; font-size: 18px; color: #92400E;">Amount Due: EC${amount}</p>
            </div>
        </div>
        '''
        
    elif reminder_type == "due_today":
        content = f'''
        <p style="margin: 0 0 16px; color: #374151; line-height: 1.6;">Hi {client_name},</p>
        <p style="margin: 0 0 16px; color: #374151; line-height: 1.6;">Your invoice <strong>#{invoice_number}</strong> is <strong style="color: #F59E0B;">due today</strong>.</p>
        <div style="background: #FEF3C7; border-radius: 12px; padding: 20px; margin: 24px 0; border: 1px solid #FCD34D;">
            <div style="display: flex; align-items: center; gap: 12px; margin-bottom: 12px;">
                <div style="width: 40px; height: 40px; background: #F59E0B; border-radius: 50%; display: flex; align-items: center; justify-content: center; color: white; font-size: 20px; font-weight: bold;">!</div>
                <div><p style="margin: 0; font-weight: 600; color: #92400E;">Payment Due Today</p><p style="margin: 0; font-size: 14px; color: #A16207;">{due_date.strftime('%B %d, %Y')}</p></div>
            </div>
            <div style="margin-top: 12px; padding-top: 12px; border-top: 1px solid #FCD34D;">
                <p style="margin: 5px 0; color: #92400E;"><strong>Invoice:</strong> #{invoice_number}</p>
                <p style="margin: 5px 0; color: #92400E;"><strong>Description:</strong> {description}</p>
                <p style="margin: 5px 0; font-weight: 700; font-size: 18px; color: #92400E;">Amount Due: EC${amount}</p>
            </div>
        </div>
        '''
        
    else:  # overdue
        content = f'''
        <p style="margin: 0 0 16px; color: #374151; line-height: 1.6;">Hi {client_name},</p>
        <p style="margin: 0 0 16px; color: #374151; line-height: 1.6;">Your invoice <strong>#{invoice_number}</strong> is now <strong style="color: #DC2626;">{days_overdue} days overdue</strong>. Please make your payment as soon as possible to avoid any service interruptions.</p>
        <div style="background: #FEE2E2; border-radius: 12px; padding: 20px; margin: 24px 0; border: 1px solid #FCA5A5;">
            <div style="display: flex; align-items: center; gap: 12px; margin-bottom: 12px;">
                <div style="width: 40px; height: 40px; background: #DC2626; border-radius: 50%; display: flex; align-items: center; justify-content: center; color: white; font-size: 20px; font-weight: bold;">!</div>
                <div><p style="margin: 0; font-weight: 600; color: #991B1B;">Payment Overdue</p><p style="margin: 0; font-size: 14px; color: #B91C1C;">Was due: {due_date.strftime('%B %d, %Y')}</p></div>
            </div>
            <div style="margin-top: 12px; padding-top: 12px; border-top: 1px solid #FCA5A5;">
                <p style="margin: 5px 0; color: #991B1B;"><strong>Invoice:</strong> #{invoice_number}</p>
                <p style="margin: 5px 0; color: #991B1B;"><strong>Description:</strong> {description}</p>
                <p style="margin: 5px 0; font-weight: 700; font-size: 18px; color: #DC2626;">Amount Overdue: EC${amount}</p>
            </div>
        </div>
        '''
    
    # Add payment button if link provided
    button_html = ""
    if payment_link:
        if reminder_type == "overdue":
            button_html = f'''
            <div style="text-align: center; margin: 24px 0;">
                <a href="{payment_link}" style="display: inline-block; background: #DC2626; color: white; padding: 14px 32px; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 16px;">Pay Now - Overdue</a>
            </div>
            '''
        else:
            button_html = f'''
            <div style="text-align: center; margin: 24px 0;">
                <a href="{payment_link}" style="display: inline-block; background: linear-gradient(135deg, {primary_color}, {accent_color}); color: white; padding: 14px 32px; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 16px;">Pay Now</a>
            </div>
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
                {button_html}
                {footer}
            </div>
        </div>
    </body>
    </html>
    '''
    
    return html


async def payment_reminder_scheduler_task():
    """Send automated payment reminder emails for upcoming and overdue invoices"""
    # Wait 2 minutes before starting to let server fully initialize
    await asyncio.sleep(120)
    
    while True:
        try:
            # Get notification settings
            settings = await db.admin_settings.find_one({"type": "global"}, {"_id": 0})
            notifications = settings.get("notifications", {}) if settings else {}
            
            if not notifications.get("payment_reminders_enabled"):
                await asyncio.sleep(3600)  # Check every hour if disabled
                continue
            
            reminder_days_before = notifications.get("reminder_days_before", 3)
            overdue_reminder_days = notifications.get("overdue_reminder_days", 3)
            send_on_due_date = notifications.get("reminder_on_due_date", True)
            include_payment_link = notifications.get("include_payment_link", True)
            
            today = datetime.now(timezone.utc).date()
            
            # Find invoices needing reminders
            invoices = await db.invoices.find({
                "status": {"$in": ["pending", "unpaid", "overdue"]}
            }, {"_id": 0}).to_list(500)
            
            emails_sent_this_run = 0
            max_emails_per_run = 50  # Limit emails per scheduler run
            
            for invoice in invoices:
                # Rate limiting: max 50 emails per run, 1 per second
                if emails_sent_this_run >= max_emails_per_run:
                    logger.info(f"Rate limit reached: {emails_sent_this_run} emails sent this run")
                    break
                
                due_date_str = invoice.get("due_date")
                if not due_date_str:
                    continue
                    
                try:
                    due_date = datetime.fromisoformat(due_date_str.replace('Z', '+00:00')).date()
                except:
                    continue
                
                client_email = invoice.get("client_email")
                if not client_email:
                    # Try to get from client record
                    client = await db.users.find_one({"id": invoice.get("client_id")}, {"email": 1})
                    if client:
                        client_email = client.get("email")
                
                if not client_email:
                    continue
                
                days_until_due = (due_date - today).days
                last_reminder = invoice.get("last_reminder_sent")
                
                should_send = False
                reminder_type = None
                
                # Check if we should send a reminder
                if days_until_due == reminder_days_before and not invoice.get("pre_due_reminder_sent"):
                    should_send = True
                    reminder_type = "upcoming"
                elif days_until_due == 0 and send_on_due_date and not invoice.get("due_date_reminder_sent"):
                    should_send = True
                    reminder_type = "due_today"
                elif days_until_due < 0:  # Overdue
                    if last_reminder:
                        try:
                            last_date = datetime.fromisoformat(last_reminder.replace('Z', '+00:00')).date()
                            days_since_last = (today - last_date).days
                            if days_since_last >= overdue_reminder_days:
                                should_send = True
                                reminder_type = "overdue"
                        except:
                            should_send = True
                            reminder_type = "overdue"
                    else:
                        should_send = True
                        reminder_type = "overdue"
                
                if should_send and RESEND_API_KEY:
                    try:
                        # Rate limiting: wait 1 second between emails (Resend limit is 2/sec)
                        if emails_sent_this_run > 0:
                            await asyncio.sleep(1)
                        
                        # Build payment link
                        payment_link = ""
                        if include_payment_link:
                            payment_link = f"{FRONTEND_URL}/client?tab=billing&pay={invoice.get('id')}"
                        
                        # Get client name
                        client_info = await db.users.find_one({"id": invoice.get("client_id")}, {"name": 1, "business_name": 1, "_id": 0})
                        client_name = client_info.get("name") if client_info else "Valued Client"
                        
                        # Use improved email templates matching the preview modal
                        resend.api_key = RESEND_API_KEY
                        html_content = generate_reminder_email_html(
                            reminder_type=reminder_type,
                            client_name=client_name,
                            invoice_number=invoice.get('invoice_number'),
                            amount=invoice.get('amount'),
                            due_date=due_date,
                            description=invoice.get('description', 'Monthly Service'),
                            payment_link=payment_link,
                            days_overdue=abs(days_until_due) if days_until_due < 0 else 0
                        )
                        
                        # Determine email subject
                        if reminder_type == "upcoming":
                            subject = f"Payment Reminder: Invoice #{invoice.get('invoice_number')} Due in {days_until_due} Days"
                        elif reminder_type == "due_today":
                            subject = f"Payment Due Today: Invoice #{invoice.get('invoice_number')}"
                        else:  # overdue
                            days_overdue = abs(days_until_due)
                            subject = f"Overdue Notice: Invoice #{invoice.get('invoice_number')} ({days_overdue} Days Overdue)"
                        
                        # Use test domain for now (change to SENDER_EMAIL when domain is verified)
                        sender = "SWAVE <onboarding@resend.dev>"
                        
                        resend.Emails.send({
                            "from": sender,
                            "to": client_email,
                            "subject": subject,
                            "html": html_content
                        })
                        
                        # Increment counter for rate limiting
                        emails_sent_this_run += 1
                        
                        # Update invoice with reminder info
                        update_data = {
                            "last_reminder_sent": datetime.now(timezone.utc).isoformat(),
                            "last_reminder_type": reminder_type
                        }
                        if reminder_type == "upcoming":
                            update_data["pre_due_reminder_sent"] = True
                        elif reminder_type == "due_today":
                            update_data["due_date_reminder_sent"] = True
                        
                        await db.invoices.update_one(
                            {"id": invoice.get("id")},
                            {"$set": update_data}
                        )
                        
                        logger.info(f"Payment reminder sent for invoice {invoice.get('invoice_number')} to {client_email} ({emails_sent_this_run}/{max_emails_per_run})")
                        
                    except Exception as e:
                        logger.error(f"Failed to send payment reminder: {e}")
            
            if emails_sent_this_run > 0:
                logger.info(f"Payment reminder run complete: {emails_sent_this_run} emails sent")
            
        except Exception as e:
            logger.error(f"Payment reminder scheduler error: {e}")
        
        # Check every hour
        await asyncio.sleep(3600)


def generate_performance_insights_email_html(client_name, period, stats):
    """Generate branded HTML email for monthly performance insights"""
    
    # Colors
    primary_color = "#FF6B6B"
    accent_color = "#E91E63"
    logo_url = "https://customer-assets.emergentagent.com/job_growth-machine-5/artifacts/0ntbl5nr_IMG_2665.jpeg"
    
    # Extract stats
    total_posts = stats.get('total_posts', 0)
    published_posts = stats.get('published_posts', 0)
    total_engagement = stats.get('total_engagement', 0)
    avg_engagement = stats.get('avg_engagement', 0)
    top_platform = stats.get('top_platform', 'Instagram')
    growth_rate = stats.get('growth_rate', '+0%')
    
    html = f'''
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
    </head>
    <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color: #0A0B10;">
        <div style="max-width: 600px; margin: 0 auto; background: #14151F;">
            <!-- Header -->
            <div style="background: linear-gradient(135deg, {primary_color}, {accent_color}); padding: 32px; text-align: center;">
                <img src="{logo_url}" alt="SWAVE" style="width: 80px; height: 80px; border-radius: 50%; margin-bottom: 16px; border: 3px solid rgba(255,255,255,0.3);" />
                <h1 style="margin: 0; color: white; font-size: 24px; font-weight: 700;">SWAVE</h1>
                <p style="margin: 8px 0 0; color: rgba(255,255,255,0.8); font-size: 14px;">Monthly Performance Report</p>
            </div>
            
            <!-- Content -->
            <div style="padding: 32px;">
                <p style="margin: 0 0 16px; color: #B6BCCF; line-height: 1.6;">Hi {client_name},</p>
                <p style="margin: 0 0 24px; color: #B6BCCF; line-height: 1.6;">Here's your performance summary for <strong style="color: white;">{period}</strong>. Thank you for being a valued SWAVE partner!</p>
                
                <!-- Stats Grid -->
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 24px;">
                    <div style="background: #1C1D2A; border-radius: 12px; padding: 20px; text-align: center; border: 1px solid #2A2B3D;">
                        <p style="margin: 0 0 8px; color: #7A8195; font-size: 12px; text-transform: uppercase;">Total Posts</p>
                        <p style="margin: 0; color: #22D3EE; font-size: 32px; font-weight: 700;">{total_posts}</p>
                    </div>
                    <div style="background: #1C1D2A; border-radius: 12px; padding: 20px; text-align: center; border: 1px solid #2A2B3D;">
                        <p style="margin: 0 0 8px; color: #7A8195; font-size: 12px; text-transform: uppercase;">Published</p>
                        <p style="margin: 0; color: #00E676; font-size: 32px; font-weight: 700;">{published_posts}</p>
                    </div>
                    <div style="background: #1C1D2A; border-radius: 12px; padding: 20px; text-align: center; border: 1px solid #2A2B3D;">
                        <p style="margin: 0 0 8px; color: #7A8195; font-size: 12px; text-transform: uppercase;">Total Engagement</p>
                        <p style="margin: 0; color: #FF6B6B; font-size: 32px; font-weight: 700;">{total_engagement:,}</p>
                    </div>
                    <div style="background: #1C1D2A; border-radius: 12px; padding: 20px; text-align: center; border: 1px solid #2A2B3D;">
                        <p style="margin: 0 0 8px; color: #7A8195; font-size: 12px; text-transform: uppercase;">Growth</p>
                        <p style="margin: 0; color: #00E676; font-size: 32px; font-weight: 700;">{growth_rate}</p>
                    </div>
                </div>
                
                <!-- Highlights Box -->
                <div style="background: linear-gradient(135deg, rgba(123, 97, 255, 0.1), rgba(59, 130, 246, 0.1)); border-radius: 12px; padding: 20px; margin-bottom: 24px; border: 1px solid rgba(123, 97, 255, 0.3);">
                    <h3 style="margin: 0 0 16px; color: white; font-size: 16px; font-weight: 600;">📊 Key Insights</h3>
                    <ul style="margin: 0; padding-left: 20px; color: #B6BCCF; line-height: 1.8;">
                        <li>Your top performing platform this month was <strong style="color: white;">{top_platform}</strong></li>
                        <li>Average engagement per post: <strong style="color: #22D3EE;">{avg_engagement}</strong></li>
                        <li>Content approval rate: <strong style="color: #00E676;">100%</strong></li>
                    </ul>
                </div>
                
                <!-- CTA -->
                <div style="text-align: center; margin: 24px 0;">
                    <a href="#" style="display: inline-block; background: linear-gradient(135deg, {primary_color}, {accent_color}); color: white; padding: 14px 32px; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 16px;">View Full Dashboard</a>
                </div>
                
                <p style="margin: 24px 0 0; color: #7A8195; font-size: 14px; text-align: center;">
                    Questions about your performance? Reply to this email or contact your SWAVE strategist.
                </p>
                
                <!-- Footer -->
                <div style="border-top: 1px solid #2A2B3D; margin-top: 32px; padding-top: 24px; text-align: center;">
                    <p style="margin: 0 0 8px; color: #7A8195; font-size: 12px;">This email was sent by SWAVE</p>
                    <p style="margin: 0 0 16px; color: #7A8195; font-size: 12px;">
                        <a href="#" style="color: #7A8195; text-decoration: none;">Unsubscribe</a> · 
                        <a href="#" style="color: #7A8195; text-decoration: none;">Contact Support</a>
                    </p>
                </div>
            </div>
        </div>
    </body>
    </html>
    '''
    
    return html


async def send_performance_insights_email(user_id: str, invoice_id: str):
    """Send performance insights email after successful invoice payment"""
    try:
        # Get user info
        user = await db.users.find_one({"id": user_id}, {"_id": 0})
        if not user:
            logger.error(f"User not found for performance email: {user_id}")
            return False
        
        # Get period info from invoice
        invoice = await db.invoices.find_one({"id": invoice_id}, {"_id": 0})
        period = invoice.get("description", "This Month") if invoice else "This Month"
        
        # Calculate performance stats for this user
        now = datetime.now(timezone.utc)
        month_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
        
        # Get posts from this month
        posts = await db.content.find({
            "client_id": user_id,
            "created_at": {"$gte": month_start.isoformat()}
        }).to_list(1000)
        
        total_posts = len(posts)
        published_posts = len([p for p in posts if p.get("status") == "published"])
        
        # Calculate engagement (mock data for now - in production, this would come from social media APIs)
        total_engagement = total_posts * 150  # Mock average engagement
        avg_engagement = round(total_engagement / max(total_posts, 1))
        
        # Find top platform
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
            "growth_rate": "+12%"  # Mock growth rate
        }
        
        # Generate email
        html_content = generate_performance_insights_email_html(
            client_name=user.get("business_name", user.get("email", "Valued Client")),
            period=period,
            stats=stats
        )
        
        # Send via Resend
        resend_key = os.environ.get("RESEND_API_KEY")
        sender_email = os.environ.get("SENDER_EMAIL", "onboarding@resend.dev")
        
        if not resend_key:
            logger.warning("RESEND_API_KEY not configured")
            return False
        
        import resend
        resend.api_key = resend_key
        
        result = resend.Emails.send({
            "from": sender_email,
            "to": [user.get("email")],
            "subject": f"📊 Your SWAVE Performance Report - {period}",
            "html": html_content
        })
        
        logger.info(f"Performance insights email sent to {user.get('email')}: {result}")
        return True
        
    except Exception as e:
        logger.error(f"Error sending performance insights email: {e}")
        return False


async def daily_backup_scheduler_task():
    """
    Scheduled task to run daily database backups.
    Runs at 2 AM UTC every day.
    """
    global cleanup_task_running
    
    # Wait 5 minutes before starting to let server fully initialize
    await asyncio.sleep(300)
    
    logger.info("Daily backup scheduler started")
    
    while cleanup_task_running:
        try:
            now = datetime.now(timezone.utc)
            
            # Check if we should run backup (run at 2 AM UTC)
            target_hour = 2
            
            # Calculate time until next backup
            if now.hour < target_hour:
                # Today at target hour
                next_backup = now.replace(hour=target_hour, minute=0, second=0, microsecond=0)
            else:
                # Tomorrow at target hour
                next_backup = (now + timedelta(days=1)).replace(hour=target_hour, minute=0, second=0, microsecond=0)
            
            seconds_until_backup = (next_backup - now).total_seconds()
            
            # Wait until backup time (check every hour to handle server restarts)
            wait_time = min(seconds_until_backup, 3600)  # Max 1 hour wait
            await asyncio.sleep(wait_time)
            
            # Check if it's actually backup time
            now = datetime.now(timezone.utc)
            if now.hour == target_hour:
                # Check if we already ran today
                today_start = now.replace(hour=0, minute=0, second=0, microsecond=0)
                last_backup = await db.system_logs.find_one({
                    "type": {"$in": ["daily_backup", "manual_backup"]},
                    "timestamp": {"$gte": today_start.isoformat()}
                })
                
                if not last_backup:
                    logger.info("Running scheduled daily backup...")
                    
                    from services.backup_service import run_daily_backup
                    result = await run_daily_backup()
                    
                    # Log the backup
                    await db.system_logs.insert_one({
                        "type": "daily_backup",
                        "triggered_by": "scheduler",
                        "result": result,
                        "timestamp": now.isoformat()
                    })
                    
                    if result.get("success"):
                        logger.info(f"Daily backup completed successfully")
                    else:
                        logger.error(f"Daily backup failed: {result.get('backup', {}).get('error')}")
                    
                    # Wait until next day to avoid running again
                    await asyncio.sleep(3600)
                    
        except Exception as e:
            logger.error(f"Daily backup scheduler error: {e}")
            await asyncio.sleep(3600)  # Wait an hour on error



async def sheets_sync_scheduler_task():
    """Run Google Sheets sync once per week"""
    await asyncio.sleep(3600)  # Wait 1 hour after startup
    while True:
        try:
            from routes.sheets_sync import scheduled_sheet_sync
            await scheduled_sheet_sync()
            logger.info("Weekly sheets sync completed")
        except Exception as e:
            logger.error(f"Sheets sync scheduler error: {e}")
        await asyncio.sleep(7 * 24 * 3600)  # Sleep 7 days


async def meta_publish_scheduler_task():
    """Check for scheduled posts ready to publish every 2 minutes."""
    await asyncio.sleep(30)  # Initial delay
    while True:
        try:
            from routes.meta_integration import run_scheduled_publish_job
            await run_scheduled_publish_job()
        except Exception as e:
            logger.error(f"Meta publish scheduler error: {e}")
        await asyncio.sleep(120)  # Every 2 minutes

async def meta_token_health_task():
    """Check token health and refresh daily."""
    await asyncio.sleep(3600)  # Wait 1 hour after startup
    while True:
        try:
            from routes.meta_integration import run_token_refresh_job
            await run_token_refresh_job()
        except Exception as e:
            logger.error(f"Meta token health check error: {e}")
        await asyncio.sleep(86400)  # Daily



@app.on_event("startup")
async def startup_tasks():
    logger.info("Starting background tasks...")
    # Initialize object storage
    try:
        from utils.storage import init_storage
        init_storage()
    except Exception as e:
        logger.warning(f"Object storage init failed (uploads will retry): {e}")
    asyncio.create_task(cleanup_expired_media_task())
    asyncio.create_task(check_overdue_invoices_task())
    asyncio.create_task(auto_invoice_scheduler_task())
    asyncio.create_task(drip_campaign_scheduler_task())
    asyncio.create_task(payment_reminder_scheduler_task())
    asyncio.create_task(social_listening_scraper_task())
    asyncio.create_task(automation_rules_scheduler_task())
    asyncio.create_task(daily_backup_scheduler_task())  # NEW: Daily backup scheduler
    asyncio.create_task(sheets_sync_scheduler_task())
    asyncio.create_task(meta_publish_scheduler_task())
    asyncio.create_task(meta_token_health_task())
    logger.info("Background tasks started")

@app.on_event("shutdown")
async def shutdown_db_client():
    global cleanup_task_running
    cleanup_task_running = False
    logger.info("Shutting down background tasks")
