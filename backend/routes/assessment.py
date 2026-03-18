# Assessment Routes - Growth Assessment & Recommendation Engine
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, EmailStr
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone

from shared.database import db

router = APIRouter(prefix="/assessment", tags=["Assessment"])

# ============== MODELS ==============

class AssessmentSubmission(BaseModel):
    # Business Lane (pre-assessment selection)
    lane: Optional[str] = None  # "social" | "build" | "operations" | None
    
    # Business Profile
    business_name: Optional[str] = None
    business_type: Optional[List[str]] = []
    business_stage: Optional[str] = None
    team_size: Optional[str] = None
    location: Optional[str] = None
    
    # Goals & Current State
    primary_goal: Optional[str] = None
    secondary_goals: Optional[List[str]] = []
    challenges: Optional[List[str]] = []
    current_state: Optional[str] = None
    service_tags: Optional[List[str]] = []
    
    # Digital Presence
    website_status: Optional[str] = None
    website_needs: Optional[List[str]] = []
    social_platforms: Optional[List[str]] = []
    posting_frequency: Optional[str] = None
    content_help_needed: Optional[bool] = False
    
    # App Interest
    app_interest: Optional[str] = None
    app_features: Optional[List[str]] = []
    
    # Operations
    relies_on_bookings: Optional[str] = None
    current_booking_method: Optional[str] = None
    wants_automation: Optional[List[str]] = []
    
    # Growth Intent
    budget_range: Optional[str] = None
    investment_mindset: Optional[str] = None
    timeline: Optional[str] = None
    decision_maker: Optional[str] = None
    
    # Contact
    contact_name: Optional[str] = None
    email: Optional[EmailStr] = None
    phone: Optional[str] = None
    preferred_contact: Optional[str] = "email"
    notes: Optional[str] = None

# ============== HELPER TO GET PRICING ==============

async def get_pricing_config() -> Dict[str, Any]:
    """Get pricing configuration from database or use defaults"""
    settings = await db.admin_settings.find_one({"type": "global"}, {"_id": 0, "pricing": 1})
    
    if settings and "pricing" in settings:
        return settings["pricing"]
    
    # Default pricing if not set
    return {
        "tiers": {
            "starter": {
                "name": "Starter",
                "description": "Perfect for new businesses getting started with digital presence",
                "monthly_cost": 150,
                "setup_min": 500,
                "setup_max": 1000,
                "features": ["Up to 12 social posts/month", "Content calendar & scheduling", "Basic analytics dashboard", "Email support", "Mobile-responsive content"],
                "limits": {"posts_per_month": 12, "reels_enabled": False, "carousels_enabled": False}
            },
            "growth": {
                "name": "Growth",
                "description": "For businesses ready to accelerate their digital growth",
                "monthly_cost": 350,
                "setup_min": 800,
                "setup_max": 1500,
                "features": ["Up to 20 social posts/month", "Reels & video content", "Carousel posts", "Advanced analytics", "Priority support", "AI content assistant", "Lead capture funnels"],
                "limits": {"posts_per_month": 20, "reels_enabled": True, "carousels_enabled": True}
            },
            "scale": {
                "name": "Scale",
                "description": "Full-service solution for businesses ready to dominate",
                "monthly_cost": 550,
                "setup_min": 1200,
                "setup_max": 2500,
                "features": ["Unlimited social posts", "All content types", "Full automation suite", "Dedicated account manager", "Custom integrations", "Revenue tracking", "VIP support"],
                "limits": {"posts_per_month": -1, "reels_enabled": True, "carousels_enabled": True}
            }
        },
        "website_packages": {
            "rapid_launch": {"name": "Rapid Launch", "description": "Get online fast with a professional presence", "setup_min": 1000, "setup_max": 1500, "monthly": 50, "features": ["Up to 5 pages", "Mobile-first design", "Contact/booking forms", "Google Maps integration", "Basic SEO setup", "Analytics installed"]},
            "growth_site": {"name": "Growth Site", "description": "A website designed to generate leads and conversions", "setup_min": 1500, "setup_max": 3000, "monthly": 100, "features": ["Up to 10 pages", "Lead capture funnels", "Advanced SEO", "Blog/content section", "Email integration", "Conversion analytics"]},
            "premium_platform": {"name": "Premium Platform", "description": "A scalable digital platform for serious growth", "setup_min": 3000, "setup_max": 5000, "monthly": 150, "features": ["15+ pages", "Custom UI/UX design", "Multi-location support", "CRM integration", "E-commerce ready", "Advanced automation"]}
        },
        "app_packages": {
            "app_lite": {"name": "App Lite", "description": "Essential mobile features for your business", "setup_min": 3000, "setup_max": 5000, "monthly": 100, "features": ["iOS & Android", "Booking system", "Push notifications", "Basic catalog", "Contact integration"]},
            "app_growth": {"name": "App Growth", "description": "Full-featured app for growing businesses", "setup_min": 5000, "setup_max": 8000, "monthly": 150, "features": ["All Lite features", "Loyalty program", "In-app payments", "Advanced analytics", "Custom branding"]},
            "app_premium": {"name": "App Premium", "description": "Enterprise-grade mobile solution", "setup_min": 8000, "setup_max": 15000, "monthly": 250, "features": ["All Growth features", "Custom integrations", "Advanced automation", "Multi-location", "Priority support"]}
        }
    }

# ============== RECOMMENDATION ENGINE ==============

def calculate_readiness_score(data: AssessmentSubmission) -> int:
    """Calculate business readiness score (0-100)"""
    score = 50  # Base score
    
    stage_scores = {"idea": -10, "launching": 5, "new": 10, "established": 20, "scaling": 30}
    score += stage_scores.get(data.business_stage, 0)
    
    mindset_scores = {"cheapest": -5, "value": 10, "results": 20, "premium": 25}
    score += mindset_scores.get(data.investment_mindset, 0)
    
    timeline_scores = {"asap": 15, "month": 10, "quarter": 5, "exploring": -5}
    score += timeline_scores.get(data.timeline, 0)
    
    if data.decision_maker == "yes":
        score += 10
    elif data.decision_maker == "partner":
        score += 5
    
    score += min(len(data.challenges or []), 5) * 3
    
    return max(0, min(100, score))

def determine_tier(data: AssessmentSubmission) -> str:
    """Determine recommended tier based on assessment"""
    score = 0
    
    budget_scores = {"under_500": 0, "500_1500": 2, "1500_3000": 4, "over_3000": 5, "flexible": 3}
    score += budget_scores.get(data.budget_range, 1)
    
    stage_scores = {"idea": 0, "launching": 1, "new": 2, "established": 3, "scaling": 4}
    score += stage_scores.get(data.business_stage, 1)
    
    goal_scores = {"get_customers": 2, "build_brand": 2, "automate_ops": 3, "increase_revenue": 3, "expand_online": 2, "launch_properly": 1}
    score += goal_scores.get(data.primary_goal, 1)
    
    mindset_scores = {"cheapest": 0, "value": 1, "results": 2, "premium": 3}
    score += mindset_scores.get(data.investment_mindset, 1)
    
    if len(data.wants_automation or []) >= 4:
        score += 2
    elif len(data.wants_automation or []) >= 2:
        score += 1
    
    if score <= 5:
        return "starter"
    elif score <= 10:
        return "growth"
    else:
        return "scale"

def determine_website_package(data: AssessmentSubmission, tier: str, website_packages: Dict) -> Optional[Dict]:
    """Determine if website is needed and which package"""
    needs_website = data.website_status in ["none", "outdated", "basic"]
    
    if not needs_website:
        return None
    
    urgency = "high" if data.website_status in ["none", "outdated"] else "medium"
    challenges = data.challenges or []
    
    if tier == "scale" or "no_leads" in challenges:
        package_key = "premium_platform"
    elif tier == "growth" or len(challenges) >= 3:
        package_key = "growth_site"
    else:
        package_key = "rapid_launch"
    
    package = website_packages.get(package_key, website_packages["rapid_launch"])
    
    return {
        "package_key": package_key,
        "package_name": package["name"],
        "description": package["description"],
        "setup_min": package["setup_min"],
        "setup_max": package["setup_max"],
        "monthly": package["monthly"],
        "features": package["features"],
        "urgency": urgency
    }

def determine_app_package(data: AssessmentSubmission, tier: str, app_packages: Dict) -> Optional[Dict]:
    """Determine if app is needed and which package"""
    if data.app_interest in ["not_interested", None, ""]:
        return None
    
    app_features = data.app_features or []
    
    if tier == "scale" or len(app_features) >= 4:
        package_key = "app_premium"
    elif tier == "growth" or len(app_features) >= 2:
        package_key = "app_growth"
    else:
        package_key = "app_lite"
    
    package = app_packages.get(package_key, app_packages["app_lite"])
    
    return {
        "package_key": package_key,
        "package_name": package["name"],
        "description": package["description"],
        "setup_min": package["setup_min"],
        "setup_max": package["setup_max"],
        "monthly": package["monthly"],
        "features": package["features"],
        "interest_level": data.app_interest,
        "requested_features": app_features
    }

def generate_insights(data: AssessmentSubmission, tier: str) -> List[Dict]:
    """Generate personalized insights based on assessment"""
    insights = []
    challenges = data.challenges or []
    
    goal_insights = {
        "get_customers": {"title": "Customer Acquisition Priority", "description": "Your focus on getting more customers aligns with our lead generation systems. We'll set up automated funnels to attract and convert leads.", "icon": "target", "priority": "high"},
        "build_brand": {"title": "Brand Building Focus", "description": "Building a strong brand requires consistent visual identity and messaging. We'll create cohesive content that establishes your market position.", "icon": "trending", "priority": "high"},
        "automate_ops": {"title": "Operations Automation", "description": "Automating your operations will save hours each week. We'll implement booking, follow-up, and reporting automation.", "icon": "trending", "priority": "high"},
        "increase_revenue": {"title": "Revenue Growth Strategy", "description": "Increasing revenue requires optimized conversion paths. We'll focus on turning visitors into paying customers.", "icon": "trending", "priority": "high"}
    }
    if data.primary_goal in goal_insights:
        insights.append(goal_insights[data.primary_goal])
    
    if data.website_status in ["none", "outdated"]:
        insights.append({"title": "Website Needs Attention", "description": f"Your website status ({data.website_status}) is limiting your growth potential. A modern, optimized website is essential for capturing leads.", "icon": "alert", "priority": "high"})
    
    if data.posting_frequency in ["never", "monthly"]:
        insights.append({"title": "Social Media Consistency", "description": "Inconsistent posting hurts visibility. Our content calendar ensures you stay top-of-mind with your audience.", "icon": "trending", "priority": "medium"})
    
    if data.relies_on_bookings == "yes_heavily" and data.current_booking_method in ["phone_whatsapp", "social_dm", "mixed"]:
        insights.append({"title": "Booking System Opportunity", "description": "Manual booking handling costs you time and leads. Automated booking can reduce no-shows by 40%.", "icon": "alert", "priority": "high"})
    
    challenge_insights = {
        "no_leads": {"title": "Lead Generation Gap", "description": "Your website isn't generating leads. We'll add conversion-optimized elements to capture visitor information.", "priority": "high"},
        "manual_bookings": {"title": "Manual Booking Burden", "description": "Handling bookings manually is time-consuming. Automation will free up hours for revenue-generating activities.", "priority": "medium"},
        "no_followup": {"title": "Lead Follow-up System", "description": "You're losing potential customers without a follow-up system. We'll set up automated nurturing sequences.", "priority": "high"}
    }
    for challenge in challenges[:3]:
        if challenge in challenge_insights:
            insight = challenge_insights[challenge].copy()
            insight["icon"] = "alert"
            insights.append(insight)
    
    return insights

def generate_challenge_solutions(data: AssessmentSubmission) -> List[Dict]:
    """Generate solutions for stated challenges"""
    solutions = []
    challenges = data.challenges or []
    
    challenge_map = {
        "no_website": {"challenge": "No website or outdated website", "solution": "We'll build you a modern, mobile-first website optimized for your industry and goals."},
        "no_leads": {"challenge": "Website doesn't generate leads", "solution": "We'll add lead capture forms, CTAs, and conversion optimization to turn visitors into contacts."},
        "poor_brand": {"challenge": "Brand looks unprofessional", "solution": "Our designers will create cohesive brand visuals across all your digital touchpoints."},
        "manual_bookings": {"challenge": "Handling bookings manually", "solution": "We'll implement an automated booking system with reminders and follow-ups."},
        "no_social": {"challenge": "Inconsistent social media", "solution": "Our content team will create and schedule posts to keep you consistently visible."},
        "no_followup": {"challenge": "Losing leads - no follow-up system", "solution": "We'll set up automated email and WhatsApp sequences to nurture leads."},
        "pricing_confusion": {"challenge": "Customers confused about pricing/services", "solution": "We'll create clear service pages and pricing displays that guide customers to book."},
        "time_wasted": {"challenge": "Wasting time on admin tasks", "solution": "Automation tools will handle repetitive tasks so you can focus on your business."},
        "cant_scale": {"challenge": "Can't handle more customers", "solution": "We'll build systems that scale with you - automated booking, payments, and customer management."},
        "no_reviews": {"challenge": "Not getting reviews or referrals", "solution": "We'll implement automated review requests and referral programs to build social proof."}
    }
    
    for challenge in challenges:
        if challenge in challenge_map:
            solutions.append(challenge_map[challenge])
    
    return solutions

def calculate_investment(tier_info: Dict, website_pkg: Optional[Dict], app_pkg: Optional[Dict]) -> Dict:
    """Calculate total investment breakdown"""
    setup_items = [{"name": f"{tier_info['name']} Tier Onboarding", "min": tier_info["setup_min"], "max": tier_info["setup_max"]}]
    monthly_items = [{"name": f"{tier_info['name']} Tier Monthly", "amount": tier_info["monthly_cost"]}]
    
    total_setup_min = tier_info["setup_min"]
    total_setup_max = tier_info["setup_max"]
    total_monthly_min = tier_info["monthly_cost"]
    total_monthly_max = tier_info["monthly_cost"]
    
    if website_pkg:
        setup_items.append({"name": f"Website: {website_pkg['package_name']}", "min": website_pkg["setup_min"], "max": website_pkg["setup_max"]})
        monthly_items.append({"name": "Website Maintenance", "amount": website_pkg["monthly"]})
        total_setup_min += website_pkg["setup_min"]
        total_setup_max += website_pkg["setup_max"]
        total_monthly_min += website_pkg["monthly"]
        total_monthly_max += website_pkg["monthly"]
    
    if app_pkg:
        setup_items.append({"name": f"App: {app_pkg['package_name']}", "min": app_pkg["setup_min"], "max": app_pkg["setup_max"]})
        monthly_items.append({"name": "App Maintenance", "amount": app_pkg["monthly"]})
        total_setup_min += app_pkg["setup_min"]
        total_setup_max += app_pkg["setup_max"]
        total_monthly_min += app_pkg["monthly"]
        total_monthly_max += app_pkg["monthly"]
    
    return {
        "setup": setup_items,
        "monthly": monthly_items,
        "totals": {"setup_min": total_setup_min, "setup_max": total_setup_max, "monthly_min": total_monthly_min, "monthly_max": total_monthly_max}
    }

# ============== ROUTES ==============

@router.post("/submit")
async def submit_assessment(submission: AssessmentSubmission):
    """Process assessment and generate recommendations"""
    
    # Get pricing from database
    pricing = await get_pricing_config()
    tier_pricing = pricing.get("tiers", {})
    website_packages = pricing.get("website_packages", {})
    app_packages = pricing.get("app_packages", {})
    
    # Calculate recommendations
    tier = determine_tier(submission)
    tier_info = tier_pricing.get(tier, tier_pricing.get("growth", {}))
    readiness_score = calculate_readiness_score(submission)
    website_pkg = determine_website_package(submission, tier, website_packages)
    app_pkg = determine_app_package(submission, tier, app_packages)
    insights = generate_insights(submission, tier)
    challenges_addressed = generate_challenge_solutions(submission)
    investment = calculate_investment(tier_info, website_pkg, app_pkg)
    
    result_id = str(uuid.uuid4())
    
    result_doc = {
        "id": result_id,
        "lane": submission.lane,
        "current_state": submission.current_state,
        "service_tags": submission.service_tags or [],
        "contact_name": submission.contact_name,
        "email": submission.email,
        "phone": submission.phone,
        "preferred_contact": submission.preferred_contact,
        "business_name": submission.business_name,
        "recommended_tier": tier,
        "tier_details": {
            "name": tier_info.get("name", tier.title()),
            "description": tier_info.get("description", ""),
            "monthly_cost": tier_info.get("monthly_cost", 0),
            "features": tier_info.get("features", [])
        },
        "readiness_score": readiness_score,
        "social_media": {
            "posts_per_month": tier_info.get("limits", {}).get("posts_per_month", 12),
            "reels_enabled": tier_info.get("limits", {}).get("reels_enabled", False),
            "carousels_enabled": tier_info.get("limits", {}).get("carousels_enabled", False),
            "platforms": submission.social_platforms or []
        },
        "website_recommendation": website_pkg,
        "app_recommendation": app_pkg,
        "insights": insights,
        "challenges_addressed": challenges_addressed,
        "investment_breakdown": {"setup": investment["setup"], "monthly": investment["monthly"]},
        "setup_investment": {"min": investment["totals"]["setup_min"], "max": investment["totals"]["setup_max"]},
        "monthly_investment": {"min": investment["totals"]["monthly_min"], "max": investment["totals"]["monthly_max"]},
        "submission": submission.model_dump(),
        "created_at": datetime.now(timezone.utc).isoformat(),
        "status": "new"
    }
    
    await db.assessment_results.insert_one(result_doc)
    result_doc.pop("_id", None)
    
    return result_doc

@router.get("/result/{result_id}")
async def get_assessment_result(result_id: str):
    """Get assessment result by ID"""
    result = await db.assessment_results.find_one({"id": result_id}, {"_id": 0})
    if not result:
        raise HTTPException(status_code=404, detail="Assessment result not found")
    return result

@router.get("/pricing")
async def get_assessment_pricing():
    """Get current pricing configuration (public endpoint for assessment)"""
    return await get_pricing_config()


# ============== CTA ENDPOINTS ==============

@router.post("/result/{result_id}/email-estimate")
async def email_assessment_estimate(result_id: str):
    """Send the assessment estimate to the user's email"""
    import resend
    import os
    import logging
    logger = logging.getLogger(__name__)
    
    result = await db.assessment_results.find_one({"id": result_id}, {"_id": 0})
    if not result:
        raise HTTPException(status_code=404, detail="Assessment result not found")
    
    email = result.get("email")
    if not email:
        raise HTTPException(status_code=400, detail="No email associated with this assessment")
    
    RESEND_API_KEY = os.environ.get('RESEND_API_KEY')
    SENDER_EMAIL = os.environ.get('SENDER_EMAIL', 'hello@swaveservices.com')
    
    if not RESEND_API_KEY:
        raise HTTPException(status_code=500, detail="Email service not configured")
    
    resend.api_key = RESEND_API_KEY
    
    # Build email content from the new lane/tag-based structure
    business_name = result.get("business_name", "Your Business")
    contact_name = result.get("contact_name", "there")
    lane = result.get("lane", "")
    service_tags = result.get("service_tags", [])
    
    # Build recommended services from rate card
    rate_card = await db.rate_card.find_one({"type": "master"}, {"_id": 0})
    rc_services = {s["id"]: s for s in (rate_card or {}).get("services", [])}
    
    # Map service_tags to rate card IDs
    tag_to_rc = {
        "social_management": ["social_starter", "social_growth"],
        "content_creation": ["content_creation"],
        "website_build": ["website_rapid", "website_growth"],
        "conversion_optimization": ["website_growth"],
        "app_development": ["app_lite"],
        "automation_setup": ["ops_automation"],
        "paid_advertising": ["paid_ads_setup", "paid_ads_management"],
        "brand_strategy": ["brand_logo", "brand_full"]
    }
    
    matched_ids = set()
    for tag in service_tags:
        for sid in tag_to_rc.get(tag, []):
            matched_ids.add(sid)
    
    services_html = ""
    for sid in matched_ids:
        svc = rc_services.get(sid)
        if svc:
            cost_text = ""
            if svc.get("setup_cost", 0) > 0:
                cost_text = f"EC${svc['setup_cost']:,} setup"
            if svc.get("monthly_cost", 0) > 0:
                cost_text += f"{' + ' if cost_text else ''}EC${svc['monthly_cost']:,}/mo"
            services_html += f"""
            <div style="padding: 12px 16px; background: #1a1a2e; border-radius: 8px; margin: 8px 0; display: flex; justify-content: space-between; align-items: center;">
                <span style="color: #fff; font-weight: 500;">{svc['name']}</span>
                <span style="color: #00d4aa; font-weight: bold;">{cost_text}</span>
            </div>"""
    
    # Lane label
    lane_labels = {"social": "Content & Social Growth", "build": "Website & App Builds", "operations": "Business Support & Operations"}
    lane_label = lane_labels.get(lane, "Growth")
    
    # Get the frontend URL for the results page link
    frontend_url = os.environ.get('FRONTEND_URL', 'https://swaveservices.com')
    
    html_content = f"""
    <html>
    <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #0a0a0f; margin: 0; padding: 0;">
        <div style="max-width: 600px; margin: 0 auto; padding: 40px 20px;">
            <div style="text-align: center; margin-bottom: 30px;">
                <h1 style="color: #00d4aa; margin: 0; font-size: 24px;">Your Growth Plan</h1>
                <p style="color: #a0a0b0; margin-top: 8px;">Personalized for {business_name}</p>
            </div>
            
            <div style="background: #16162a; border: 1px solid #252540; border-radius: 12px; padding: 24px; margin-bottom: 24px;">
                <p style="color: #a0a0b0; margin: 0; line-height: 1.6;">
                    Hi {contact_name},<br/><br/>
                    Based on your assessment, we've identified <strong style="color: #fff;">{lane_label}</strong> as your primary focus area. Here are the services we recommend:
                </p>
            </div>
            
            <div style="background: #16162a; border: 1px solid #252540; border-radius: 12px; padding: 24px; margin-bottom: 24px;">
                <h3 style="color: #fff; margin: 0 0 16px 0; font-size: 16px;">Recommended Services</h3>
                {services_html or '<p style="color: #a0a0b0;">We will recommend specific services during your strategy call.</p>'}
            </div>
            
            <div style="text-align: center; padding: 24px 0;">
                <a href="{frontend_url}/assessment/results/{result_id}" 
                   style="display: inline-block; background: #00d4aa; color: #000; padding: 14px 32px; border-radius: 8px; text-decoration: none; font-weight: bold; font-size: 14px;">
                    View Full Plan
                </a>
                <p style="color: #a0a0b0; margin-top: 12px; font-size: 13px;">
                    Ready to get started? Book a strategy call and map out your next steps.
                </p>
            </div>
            
            <div style="text-align: center; padding-top: 24px; border-top: 1px solid #252540;">
                <p style="color: #666; font-size: 11px; margin: 0;">
                    SWAVE Services | Caribbean Growth Experts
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
            "subject": f"Your SWAVE Growth Plan - {business_name}",
            "html": html_content
        })
        
        await db.email_logs.insert_one({
            "id": str(uuid.uuid4()),
            "type": "assessment_estimate_email",
            "result_id": result_id,
            "email": email,
            "tier": result.get("recommended_tier"),
            "sent_at": datetime.now(timezone.utc).isoformat()
        })
        
        logger.info(f"Assessment estimate email sent to {email} for result {result_id}")
        return {"status": "sent", "message": f"Estimate sent to {email}"}
        
    except Exception as e:
        logger.error(f"Failed to send assessment estimate email: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to send email: {str(e)}")


@router.post("/result/{result_id}/create-lead")
async def create_lead_from_assessment(result_id: str):
    """Create a lead from assessment result"""
    import logging
    logger = logging.getLogger(__name__)
    
    result = await db.assessment_results.find_one({"id": result_id}, {"_id": 0})
    if not result:
        raise HTTPException(status_code=404, detail="Assessment result not found")
    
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
    
    # Check if lead already exists
    existing_lead = await db.leads.find_one({"email": email})
    if existing_lead:
        # Update existing lead with latest assessment
        await db.leads.update_one(
            {"email": email},
            {"$set": {
                "assessment_result_id": result_id,
                "recommended_tier": result.get("recommended_tier"),
                "readiness_score": result.get("readiness_score"),
                "updated_at": datetime.now(timezone.utc).isoformat()
            }}
        )
        return {
            "status": "updated",
            "message": "Your information has been updated.",
            "lead_id": existing_lead.get("id")
        }
    
    # Create new lead
    now = datetime.now(timezone.utc).isoformat()
    lead_id = str(uuid.uuid4())
    
    # Extract business type for personalization
    business_types = result.get("submission", {}).get("business_type", [])
    primary_business_type = business_types[0] if business_types else "other"
    
    lead_doc = {
        "id": lead_id,
        "email": email,
        "contact_name": result.get("contact_name", ""),
        "business_name": result.get("business_name", ""),
        "phone": result.get("phone", ""),
        "business_type": primary_business_type,
        "lane": result.get("lane"),
        "current_state": result.get("current_state"),
        "service_tags": result.get("service_tags", []),
        "recommended_tier": result.get("recommended_tier", "growth"),
        "readiness_score": result.get("readiness_score", 50),
        "role": "lead",
        "is_admin": False,
        "created_at": now,
        "onboarding_status": "assessment_completed",
        "onboarding_complete": False,
        "subscription_status": "pending",
        "organization_status": "lead",
        "assessment_result_id": result_id,
        "source": "assessment"
    }
    
    await db.leads.insert_one(lead_doc)
    
    # Create admin notification
    try:
        from routes.push_notifications import create_admin_notification
        await create_admin_notification(
            notification_type="new_lead",
            title="New Lead from Assessment",
            message=f"{result.get('business_name', email)} completed the growth assessment. Recommended: {result.get('tier_details', {}).get('name', 'Growth')}",
            data={
                "lead_id": lead_id,
                "email": email,
                "business_name": result.get("business_name"),
                "contact_name": result.get("contact_name"),
                "recommended_tier": result.get("recommended_tier"),
                "readiness_score": result.get("readiness_score"),
                "result_id": result_id
            },
            priority="high"
        )
    except Exception as e:
        logger.warning(f"Could not create admin notification: {e}")
    
    return {
        "status": "created",
        "message": "Lead created successfully",
        "lead_id": lead_id,
        "next_step": "register"
    }


class ScheduleCallRequest(BaseModel):
    date: str
    time_slot: str
    name: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    notes: Optional[str] = None
    quiz_result_id: Optional[str] = None

@router.post("/result/{result_id}/schedule-call")
async def schedule_call_from_assessment(
    result_id: str,
    data: ScheduleCallRequest
):
    """Schedule a consultation call from assessment results"""
    import resend
    import os
    import logging
    logger = logging.getLogger(__name__)
    
    result = await db.assessment_results.find_one({"id": result_id}, {"_id": 0})
    if not result:
        raise HTTPException(status_code=404, detail="Assessment result not found")
    
    email = result.get("email")
    business_name = result.get("business_name", "")
    contact_name = data.name or result.get("contact_name", "")
    
    now = datetime.now(timezone.utc).isoformat()
    booking_id = str(uuid.uuid4())
    
    booking_doc = {
        "id": booking_id,
        "type": "growth_consultation",
        "name": contact_name,
        "email": data.email or email,
        "phone": data.phone or result.get("phone", ""),
        "business_name": business_name,
        "date": data.date,
        "time": data.time_slot,
        "notes": data.notes,
        "status": "scheduled",
        "source": "assessment_result",
        "assessment_result_id": result_id,
        "recommended_tier": result.get("recommended_tier"),
        "readiness_score": result.get("readiness_score"),
        "created_at": now
    }
    
    await db.bookings.insert_one(booking_doc)
    
    # Update assessment result
    await db.assessment_results.update_one(
        {"id": result_id},
        {"$set": {"call_scheduled": True, "booking_id": booking_id}}
    )
    
    # Create admin notification
    try:
        from routes.push_notifications import create_admin_notification
        await create_admin_notification(
            notification_type="call_booked",
            title="New Consultation Scheduled",
            message=f"{business_name or email} scheduled a growth consultation for {data.date} at {data.time_slot}",
            data={
                "booking_id": booking_id,
                "email": email,
                "business_name": business_name,
                "date": data.date,
                "time": data.time_slot,
                "recommended_tier": result.get("recommended_tier")
            },
            priority="high"
        )
    except Exception as e:
        logger.warning(f"Could not create admin notification: {e}")
    
    # Send confirmation email
    try:
        RESEND_API_KEY = os.environ.get('RESEND_API_KEY')
        SENDER_EMAIL = os.environ.get('SENDER_EMAIL', 'hello@swaveservices.com')
        
        if RESEND_API_KEY and email:
            resend.api_key = RESEND_API_KEY
            tier_name = result.get("tier_details", {}).get("name", "Growth")
            resend.Emails.send({
                "from": SENDER_EMAIL,
                "to": email,
                "subject": "Your SWAVE Consultation is Confirmed! 📅",
                "html": f"""
                <html>
                <body style="font-family: sans-serif; background: #1a1a2e; color: #fff; padding: 40px;">
                    <div style="max-width: 500px; margin: 0 auto; background: #252540; border-radius: 16px; padding: 30px;">
                        <h1 style="color: #00d4aa; margin: 0 0 20px 0;">Consultation Confirmed! 🎉</h1>
                        <p style="color: #a0a0b0;">Hi {contact_name or 'there'},</p>
                        <p style="color: #a0a0b0;">Your growth consultation has been scheduled.</p>
                        
                        <div style="background: #1a1a2e; border-radius: 10px; padding: 20px; margin: 20px 0;">
                            <p style="margin: 0;"><strong>Date:</strong> {data.date}</p>
                            <p style="margin: 10px 0 0 0;"><strong>Time:</strong> {data.time_slot}</p>
                        </div>
                        
                        <p style="color: #a0a0b0;">We'll discuss your {tier_name} plan and how we can help {business_name or 'your business'} grow.</p>
                        
                        <p style="color: #666; font-size: 12px; margin-top: 30px;">
                            Need to reschedule? Reply to this email or call us.
                        </p>
                    </div>
                </body>
                </html>
                """
            })
    except Exception as e:
        logger.warning(f"Could not send confirmation email: {e}")
    
    return {
        "status": "scheduled",
        "message": f"Consultation scheduled for {data.date} at {data.time_slot}",
        "booking_id": booking_id
    }
