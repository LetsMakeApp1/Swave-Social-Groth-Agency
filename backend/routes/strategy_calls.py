# Strategy Call Routes - Call-based Closing Workflow
# This module handles the strategy call flow for closing deals

from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel, EmailStr
from typing import Optional, List, Literal
from datetime import datetime, timezone, timedelta
import uuid
import os
import logging

from shared.database import db

router = APIRouter(prefix="/strategy-calls", tags=["Strategy Calls"])
logger = logging.getLogger(__name__)


# ============== MODELS ==============

class ScheduleCallRequest(BaseModel):
    assessment_id: str
    date: str  # YYYY-MM-DD
    time_slot: str  # e.g., "10:00 AM"
    name: Optional[str] = None
    email: Optional[EmailStr] = None
    phone: Optional[str] = None
    notes: Optional[str] = None


class CallOutcomeRequest(BaseModel):
    outcome: Literal["approved", "follow_up", "not_interested"]
    notes: Optional[str] = None
    follow_up_date: Optional[str] = None  # For follow_up outcome
    recommended_services: Optional[List[str]] = []  # For approved outcome


# ============== HELPER FUNCTIONS ==============

async def send_email(to: str, subject: str, html: str) -> bool:
    """Send an email via Resend"""
    try:
        import resend
        RESEND_API_KEY = os.environ.get('RESEND_API_KEY')
        SENDER_EMAIL = os.environ.get('SENDER_EMAIL', 'hello@swaveservices.com')
        
        if not RESEND_API_KEY:
            logger.warning("No RESEND_API_KEY configured")
            return False
        
        resend.api_key = RESEND_API_KEY
        resend.Emails.send({
            "from": SENDER_EMAIL,
            "to": to,
            "subject": subject,
            "html": html
        })
        return True
    except Exception as e:
        logger.error(f"Failed to send email: {e}")
        return False


async def create_admin_notification(notification_type: str, title: str, message: str, data: dict, priority: str = "normal"):
    """Create notification for admin"""
    try:
        from routes.push_notifications import create_admin_notification as notify
        await notify(notification_type, title, message, data, priority)
    except Exception as e:
        logger.warning(f"Could not create admin notification: {e}")


async def schedule_reminder(call_id: str, reminder_time: datetime, reminder_type: str):
    """Schedule a reminder for the call"""
    reminder_doc = {
        "id": str(uuid.uuid4()),
        "call_id": call_id,
        "reminder_type": reminder_type,  # "24h" or "1h"
        "scheduled_for": reminder_time.isoformat(),
        "sent": False,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.call_reminders.insert_one(reminder_doc)
    return reminder_doc["id"]


# ============== ENDPOINTS ==============

@router.post("/schedule")
async def schedule_strategy_call(request: ScheduleCallRequest):
    """Schedule a strategy call from assessment results"""
    
    # Get assessment result
    assessment = await db.assessment_results.find_one(
        {"id": request.assessment_id}, 
        {"_id": 0}
    )
    if not assessment:
        raise HTTPException(status_code=404, detail="Assessment not found")
    
    # Use provided info or fallback to assessment data
    email = request.email or assessment.get("email")
    name = request.name or assessment.get("contact_name", "")
    phone = request.phone or assessment.get("phone", "")
    business_name = assessment.get("business_name", "")
    
    if not email:
        raise HTTPException(status_code=400, detail="Email is required")
    
    now = datetime.now(timezone.utc)
    call_id = str(uuid.uuid4())
    
    # Parse the scheduled datetime
    try:
        # Combine date and time for scheduling
        date_str = request.date  # YYYY-MM-DD
        time_str = request.time_slot  # e.g., "10:00 AM"
        # For reminder scheduling, we'll use the date directly
        call_datetime_str = f"{date_str} {time_str}"
    except Exception:
        call_datetime_str = f"{request.date} {request.time_slot}"
    
    # Create strategy call record
    call_doc = {
        "id": call_id,
        "assessment_id": request.assessment_id,
        "email": email,
        "name": name,
        "phone": phone,
        "business_name": business_name,
        "date": request.date,
        "time_slot": request.time_slot,
        "notes": request.notes,
        "status": "scheduled",
        "outcome": None,  # Will be set by admin: approved/follow_up/not_interested
        "outcome_notes": None,
        "recommended_tier": assessment.get("recommended_tier"),
        "recommended_services": assessment.get("recommended_services", []),
        "readiness_score": assessment.get("readiness_score"),
        "created_at": now.isoformat(),
        "updated_at": now.isoformat(),
        # Tracking
        "confirmation_sent": False,
        "reminder_24h_sent": False,
        "reminder_1h_sent": False
    }
    
    await db.strategy_calls.insert_one(call_doc)
    
    # Update assessment result
    await db.assessment_results.update_one(
        {"id": request.assessment_id},
        {"$set": {
            "strategy_call_scheduled": True,
            "strategy_call_id": call_id,
            "updated_at": now.isoformat()
        }}
    )
    
    # Send confirmation email
    confirmation_html = f"""
    <html>
    <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #0f0f1a; color: #fff; padding: 40px; margin: 0;">
        <div style="max-width: 560px; margin: 0 auto; background: linear-gradient(135deg, #1a1a2e 0%, #16162b 100%); border-radius: 20px; padding: 40px; border: 1px solid rgba(123, 97, 255, 0.2);">
            <div style="text-align: center; margin-bottom: 30px;">
                <h1 style="color: #7B61FF; margin: 0; font-size: 28px;">Strategy Call Confirmed!</h1>
            </div>
            
            <p style="color: #a0a0b8; font-size: 16px; line-height: 1.6;">Hi {name or 'there'},</p>
            
            <p style="color: #a0a0b8; font-size: 16px; line-height: 1.6;">
                Your strategy call has been scheduled. We're excited to discuss your growth plan for <strong style="color: #fff;">{business_name or 'your business'}</strong>.
            </p>
            
            <div style="background: rgba(123, 97, 255, 0.1); border: 1px solid rgba(123, 97, 255, 0.3); border-radius: 12px; padding: 24px; margin: 24px 0;">
                <p style="margin: 0 0 12px 0; color: #fff;"><strong>📅 Date:</strong> {request.date}</p>
                <p style="margin: 0; color: #fff;"><strong>⏰ Time:</strong> {request.time_slot}</p>
            </div>
            
            <div style="background: rgba(0, 212, 170, 0.1); border-radius: 12px; padding: 20px; margin: 24px 0;">
                <p style="color: #00d4aa; font-weight: 600; margin: 0 0 8px 0;">What to expect:</p>
                <ul style="color: #a0a0b8; margin: 0; padding-left: 20px; line-height: 1.8;">
                    <li>Review your personalized growth plan</li>
                    <li>Discuss your business goals and challenges</li>
                    <li>Get answers to any questions</li>
                    <li>Map out next steps together</li>
                </ul>
            </div>
            
            <p style="color: #666; font-size: 13px; text-align: center; margin-top: 30px;">
                Need to reschedule? Simply reply to this email.
            </p>
        </div>
    </body>
    </html>
    """
    
    email_sent = await send_email(
        to=email,
        subject="✅ Your SWAVE Strategy Call is Confirmed",
        html=confirmation_html
    )
    
    if email_sent:
        await db.strategy_calls.update_one(
            {"id": call_id},
            {"$set": {"confirmation_sent": True}}
        )
    
    # Create admin notification
    await create_admin_notification(
        notification_type="strategy_call_scheduled",
        title="New Strategy Call Scheduled",
        message=f"{business_name or email} scheduled a strategy call for {request.date} at {request.time_slot}",
        data={
            "call_id": call_id,
            "assessment_id": request.assessment_id,
            "email": email,
            "business_name": business_name,
            "date": request.date,
            "time_slot": request.time_slot,
            "recommended_tier": assessment.get("recommended_tier")
        },
        priority="high"
    )
    
    # Schedule reminders (24h and 1h before)
    try:
        from dateutil import parser
        # Parse the date and time
        call_dt = parser.parse(f"{request.date} {request.time_slot}")
        
        # 24-hour reminder
        reminder_24h = call_dt - timedelta(hours=24)
        if reminder_24h > now:
            await schedule_reminder(call_id, reminder_24h, "24h")
        
        # 1-hour reminder
        reminder_1h = call_dt - timedelta(hours=1)
        if reminder_1h > now:
            await schedule_reminder(call_id, reminder_1h, "1h")
    except Exception as e:
        logger.warning(f"Could not schedule reminders: {e}")
    
    return {
        "status": "scheduled",
        "call_id": call_id,
        "message": f"Strategy call scheduled for {request.date} at {request.time_slot}",
        "confirmation_sent": email_sent
    }


@router.get("/{call_id}")
async def get_strategy_call(call_id: str):
    """Get strategy call details"""
    call = await db.strategy_calls.find_one({"id": call_id}, {"_id": 0})
    if not call:
        raise HTTPException(status_code=404, detail="Strategy call not found")
    return call


@router.get("/")
async def list_strategy_calls(
    status: Optional[str] = None,
    outcome: Optional[str] = None,
    limit: int = 50,
    skip: int = 0
):
    """List strategy calls (admin)"""
    query = {}
    if status:
        query["status"] = status
    if outcome:
        query["outcome"] = outcome
    
    calls = await db.strategy_calls.find(
        query, 
        {"_id": 0}
    ).sort("created_at", -1).skip(skip).limit(limit).to_list(limit)
    
    total = await db.strategy_calls.count_documents(query)
    
    return {
        "calls": calls,
        "total": total,
        "limit": limit,
        "skip": skip
    }


@router.post("/{call_id}/outcome")
async def set_call_outcome(call_id: str, request: CallOutcomeRequest):
    """Admin marks call outcome - this is the key closing workflow"""
    
    call = await db.strategy_calls.find_one({"id": call_id}, {"_id": 0})
    if not call:
        raise HTTPException(status_code=404, detail="Strategy call not found")
    
    now = datetime.now(timezone.utc)
    email = call.get("email")
    name = call.get("name", "there")
    business_name = call.get("business_name", "your business")
    
    # Update call record
    update_data = {
        "outcome": request.outcome,
        "outcome_notes": request.notes,
        "outcome_set_at": now.isoformat(),
        "updated_at": now.isoformat(),
        "status": "completed"
    }
    
    if request.outcome == "approved":
        # ============== APPROVED FLOW ==============
        # 1. Auto-generate invoice
        # 2. Create payment link
        # 3. Send onboarding invitation
        
        update_data["approved_services"] = request.recommended_services
        
        # Get assessment for pricing details
        assessment = await db.assessment_results.find_one(
            {"id": call.get("assessment_id")},
            {"_id": 0}
        )
        
        # Create invoice
        invoice_id = str(uuid.uuid4())
        tier_details = assessment.get("tier_details", {}) if assessment else {}
        monthly_cost = tier_details.get("monthly_cost", 0)
        setup_min = assessment.get("setup_investment", {}).get("min", 0) if assessment else 0
        
        invoice_doc = {
            "id": invoice_id,
            "strategy_call_id": call_id,
            "assessment_id": call.get("assessment_id"),
            "client_email": email,
            "client_name": name,
            "business_name": business_name,
            "status": "pending",
            "items": [
                {
                    "description": f"{tier_details.get('name', 'Growth')} Tier - Setup Fee",
                    "amount": setup_min,
                    "type": "setup"
                },
                {
                    "description": f"{tier_details.get('name', 'Growth')} Tier - Monthly",
                    "amount": monthly_cost,
                    "type": "monthly"
                }
            ],
            "total": setup_min + monthly_cost,
            "currency": "XCD",
            "created_at": now.isoformat(),
            "due_date": (now + timedelta(days=7)).isoformat(),
            "auto_generated": True,
            "source": "strategy_call_approval"
        }
        
        await db.invoices.insert_one(invoice_doc)
        update_data["invoice_id"] = invoice_id
        
        # Generate payment link (using existing Stripe integration)
        frontend_url = os.environ.get('FRONTEND_URL', 'https://swave-payment-polish.preview.emergentagent.com')
        payment_link = f"{frontend_url}/pay/{invoice_id}"
        update_data["payment_link"] = payment_link
        
        # Send onboarding invitation email
        onboarding_html = f"""
        <html>
        <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #0f0f1a; color: #fff; padding: 40px; margin: 0;">
            <div style="max-width: 560px; margin: 0 auto; background: linear-gradient(135deg, #1a1a2e 0%, #16162b 100%); border-radius: 20px; padding: 40px; border: 1px solid rgba(123, 97, 255, 0.2);">
                <div style="text-align: center; margin-bottom: 30px;">
                    <h1 style="color: #00d4aa; margin: 0; font-size: 28px;">Welcome to SWAVE! 🎉</h1>
                </div>
                
                <p style="color: #a0a0b8; font-size: 16px; line-height: 1.6;">Hi {name},</p>
                
                <p style="color: #a0a0b8; font-size: 16px; line-height: 1.6;">
                    Great news! Your growth plan has been <strong style="color: #00d4aa;">approved</strong> and we're ready to get started with <strong style="color: #fff;">{business_name}</strong>.
                </p>
                
                <div style="background: rgba(0, 212, 170, 0.1); border: 1px solid rgba(0, 212, 170, 0.3); border-radius: 12px; padding: 24px; margin: 24px 0; text-align: center;">
                    <p style="color: #00d4aa; font-weight: 600; margin: 0 0 16px 0; font-size: 18px;">Next Steps</p>
                    <a href="{payment_link}" style="display: inline-block; background: linear-gradient(135deg, #7B61FF 0%, #00d4aa 100%); color: #fff; padding: 14px 32px; border-radius: 30px; text-decoration: none; font-weight: 600; font-size: 16px;">Complete Payment & Start Onboarding</a>
                </div>
                
                <p style="color: #a0a0b8; font-size: 14px; line-height: 1.6;">
                    Once payment is complete, you'll get access to your client dashboard where you can:
                </p>
                <ul style="color: #a0a0b8; margin: 16px 0; padding-left: 20px; line-height: 1.8;">
                    <li>Complete your onboarding checklist</li>
                    <li>Review and approve content</li>
                    <li>Track your growth metrics</li>
                    <li>Communicate with your team</li>
                </ul>
                
                <p style="color: #666; font-size: 13px; text-align: center; margin-top: 30px;">
                    Questions? Reply to this email or contact your account manager.
                </p>
            </div>
        </body>
        </html>
        """
        
        await send_email(
            to=email,
            subject="🚀 You're Approved! Let's Start Your Growth Journey",
            html=onboarding_html
        )
        
        # Create admin notification
        await create_admin_notification(
            notification_type="client_approved",
            title="New Client Approved",
            message=f"{business_name} has been approved. Invoice #{invoice_id[:8]} created.",
            data={"call_id": call_id, "invoice_id": invoice_id, "email": email},
            priority="high"
        )
        
    elif request.outcome == "follow_up":
        # ============== FOLLOW UP FLOW ==============
        # 1. Send follow-up scheduling link
        # 2. Add reminder to admin
        
        frontend_url = os.environ.get('FRONTEND_URL', 'https://swave-payment-polish.preview.emergentagent.com')
        reschedule_link = f"{frontend_url}/book-call?assessment={call.get('assessment_id')}&followup=true"
        update_data["follow_up_link"] = reschedule_link
        update_data["follow_up_date"] = request.follow_up_date
        
        follow_up_html = f"""
        <html>
        <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #0f0f1a; color: #fff; padding: 40px; margin: 0;">
            <div style="max-width: 560px; margin: 0 auto; background: linear-gradient(135deg, #1a1a2e 0%, #16162b 100%); border-radius: 20px; padding: 40px; border: 1px solid rgba(123, 97, 255, 0.2);">
                <div style="text-align: center; margin-bottom: 30px;">
                    <h1 style="color: #7B61FF; margin: 0; font-size: 28px;">Let's Continue the Conversation</h1>
                </div>
                
                <p style="color: #a0a0b8; font-size: 16px; line-height: 1.6;">Hi {name},</p>
                
                <p style="color: #a0a0b8; font-size: 16px; line-height: 1.6;">
                    Thank you for taking the time to discuss your growth plans for <strong style="color: #fff;">{business_name}</strong>. We understand you might need some more time to consider your options.
                </p>
                
                <p style="color: #a0a0b8; font-size: 16px; line-height: 1.6;">
                    When you're ready to continue, we'd love to schedule a follow-up call to answer any remaining questions.
                </p>
                
                <div style="text-align: center; margin: 30px 0;">
                    <a href="{reschedule_link}" style="display: inline-block; background: linear-gradient(135deg, #7B61FF 0%, #a855f7 100%); color: #fff; padding: 14px 32px; border-radius: 30px; text-decoration: none; font-weight: 600; font-size: 16px;">Schedule Follow-Up Call</a>
                </div>
                
                <p style="color: #666; font-size: 13px; text-align: center; margin-top: 30px;">
                    Your growth plan is saved and ready whenever you are.
                </p>
            </div>
        </body>
        </html>
        """
        
        await send_email(
            to=email,
            subject="Let's Continue the Conversation - SWAVE",
            html=follow_up_html
        )
        
        # Create admin reminder
        await create_admin_notification(
            notification_type="follow_up_reminder",
            title="Follow-Up Required",
            message=f"Follow up with {business_name} ({email}). {request.notes or ''}",
            data={
                "call_id": call_id,
                "email": email,
                "business_name": business_name,
                "follow_up_date": request.follow_up_date
            },
            priority="medium"
        )
        
    elif request.outcome == "not_interested":
        # ============== NOT INTERESTED FLOW ==============
        # 1. Send thank-you email
        # 2. Offer entry-level/one-time options
        
        frontend_url = os.environ.get('FRONTEND_URL', 'https://swave-payment-polish.preview.emergentagent.com')
        services_link = f"{frontend_url}/services"
        contact_link = f"{frontend_url}/book-call"
        
        not_interested_html = f"""
        <html>
        <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #0f0f1a; color: #fff; padding: 40px; margin: 0;">
            <div style="max-width: 560px; margin: 0 auto; background: linear-gradient(135deg, #1a1a2e 0%, #16162b 100%); border-radius: 20px; padding: 40px; border: 1px solid rgba(123, 97, 255, 0.2);">
                <div style="text-align: center; margin-bottom: 30px;">
                    <h1 style="color: #7B61FF; margin: 0; font-size: 28px;">Thank You, {name}!</h1>
                </div>
                
                <p style="color: #a0a0b8; font-size: 16px; line-height: 1.6;">
                    Thank you for taking the time to speak with us about <strong style="color: #fff;">{business_name}</strong>. We appreciate your interest in SWAVE.
                </p>
                
                <p style="color: #a0a0b8; font-size: 16px; line-height: 1.6;">
                    While the full growth package might not be the right fit right now, we have some alternative options that might work better for your current needs:
                </p>
                
                <div style="background: rgba(123, 97, 255, 0.1); border-radius: 12px; padding: 20px; margin: 24px 0;">
                    <p style="color: #7B61FF; font-weight: 600; margin: 0 0 12px 0;">Alternative Options:</p>
                    <ul style="color: #a0a0b8; margin: 0; padding-left: 20px; line-height: 1.8;">
                        <li><strong>Starter Package</strong> - Basic social media presence (EC$150/month)</li>
                        <li><strong>One-Time Services</strong> - Website, branding, or content projects</li>
                        <li><strong>Consultation Only</strong> - Strategy session with actionable insights</li>
                    </ul>
                </div>
                
                <div style="text-align: center; margin: 30px 0;">
                    <a href="{services_link}" style="display: inline-block; background: rgba(123, 97, 255, 0.2); color: #7B61FF; padding: 12px 24px; border-radius: 30px; text-decoration: none; font-weight: 600; font-size: 14px; border: 1px solid rgba(123, 97, 255, 0.3);">View All Services</a>
                    <a href="{contact_link}" style="display: inline-block; background: rgba(123, 97, 255, 0.2); color: #7B61FF; padding: 12px 24px; border-radius: 30px; text-decoration: none; font-weight: 600; font-size: 14px; border: 1px solid rgba(123, 97, 255, 0.3); margin-left: 10px;">Request Callback</a>
                </div>
                
                <p style="color: #666; font-size: 13px; text-align: center; margin-top: 30px;">
                    Your growth assessment is saved. Reach out anytime if your needs change!
                </p>
            </div>
        </body>
        </html>
        """
        
        await send_email(
            to=email,
            subject="Thank You from SWAVE - Alternative Options Inside",
            html=not_interested_html
        )
    
    # Update the call record
    await db.strategy_calls.update_one(
        {"id": call_id},
        {"$set": update_data}
    )
    
    return {
        "status": "success",
        "outcome": request.outcome,
        "message": f"Call outcome set to {request.outcome}",
        "call_id": call_id
    }


@router.post("/{call_id}/send-reminder")
async def send_call_reminder(call_id: str, reminder_type: Literal["24h", "1h"]):
    """Manually send a call reminder"""
    
    call = await db.strategy_calls.find_one({"id": call_id}, {"_id": 0})
    if not call:
        raise HTTPException(status_code=404, detail="Strategy call not found")
    
    if call.get("status") != "scheduled":
        raise HTTPException(status_code=400, detail="Call is not in scheduled status")
    
    email = call.get("email")
    name = call.get("name", "there")
    business_name = call.get("business_name", "your business")
    date = call.get("date")
    time_slot = call.get("time_slot")
    
    time_text = "24 hours" if reminder_type == "24h" else "1 hour"
    
    reminder_html = f"""
    <html>
    <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #0f0f1a; color: #fff; padding: 40px; margin: 0;">
        <div style="max-width: 560px; margin: 0 auto; background: linear-gradient(135deg, #1a1a2e 0%, #16162b 100%); border-radius: 20px; padding: 40px; border: 1px solid rgba(123, 97, 255, 0.2);">
            <div style="text-align: center; margin-bottom: 30px;">
                <h1 style="color: #FFB800; margin: 0; font-size: 28px;">⏰ Reminder: Strategy Call in {time_text}</h1>
            </div>
            
            <p style="color: #a0a0b8; font-size: 16px; line-height: 1.6;">Hi {name},</p>
            
            <p style="color: #a0a0b8; font-size: 16px; line-height: 1.6;">
                Just a friendly reminder about your upcoming strategy call to discuss your growth plan for <strong style="color: #fff;">{business_name}</strong>.
            </p>
            
            <div style="background: rgba(255, 184, 0, 0.1); border: 1px solid rgba(255, 184, 0, 0.3); border-radius: 12px; padding: 24px; margin: 24px 0; text-align: center;">
                <p style="margin: 0 0 8px 0; color: #fff; font-size: 18px;"><strong>📅 {date}</strong></p>
                <p style="margin: 0; color: #FFB800; font-size: 20px; font-weight: bold;">⏰ {time_slot}</p>
            </div>
            
            <p style="color: #a0a0b8; font-size: 14px; line-height: 1.6;">
                We'll be calling you at the scheduled time. Please ensure you're available and in a quiet space for our conversation.
            </p>
            
            <p style="color: #666; font-size: 13px; text-align: center; margin-top: 30px;">
                Need to reschedule? Reply to this email ASAP.
            </p>
        </div>
    </body>
    </html>
    """
    
    email_sent = await send_email(
        to=email,
        subject=f"⏰ Reminder: Your SWAVE Strategy Call is in {time_text}",
        html=reminder_html
    )
    
    # Update reminder status
    field = f"reminder_{reminder_type}_sent"
    await db.strategy_calls.update_one(
        {"id": call_id},
        {"$set": {field: True, "updated_at": datetime.now(timezone.utc).isoformat()}}
    )
    
    return {
        "status": "sent" if email_sent else "failed",
        "reminder_type": reminder_type,
        "email": email
    }


# Background task to process scheduled reminders
async def process_scheduled_reminders():
    """Process and send scheduled reminders (called by scheduler)"""
    now = datetime.now(timezone.utc)
    
    # Find unsent reminders that are due
    reminders = await db.call_reminders.find({
        "sent": False,
        "scheduled_for": {"$lte": now.isoformat()}
    }).to_list(100)
    
    for reminder in reminders:
        call_id = reminder.get("call_id")
        reminder_type = reminder.get("reminder_type")
        
        try:
            # Send the reminder
            call = await db.strategy_calls.find_one({"id": call_id}, {"_id": 0})
            if call and call.get("status") == "scheduled":
                await send_call_reminder(call_id, reminder_type)
            
            # Mark as sent
            await db.call_reminders.update_one(
                {"id": reminder["id"]},
                {"$set": {"sent": True, "sent_at": now.isoformat()}}
            )
        except Exception as e:
            logger.error(f"Failed to send reminder {reminder['id']}: {e}")
