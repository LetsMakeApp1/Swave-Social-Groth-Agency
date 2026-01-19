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
    # Business Profile
    business_name: Optional[str] = None
    business_type: Optional[List[str]] = []
    business_stage: Optional[str] = None
    team_size: Optional[str] = None
    location: Optional[str] = None
    
    # Goals & Challenges
    primary_goal: Optional[str] = None
    secondary_goals: Optional[List[str]] = []
    challenges: Optional[List[str]] = []
    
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
        "description": "For businesses ready to accelerate their digital growth",
        "monthly_cost": 350,
        "setup_min": 800,
        "setup_max": 1500,
        "features": [
            "Up to 20 social posts/month",
            "Reels & video content",
            "Carousel posts",
            "Advanced analytics",
            "Priority support",
            "AI content assistant",
            "Lead capture funnels"
        ],
        "limits": {
            "posts_per_month": 20,
            "reels_enabled": True,
            "carousels_enabled": True
        }
    },
    "scale": {
        "name": "Scale",
        "description": "Full-service solution for businesses ready to dominate",
        "monthly_cost": 550,
        "setup_min": 1200,
        "setup_max": 2500,
        "features": [
            "Unlimited social posts",
            "All content types",
            "Full automation suite",
            "Dedicated account manager",
            "Custom integrations",
            "Revenue tracking",
            "VIP support"
        ],
        "limits": {
            "posts_per_month": -1,  # Unlimited
            "reels_enabled": True,
            "carousels_enabled": True
        }
    }
}

WEBSITE_PACKAGES = {
    "rapid_launch": {
        "name": "Rapid Launch",
        "description": "Get online fast with a professional presence",
        "setup_min": 1000,
        "setup_max": 1500,
        "monthly": 50,
        "features": [
            "Up to 5 pages",
            "Mobile-first design",
            "Contact/booking forms",
            "Google Maps integration",
            "Basic SEO setup",
            "Analytics installed"
        ]
    },
    "growth_site": {
        "name": "Growth Site",
        "description": "A website designed to generate leads and conversions",
        "setup_min": 1500,
        "setup_max": 3000,
        "monthly": 100,
        "features": [
            "Up to 10 pages",
            "Lead capture funnels",
            "Advanced SEO",
            "Blog/content section",
            "Email integration",
            "Conversion analytics"
        ]
    },
    "premium_platform": {
        "name": "Premium Platform",
        "description": "A scalable digital platform for serious growth",
        "setup_min": 3000,
        "setup_max": 5000,
        "monthly": 150,
        "features": [
            "15+ pages",
            "Custom UI/UX design",
            "Multi-location support",
            "CRM integration",
            "E-commerce ready",
            "Advanced automation"
        ]
    }
}

APP_PACKAGES = {
    "app_lite": {
        "name": "App Lite",
        "description": "Essential mobile features for your business",
        "setup_min": 3000,
        "setup_max": 5000,
        "monthly": 100,
        "features": [
            "iOS & Android",
            "Booking system",
            "Push notifications",
            "Basic catalog",
            "Contact integration"
        ]
    },
    "app_growth": {
        "name": "App Growth",
        "description": "Full-featured app for growing businesses",
        "setup_min": 5000,
        "setup_max": 8000,
        "monthly": 150,
        "features": [
            "All Lite features",
            "Loyalty program",
            "In-app payments",
            "Advanced analytics",
            "Custom branding"
        ]
    },
    "app_premium": {
        "name": "App Premium",
        "description": "Enterprise-grade mobile solution",
        "setup_min": 8000,
        "setup_max": 15000,
        "monthly": 250,
        "features": [
            "All Growth features",
            "Custom integrations",
            "Advanced automation",
            "Multi-location",
            "Priority support"
        ]
    }
}

# ============== RECOMMENDATION ENGINE ==============

def calculate_readiness_score(data: AssessmentSubmission) -> int:
    """Calculate business readiness score (0-100)"""
    score = 50  # Base score
    
    # Business stage scoring
    stage_scores = {
        "idea": -10,
        "launching": 5,
        "new": 10,
        "established": 20,
        "scaling": 30
    }
    score += stage_scores.get(data.business_stage, 0)
    
    # Investment mindset scoring
    mindset_scores = {
        "cheapest": -5,
        "value": 10,
        "results": 20,
        "premium": 25
    }
    score += mindset_scores.get(data.investment_mindset, 0)
    
    # Timeline scoring
    timeline_scores = {
        "asap": 15,
        "month": 10,
        "quarter": 5,
        "exploring": -5
    }
    score += timeline_scores.get(data.timeline, 0)
    
    # Decision maker
    if data.decision_maker == "yes":
        score += 10
    elif data.decision_maker == "partner":
        score += 5
    
    # Challenges indicate need (good for us)
    score += min(len(data.challenges or []), 5) * 3
    
    return max(0, min(100, score))

def determine_tier(data: AssessmentSubmission) -> str:
    """Determine recommended tier based on assessment"""
    score = 0
    
    # Budget range scoring
    budget_scores = {
        "under_500": 0,
        "500_1500": 2,
        "1500_3000": 4,
        "over_3000": 5,
        "flexible": 3
    }
    score += budget_scores.get(data.budget_range, 1)
    
    # Business stage scoring
    stage_scores = {
        "idea": 0,
        "launching": 1,
        "new": 2,
        "established": 3,
        "scaling": 4
    }
    score += stage_scores.get(data.business_stage, 1)
    
    # Goal complexity
    goal_scores = {
        "get_customers": 2,
        "build_brand": 2,
        "automate_ops": 3,
        "increase_revenue": 3,
        "expand_online": 2,
        "launch_properly": 1
    }
    score += goal_scores.get(data.primary_goal, 1)
    
    # Investment mindset
    mindset_scores = {
        "cheapest": 0,
        "value": 1,
        "results": 2,
        "premium": 3
    }
    score += mindset_scores.get(data.investment_mindset, 1)
    
    # Automation needs
    if len(data.wants_automation or []) >= 4:
        score += 2
    elif len(data.wants_automation or []) >= 2:
        score += 1
    
    # Determine tier
    if score <= 5:
        return "starter"
    elif score <= 10:
        return "growth"
    else:
        return "scale"

def determine_website_package(data: AssessmentSubmission) -> Optional[Dict]:
    """Determine if website is needed and which package"""
    needs_website = data.website_status in ["none", "outdated", "basic"]
    
    if not needs_website:
        return None
    
    # Determine urgency
    urgency = "high" if data.website_status in ["none", "outdated"] else "medium"
    
    # Determine package based on tier and needs
    tier = determine_tier(data)
    challenges = data.challenges or []
    
    if tier == "scale" or "no_leads" in challenges:
        package = WEBSITE_PACKAGES["premium_platform"]
        package_key = "premium_platform"
    elif tier == "growth" or len(challenges) >= 3:
        package = WEBSITE_PACKAGES["growth_site"]
        package_key = "growth_site"
    else:
        package = WEBSITE_PACKAGES["rapid_launch"]
        package_key = "rapid_launch"
    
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

def determine_app_package(data: AssessmentSubmission) -> Optional[Dict]:
    """Determine if app is needed and which package"""
    if data.app_interest in ["not_interested", None, ""]:
        return None
    
    app_features = data.app_features or []
    tier = determine_tier(data)
    
    # Determine package
    if tier == "scale" or len(app_features) >= 4:
        package = APP_PACKAGES["app_premium"]
        package_key = "app_premium"
    elif tier == "growth" or len(app_features) >= 2:
        package = APP_PACKAGES["app_growth"]
        package_key = "app_growth"
    else:
        package = APP_PACKAGES["app_lite"]
        package_key = "app_lite"
    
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
    
    # Priority insight based on primary goal
    goal_insights = {
        "get_customers": {
            "title": "Customer Acquisition Priority",
            "description": "Your focus on getting more customers aligns with our lead generation systems. We'll set up automated funnels to attract and convert leads.",
            "icon": "target",
            "priority": "high"
        },
        "build_brand": {
            "title": "Brand Building Focus",
            "description": "Building a strong brand requires consistent visual identity and messaging. We'll create cohesive content that establishes your market position.",
            "icon": "trending",
            "priority": "high"
        },
        "automate_ops": {
            "title": "Operations Automation",
            "description": "Automating your operations will save hours each week. We'll implement booking, follow-up, and reporting automation.",
            "icon": "trending",
            "priority": "high"
        },
        "increase_revenue": {
            "title": "Revenue Growth Strategy",
            "description": "Increasing revenue requires optimized conversion paths. We'll focus on turning visitors into paying customers.",
            "icon": "trending",
            "priority": "high"
        }
    }
    if data.primary_goal in goal_insights:
        insights.append(goal_insights[data.primary_goal])
    
    # Website insight
    if data.website_status in ["none", "outdated"]:
        insights.append({
            "title": "Website Needs Attention",
            "description": f"Your website status ({data.website_status}) is limiting your growth potential. A modern, optimized website is essential for capturing leads.",
            "icon": "alert",
            "priority": "high"
        })
    
    # Social media insight
    if data.posting_frequency in ["never", "monthly"]:
        insights.append({
            "title": "Social Media Consistency",
            "description": "Inconsistent posting hurts visibility. Our content calendar ensures you stay top-of-mind with your audience.",
            "icon": "trending",
            "priority": "medium"
        })
    
    # Booking system insight
    if data.relies_on_bookings == "yes_heavily" and data.current_booking_method in ["phone_whatsapp", "social_dm", "mixed"]:
        insights.append({
            "title": "Booking System Opportunity",
            "description": "Manual booking handling costs you time and leads. Automated booking can reduce no-shows by 40%.",
            "icon": "alert",
            "priority": "high"
        })
    
    # Challenge-based insights
    challenge_insights = {
        "no_leads": {
            "title": "Lead Generation Gap",
            "description": "Your website isn't generating leads. We'll add conversion-optimized elements to capture visitor information.",
            "priority": "high"
        },
        "manual_bookings": {
            "title": "Manual Booking Burden",
            "description": "Handling bookings manually is time-consuming. Automation will free up hours for revenue-generating activities.",
            "priority": "medium"
        },
        "no_followup": {
            "title": "Lead Follow-up System",
            "description": "You're losing potential customers without a follow-up system. We'll set up automated nurturing sequences.",
            "priority": "high"
        }
    }
    for challenge in challenges[:3]:  # Limit to top 3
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
        "no_website": {
            "challenge": "No website or outdated website",
            "solution": "We'll build you a modern, mobile-first website optimized for your industry and goals."
        },
        "no_leads": {
            "challenge": "Website doesn't generate leads",
            "solution": "We'll add lead capture forms, CTAs, and conversion optimization to turn visitors into contacts."
        },
        "poor_brand": {
            "challenge": "Brand looks unprofessional",
            "solution": "Our designers will create cohesive brand visuals across all your digital touchpoints."
        },
        "manual_bookings": {
            "challenge": "Handling bookings manually",
            "solution": "We'll implement an automated booking system with reminders and follow-ups."
        },
        "no_social": {
            "challenge": "Inconsistent social media",
            "solution": "Our content team will create and schedule posts to keep you consistently visible."
        },
        "no_followup": {
            "challenge": "Losing leads - no follow-up system",
            "solution": "We'll set up automated email and WhatsApp sequences to nurture leads."
        },
        "pricing_confusion": {
            "challenge": "Customers confused about pricing/services",
            "solution": "We'll create clear service pages and pricing displays that guide customers to book."
        },
        "time_wasted": {
            "challenge": "Wasting time on admin tasks",
            "solution": "Automation tools will handle repetitive tasks so you can focus on your business."
        },
        "cant_scale": {
            "challenge": "Can't handle more customers",
            "solution": "We'll build systems that scale with you - automated booking, payments, and customer management."
        },
        "no_reviews": {
            "challenge": "Not getting reviews or referrals",
            "solution": "We'll implement automated review requests and referral programs to build social proof."
        }
    }
    
    for challenge in challenges:
        if challenge in challenge_map:
            solutions.append(challenge_map[challenge])
    
    return solutions

def calculate_investment(data: AssessmentSubmission, tier: str, website_pkg: Optional[Dict], app_pkg: Optional[Dict]) -> Dict:
    """Calculate total investment breakdown"""
    tier_info = TIER_PRICING[tier]
    
    setup_items = [
        {"name": f"{tier_info['name']} Tier Onboarding", "min": tier_info["setup_min"], "max": tier_info["setup_max"]}
    ]
    monthly_items = [
        {"name": f"{tier_info['name']} Tier Monthly", "amount": tier_info["monthly_cost"]}
    ]
    
    total_setup_min = tier_info["setup_min"]
    total_setup_max = tier_info["setup_max"]
    total_monthly_min = tier_info["monthly_cost"]
    total_monthly_max = tier_info["monthly_cost"]
    
    if website_pkg:
        setup_items.append({
            "name": f"Website: {website_pkg['package_name']}",
            "min": website_pkg["setup_min"],
            "max": website_pkg["setup_max"]
        })
        monthly_items.append({
            "name": "Website Maintenance",
            "amount": website_pkg["monthly"]
        })
        total_setup_min += website_pkg["setup_min"]
        total_setup_max += website_pkg["setup_max"]
        total_monthly_min += website_pkg["monthly"]
        total_monthly_max += website_pkg["monthly"]
    
    if app_pkg:
        setup_items.append({
            "name": f"App: {app_pkg['package_name']}",
            "min": app_pkg["setup_min"],
            "max": app_pkg["setup_max"]
        })
        monthly_items.append({
            "name": "App Maintenance",
            "amount": app_pkg["monthly"]
        })
        total_setup_min += app_pkg["setup_min"]
        total_setup_max += app_pkg["setup_max"]
        total_monthly_min += app_pkg["monthly"]
        total_monthly_max += app_pkg["monthly"]
    
    return {
        "setup": setup_items,
        "monthly": monthly_items,
        "totals": {
            "setup_min": total_setup_min,
            "setup_max": total_setup_max,
            "monthly_min": total_monthly_min,
            "monthly_max": total_monthly_max
        }
    }

# ============== ROUTES ==============

@router.post("/submit")
async def submit_assessment(submission: AssessmentSubmission):
    """Process assessment and generate recommendations"""
    
    # Calculate recommendations
    tier = determine_tier(submission)
    tier_info = TIER_PRICING[tier]
    readiness_score = calculate_readiness_score(submission)
    website_pkg = determine_website_package(submission)
    app_pkg = determine_app_package(submission)
    insights = generate_insights(submission, tier)
    challenges_addressed = generate_challenge_solutions(submission)
    investment = calculate_investment(submission, tier, website_pkg, app_pkg)
    
    result_id = str(uuid.uuid4())
    
    result_doc = {
        "id": result_id,
        
        # Contact info
        "contact_name": submission.contact_name,
        "email": submission.email,
        "phone": submission.phone,
        "preferred_contact": submission.preferred_contact,
        "business_name": submission.business_name,
        
        # Recommendations
        "recommended_tier": tier,
        "tier_details": {
            "name": tier_info["name"],
            "description": tier_info["description"],
            "monthly_cost": tier_info["monthly_cost"],
            "features": tier_info["features"]
        },
        "readiness_score": readiness_score,
        
        # Social media
        "social_media": {
            "posts_per_month": tier_info["limits"]["posts_per_month"],
            "reels_enabled": tier_info["limits"]["reels_enabled"],
            "carousels_enabled": tier_info["limits"]["carousels_enabled"],
            "platforms": submission.social_platforms or []
        },
        
        # Website
        "website_recommendation": website_pkg,
        
        # App
        "app_recommendation": app_pkg,
        
        # Insights
        "insights": insights,
        "challenges_addressed": challenges_addressed,
        
        # Investment
        "investment_breakdown": {
            "setup": investment["setup"],
            "monthly": investment["monthly"]
        },
        "setup_investment": {
            "min": investment["totals"]["setup_min"],
            "max": investment["totals"]["setup_max"]
        },
        "monthly_investment": {
            "min": investment["totals"]["monthly_min"],
            "max": investment["totals"]["monthly_max"]
        },
        
        # Raw submission for reference
        "submission": submission.model_dump(),
        
        # Metadata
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
async def get_pricing():
    """Get current pricing configuration (for admin panel)"""
    return {
        "tiers": TIER_PRICING,
        "website_packages": WEBSITE_PACKAGES,
        "app_packages": APP_PACKAGES
    }
