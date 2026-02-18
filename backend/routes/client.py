# Client Routes - Profile, Dashboard, Notifications, Assets, Support
from fastapi import APIRouter, HTTPException, Depends, UploadFile, File, Form, BackgroundTasks
from pydantic import BaseModel, Field
from typing import Optional
import uuid
import os
import resend
import logging
from datetime import datetime, timezone, timedelta
from pathlib import Path

# Shared imports
import sys
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from shared.database import db, PRICING_TIERS, UPLOADS_DIR

# Auth dependency
from routes.auth import get_current_user

logger = logging.getLogger(__name__)

# Email Config
RESEND_API_KEY = os.environ.get('RESEND_API_KEY')
SENDER_EMAIL = os.environ.get('SENDER_EMAIL', 'onboarding@resend.dev')
FRONTEND_URL = os.environ.get('FRONTEND_URL', 'http://localhost:3000')
ADMIN_EMAIL = os.environ.get('ADMIN_EMAIL', 'admin@swave.com')
if RESEND_API_KEY:
    resend.api_key = RESEND_API_KEY

router = APIRouter(tags=["Client"])

# ============== MODELS ==============

class SupportMessage(BaseModel):
    subject: str
    message: str
    category: str = "general"

class ContentFeedback(BaseModel):
    feedback: str

class ScheduleCallRequest(BaseModel):
    date: str
    time_slot: str
    notes: Optional[str] = None
    name: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    quiz_result_id: Optional[str] = None

class ClientReviewCreate(BaseModel):
    rating: int = Field(ge=1, le=5)
    review_text: str

# ============== DASHBOARD ROUTES ==============

@router.get("/dashboard/stats")
async def get_dashboard_stats(current_user: dict = Depends(get_current_user)):
    """Get dashboard statistics for client"""
    user_id = current_user["id"]
    
    # Get content stats
    total_posts = await db.content_posts.count_documents({"client_id": user_id})
    pending_approval = await db.content_posts.count_documents({"client_id": user_id, "status": "pending_review"})
    published = await db.content_posts.count_documents({"client_id": user_id, "status": "published"})
    
    # Get engagement stats (mock data for now)
    return {
        "content": {
            "total": total_posts,
            "pending_approval": pending_approval,
            "published": published
        },
        "engagement": {
            "website_visitors": 1250,
            "leads_this_month": 45,
            "bookings_this_month": 12
        },
        "system_status": {
            "website": "live",
            "analytics": "active"
        }
    }

@router.get("/client/analytics")
async def get_client_analytics(
    period: str = "30d",
    current_user: dict = Depends(get_current_user)
):
    """Get enhanced analytics for client dashboard"""
    user_id = current_user["id"]
    now = datetime.now(timezone.utc)
    
    # Calculate date range
    days = 30
    if period == "7d":
        days = 7
    elif period == "90d":
        days = 90
    
    start_date = (now - timedelta(days=days)).isoformat()
    
    # Get client's posts in period
    posts = await db.content_posts.find({
        "client_id": user_id,
        "created_at": {"$gte": start_date}
    }, {"_id": 0}).to_list(200)
    
    total_posts = len(posts)
    published_posts = [p for p in posts if p.get("status") == "published"]
    
    # Simulate engagement metrics
    import random
    
    total_reach = sum(p.get("reach", random.randint(100, 3000)) for p in published_posts)
    total_engagement = sum(p.get("engagement", random.randint(10, 300)) for p in published_posts)
    followers_gained = random.randint(20, 200) if published_posts else 0
    
    avg_engagement_rate = round((total_engagement / max(total_reach, 1)) * 100, 2) if total_reach > 0 else 0
    
    # Engagement by day
    day_names = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
    by_day = [{"label": name, "value": random.randint(10, 80)} for name in day_names]
    
    # By platform
    by_platform = {}
    for post in published_posts:
        platform = post.get("platform", "instagram")
        if platform not in by_platform:
            by_platform[platform] = {"posts": 0, "reach": 0, "engagement": 0, "rate": 0}
        by_platform[platform]["posts"] += 1
        by_platform[platform]["reach"] += post.get("reach", random.randint(200, 1500))
        by_platform[platform]["engagement"] += post.get("engagement", random.randint(20, 150))
    
    for platform in by_platform:
        stats = by_platform[platform]
        stats["rate"] = round((stats["engagement"] / max(stats["reach"], 1)) * 100, 1)
    
    # Top posts
    top_posts = sorted(posts, key=lambda x: x.get("engagement", random.randint(0, 500)), reverse=True)[:5]
    for post in top_posts:
        if "engagement" not in post:
            post["engagement"] = random.randint(50, 800)
    
    # Content breakdown
    content_breakdown = {
        "image": {"count": len([p for p in posts if p.get("content_type") == "image"]), "engagement": 0},
        "video": {"count": len([p for p in posts if p.get("content_type") == "video"]), "engagement": 0},
        "carousel": {"count": len([p for p in posts if p.get("content_type") == "carousel"]), "engagement": 0},
        "reel": {"count": len([p for p in posts if p.get("content_type") == "reel"]), "engagement": 0}
    }
    for key in content_breakdown:
        content_breakdown[key]["engagement"] = content_breakdown[key]["count"] * random.randint(30, 150)
    
    return {
        "summary": {
            "total_posts": total_posts,
            "total_reach": total_reach,
            "total_engagement": total_engagement,
            "avg_engagement_rate": avg_engagement_rate,
            "followers_gained": followers_gained
        },
        "changes": {
            "posts": random.randint(-10, 20),
            "reach": random.randint(-10, 25),
            "engagement": random.randint(-5, 20),
            "rate": random.randint(-3, 10)
        },
        "trends": {
            "reach": [random.randint(500, 2500) for _ in range(7)],
            "engagement": [random.randint(50, 250) for _ in range(7)]
        },
        "by_day": by_day,
        "by_platform": by_platform if by_platform else {"instagram": {"posts": 0, "reach": 0, "engagement": 0, "rate": 0}},
        "top_posts": top_posts,
        "content_breakdown": content_breakdown,
        "period": period
    }

@router.get("/dashboard/analytics")
async def get_analytics(current_user: dict = Depends(get_current_user)):
    """Get analytics overview"""
    now = datetime.now(timezone.utc)
    month_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    
    leads = await db.leads.count_documents({"created_at": {"$gte": month_start.isoformat()}})
    bookings = await db.bookings.count_documents({"created_at": {"$gte": month_start.isoformat()}})
    
    return {
        "period": now.strftime("%B %Y"),
        "metrics": {
            "leads": leads,
            "bookings": bookings,
            "conversion_rate": round((bookings / max(leads, 1)) * 100, 1)
        },
        "chart_data": [
            {"week": "Week 1", "leads": 12, "bookings": 3},
            {"week": "Week 2", "leads": 15, "bookings": 4},
            {"week": "Week 3", "leads": 10, "bookings": 3},
            {"week": "Week 4", "leads": 8, "bookings": 2}
        ]
    }

# ============== PROFILE ROUTES ==============

@router.get("/client/profile")
async def get_client_profile(current_user: dict = Depends(get_current_user)):
    """Get client profile with status and system overview"""
    user_id = current_user["id"]
    
    onboarding = await db.onboarding_progress.find_one({"user_id": user_id}, {"_id": 0})
    if not onboarding:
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
    
    completed = sum(1 for item in onboarding.get("checklist", []) if item["status"] == "approved")
    total = len(onboarding.get("checklist", []))
    progress = round((completed / max(total, 1)) * 100)
    
    payments = await db.payment_transactions.find({"user_id": user_id}, {"_id": 0}).to_list(100)
    
    tier = current_user.get("tier", "growth")
    return {
        "user": {
            "id": current_user["id"],
            "email": current_user["email"],
            "business_name": current_user.get("business_name", ""),
            "tier": tier
        },
        "status": onboarding.get("status", "onboarding"),
        "onboarding": {"progress": progress, "checklist": onboarding.get("checklist", [])},
        "system": {
            "website": {"status": "building" if progress < 100 else "live", "included": True},
            "app": {"status": "pending", "included": tier in ["growth", "scale"]},
            "social": {"status": "pending", "included": tier in ["growth", "scale"]},
            "analytics": {"status": "active", "included": True}
        },
        "payments": payments
    }

@router.post("/client/onboarding/{item_id}")
async def update_onboarding_item(item_id: str, status: str, current_user: dict = Depends(get_current_user)):
    """Update onboarding checklist item status"""
    result = await db.onboarding_progress.update_one(
        {"user_id": current_user["id"], "checklist.id": item_id},
        {"$set": {"checklist.$.status": status, "updated_at": datetime.now(timezone.utc).isoformat()}}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Item not found")
    
    return {"status": "updated", "item_id": item_id, "new_status": status}

@router.post("/client/onboarding/complete")
async def complete_onboarding_tour(current_user: dict = Depends(get_current_user)):
    """Mark the onboarding wizard tour as complete"""
    user_id = current_user.get("user_id") or current_user.get("id")
    
    # Update user's onboarding_complete flag
    await db.users.update_one(
        {"id": user_id},
        {"$set": {"onboarding_complete": True, "updated_at": datetime.now(timezone.utc).isoformat()}}
    )
    
    return {"status": "completed", "message": "Onboarding tour marked as complete"}

# ============== INVOICES ROUTES ==============

@router.get("/client/invoices")
async def get_client_invoices(current_user: dict = Depends(get_current_user)):
    """Get client payment history, outstanding invoices, and upcoming charges"""
    user_id = current_user.get("user_id") or current_user.get("id")
    user_email = current_user.get("email")
    
    # Get payment transactions
    payments = await db.payment_transactions.find({}, {"_id": 0}).sort("created_at", -1).to_list(100)
    
    # Get invoices created for this client
    invoices = await db.invoices.find(
        {"$or": [{"client_id": user_id}, {"client_email": user_email}]},
        {"_id": 0}
    ).sort("created_at", -1).to_list(100)
    
    tier = current_user.get("tier", "growth")
    tier_info = PRICING_TIERS.get(tier, PRICING_TIERS["growth"])
    
    return {
        "payments": payments,
        "invoices": invoices,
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

@router.get("/reports/monthly")
async def get_monthly_report(current_user: dict = Depends(get_current_user)):
    """Generate monthly growth report"""
    now = datetime.now(timezone.utc)
    month_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    prev_month_start = (month_start - timedelta(days=1)).replace(day=1)
    
    current_leads = await db.leads.count_documents({"created_at": {"$gte": month_start.isoformat()}})
    current_bookings = await db.bookings.count_documents({"created_at": {"$gte": month_start.isoformat()}})
    
    prev_leads = await db.leads.count_documents({
        "created_at": {"$gte": prev_month_start.isoformat(), "$lt": month_start.isoformat()}
    })
    prev_bookings = await db.bookings.count_documents({
        "created_at": {"$gte": prev_month_start.isoformat(), "$lt": month_start.isoformat()}
    })
    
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

@router.get("/reports/historical")
async def get_historical_report(
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    """Get historical analytics data with date range filtering"""
    now = datetime.now(timezone.utc)
    
    # Default to last 3 months if no dates provided
    if not end_date:
        end = now
    else:
        end = datetime.fromisoformat(end_date.replace("Z", "+00:00"))
    
    if not start_date:
        start = end - timedelta(days=90)
    else:
        start = datetime.fromisoformat(start_date.replace("Z", "+00:00"))
    
    # Get data for each month in range
    monthly_data = []
    current = start.replace(day=1)
    
    while current < end:
        month_end = (current + timedelta(days=32)).replace(day=1)
        if month_end > end:
            month_end = end
        
        leads = await db.leads.count_documents({
            "created_at": {"$gte": current.isoformat(), "$lt": month_end.isoformat()}
        })
        bookings = await db.bookings.count_documents({
            "created_at": {"$gte": current.isoformat(), "$lt": month_end.isoformat()}
        })
        content_posts = await db.content_posts.count_documents({
            "client_id": current_user["id"],
            "created_at": {"$gte": current.isoformat(), "$lt": month_end.isoformat()}
        })
        
        monthly_data.append({
            "month": current.strftime("%B %Y"),
            "month_short": current.strftime("%b"),
            "year": current.year,
            "leads": leads,
            "bookings": bookings,
            "content_posts": content_posts,
            "conversion_rate": round((bookings / max(leads, 1)) * 100, 1)
        })
        
        current = month_end
    
    # Calculate totals
    total_leads = sum(m["leads"] for m in monthly_data)
    total_bookings = sum(m["bookings"] for m in monthly_data)
    total_posts = sum(m["content_posts"] for m in monthly_data)
    
    return {
        "period": {
            "start": start.isoformat(),
            "end": end.isoformat(),
            "months": len(monthly_data)
        },
        "monthly_data": monthly_data,
        "totals": {
            "leads": total_leads,
            "bookings": total_bookings,
            "content_posts": total_posts,
            "average_conversion": round((total_bookings / max(total_leads, 1)) * 100, 1)
        },
        "chart_data": {
            "labels": [m["month_short"] for m in monthly_data],
            "leads": [m["leads"] for m in monthly_data],
            "bookings": [m["bookings"] for m in monthly_data],
            "conversion_rates": [m["conversion_rate"] for m in monthly_data]
        }
    }

@router.get("/reports/export")
async def export_report(
    format: str = "json",
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    """Export report data in JSON or PDF format"""
    from fastapi.responses import JSONResponse, Response
    
    now = datetime.now(timezone.utc)
    
    if not end_date:
        end = now
    else:
        end = datetime.fromisoformat(end_date.replace("Z", "+00:00"))
    
    if not start_date:
        start = end - timedelta(days=90)
    else:
        start = datetime.fromisoformat(start_date.replace("Z", "+00:00"))
    
    # Gather all data
    leads = await db.leads.find({
        "created_at": {"$gte": start.isoformat(), "$lt": end.isoformat()}
    }, {"_id": 0}).to_list(1000)
    
    bookings = await db.bookings.find({
        "created_at": {"$gte": start.isoformat(), "$lt": end.isoformat()}
    }, {"_id": 0}).to_list(1000)
    
    content = await db.content_posts.find({
        "client_id": current_user["id"],
        "created_at": {"$gte": start.isoformat(), "$lt": end.isoformat()}
    }, {"_id": 0}).to_list(500)
    
    # Build report data
    report = {
        "report_type": "SWAVE Growth Report",
        "generated_at": now.isoformat(),
        "period": {"start": start.isoformat(), "end": end.isoformat()},
        "business": {
            "name": current_user.get("business_name", ""),
            "email": current_user["email"],
            "tier": current_user.get("tier", "starter")
        },
        "summary": {
            "total_leads": len(leads),
            "total_bookings": len(bookings),
            "total_content_posts": len(content),
            "conversion_rate": round((len(bookings) / max(len(leads), 1)) * 100, 1)
        }
    }
    
    if format == "pdf":
        # Generate PDF report
        pdf_bytes = generate_pdf_report(report, current_user, start, end, leads, bookings, content)
        return Response(
            content=pdf_bytes,
            media_type="application/pdf",
            headers={
                "Content-Disposition": f"attachment; filename=swave_report_{start.strftime('%Y%m%d')}_{end.strftime('%Y%m%d')}.pdf"
            }
        )
    
    # JSON export
    if format == "detailed":
        report["leads"] = leads
        report["bookings"] = bookings
        report["content"] = content
    
    return JSONResponse(
        content=report,
        headers={
            "Content-Disposition": f"attachment; filename=swave_report_{start.strftime('%Y%m%d')}_{end.strftime('%Y%m%d')}.json"
        }
    )


def generate_pdf_report(report: dict, user: dict, start, end, leads: list, bookings: list, content: list) -> bytes:
    """Generate a PDF report using ReportLab"""
    from reportlab.lib.pagesizes import A4
    from reportlab.lib import colors
    from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
    from reportlab.lib.units import inch
    from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, Image
    from reportlab.lib.enums import TA_CENTER, TA_LEFT
    from io import BytesIO
    
    buffer = BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=A4, topMargin=0.5*inch, bottomMargin=0.5*inch)
    
    styles = getSampleStyleSheet()
    
    # Custom styles
    title_style = ParagraphStyle(
        'CustomTitle',
        parent=styles['Heading1'],
        fontSize=24,
        textColor=colors.HexColor('#00d4aa'),
        spaceAfter=20,
        alignment=TA_CENTER
    )
    
    subtitle_style = ParagraphStyle(
        'CustomSubtitle',
        parent=styles['Normal'],
        fontSize=12,
        textColor=colors.gray,
        spaceAfter=30,
        alignment=TA_CENTER
    )
    
    section_style = ParagraphStyle(
        'SectionHeader',
        parent=styles['Heading2'],
        fontSize=16,
        textColor=colors.HexColor('#333333'),
        spaceBefore=20,
        spaceAfter=10
    )
    
    body_style = ParagraphStyle(
        'CustomBody',
        parent=styles['Normal'],
        fontSize=11,
        textColor=colors.HexColor('#444444'),
        spaceAfter=8
    )
    
    elements = []
    
    # Header
    elements.append(Paragraph("SWAVE Growth Report", title_style))
    elements.append(Paragraph(
        f"{user.get('business_name', 'Business')} | {start.strftime('%B %d, %Y')} - {end.strftime('%B %d, %Y')}",
        subtitle_style
    ))
    
    # Executive Summary
    elements.append(Paragraph("Executive Summary", section_style))
    
    summary_data = [
        ["Metric", "Value"],
        ["Total Leads", str(report["summary"]["total_leads"])],
        ["Total Bookings", str(report["summary"]["total_bookings"])],
        ["Content Posts", str(report["summary"]["total_content_posts"])],
        ["Conversion Rate", f"{report['summary']['conversion_rate']}%"],
    ]
    
    summary_table = Table(summary_data, colWidths=[3*inch, 2*inch])
    summary_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#00d4aa')),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
        ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, 0), 12),
        ('BOTTOMPADDING', (0, 0), (-1, 0), 12),
        ('BACKGROUND', (0, 1), (-1, -1), colors.HexColor('#f8f9fa')),
        ('TEXTCOLOR', (0, 1), (-1, -1), colors.black),
        ('FONTNAME', (0, 1), (-1, -1), 'Helvetica'),
        ('FONTSIZE', (0, 1), (-1, -1), 11),
        ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#dee2e6')),
        ('PADDING', (0, 0), (-1, -1), 10),
    ]))
    elements.append(summary_table)
    elements.append(Spacer(1, 20))
    
    # Business Info
    elements.append(Paragraph("Account Details", section_style))
    elements.append(Paragraph(f"<b>Business:</b> {user.get('business_name', 'N/A')}", body_style))
    elements.append(Paragraph(f"<b>Email:</b> {user.get('email', 'N/A')}", body_style))
    elements.append(Paragraph(f"<b>Plan:</b> {user.get('tier', 'starter').title()}", body_style))
    elements.append(Spacer(1, 15))
    
    # Leads Summary
    if leads:
        elements.append(Paragraph("Lead Sources", section_style))
        
        # Count leads by source
        sources = {}
        for lead in leads:
            source = lead.get("source", "unknown")
            sources[source] = sources.get(source, 0) + 1
        
        source_data = [["Source", "Count"]]
        for source, count in sorted(sources.items(), key=lambda x: -x[1])[:5]:
            source_data.append([source.replace("_", " ").title(), str(count)])
        
        if len(source_data) > 1:
            source_table = Table(source_data, colWidths=[3*inch, 2*inch])
            source_table.setStyle(TableStyle([
                ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#6c757d')),
                ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
                ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
                ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
                ('BACKGROUND', (0, 1), (-1, -1), colors.white),
                ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#dee2e6')),
                ('PADDING', (0, 0), (-1, -1), 8),
            ]))
            elements.append(source_table)
            elements.append(Spacer(1, 15))
    
    # Recent Activity
    elements.append(Paragraph("Recent Activity", section_style))
    
    activity_count = min(len(leads), 5)
    if activity_count > 0:
        elements.append(Paragraph(f"Last {activity_count} leads captured:", body_style))
        for lead in leads[:5]:
            lead_text = f"• {lead.get('email', 'N/A')} - {lead.get('business_name', 'N/A')} ({lead.get('tier', 'N/A')})"
            elements.append(Paragraph(lead_text, body_style))
    else:
        elements.append(Paragraph("No leads captured in this period.", body_style))
    
    elements.append(Spacer(1, 20))
    
    # Footer
    footer_style = ParagraphStyle(
        'Footer',
        parent=styles['Normal'],
        fontSize=9,
        textColor=colors.gray,
        alignment=TA_CENTER
    )
    elements.append(Spacer(1, 30))
    elements.append(Paragraph(
        f"Generated by SWAVE Growth OS | {report['generated_at'][:10]}",
        footer_style
    ))
    
    # Build PDF
    doc.build(elements)
    pdf_bytes = buffer.getvalue()
    buffer.close()
    
    return pdf_bytes

# ============== SUPPORT ==============

@router.post("/support/message")
async def send_support_message(msg: SupportMessage, current_user: dict = Depends(get_current_user)):
    """Send a support message"""
    now = datetime.now(timezone.utc).isoformat()
    message_doc = {
        "id": str(uuid.uuid4()),
        "user_id": current_user["id"],
        "user_email": current_user["email"],
        "business_name": current_user.get("business_name", ""),
        "subject": msg.subject,
        "message": msg.message,
        "category": msg.category,
        "status": "open",
        "created_at": now
    }
    await db.support_messages.insert_one(message_doc)
    
    # Create admin notification so they see the new message
    try:
        from routes.push_notifications import create_admin_notification
        await create_admin_notification(
            notification_type="support_message",
            title="New Support Message",
            message=f"{current_user.get('business_name', current_user['email'])}: {msg.subject}",
            data={
                "message_id": message_doc["id"],
                "user_id": current_user["id"],
                "user_email": current_user["email"],
                "subject": msg.subject
            },
            priority="high"
        )
    except Exception as e:
        logger.warning(f"Could not create admin notification: {e}")
    
    return {"status": "sent", "message_id": message_doc["id"]}

@router.get("/support/messages")
async def get_support_messages(current_user: dict = Depends(get_current_user)):
    """Get user's support messages"""
    messages = await db.support_messages.find(
        {"user_id": current_user["id"]}, {"_id": 0}
    ).sort("created_at", -1).to_list(50)
    return {"messages": messages}

class MessageReply(BaseModel):
    content: str

@router.post("/support/messages/{message_id}/reply")
async def client_reply_to_message(message_id: str, reply: MessageReply, current_user: dict = Depends(get_current_user)):
    """Client replies to a support conversation"""
    now = datetime.now(timezone.utc).isoformat()
    
    # Verify message belongs to this user
    message = await db.support_messages.find_one({"id": message_id, "user_id": current_user["id"]})
    if not message:
        raise HTTPException(status_code=404, detail="Message not found")
    
    # Create the reply object
    reply_obj = {
        "id": str(uuid.uuid4()),
        "content": reply.content,
        "sender": "client",
        "sender_id": current_user["id"],
        "sender_name": current_user.get("business_name") or current_user.get("email", "Client"),
        "created_at": now
    }
    
    # Update the message: push to replies array and update status back to open
    await db.support_messages.update_one(
        {"id": message_id},
        {
            "$push": {"replies": reply_obj},
            "$set": {
                "status": "open",  # Reopen for admin to see new reply
                "last_reply_at": now,
                "last_reply_by": "client"
            }
        }
    )
    
    # Create notification for admins
    try:
        admins = await db.users.find({"role": "admin"}, {"id": 1}).to_list(10)
        for admin in admins:
            await db.notifications.insert_one({
                "id": str(uuid.uuid4()),
                "user_id": admin["id"],
                "type": "client_reply",
                "title": "New Client Reply",
                "message": f"Client replied to: {message.get('subject')}",
                "read": False,
                "created_at": now,
                "data": {"message_id": message_id}
            })
    except Exception as e:
        logger.warning(f"Could not create admin notification: {e}")
    
    return {"status": "sent", "reply_id": reply_obj["id"]}

# ============== CLIENT CONTENT ==============

@router.get("/client/usage")
async def get_client_usage(current_user: dict = Depends(get_current_user)):
    """Get client's usage against tier limits"""
    client_tier = current_user.get("tier", "starter")
    tier_config = PRICING_TIERS.get(client_tier, PRICING_TIERS["starter"])
    tier_limits = tier_config.get("limits", {})
    
    # Count posts this month
    now = datetime.now(timezone.utc)
    start_of_month = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    monthly_posts = await db.content_posts.count_documents({
        "client_id": current_user["id"],
        "created_at": {"$gte": start_of_month.isoformat()}
    })
    
    posts_limit = tier_limits.get("posts_per_month", 12)
    
    return {
        "tier": client_tier,
        "tier_name": tier_config.get("name", "Unknown"),
        "monthly_cost": tier_config.get("monthly_cost", 0),
        "currency": tier_config.get("currency", "EC$"),
        "usage": {
            "posts_used": monthly_posts,
            "posts_limit": posts_limit if posts_limit != -1 else "Unlimited",
            "posts_remaining": (posts_limit - monthly_posts) if posts_limit != -1 else "Unlimited",
            "posts_percentage": round((monthly_posts / posts_limit) * 100, 1) if posts_limit != -1 else 0
        },
        "features": {
            "reels_enabled": tier_limits.get("reels_enabled", False),
            "carousels_enabled": tier_limits.get("carousels_enabled", False),
            "funnels_enabled": tier_limits.get("funnels_enabled", False),
            "analytics_depth": tier_limits.get("analytics_depth", "basic")
        },
        "upgrade_available": client_tier != "scale"
    }

@router.get("/client/content")
async def get_client_content(current_user: dict = Depends(get_current_user)):
    """Get content posts for the authenticated client"""
    posts = await db.content_posts.find(
        {"client_id": current_user["id"]}, {"_id": 0}
    ).sort("created_at", -1).to_list(100)
    return {"posts": posts}

@router.post("/client/content/{post_id}/approve")
async def approve_content_post(post_id: str, current_user: dict = Depends(get_current_user)):
    """Client approves a content post"""
    post = await db.content_posts.find_one({"id": post_id, "client_id": current_user["id"]})
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
    
    await db.content_posts.update_one(
        {"id": post_id},
        {"$set": {
            "status": "approved",
            "approved_by": current_user["id"],
            "approved_at": datetime.now(timezone.utc).isoformat()
        }}
    )
    return {"status": "approved", "message": "Post approved successfully"}

@router.post("/client/content/{post_id}/feedback")
async def submit_content_feedback(post_id: str, feedback: ContentFeedback, current_user: dict = Depends(get_current_user)):
    """Client requests changes to a content post"""
    post = await db.content_posts.find_one({"id": post_id, "client_id": current_user["id"]})
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
    
    await db.content_posts.update_one(
        {"id": post_id},
        {"$set": {
            "client_feedback": feedback.feedback,
            "feedback_at": datetime.now(timezone.utc).isoformat(),
            "status": "draft"
        }}
    )
    return {"status": "feedback_submitted", "message": "Feedback sent to SWAVE team"}

# ============== CLIENT ASSETS ==============

@router.post("/client/assets/upload")
async def upload_client_asset(
    file: UploadFile = File(...),
    asset_type: str = Form("general"),
    current_user: dict = Depends(get_current_user)
):
    """Client uploads brand assets during onboarding"""
    image_types = ["image/jpeg", "image/png", "image/gif", "image/webp", "image/svg+xml"]
    video_types = ["video/mp4", "video/quicktime", "video/mpeg", "video/webm"]
    document_types = ["application/pdf", "application/msword", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"]
    
    allowed_types = image_types + video_types + document_types
    
    if file.content_type not in allowed_types:
        raise HTTPException(status_code=400, detail=f"File type {file.content_type} not allowed")
    
    is_video = file.content_type in video_types
    max_size = 2 * 1024 * 1024 * 1024 if is_video else 200 * 1024 * 1024
    
    contents = await file.read()
    if len(contents) > max_size:
        raise HTTPException(status_code=400, detail=f"File too large (max {'2GB' if is_video else '200MB'})")
    
    client_folder = UPLOADS_DIR / "clients" / current_user["id"]
    client_folder.mkdir(parents=True, exist_ok=True)
    
    ext = file.filename.split(".")[-1] if "." in file.filename else "bin"
    filename = f"{asset_type}_{uuid.uuid4()}.{ext}"
    file_path = client_folder / filename
    
    with open(file_path, "wb") as f:
        f.write(contents)
    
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

@router.get("/client/assets")
async def get_client_assets(current_user: dict = Depends(get_current_user)):
    """Get all assets uploaded by the client"""
    assets = await db.client_assets.find(
        {"client_id": current_user["id"]}, {"_id": 0}
    ).sort("uploaded_at", -1).to_list(100)
    return {"assets": assets}

@router.delete("/client/assets/{asset_id}")
async def delete_client_asset(asset_id: str, current_user: dict = Depends(get_current_user)):
    """Delete a client asset"""
    asset = await db.client_assets.find_one({"id": asset_id, "client_id": current_user["id"]})
    if not asset:
        raise HTTPException(status_code=404, detail="Asset not found")
    
    file_path = UPLOADS_DIR / "clients" / current_user["id"] / asset["filename"]
    if file_path.exists():
        file_path.unlink()
    
    await db.client_assets.delete_one({"id": asset_id})
    return {"status": "deleted"}

# ============== NOTIFICATIONS ==============

@router.get("/client/notifications")
async def get_client_notifications(current_user: dict = Depends(get_current_user)):
    """Get notifications for client"""
    notifications = []
    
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
    
    return {"notifications": notifications}


# ============== GROWTH PLANS (CLIENT VIEW) ==============

@router.get("/growth-plans")
async def get_my_growth_plans(current_user: dict = Depends(get_current_user)):
    """Get growth plans for the current client"""
    plans = await db.growth_plans.find(
        {"client_id": current_user["id"]},
        {"_id": 0}
    ).sort("created_at", -1).to_list(12)  # Last 12 months
    
    return {
        "plans": plans,
        "total": len(plans),
        "client_name": current_user.get("business_name", "")
    }


@router.get("/growth-plans/latest")
async def get_latest_growth_plan(current_user: dict = Depends(get_current_user)):
    """Get the most recent growth plan for the current client"""
    plan = await db.growth_plans.find_one(
        {"client_id": current_user["id"]},
        {"_id": 0},
        sort=[("created_at", -1)]
    )
    
    if not plan:
        return {
            "has_plan": False,
            "message": "No growth plan available yet. Your SWAVE strategist will create one soon!"
        }
    
    return {
        "has_plan": True,
        "plan": plan
    }


@router.get("/growth-plans/{plan_id}")
async def get_growth_plan_detail(plan_id: str, current_user: dict = Depends(get_current_user)):
    """Get a specific growth plan"""
    plan = await db.growth_plans.find_one(
        {"id": plan_id, "client_id": current_user["id"]},
        {"_id": 0}
    )
    
    if not plan:
        raise HTTPException(status_code=404, detail="Growth plan not found")
    
    return plan

    if onboarding and onboarding.get("progress", 0) < 80:
        notifications.append({
            "id": "complete-onboarding",
            "type": "system",
            "title": "Complete your onboarding",
            "message": f"Your onboarding is {onboarding.get('progress', 0)}% complete",
            "created_at": datetime.now(timezone.utc).isoformat()
        })
    
    stored = await db.client_notifications.find(
        {"user_id": current_user["id"]}, {"_id": 0}
    ).sort("created_at", -1).limit(10).to_list(10)
    
    notifications.extend(stored)
    return {"notifications": notifications}

@router.delete("/client/notifications/{notif_id}")
async def dismiss_client_notification(notif_id: str, current_user: dict = Depends(get_current_user)):
    """Dismiss a client notification"""
    await db.client_notifications.delete_one({"id": notif_id, "user_id": current_user["id"]})
    return {"status": "dismissed"}

@router.put("/client/settings/auto-pay")
async def update_auto_pay(enabled: bool, current_user: dict = Depends(get_current_user)):
    """Update auto-pay setting for client"""
    await db.users.update_one(
        {"id": current_user["id"]},
        {"$set": {"auto_pay": enabled, "updated_at": datetime.now(timezone.utc).isoformat()}}
    )
    return {"status": "updated", "auto_pay": enabled}

# ============== SCHEDULE CALL (PUBLIC) ==============

@router.post("/schedule-call")
async def schedule_consultation_call(request: ScheduleCallRequest, background_tasks: BackgroundTasks):
    """Schedule a consultation call - sends emails to both client and admin"""
    
    booking_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    # Create booking record
    booking_doc = {
        "id": booking_id,
        "date": request.date,
        "time_slot": request.time_slot,
        "notes": request.notes,
        "name": request.name,
        "email": request.email,
        "phone": request.phone,
        "quiz_result_id": request.quiz_result_id,
        "status": "scheduled",
        "source": "quiz_result",
        "created_at": now
    }
    
    # If we have quiz result, get additional info
    tier_name = "Consultation"
    if request.quiz_result_id:
        quiz_result = await db.quiz_results.find_one({"id": request.quiz_result_id}, {"_id": 0})
        if quiz_result:
            booking_doc["tier"] = quiz_result.get("tier")
            tier_name = quiz_result.get("tier_name", tier_name)
    
    await db.bookings.insert_one(booking_doc)
    
    # Send emails
    if RESEND_API_KEY:
        # Email to potential client
        if request.email:
            try:
                resend.Emails.send({
                    "from": SENDER_EMAIL,
                    "to": request.email,
                    "subject": "Your SWAVE Consultation is Scheduled! 🎉",
                    "html": f"""
                    <html><body style="font-family: sans-serif; padding: 20px; background: #1a1a2e; color: #fff;">
                    <div style="max-width: 500px; margin: 0 auto; padding: 30px; background: #252540; border-radius: 12px;">
                        <h1 style="color: #00d4aa; margin-bottom: 20px;">Your Call is Booked! 📅</h1>
                        <p style="color: #a0a0b0; margin-bottom: 20px;">Hi {request.name or 'there'},</p>
                        <p style="color: #a0a0b0; margin-bottom: 20px;">We're excited to speak with you about your {tier_name} system!</p>
                        
                        <div style="background: #1a1a2e; padding: 20px; border-radius: 8px; margin: 20px 0;">
                            <p style="margin: 0 0 10px 0;"><strong style="color: #00d4aa;">📅 Date:</strong> <span style="color: #fff;">{request.date}</span></p>
                            <p style="margin: 0;"><strong style="color: #00d4aa;">⏰ Time:</strong> <span style="color: #fff;">{request.time_slot}</span></p>
                        </div>
                        
                        <p style="color: #a0a0b0; margin-bottom: 20px;">During our call, we'll discuss your business goals and how SWAVE can help you grow.</p>
                        
                        <p style="color: #666; font-size: 14px; margin-top: 30px;">If you need to reschedule, just reply to this email.</p>
                        <p style="color: #a0a0b0; margin-top: 30px;">Looking forward to speaking with you!</p>
                        <p style="color: #00d4aa;">- The SWAVE Team</p>
                    </div>
                    </body></html>
                    """
                })
                logger.info(f"Booking confirmation sent to {request.email}")
            except Exception as e:
                logger.error(f"Failed to send client booking email: {e}")
        
        # Email to admin
        try:
            resend.Emails.send({
                "from": SENDER_EMAIL,
                "to": ADMIN_EMAIL,
                "subject": f"🔔 New Consultation Booked: {request.name or request.email or 'Unknown'}",
                "html": f"""
                <html><body style="font-family: sans-serif; padding: 20px; background: #1a1a2e; color: #fff;">
                <div style="max-width: 500px; margin: 0 auto; padding: 30px; background: #252540; border-radius: 12px;">
                    <h1 style="color: #ff6b6b; margin-bottom: 20px;">New Consultation Request! 🎯</h1>
                    
                    <div style="background: #1a1a2e; padding: 20px; border-radius: 8px; margin: 20px 0;">
                        <p style="margin: 0 0 10px 0;"><strong style="color: #00d4aa;">👤 Name:</strong> <span style="color: #fff;">{request.name or 'Not provided'}</span></p>
                        <p style="margin: 0 0 10px 0;"><strong style="color: #00d4aa;">📧 Email:</strong> <span style="color: #fff;">{request.email or 'Not provided'}</span></p>
                        <p style="margin: 0 0 10px 0;"><strong style="color: #00d4aa;">📱 Phone:</strong> <span style="color: #fff;">{request.phone or 'Not provided'}</span></p>
                        <p style="margin: 0 0 10px 0;"><strong style="color: #00d4aa;">🎯 Tier Interest:</strong> <span style="color: #fff;">{tier_name}</span></p>
                        <p style="margin: 0 0 10px 0;"><strong style="color: #00d4aa;">📅 Requested Date:</strong> <span style="color: #fff;">{request.date}</span></p>
                        <p style="margin: 0 0 10px 0;"><strong style="color: #00d4aa;">⏰ Requested Time:</strong> <span style="color: #fff;">{request.time_slot}</span></p>
                        {f'<p style="margin: 0;"><strong style="color: #00d4aa;">📝 Notes:</strong> <span style="color: #fff;">{request.notes}</span></p>' if request.notes else ''}
                    </div>
                    
                    <p style="color: #a0a0b0;">Booking ID: {booking_id}</p>
                    
                    <a href="{FRONTEND_URL}/admin" style="display: inline-block; background: linear-gradient(135deg, #00d4aa, #00b896); color: white; padding: 14px 28px; border-radius: 25px; text-decoration: none; font-weight: bold; margin: 20px 0;">View in Admin Panel</a>
                </div>
                </body></html>
                """
            })
            logger.info(f"Admin notification sent for booking {booking_id}")
        except Exception as e:
            logger.error(f"Failed to send admin booking notification: {e}")
    
    # Create admin dashboard notification
    try:
        from routes.push_notifications import create_admin_notification
        await create_admin_notification(
            notification_type="new_booking",
            title="New Consultation Booked",
            message=f"{request.name or request.email or 'Someone'} scheduled a call for {request.date} at {request.time_slot}",
            data={
                "booking_id": booking_id,
                "name": request.name,
                "email": request.email,
                "phone": request.phone,
                "date": request.date,
                "time_slot": request.time_slot,
                "tier": tier_name,
                "quiz_result_id": request.quiz_result_id
            },
            priority="high"
        )
        logger.info(f"Admin dashboard notification created for booking {booking_id}")
    except Exception as e:
        logger.error(f"Failed to create admin notification: {e}")
    
    return {
        "status": "scheduled",
        "booking_id": booking_id,
        "message": "Your consultation has been scheduled! Check your email for confirmation."
    }

# ============== CLIENT REVIEWS ==============

@router.post("/reviews/submit")
async def submit_client_review(review: ClientReviewCreate, current_user: dict = Depends(get_current_user)):
    """Submit a review (authenticated clients only)"""
    
    # Check if client has already submitted a review
    existing = await db.reviews.find_one({"submitted_by": current_user["id"]})
    if existing:
        raise HTTPException(status_code=400, detail="You have already submitted a review. Contact support to update it.")
    
    review_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    review_doc = {
        "id": review_id,
        "author_name": current_user.get("business_name", current_user["email"].split("@")[0]),
        "business_name": current_user.get("business_name"),
        "author_email": current_user["email"],
        "rating": review.rating,
        "review_text": review.review_text,
        "tier": current_user.get("tier"),
        "submitted_by": current_user["id"],
        "featured": False,  # Admin must manually feature
        "display_order": 999,  # Default to end
        "status": "pending",  # Pending admin approval
        "created_at": now
    }
    
    await db.reviews.insert_one(review_doc)
    
    # Notify admin of new review
    await db.notifications.insert_one({
        "id": str(uuid.uuid4()),
        "type": "review",
        "title": "New Client Review Submitted",
        "message": f"{current_user.get('business_name', 'A client')} submitted a {review.rating}-star review",
        "link": "/admin?tab=reviews",
        "user_id": None,  # For all admins
        "created_at": now,
        "read": False
    })
    
    return {
        "status": "submitted",
        "review_id": review_id,
        "message": "Thank you for your review! It will be visible after admin approval."
    }

@router.get("/reviews/my-review")
async def get_my_review(current_user: dict = Depends(get_current_user)):
    """Get the authenticated client's submitted review"""
    review = await db.reviews.find_one(
        {"submitted_by": current_user["id"]},
        {"_id": 0}
    )
    
    if not review:
        return {"has_review": False, "review": None}
    
    return {"has_review": True, "review": review}

# ============== CLIENT SOCIAL ACCOUNTS ==============

class ClientSocialAccountLink(BaseModel):
    platform: str  # instagram, facebook, tiktok, twitter, linkedin
    username: str
    profile_url: Optional[str] = None

@router.get("/social-accounts")
async def get_my_social_accounts(current_user: dict = Depends(get_current_user)):
    """Get client's linked social accounts"""
    accounts = await db.social_accounts.find(
        {"client_id": current_user["id"]},
        {"_id": 0, "access_token": 0}
    ).to_list(20)
    return {"accounts": accounts}

@router.post("/social-accounts")
async def link_my_social_account(account: ClientSocialAccountLink, current_user: dict = Depends(get_current_user)):
    """Link a social account to the current client"""
    existing = await db.social_accounts.find_one({
        "client_id": current_user["id"],
        "platform": account.platform
    })
    
    account_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    # Generate profile URL based on platform
    profile_urls = {
        "instagram": f"https://instagram.com/{account.username.replace('@', '')}",
        "facebook": f"https://facebook.com/{account.username.replace('@', '')}",
        "tiktok": f"https://tiktok.com/@{account.username.replace('@', '')}",
        "twitter": f"https://x.com/{account.username.replace('@', '')}",
        "linkedin": f"https://linkedin.com/in/{account.username.replace('@', '')}"
    }
    
    account_doc = {
        "id": account_id,
        "client_id": current_user["id"],
        "platform": account.platform,
        "username": account.username,
        "profile_url": account.profile_url or profile_urls.get(account.platform, ""),
        "connected": True,
        "connected_at": now,
        "connected_by": current_user["id"]
    }
    
    if existing:
        await db.social_accounts.update_one(
            {"id": existing["id"]},
            {"$set": {**account_doc, "id": existing["id"], "updated_at": now}}
        )
        return {"status": "updated", "account_id": existing["id"]}
    else:
        await db.social_accounts.insert_one(account_doc)
        return {"status": "linked", "account_id": account_id}

@router.delete("/social-accounts/{platform}")
async def unlink_my_social_account(platform: str, current_user: dict = Depends(get_current_user)):
    """Unlink a social account"""
    result = await db.social_accounts.delete_one({
        "client_id": current_user["id"],
        "platform": platform
    })
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Social account not found")
    return {"status": "unlinked"}

# ============== USER PROFILE ==============

class ProfileUpdate(BaseModel):
    business_name: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    avatar_url: Optional[str] = None
    website: Optional[str] = None
    address: Optional[str] = None
    bio: Optional[str] = None
    social_links: Optional[dict] = None

@router.get("/profile")
async def get_user_profile(current_user: dict = Depends(get_current_user)):
    """Get full user profile"""
    user = await db.users.find_one(
        {"id": current_user["id"]},
        {"_id": 0, "password_hash": 0}
    )
    
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Get onboarding progress
    onboarding = await db.onboarding_progress.find_one(
        {"user_id": current_user["id"]},
        {"_id": 0}
    )
    
    return {
        "id": user["id"],
        "email": user["email"],
        "business_name": user.get("business_name", ""),
        "phone": user.get("phone", ""),
        "tier": user.get("tier", "starter"),
        "role": user.get("role", "client"),
        "avatar_url": user.get("avatar_url", ""),
        "website": user.get("website", ""),
        "address": user.get("address", ""),
        "bio": user.get("bio", ""),
        "social_links": user.get("social_links", {}),
        "created_at": user.get("created_at", ""),
        "onboarding_status": onboarding.get("status", "new") if onboarding else "new",
        "onboarding_progress": onboarding.get("progress", 0) if onboarding else 0
    }

@router.put("/profile")
async def update_user_profile(updates: ProfileUpdate, current_user: dict = Depends(get_current_user)):
    """Update user profile"""
    update_data = {"updated_at": datetime.now(timezone.utc).isoformat()}
    
    if updates.business_name is not None:
        update_data["business_name"] = updates.business_name
    if updates.phone is not None:
        update_data["phone"] = updates.phone
    if updates.avatar_url is not None:
        update_data["avatar_url"] = updates.avatar_url
    if updates.website is not None:
        update_data["website"] = updates.website
    if updates.address is not None:
        update_data["address"] = updates.address
    if updates.bio is not None:
        update_data["bio"] = updates.bio
    if updates.social_links is not None:
        update_data["social_links"] = updates.social_links
    
    # Email change requires verification (for now, just update it)
    if updates.email is not None and updates.email != current_user["email"]:
        # Check if email is already in use
        existing = await db.users.find_one({"email": updates.email, "id": {"$ne": current_user["id"]}})
        if existing:
            raise HTTPException(status_code=400, detail="Email already in use")
        update_data["email"] = updates.email
    
    await db.users.update_one(
        {"id": current_user["id"]},
        {"$set": update_data}
    )
    
    return {"status": "updated", "message": "Profile updated successfully"}

@router.post("/profile/avatar")
async def upload_avatar(
    file: UploadFile = File(...),
    current_user: dict = Depends(get_current_user)
):
    """Upload profile avatar"""
    allowed_types = ["image/jpeg", "image/png", "image/gif", "image/webp"]
    
    if file.content_type not in allowed_types:
        raise HTTPException(status_code=400, detail="Only images allowed (JPEG, PNG, GIF, WebP)")
    
    contents = await file.read()
    max_size = 5 * 1024 * 1024  # 5MB
    
    if len(contents) > max_size:
        raise HTTPException(status_code=400, detail="Image too large (max 5MB)")
    
    # Save avatar
    avatars_folder = UPLOADS_DIR / "avatars"
    avatars_folder.mkdir(parents=True, exist_ok=True)
    
    ext = file.filename.split(".")[-1] if "." in file.filename else "jpg"
    filename = f"{current_user['id']}_avatar.{ext}"
    file_path = avatars_folder / filename
    
    with open(file_path, "wb") as f:
        f.write(contents)
    
    # Generate URL
    backend_url = os.environ.get("REACT_APP_BACKEND_URL", "")
    avatar_url = f"{backend_url}/api/uploads/avatars/{filename}"
    
    # Update user record
    await db.users.update_one(
        {"id": current_user["id"]},
        {"$set": {"avatar_url": avatar_url, "updated_at": datetime.now(timezone.utc).isoformat()}}
    )
    
    return {"status": "uploaded", "avatar_url": avatar_url}
