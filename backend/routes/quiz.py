# Quiz Routes
from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel, EmailStr
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone

# Rate limiting
from slowapi import Limiter
from slowapi.util import get_remote_address

# Import shared db connection from parent server module
import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from motor.motor_asyncio import AsyncIOMotorClient
from dotenv import load_dotenv
from pathlib import Path

# Load environment variables
ROOT_DIR = Path(__file__).parent.parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

router = APIRouter(prefix="/quiz", tags=["Quiz"])

# Rate limiter - 30 requests/minute per IP
limiter = Limiter(key_func=get_remote_address)

# ============== MODELS ==============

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

# ============== PRICING TIERS ==============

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

# ============== HELPER FUNCTIONS ==============

def calculate_tier_score(submission: QuizSubmission) -> tuple:
    """Calculate score and recommended tier based on quiz answers with detailed insights"""
    score = 0
    recommended_addons = []
    insights = []
    score_breakdown = {}
    
    # Service interest analysis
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
    
    # Budget analysis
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
    
    # Website status scoring
    website_scores = {"no": 2, "outdated": 2, "no_leads": 1, "works_well": 0}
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
    
    # Brand quality scoring
    brand_scores = {"unprofessional": 2, "basic": 2, "clean_inconsistent": 1, "strong": 0}
    brand_score = brand_scores.get(submission.brand_quality, 1)
    score += brand_score
    score_breakdown["brand_quality"] = brand_score
    
    if submission.brand_quality in ["unprofessional", "basic"]:
        recommended_addons.append("logo_brand_kit")
        insights.append({
            "category": "Branding",
            "icon": "palette",
            "text": "Professional branding will help you stand out and build trust",
            "impact": "high"
        })
    
    # Graphics scoring
    if submission.has_graphics in ["no", "inconsistent"]:
        recommended_addons.append("social_graphics")
    
    # Challenge scoring
    challenge_scores = {
        "not_enough_customers": 3, "inquire_no_book": 2, "unprofessional_brand": 2,
        "busy_not_growing": 2, "want_to_scale": 3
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
    
    # Bookings/rentals/payments need
    booking_scores = {"yes_heavily": 3, "sometimes": 1, "not_really": 0}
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
    
    # System features wanted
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
    
    # Recommend automation add-ons
    automation_triggers = ["booking_reminders", "auto_followup", "online_payments", "track_customers"]
    if any(f in system_features for f in automation_triggers):
        recommended_addons.append("lead_automation")
    
    # Promotions scoring
    if submission.runs_promotions in ["regularly", "want_to"]:
        recommended_addons.append("sales_funnel")
        score += 1
        score_breakdown["marketing"] = 1
    else:
        score_breakdown["marketing"] = 0
    
    # Business ops add-on
    if "track_customers" in system_features:
        recommended_addons.append("business_ops")
    
    # Growth seriousness
    growth_scores = {"simple": 0, "steady": 2, "real_brand": 4}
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
    invest_scores = {"affordable": 0, "works": 1, "invest_to_scale": 3}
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
    
    # Determine tier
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
    
    recommended_addons = list(set(recommended_addons))
    return score, tier, recommended_addons, insights, score_breakdown

# ============== ROUTES ==============

@router.post("/submit")
@limiter.limit("30/minute")
async def submit_quiz(request: Request, submission: QuizSubmission):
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
        "insights": insights,
        "score_breakdown": score_breakdown,
        "submission": submission.model_dump(),
        "email": submission.email,
        "business_name": submission.business_name,
        "phone": submission.phone,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.quiz_results.insert_one(result_doc)
    result_doc.pop("_id", None)
    
    return result_doc

@router.get("/result/{result_id}")
async def get_quiz_result(result_id: str):
    result = await db.quiz_results.find_one({"id": result_id}, {"_id": 0})
    if not result:
        raise HTTPException(status_code=404, detail="Quiz result not found")
    return result


@router.post("/result/{result_id}/email-estimate")
async def email_estimate(result_id: str):
    """Send the estimate details to the user's email"""
    import resend
    import logging
    logger = logging.getLogger(__name__)
    
    result = await db.quiz_results.find_one({"id": result_id}, {"_id": 0})
    if not result:
        raise HTTPException(status_code=404, detail="Quiz result not found")
    
    email = result.get("email")
    if not email:
        raise HTTPException(status_code=400, detail="No email associated with this assessment")
    
    # Get Resend API key
    RESEND_API_KEY = os.environ.get('RESEND_API_KEY')
    SENDER_EMAIL = os.environ.get('SENDER_EMAIL', 'hello@swaveservices.com')
    
    if not RESEND_API_KEY:
        raise HTTPException(status_code=500, detail="Email service not configured")
    
    resend.api_key = RESEND_API_KEY
    
    # Build email content
    tier_name = result.get("tier_name", "Growth")
    business_name = result.get("business_name", "Your Business")
    setup_min = result.get("setup_cost_min", 1500)
    setup_max = result.get("setup_cost_max", 3000)
    monthly = result.get("monthly_cost", 250)
    currency = result.get("currency", "EC$")
    features = result.get("features", [])
    insights = result.get("insights", [])
    
    # Format features list
    features_html = "".join([f"<li style='margin: 8px 0; color: #a0a0b0;'>✓ {f}</li>" for f in features])
    
    # Format insights
    insights_html = ""
    for insight in insights[:5]:  # Top 5 insights
        icon = "💡" if insight.get("impact") == "high" else "📊"
        insights_html += f"<p style='margin: 10px 0; padding: 10px; background: #252540; border-radius: 8px; color: #a0a0b0;'>{icon} {insight.get('text', '')}</p>"
    
    html_content = f"""
    <html>
    <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #1a1a2e; margin: 0; padding: 0;">
        <div style="max-width: 600px; margin: 0 auto; padding: 40px 20px;">
            <!-- Header -->
            <div style="text-align: center; margin-bottom: 30px;">
                <h1 style="color: #00d4aa; margin: 0; font-size: 28px;">Your Growth Estimate</h1>
                <p style="color: #a0a0b0; margin-top: 10px;">for {business_name}</p>
            </div>
            
            <!-- Recommended Plan -->
            <div style="background: linear-gradient(135deg, #252540, #1a1a2e); border: 1px solid #00d4aa; border-radius: 16px; padding: 30px; margin-bottom: 30px;">
                <h2 style="color: #00d4aa; margin: 0 0 20px 0; font-size: 22px;">Recommended: {tier_name}</h2>
                
                <div style="display: flex; justify-content: space-between; margin-bottom: 20px; flex-wrap: wrap;">
                    <div style="text-align: center; padding: 15px; background: #1a1a2e; border-radius: 10px; flex: 1; margin: 5px;">
                        <p style="color: #a0a0b0; margin: 0 0 5px 0; font-size: 12px;">Setup Cost</p>
                        <p style="color: #ffffff; margin: 0; font-size: 20px; font-weight: bold;">{currency}{setup_min:,} - {currency}{setup_max:,}</p>
                    </div>
                    <div style="text-align: center; padding: 15px; background: #1a1a2e; border-radius: 10px; flex: 1; margin: 5px;">
                        <p style="color: #a0a0b0; margin: 0 0 5px 0; font-size: 12px;">Monthly</p>
                        <p style="color: #ffffff; margin: 0; font-size: 20px; font-weight: bold;">{currency}{monthly}/mo</p>
                    </div>
                </div>
                
                <h3 style="color: #ffffff; margin: 20px 0 10px 0; font-size: 16px;">What's Included:</h3>
                <ul style="list-style: none; padding: 0; margin: 0;">
                    {features_html}
                </ul>
            </div>
            
            <!-- Insights -->
            <div style="background: #252540; border-radius: 16px; padding: 25px; margin-bottom: 30px;">
                <h3 style="color: #ffffff; margin: 0 0 15px 0; font-size: 18px;">Key Insights</h3>
                {insights_html}
            </div>
            
            <!-- CTA -->
            <div style="text-align: center; padding: 30px 0;">
                <a href="https://swaveservices.com/book-call?ref={result_id}" 
                   style="display: inline-block; background: linear-gradient(135deg, #00d4aa, #00b896); color: white; padding: 16px 40px; border-radius: 30px; text-decoration: none; font-weight: bold; font-size: 16px;">
                    Schedule a Free Call
                </a>
                <p style="color: #a0a0b0; margin-top: 15px; font-size: 14px;">
                    Let's discuss how we can help {business_name} grow.
                </p>
            </div>
            
            <!-- Footer -->
            <div style="text-align: center; padding-top: 30px; border-top: 1px solid #333;">
                <p style="color: #666; font-size: 12px; margin: 0;">
                    SWAVE Growth Services | Caribbean Digital Growth Experts
                </p>
            </div>
        </div>
    </body>
    </html>
    """
    
    try:
        resend.Emails.send({
            "from": SENDER_EMAIL,
            "to": email,
            "subject": f"Your SWAVE Growth Estimate - {tier_name} Plan",
            "html": html_content
        })
        
        # Log the email send
        await db.email_logs.insert_one({
            "id": str(uuid.uuid4()),
            "type": "estimate_email",
            "result_id": result_id,
            "email": email,
            "tier": result.get("tier"),
            "sent_at": datetime.now(timezone.utc).isoformat()
        })
        
        logger.info(f"Estimate email sent to {email} for result {result_id}")
        
        return {"status": "sent", "message": f"Estimate sent to {email}"}
        
    except Exception as e:
        logger.error(f"Failed to send estimate email: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to send email: {str(e)}")


@router.post("/result/{result_id}/create-lead")
async def create_lead_from_quiz(result_id: str):
    """Create a lead account from quiz result - for users who want to proceed"""
    result = await db.quiz_results.find_one({"id": result_id}, {"_id": 0})
    if not result:
        raise HTTPException(status_code=404, detail="Quiz result not found")
    
    email = result.get("email")
    if not email:
        raise HTTPException(status_code=400, detail="No email associated with this assessment")
    
    # Check if user already exists
    existing_user = await db.users.find_one({"email": email})
    if existing_user:
        return {
            "status": "exists",
            "message": "An account with this email already exists. Please login.",
            "user_id": existing_user.get("id")
        }
    
    # Create lead account
    now = datetime.now(timezone.utc).isoformat()
    lead_id = str(uuid.uuid4())
    
    lead_doc = {
        "id": lead_id,
        "email": email,
        "business_name": result.get("business_name", ""),
        "phone": result.get("phone", ""),
        "tier": result.get("tier", "growth"),
        "role": "lead",  # Lead role - not a full client yet
        "is_admin": False,
        "created_at": now,
        "onboarding_status": "quiz_completed",
        "onboarding_complete": False,
        "subscription_status": "pending",
        "organization_status": "lead",
        "quiz_result_id": result_id,
        "quiz_score": result.get("score"),
        "recommended_tier": result.get("tier"),
        "source": "quiz"
    }
    
    await db.leads.insert_one(lead_doc)
    
    # Create admin notification
    try:
        from routes.push_notifications import create_admin_notification
        await create_admin_notification(
            notification_type="new_lead",
            title="New Lead from Quiz",
            message=f"{result.get('business_name', email)} completed the growth assessment. Recommended: {result.get('tier_name', 'Growth')}",
            data={
                "lead_id": lead_id,
                "email": email,
                "business_name": result.get("business_name"),
                "recommended_tier": result.get("tier"),
                "score": result.get("score"),
                "result_id": result_id
            },
            priority="high"
        )
    except Exception as e:
        import logging
        logging.getLogger(__name__).warning(f"Could not create admin notification: {e}")
    
    return {
        "status": "created",
        "message": "Lead account created successfully",
        "lead_id": lead_id,
        "next_step": "schedule_call"
    }


@router.post("/result/{result_id}/schedule-call")
async def schedule_call_from_quiz(
    result_id: str,
    date: str,
    time_slot: str,
    name: Optional[str] = None,
    phone: Optional[str] = None,
    notes: Optional[str] = None
):
    """Schedule a call from quiz results"""
    result = await db.quiz_results.find_one({"id": result_id}, {"_id": 0})
    if not result:
        raise HTTPException(status_code=404, detail="Quiz result not found")
    
    email = result.get("email")
    business_name = result.get("business_name", "")
    
    now = datetime.now(timezone.utc).isoformat()
    booking_id = str(uuid.uuid4())
    
    booking_doc = {
        "id": booking_id,
        "type": "growth_consultation",
        "name": name or business_name,
        "email": email,
        "phone": phone or result.get("phone", ""),
        "business_name": business_name,
        "date": date,
        "time": time_slot,
        "notes": notes,
        "status": "scheduled",
        "source": "quiz_result",
        "quiz_result_id": result_id,
        "recommended_tier": result.get("tier"),
        "created_at": now
    }
    
    await db.bookings.insert_one(booking_doc)
    
    # Update quiz result with call scheduled
    await db.quiz_results.update_one(
        {"id": result_id},
        {"$set": {"call_scheduled": True, "booking_id": booking_id}}
    )
    
    # Create admin notification
    try:
        from routes.push_notifications import create_admin_notification
        await create_admin_notification(
            notification_type="call_booked",
            title="New Consultation Scheduled",
            message=f"{business_name or email} scheduled a growth consultation for {date} at {time_slot}",
            data={
                "booking_id": booking_id,
                "email": email,
                "business_name": business_name,
                "date": date,
                "time": time_slot,
                "recommended_tier": result.get("tier")
            },
            priority="high"
        )
    except Exception as e:
        import logging
        logging.getLogger(__name__).warning(f"Could not create admin notification: {e}")
    
    # Send confirmation email
    try:
        import resend
        RESEND_API_KEY = os.environ.get('RESEND_API_KEY')
        SENDER_EMAIL = os.environ.get('SENDER_EMAIL', 'hello@swaveservices.com')
        
        if RESEND_API_KEY and email:
            resend.api_key = RESEND_API_KEY
            resend.Emails.send({
                "from": SENDER_EMAIL,
                "to": email,
                "subject": "Your SWAVE Consultation is Confirmed! 📅",
                "html": f"""
                <html>
                <body style="font-family: sans-serif; background: #1a1a2e; color: #fff; padding: 40px;">
                    <div style="max-width: 500px; margin: 0 auto; background: #252540; border-radius: 16px; padding: 30px;">
                        <h1 style="color: #00d4aa; margin: 0 0 20px 0;">Consultation Confirmed! 🎉</h1>
                        <p style="color: #a0a0b0;">Hi {name or 'there'},</p>
                        <p style="color: #a0a0b0;">Your growth consultation has been scheduled.</p>
                        
                        <div style="background: #1a1a2e; border-radius: 10px; padding: 20px; margin: 20px 0;">
                            <p style="margin: 0;"><strong>📅 Date:</strong> {date}</p>
                            <p style="margin: 10px 0 0 0;"><strong>⏰ Time:</strong> {time_slot}</p>
                        </div>
                        
                        <p style="color: #a0a0b0;">We'll discuss your {result.get('tier_name', 'Growth')} plan and how we can help {business_name or 'your business'} grow.</p>
                        
                        <p style="color: #666; font-size: 12px; margin-top: 30px;">
                            Need to reschedule? Reply to this email or call us.
                        </p>
                    </div>
                </body>
                </html>
                """
            })
    except Exception as e:
        import logging
        logging.getLogger(__name__).warning(f"Could not send confirmation email: {e}")
    
    return {
        "status": "scheduled",
        "message": f"Consultation scheduled for {date} at {time_slot}",
        "booking_id": booking_id
    }
