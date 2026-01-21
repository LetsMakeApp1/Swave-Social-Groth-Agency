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


async def payment_reminder_scheduler_task():
    """Send automated payment reminder emails for upcoming and overdue invoices"""
    while True:
        try:
            # Get notification settings
            settings = await db.admin_settings.find_one({}, {"_id": 0})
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
            
            for invoice in invoices:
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
                        # Build payment link
                        payment_link = ""
                        if include_payment_link:
                            payment_link = f"{FRONTEND_URL}/client?tab=billing&pay={invoice.get('id')}"
                        
                        # Determine email subject and content
                        if reminder_type == "upcoming":
                            subject = f"Payment Reminder: Invoice #{invoice.get('invoice_number')} due in {days_until_due} days"
                            message = f"This is a friendly reminder that your invoice #{invoice.get('invoice_number')} for EC${invoice.get('amount')} is due on {due_date.strftime('%B %d, %Y')}."
                        elif reminder_type == "due_today":
                            subject = f"Payment Due Today: Invoice #{invoice.get('invoice_number')}"
                            message = f"Your invoice #{invoice.get('invoice_number')} for EC${invoice.get('amount')} is due today."
                        else:  # overdue
                            days_overdue = abs(days_until_due)
                            subject = f"Overdue Payment: Invoice #{invoice.get('invoice_number')} ({days_overdue} days overdue)"
                            message = f"Your invoice #{invoice.get('invoice_number')} for EC${invoice.get('amount')} is now {days_overdue} days overdue. Please pay as soon as possible to avoid service interruption."
                        
                        # Send email
                        resend.api_key = RESEND_API_KEY
                        html_content = f"""
                        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                            <div style="background: linear-gradient(135deg, #00d4aa 0%, #7B61FF 100%); padding: 20px; text-align: center;">
                                <h1 style="color: white; margin: 0;">SWAVE</h1>
                            </div>
                            <div style="padding: 30px; background: #0a0a0f; color: white;">
                                <h2 style="color: #00d4aa;">Payment {reminder_type.replace('_', ' ').title()}</h2>
                                <p style="font-size: 16px; line-height: 1.6;">{message}</p>
                                <div style="background: #1a1a2e; padding: 20px; border-radius: 10px; margin: 20px 0;">
                                    <p style="margin: 5px 0;"><strong>Invoice:</strong> #{invoice.get('invoice_number')}</p>
                                    <p style="margin: 5px 0;"><strong>Amount:</strong> EC${invoice.get('amount')}</p>
                                    <p style="margin: 5px 0;"><strong>Due Date:</strong> {due_date.strftime('%B %d, %Y')}</p>
                                    <p style="margin: 5px 0;"><strong>Description:</strong> {invoice.get('description', 'Monthly Service')}</p>
                                </div>
                                {f'<a href="{payment_link}" style="display: inline-block; background: linear-gradient(135deg, #00d4aa 0%, #00b894 100%); color: white; padding: 15px 30px; text-decoration: none; border-radius: 8px; font-weight: bold; margin-top: 10px;">Pay Now →</a>' if payment_link else ''}
                            </div>
                            <div style="padding: 20px; text-align: center; color: #666; font-size: 12px;">
                                <p>Questions? Reply to this email or contact support.</p>
                            </div>
                        </div>
                        """
                        
                        resend.Emails.send({
                            "from": SENDER_EMAIL,
                            "to": client_email,
                            "subject": subject,
                            "html": html_content
                        })
                        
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
                        
                        logger.info(f"Payment reminder sent for invoice {invoice.get('invoice_number')} to {client_email}")
                        
                    except Exception as e:
                        logger.error(f"Failed to send payment reminder: {e}")
            
        except Exception as e:
            logger.error(f"Payment reminder scheduler error: {e}")
        
        # Check every hour
        await asyncio.sleep(3600)


@app.on_event("startup")
async def startup_tasks():
    logger.info("Starting background tasks...")
    asyncio.create_task(cleanup_expired_media_task())
    asyncio.create_task(check_overdue_invoices_task())
    asyncio.create_task(auto_invoice_scheduler_task())
    asyncio.create_task(drip_campaign_scheduler_task())
    asyncio.create_task(payment_reminder_scheduler_task())
    logger.info("Background tasks started")

@app.on_event("shutdown")
async def shutdown_db_client():
    global cleanup_task_running
    cleanup_task_running = False
    logger.info("Shutting down background tasks")
