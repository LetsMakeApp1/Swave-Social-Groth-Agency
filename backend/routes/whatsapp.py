# WhatsApp Business Integration Routes
# Uses Twilio WhatsApp API for sending notifications and messages

from fastapi import APIRouter, HTTPException, Depends, Request, BackgroundTasks
from pydantic import BaseModel
from typing import Optional, List
import uuid
import os
import logging
from datetime import datetime, timezone

# Shared imports
import sys
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from shared.database import db

# Auth dependencies
from routes.auth import get_current_user

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/whatsapp", tags=["WhatsApp"])

# ============== CONFIG ==============

TWILIO_ACCOUNT_SID = os.environ.get("TWILIO_ACCOUNT_SID", "")
TWILIO_AUTH_TOKEN = os.environ.get("TWILIO_AUTH_TOKEN", "")
TWILIO_WHATSAPP_NUMBER = os.environ.get("TWILIO_WHATSAPP_NUMBER", "")  # Format: whatsapp:+14155238886

# Initialize Twilio client if credentials available
twilio_client = None
if TWILIO_ACCOUNT_SID and TWILIO_AUTH_TOKEN:
    try:
        from twilio.rest import Client
        twilio_client = Client(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN)
        logger.info("Twilio WhatsApp client initialized")
    except Exception as e:
        logger.warning(f"Failed to initialize Twilio client: {e}")

# ============== MODELS ==============

class WhatsAppMessage(BaseModel):
    to_phone: str  # Phone number with country code (e.g., +1234567890)
    message: str
    template_name: Optional[str] = None  # For template messages
    template_data: Optional[dict] = None

class BulkWhatsAppMessage(BaseModel):
    phone_numbers: List[str]
    message: str

class WhatsAppWebhookPayload(BaseModel):
    from_number: Optional[str] = None
    body: Optional[str] = None
    message_sid: Optional[str] = None

class NotificationRequest(BaseModel):
    client_id: str
    notification_type: str  # booking_confirmation, payment_reminder, content_approval, welcome
    custom_message: Optional[str] = None

# ============== HELPER FUNCTIONS ==============

def format_phone_for_whatsapp(phone: str) -> str:
    """Format phone number for WhatsApp API"""
    # Remove any non-digit characters except +
    cleaned = ''.join(c for c in phone if c.isdigit() or c == '+')
    
    # Ensure it starts with +
    if not cleaned.startswith('+'):
        # Assume St. Lucia (+1758) if no country code
        if len(cleaned) == 7:  # Local St. Lucia number
            cleaned = '+1758' + cleaned
        elif len(cleaned) == 10:  # US/Canada format
            cleaned = '+1' + cleaned
        else:
            cleaned = '+' + cleaned
    
    return f"whatsapp:{cleaned}"

async def log_whatsapp_message(
    to_phone: str,
    message: str,
    status: str,
    message_sid: Optional[str] = None,
    error: Optional[str] = None,
    notification_type: Optional[str] = None,
    client_id: Optional[str] = None
):
    """Log WhatsApp message to database"""
    log_doc = {
        "id": str(uuid.uuid4()),
        "to_phone": to_phone,
        "message": message[:500],  # Truncate for storage
        "status": status,
        "message_sid": message_sid,
        "error": error,
        "notification_type": notification_type,
        "client_id": client_id,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.whatsapp_logs.insert_one(log_doc)
    return log_doc["id"]

async def send_whatsapp_message(
    to_phone: str,
    message: str,
    notification_type: Optional[str] = None,
    client_id: Optional[str] = None
) -> dict:
    """Send a WhatsApp message via Twilio"""
    
    if not twilio_client:
        logger.warning("Twilio client not configured - WhatsApp message not sent")
        await log_whatsapp_message(
            to_phone=to_phone,
            message=message,
            status="skipped",
            error="Twilio not configured",
            notification_type=notification_type,
            client_id=client_id
        )
        return {"success": False, "error": "WhatsApp not configured", "mocked": True}
    
    try:
        formatted_to = format_phone_for_whatsapp(to_phone)
        
        twilio_message = twilio_client.messages.create(
            body=message,
            from_=TWILIO_WHATSAPP_NUMBER,
            to=formatted_to
        )
        
        await log_whatsapp_message(
            to_phone=to_phone,
            message=message,
            status="sent",
            message_sid=twilio_message.sid,
            notification_type=notification_type,
            client_id=client_id
        )
        
        logger.info(f"WhatsApp message sent to {to_phone}: {twilio_message.sid}")
        
        return {
            "success": True,
            "message_sid": twilio_message.sid,
            "status": twilio_message.status
        }
        
    except Exception as e:
        error_msg = str(e)
        logger.error(f"Failed to send WhatsApp message to {to_phone}: {error_msg}")
        
        await log_whatsapp_message(
            to_phone=to_phone,
            message=message,
            status="failed",
            error=error_msg,
            notification_type=notification_type,
            client_id=client_id
        )
        
        return {"success": False, "error": error_msg}

# ============== MESSAGE TEMPLATES ==============

MESSAGE_TEMPLATES = {
    "welcome": """🎉 Welcome to SWAVE, {business_name}!

Your growth journey starts now. Here's what happens next:

1️⃣ Complete your onboarding checklist
2️⃣ Upload your brand assets
3️⃣ We'll build your custom system

Questions? Reply to this message or visit your dashboard.

- The SWAVE Team""",

    "booking_confirmation": """✅ Booking Confirmed!

Hi {business_name},

Your strategy call is scheduled for:
📅 {date}
⏰ {time}

We'll discuss your {tier} tier package and growth goals.

Reply RESCHEDULE if you need to change the time.

- SWAVE Team""",

    "payment_reminder": """💳 Payment Reminder

Hi {business_name},

Your invoice for EC${amount} is due on {due_date}.

Pay now: {payment_link}

Questions about your invoice? Reply to this message.

- SWAVE Team""",

    "content_approval": """📝 Content Ready for Review

Hi {business_name},

{post_count} new post(s) are ready for your approval!

Review them in your dashboard to schedule for publishing.

Dashboard: {dashboard_link}

- SWAVE Team""",

    "system_live": """🚀 Your SWAVE System is LIVE!

{business_name}, great news!

Your website/system is now live and ready to capture leads.

🔗 {system_url}

Monitor your growth in the dashboard.

- SWAVE Team""",

    "monthly_report": """📊 Your Monthly Growth Report

Hi {business_name},

Here's your {month} summary:

📈 Leads: {leads}
📅 Bookings: {bookings}
📱 Posts: {posts}

View full report: {report_link}

- SWAVE Team"""
}

def render_template(template_name: str, data: dict) -> str:
    """Render a message template with provided data"""
    template = MESSAGE_TEMPLATES.get(template_name)
    if not template:
        return None
    
    try:
        return template.format(**data)
    except KeyError as e:
        logger.error(f"Missing template variable: {e}")
        return None

# ============== ROUTES ==============

@router.get("/status")
async def get_whatsapp_status():
    """Check WhatsApp integration status"""
    return {
        "configured": bool(twilio_client),
        "whatsapp_number": TWILIO_WHATSAPP_NUMBER if twilio_client else None,
        "provider": "twilio"
    }

@router.post("/send")
async def send_message(
    message: WhatsAppMessage,
    background_tasks: BackgroundTasks,
    current_user: dict = Depends(get_current_user)
):
    """Send a WhatsApp message to a phone number (admin only)"""
    if not current_user.get("is_admin") and current_user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    
    # If template specified, render it
    if message.template_name and message.template_data:
        rendered = render_template(message.template_name, message.template_data)
        if rendered:
            message.message = rendered
    
    result = await send_whatsapp_message(
        to_phone=message.to_phone,
        message=message.message
    )
    
    return result

@router.post("/send-bulk")
async def send_bulk_messages(
    bulk_message: BulkWhatsAppMessage,
    background_tasks: BackgroundTasks,
    current_user: dict = Depends(get_current_user)
):
    """Send WhatsApp message to multiple recipients (admin only)"""
    if not current_user.get("is_admin") and current_user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    
    results = []
    for phone in bulk_message.phone_numbers[:50]:  # Limit to 50 recipients
        result = await send_whatsapp_message(
            to_phone=phone,
            message=bulk_message.message
        )
        results.append({"phone": phone, **result})
    
    sent = sum(1 for r in results if r.get("success"))
    failed = len(results) - sent
    
    return {
        "total": len(results),
        "sent": sent,
        "failed": failed,
        "results": results
    }

@router.post("/notify")
async def send_notification(
    notification: NotificationRequest,
    background_tasks: BackgroundTasks,
    current_user: dict = Depends(get_current_user)
):
    """Send a templated notification to a client (admin only)"""
    if not current_user.get("is_admin") and current_user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    
    # Get client info
    client = await db.users.find_one({"id": notification.client_id}, {"_id": 0, "password_hash": 0})
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")
    
    phone = client.get("phone")
    if not phone:
        raise HTTPException(status_code=400, detail="Client has no phone number")
    
    # Build template data
    template_data = {
        "business_name": client.get("business_name", "there"),
        "tier": client.get("tier", "starter"),
        "dashboard_link": f"{os.environ.get('FRONTEND_URL', '')}/dashboard"
    }
    
    # Use custom message or render template
    if notification.custom_message:
        message = notification.custom_message
    else:
        message = render_template(notification.notification_type, template_data)
        if not message:
            raise HTTPException(status_code=400, detail=f"Unknown notification type: {notification.notification_type}")
    
    result = await send_whatsapp_message(
        to_phone=phone,
        message=message,
        notification_type=notification.notification_type,
        client_id=notification.client_id
    )
    
    return result

@router.post("/webhook")
async def whatsapp_webhook(request: Request):
    """Handle incoming WhatsApp messages from Twilio webhook"""
    try:
        form_data = await request.form()
        
        from_number = form_data.get("From", "").replace("whatsapp:", "")
        body = form_data.get("Body", "")
        message_sid = form_data.get("MessageSid", "")
        
        logger.info(f"Received WhatsApp message from {from_number}: {body}")
        
        # Log incoming message
        await db.whatsapp_incoming.insert_one({
            "id": str(uuid.uuid4()),
            "from_number": from_number,
            "body": body,
            "message_sid": message_sid,
            "received_at": datetime.now(timezone.utc).isoformat()
        })
        
        # Find user by phone
        user = await db.users.find_one({"phone": {"$regex": from_number[-7:]}})
        
        # Process commands
        response_message = None
        body_lower = body.strip().lower()
        
        if body_lower in ["help", "menu", "?"]:
            response_message = """🤖 SWAVE Bot Commands:

• STATUS - Check your system status
• REPORT - Get your latest growth report
• SUPPORT - Contact support team
• HELP - Show this menu

Reply with any command!"""

        elif body_lower == "status" and user:
            onboarding = await db.onboarding_progress.find_one({"user_id": user["id"]})
            status = onboarding.get("status", "onboarding") if onboarding else "new"
            response_message = f"""📊 Your SWAVE Status:

Business: {user.get('business_name', 'N/A')}
Plan: {user.get('tier', 'starter').title()}
System: {status.title()}

Visit your dashboard for more details."""

        elif body_lower == "support":
            response_message = """📞 SWAVE Support

Email: hello@swaveservices.com

Or describe your issue here and we'll get back to you shortly!"""

        elif body_lower == "report" and user:
            response_message = f"""📈 Quick Stats for {user.get('business_name', 'Your Business')}

View your full growth report in the dashboard.

We'll send you a monthly summary automatically!"""

        else:
            # Log as support inquiry
            await db.support_messages.insert_one({
                "id": str(uuid.uuid4()),
                "user_id": user["id"] if user else None,
                "user_email": user["email"] if user else None,
                "business_name": user.get("business_name") if user else None,
                "subject": "WhatsApp Message",
                "message": body,
                "category": "whatsapp",
                "status": "open",
                "phone": from_number,
                "created_at": datetime.now(timezone.utc).isoformat()
            })
            
            response_message = """Thanks for your message! 

Our team will get back to you soon.

Reply HELP for available commands."""

        # Send response if we have Twilio configured
        if response_message and twilio_client:
            try:
                twilio_client.messages.create(
                    body=response_message,
                    from_=TWILIO_WHATSAPP_NUMBER,
                    to=f"whatsapp:{from_number}"
                )
            except Exception as e:
                logger.error(f"Failed to send response: {e}")
        
        return {"status": "received"}
        
    except Exception as e:
        logger.error(f"Webhook error: {e}")
        return {"status": "error", "message": str(e)}

@router.get("/logs")
async def get_message_logs(
    limit: int = 50,
    current_user: dict = Depends(get_current_user)
):
    """Get WhatsApp message logs (admin only)"""
    if not current_user.get("is_admin") and current_user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    
    logs = await db.whatsapp_logs.find({}, {"_id": 0}).sort("created_at", -1).limit(limit).to_list(limit)
    return {"logs": logs}

@router.get("/templates")
async def get_message_templates(current_user: dict = Depends(get_current_user)):
    """Get available message templates"""
    if not current_user.get("is_admin") and current_user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    
    return {
        "templates": [
            {"name": name, "preview": template[:100] + "..."}
            for name, template in MESSAGE_TEMPLATES.items()
        ]
    }

# ============== AUTO-NOTIFICATION HELPERS ==============

async def send_welcome_notification(user_id: str):
    """Send welcome message when a new client registers"""
    user = await db.users.find_one({"id": user_id}, {"_id": 0, "password_hash": 0})
    if not user or not user.get("phone"):
        return
    
    message = render_template("welcome", {
        "business_name": user.get("business_name", "there")
    })
    
    await send_whatsapp_message(
        to_phone=user["phone"],
        message=message,
        notification_type="welcome",
        client_id=user_id
    )

async def send_booking_notification(booking_id: str):
    """Send booking confirmation when a strategy call is booked"""
    booking = await db.bookings.find_one({"id": booking_id}, {"_id": 0})
    if not booking:
        return
    
    user = None
    if booking.get("user_id"):
        user = await db.users.find_one({"id": booking["user_id"]}, {"_id": 0, "password_hash": 0})
    elif booking.get("lead_id"):
        lead = await db.leads.find_one({"id": booking["lead_id"]}, {"_id": 0})
        if lead:
            user = {"phone": lead.get("phone"), "business_name": lead.get("business_name"), "tier": lead.get("tier")}
    
    if not user or not user.get("phone"):
        return
    
    message = render_template("booking_confirmation", {
        "business_name": user.get("business_name", "there"),
        "date": booking.get("date", "TBD"),
        "time": booking.get("time_slot", "TBD"),
        "tier": user.get("tier", "starter")
    })
    
    await send_whatsapp_message(
        to_phone=user["phone"],
        message=message,
        notification_type="booking_confirmation",
        client_id=user.get("id")
    )
