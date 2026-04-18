# AI Content Assistant Routes
from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from typing import Optional, List
import os
from datetime import datetime, timezone
from dotenv import load_dotenv

load_dotenv()

from emergentintegrations.llm.chat import LlmChat, UserMessage

# Shared imports
import sys
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from shared.database import db

# Auth dependency
from routes.auth import get_current_user

# Import require_admin from server
import sys
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

# Define require_admin locally to avoid circular imports
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
import jwt

security = HTTPBearer()
JWT_SECRET = os.environ.get('JWT_SECRET', 'fallback-secret')
JWT_ALGORITHM = os.environ.get('JWT_ALGORITHM', 'HS256')

async def require_admin(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Require admin role for endpoint"""
    try:
        token = credentials.credentials
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        if payload.get("role") != "admin":
            raise HTTPException(status_code=403, detail="Admin access required")
        user = await db.users.find_one({"id": payload["user_id"]}, {"_id": 0, "password_hash": 0})
        if not user:
            raise HTTPException(status_code=404, detail="User not found")
        return user
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

router = APIRouter(tags=["AI Content"])

EMERGENT_LLM_KEY = os.environ.get('EMERGENT_LLM_KEY')

# ============== MODELS ==============

class ContentGenerationRequest(BaseModel):
    client_id: str
    platform: str  # instagram, facebook, tiktok, linkedin, twitter
    optimization_goal: str  # engagement, leads, bookings
    content_type: Optional[str] = "image"  # image, reel, carousel
    topic: Optional[str] = None
    tone: Optional[str] = "professional"  # professional, casual, playful, urgent

class HashtagRequest(BaseModel):
    caption: str
    platform: str
    industry: Optional[str] = None
    count: int = 15

class BestTimeRequest(BaseModel):
    platform: str
    industry: Optional[str] = None
    goal: str  # engagement, reach, leads

class ContentSuggestionResponse(BaseModel):
    caption: str
    hashtags: List[str]
    cta: str
    content_type: str
    best_time: str
    tips: List[str]

# ============== HELPER FUNCTIONS ==============

async def get_client_context(client_id: str) -> dict:
    """Get client info for AI context"""
    client = await db.users.find_one({"id": client_id}, {"_id": 0})
    if not client:
        return {}
    
    # Get recent posts performance
    posts = await db.content_posts.find(
        {"client_id": client_id},
        {"_id": 0}
    ).sort("created_at", -1).limit(10).to_list(10)
    
    # Calculate avg engagement if available
    total_engagement = 0
    post_count = 0
    top_posts = []
    for p in posts:
        if p.get('engagement'):
            total_engagement += p['engagement']
            post_count += 1
            if p['engagement'] > 100:  # High performer
                top_posts.append(p.get('content', '')[:100])
    
    avg_engagement = total_engagement / post_count if post_count > 0 else 0
    
    return {
        "business_name": client.get("business_name", ""),
        "industry": client.get("industry", "general"),
        "tier": client.get("tier", "starter"),
        "avg_engagement": avg_engagement,
        "top_content_samples": top_posts[:3]
    }

PLATFORM_SPECS = {
    "instagram": {
        "max_caption": 2200,
        "hashtag_limit": 30,
        "best_hashtags": 15,
        "content_types": ["image", "reel", "carousel", "story"],
        "peak_times": ["9:00 AM", "12:00 PM", "3:00 PM", "7:00 PM"]
    },
    "facebook": {
        "max_caption": 63206,
        "hashtag_limit": 10,
        "best_hashtags": 5,
        "content_types": ["image", "video", "link", "story"],
        "peak_times": ["1:00 PM", "3:00 PM", "9:00 AM"]
    },
    "tiktok": {
        "max_caption": 2200,
        "hashtag_limit": 20,
        "best_hashtags": 8,
        "content_types": ["video", "story"],
        "peak_times": ["7:00 PM", "9:00 PM", "12:00 PM"]
    },
    "linkedin": {
        "max_caption": 3000,
        "hashtag_limit": 5,
        "best_hashtags": 3,
        "content_types": ["image", "video", "article", "document"],
        "peak_times": ["8:00 AM", "10:00 AM", "12:00 PM"]
    },
    "twitter": {
        "max_caption": 280,
        "hashtag_limit": 5,
        "best_hashtags": 2,
        "content_types": ["image", "video", "text"],
        "peak_times": ["9:00 AM", "12:00 PM", "5:00 PM"]
    }
}

INDUSTRY_CONTEXTS = {
    "salon": "beauty, hair styling, wellness, self-care, transformations",
    "restaurant": "food, dining, culinary experiences, local cuisine, ambiance",
    "fitness": "health, workout, motivation, transformation, wellness journey",
    "retail": "shopping, products, deals, lifestyle, customer experience",
    "professional_services": "expertise, trust, results, client success, industry knowledge",
    "real_estate": "property, homes, investment, lifestyle, location",
    "healthcare": "wellness, care, health tips, patient stories, expertise",
    "general": "business, service, quality, customer satisfaction"
}

# ============== ENDPOINTS ==============

@router.post("/ai/generate-content")
async def generate_content(request: ContentGenerationRequest, user: dict = Depends(require_admin)):
    """Generate AI-powered content suggestion including caption, hashtags, CTA, and timing"""
    
    if not EMERGENT_LLM_KEY:
        raise HTTPException(status_code=500, detail="AI service not configured")
    
    # Get client context
    client_context = await get_client_context(request.client_id)
    platform_spec = PLATFORM_SPECS.get(request.platform, PLATFORM_SPECS["instagram"])
    industry = client_context.get("industry", "general")
    industry_context = INDUSTRY_CONTEXTS.get(industry, INDUSTRY_CONTEXTS["general"])
    
    # Build the prompt
    system_prompt = f"""You are an expert social media strategist for {request.platform}. 
You create high-performing content for {industry} businesses focused on {industry_context}.

Your content should:
- Be optimized for {request.optimization_goal}
- Match the {request.tone} tone
- Follow {request.platform} best practices
- Include a clear call-to-action

Platform specs:
- Max caption length: {platform_spec['max_caption']} characters
- Optimal hashtag count: {platform_spec['best_hashtags']}
- Best content type for goals: {request.content_type}

Client context:
- Business: {client_context.get('business_name', 'Local Business')}
- Industry: {industry}
- Tier: {client_context.get('tier', 'growth')}
"""

    user_prompt = f"""Create a {request.platform} post for a {industry} business.

Goal: {request.optimization_goal}
Content type: {request.content_type}
Topic: {request.topic or 'general business promotion'}
Tone: {request.tone}

Respond in this exact JSON format:
{{
    "caption": "The full caption text with emojis where appropriate",
    "hashtags": ["hashtag1", "hashtag2", ...up to {platform_spec['best_hashtags']} hashtags],
    "cta": "A compelling call-to-action",
    "content_type": "recommended content type (image/reel/carousel)",
    "best_time": "Best posting time for {request.optimization_goal}",
    "tips": ["tip1", "tip2", "tip3"]
}}

Only respond with valid JSON, no other text."""

    try:
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"content-gen-{user['id']}-{datetime.now().timestamp()}",
            system_message=system_prompt
        ).with_model("openai", "gpt-5.2")
        
        response = await chat.send_message(UserMessage(text=user_prompt))
        
        # Parse the response
        import json
        # Clean up response if needed
        response_text = response.strip()
        if response_text.startswith("```json"):
            response_text = response_text[7:]
        if response_text.startswith("```"):
            response_text = response_text[3:]
        if response_text.endswith("```"):
            response_text = response_text[:-3]
        
        result = json.loads(response_text.strip())
        
        return {
            "success": True,
            "data": result,
            "platform": request.platform,
            "goal": request.optimization_goal
        }
        
    except json.JSONDecodeError as e:
        # Return raw response if JSON parsing fails
        return {
            "success": True,
            "data": {
                "caption": response if 'response' in dir() else "Failed to generate",
                "hashtags": [],
                "cta": "",
                "content_type": request.content_type,
                "best_time": platform_spec['peak_times'][0],
                "tips": []
            },
            "raw_response": response if 'response' in dir() else None
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"AI generation failed: {str(e)}")


@router.post("/ai/generate-hashtags")
async def generate_hashtags(request: HashtagRequest, user: dict = Depends(require_admin)):
    """Generate relevant hashtags based on caption and platform"""
    
    if not EMERGENT_LLM_KEY:
        raise HTTPException(status_code=500, detail="AI service not configured")
    
    platform_spec = PLATFORM_SPECS.get(request.platform, PLATFORM_SPECS["instagram"])
    industry_context = INDUSTRY_CONTEXTS.get(request.industry, INDUSTRY_CONTEXTS["general"])
    
    prompt = f"""Generate exactly {request.count} hashtags for this {request.platform} post.

CAPTION:
\"\"\"{request.caption}\"\"\"

IMPORTANT: The hashtags MUST be directly relevant to the specific topic, message, and themes in the caption above. Do NOT return generic marketing hashtags like #smallbusiness, #entrepreneur, #business, #marketing unless the caption is explicitly about those topics.

Analyze the caption for:
- Specific subjects, products, or services mentioned
- Industry or niche references
- Emotions, values, or themes expressed
- Key phrases that could be hashtagged

Industry context (use only if relevant to caption): {request.industry or 'general'}

Mix of:
- 3-4 high-volume hashtags directly related to the caption topic
- 5-6 medium-volume hashtags specific to the caption theme
- 5-6 niche hashtags unique to the message or industry

Respond with ONLY a JSON array of hashtags without # symbol:
["hashtag1", "hashtag2", ...]"""

    try:
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"hashtags-{datetime.now().timestamp()}",
            system_message="You are a social media hashtag expert. Generate hashtags that are specifically relevant to the content of the caption provided. Never return generic marketing hashtags unless the caption is about generic marketing. Only respond with valid JSON arrays."
        ).with_model("openai", "gpt-5.2")
        
        response = await chat.send_message(UserMessage(text=prompt))
        
        import json
        response_text = response.strip()
        if response_text.startswith("```"):
            response_text = response_text.split("\n", 1)[1] if "\n" in response_text else response_text[3:]
        if response_text.endswith("```"):
            response_text = response_text[:-3]
            
        hashtags = json.loads(response_text.strip())
        
        return {
            "success": True,
            "hashtags": hashtags[:request.count],
            "platform": request.platform
        }
        
    except Exception as e:
        # Extract keywords from caption for smarter fallback
        import re
        words = re.findall(r'[a-zA-Z]{4,}', request.caption.lower())
        # Remove common stop words
        stop_words = {'this', 'that', 'with', 'from', 'your', 'have', 'been', 'they', 'will', 'when', 'what', 'about', 'just', 'like', 'more', 'some', 'than', 'them', 'then', 'into', 'also', 'only', 'very', 'every', 'being'}
        unique_words = list(dict.fromkeys(w for w in words if w not in stop_words))[:request.count]
        fallback = unique_words if len(unique_words) >= 3 else ["contentcreation", "socialmedia", "brandgrowth", "digital", "strategy"]
        return {
            "success": False,
            "hashtags": fallback[:request.count],
            "error": str(e)
        }


@router.post("/ai/suggest-best-time")
async def suggest_best_time(request: BestTimeRequest, user: dict = Depends(require_admin)):
    """Suggest best posting times based on platform, industry, and goal"""
    
    platform_spec = PLATFORM_SPECS.get(request.platform, PLATFORM_SPECS["instagram"])
    
    # Industry-specific adjustments
    industry_times = {
        "salon": {"engagement": "10:00 AM", "leads": "6:00 PM", "bookings": "7:00 PM"},
        "restaurant": {"engagement": "11:00 AM", "leads": "5:00 PM", "bookings": "4:00 PM"},
        "fitness": {"engagement": "6:00 AM", "leads": "7:00 PM", "bookings": "8:00 PM"},
        "retail": {"engagement": "12:00 PM", "leads": "8:00 PM", "bookings": "7:00 PM"},
        "general": {"engagement": "12:00 PM", "leads": "6:00 PM", "bookings": "5:00 PM"}
    }
    
    industry = request.industry or "general"
    times = industry_times.get(industry, industry_times["general"])
    
    return {
        "success": True,
        "best_time": times.get(request.goal, "12:00 PM"),
        "alternative_times": platform_spec["peak_times"],
        "platform": request.platform,
        "goal": request.goal,
        "tip": f"For {request.goal} on {request.platform}, posting around {times.get(request.goal, '12:00 PM')} typically yields best results for {industry} businesses."
    }


@router.get("/ai/content-types/{platform}")
async def get_content_type_recommendation(
    platform: str, 
    goal: str = "engagement",
    user: dict = Depends(require_admin)
):
    """Get recommended content type for platform and goal"""
    
    recommendations = {
        "instagram": {
            "engagement": {"type": "reel", "reason": "Reels get 2x more engagement than static posts"},
            "leads": {"type": "carousel", "reason": "Carousels drive higher save rates and shares"},
            "bookings": {"type": "story", "reason": "Stories with link stickers drive direct action"}
        },
        "facebook": {
            "engagement": {"type": "video", "reason": "Videos get 135% more organic reach"},
            "leads": {"type": "link", "reason": "Link posts with strong CTA convert best"},
            "bookings": {"type": "image", "reason": "Clear service images with booking CTA"}
        },
        "tiktok": {
            "engagement": {"type": "video", "reason": "Trending sounds boost discovery"},
            "leads": {"type": "video", "reason": "Educational content builds trust"},
            "bookings": {"type": "video", "reason": "Before/after transformations convert"}
        },
        "linkedin": {
            "engagement": {"type": "document", "reason": "Carousel documents get 3x engagement"},
            "leads": {"type": "article", "reason": "Long-form content establishes authority"},
            "bookings": {"type": "image", "reason": "Professional imagery with clear value prop"}
        }
    }
    
    platform_recs = recommendations.get(platform, recommendations["instagram"])
    rec = platform_recs.get(goal, platform_recs["engagement"])
    
    return {
        "platform": platform,
        "goal": goal,
        "recommended_type": rec["type"],
        "reason": rec["reason"],
        "all_types": PLATFORM_SPECS.get(platform, {}).get("content_types", [])
    }



# ============== AI MONTHLY REPORT WRITER ==============

class MonthlyReportRequest(BaseModel):
    client_id: str
    month: Optional[int] = None  # 1-12, defaults to previous month
    year: Optional[int] = None

async def get_client_monthly_stats(client_id: str, month: int, year: int) -> dict:
    """Gather all client statistics for the month"""
    from datetime import datetime, timedelta
    from calendar import monthrange
    
    # Calculate date range for the month
    start_date = datetime(year, month, 1)
    _, last_day = monthrange(year, month)
    end_date = datetime(year, month, last_day, 23, 59, 59)
    
    start_iso = start_date.isoformat()
    end_iso = end_date.isoformat()
    
    # Get client info
    client = await db.users.find_one({"id": client_id}, {"_id": 0, "password_hash": 0})
    if not client:
        return None
    
    # Get posts for the month
    posts = await db.content_posts.find({
        "client_id": client_id,
        "created_at": {"$gte": start_iso, "$lte": end_iso}
    }, {"_id": 0}).to_list(100)
    
    # Calculate post stats
    total_posts = len(posts)
    approved_posts = len([p for p in posts if p.get("status") == "approved"])
    published_posts = len([p for p in posts if p.get("status") == "published"])
    
    # Engagement stats
    total_engagement = sum(p.get("engagement", 0) for p in posts)
    total_reach = sum(p.get("reach", 0) for p in posts)
    total_clicks = sum(p.get("clicks", 0) for p in posts)
    
    # Content type breakdown
    content_types = {}
    for p in posts:
        ct = p.get("content_type", "image")
        content_types[ct] = content_types.get(ct, 0) + 1
    
    # Platform breakdown
    platforms = {}
    for p in posts:
        platform = p.get("platform", "instagram")
        platforms[platform] = platforms.get(platform, 0) + 1
    
    # Top performing posts
    top_posts = sorted(posts, key=lambda x: x.get("engagement", 0), reverse=True)[:3]
    
    # Get payments for the month
    payments = await db.payment_transactions.find({
        "user_id": client_id,
        "created_at": {"$gte": start_iso, "$lte": end_iso}
    }, {"_id": 0}).to_list(50)
    
    total_paid = sum(p.get("amount", 0) for p in payments if p.get("status") == "completed")
    
    # Get reviews for the month
    reviews = await db.reviews.find({
        "client_id": client_id,
        "created_at": {"$gte": start_iso, "$lte": end_iso}
    }, {"_id": 0}).to_list(50)
    
    avg_rating = sum(r.get("rating", 0) for r in reviews) / len(reviews) if reviews else 0
    
    # Get bookings for the month
    bookings = await db.bookings.find({
        "client_id": client_id,
        "created_at": {"$gte": start_iso, "$lte": end_iso}
    }, {"_id": 0}).to_list(100)
    
    return {
        "client": {
            "business_name": client.get("business_name", "Client"),
            "tier": client.get("tier", "growth"),
            "industry": client.get("industry", "general")
        },
        "period": {
            "month": month,
            "year": year,
            "month_name": start_date.strftime("%B")
        },
        "content": {
            "total_posts": total_posts,
            "approved": approved_posts,
            "published": published_posts,
            "by_type": content_types,
            "by_platform": platforms,
            "top_posts": [{
                "content": p.get("content", "")[:100],
                "engagement": p.get("engagement", 0),
                "platform": p.get("platform", "instagram")
            } for p in top_posts]
        },
        "engagement": {
            "total": total_engagement,
            "reach": total_reach,
            "clicks": total_clicks,
            "avg_per_post": total_engagement / total_posts if total_posts > 0 else 0
        },
        "payments": {
            "total_paid": total_paid,
            "transaction_count": len([p for p in payments if p.get("status") == "completed"])
        },
        "reviews": {
            "count": len(reviews),
            "avg_rating": round(avg_rating, 1)
        },
        "bookings": {
            "count": len(bookings)
        }
    }


@router.post("/ai/generate-monthly-report")
async def generate_monthly_report(request: MonthlyReportRequest, user: dict = Depends(require_admin)):
    """Generate AI-written monthly performance report for a client"""
    
    if not EMERGENT_LLM_KEY:
        raise HTTPException(status_code=500, detail="AI service not configured")
    
    # Default to previous month if not specified
    now = datetime.now()
    month = request.month or (now.month - 1 if now.month > 1 else 12)
    year = request.year or (now.year if now.month > 1 else now.year - 1)
    
    # Get client stats
    stats = await get_client_monthly_stats(request.client_id, month, year)
    if not stats:
        raise HTTPException(status_code=404, detail="Client not found")
    
    # Build the prompt
    system_prompt = """You are a professional growth consultant writing monthly performance reports for clients.
Your reports should be:
- Warm and encouraging but honest
- Written in plain English (no jargon)
- Focused on actionable insights
- Celebratory of wins, constructive about areas to improve
- Concise yet comprehensive

Use the client's business name and speak directly to them."""

    stats_summary = f"""
Client: {stats['client']['business_name']}
Tier: {(stats['client']['tier'] or 'starter').title()}
Industry: {stats['client']['industry']}
Report Period: {stats['period']['month_name']} {stats['period']['year']}

CONTENT PERFORMANCE:
- Total Posts Created: {stats['content']['total_posts']}
- Posts Published: {stats['content']['published']}
- Content Types: {', '.join([f"{k}: {v}" for k, v in stats['content']['by_type'].items()]) or 'N/A'}
- Platforms: {', '.join([f"{k}: {v}" for k, v in stats['content']['by_platform'].items()]) or 'N/A'}

ENGAGEMENT METRICS:
- Total Engagement: {stats['engagement']['total']:,}
- Total Reach: {stats['engagement']['reach']:,}
- Link Clicks: {stats['engagement']['clicks']:,}
- Average Engagement Per Post: {stats['engagement']['avg_per_post']:.0f}

TOP PERFORMING CONTENT:
{chr(10).join([f"- {p['platform'].title()}: {p['engagement']} engagements - '{p['content'][:50]}...'" for p in stats['content']['top_posts']]) or '- No standout posts this month'}

BUSINESS METRICS:
- New Reviews: {stats['reviews']['count']} (Avg Rating: {stats['reviews']['avg_rating']}/5)
- Bookings: {stats['bookings']['count']}
- Payments Received: ${stats['payments']['total_paid']:,.2f}
"""

    user_prompt = f"""Write a monthly performance report for this client based on these stats:

{stats_summary}

Structure your report as:
1. GREETING & OVERVIEW (2-3 sentences welcoming them and summarizing the month)
2. CONTENT HIGHLIGHTS (What went well, top performing content)
3. ENGAGEMENT ANALYSIS (What the numbers mean, trends)
4. WINS TO CELEBRATE (Specific achievements, even small ones)
5. OPPORTUNITIES FOR GROWTH (1-2 actionable suggestions for next month)
6. CLOSING (Encouraging sign-off)

Keep the entire report under 400 words. Be specific and use actual numbers from the data.
Write in a professional but friendly tone - like a trusted advisor updating their client.

Respond with ONLY the report text, no JSON or formatting codes."""

    try:
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"report-{request.client_id}-{month}-{year}",
            system_message=system_prompt
        ).with_model("openai", "gpt-5.2")
        
        report_text = await chat.send_message(UserMessage(text=user_prompt))
        
        # Save report to database
        import uuid
        report_id = str(uuid.uuid4())
        report_doc = {
            "id": report_id,
            "client_id": request.client_id,
            "month": month,
            "year": year,
            "period_name": f"{stats['period']['month_name']} {year}",
            "report_text": report_text.strip(),
            "stats": stats,
            "generated_by": user["id"],
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.monthly_reports.insert_one(report_doc)
        report_doc.pop("_id", None)
        
        return {
            "success": True,
            "report": report_doc
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Report generation failed: {str(e)}")


@router.get("/ai/monthly-reports/{client_id}")
async def get_client_reports(client_id: str, user: dict = Depends(require_admin)):
    """Get all monthly reports for a client"""
    reports = await db.monthly_reports.find(
        {"client_id": client_id},
        {"_id": 0}
    ).sort("created_at", -1).to_list(24)  # Last 2 years max
    
    return {"reports": reports}


@router.get("/ai/monthly-report/{report_id}")
async def get_report_by_id(report_id: str, user: dict = Depends(get_current_user)):
    """Get a specific monthly report by ID"""
    report = await db.monthly_reports.find_one({"id": report_id}, {"_id": 0})
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    
    # Check access - admin can view any, clients can only view their own
    if user.get("role") != "admin" and report["client_id"] != user["id"]:
        raise HTTPException(status_code=403, detail="Access denied")
    
    return report


@router.get("/client/monthly-reports")
async def get_my_reports(user: dict = Depends(get_current_user)):
    """Get monthly reports for the logged-in client"""
    reports = await db.monthly_reports.find(
        {"client_id": user["id"]},
        {"_id": 0}
    ).sort("created_at", -1).to_list(12)
    
    return {"reports": reports}
