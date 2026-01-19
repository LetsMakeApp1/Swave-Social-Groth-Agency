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
    
    prompt = f"""Generate {request.count} highly relevant hashtags for this {request.platform} post.

Caption: {request.caption}
Industry: {request.industry or 'general'}

Mix of:
- 3-4 high-volume hashtags (500K+ posts)
- 5-6 medium-volume hashtags (50K-500K posts)  
- 5-6 niche hashtags (10K-50K posts)

Respond with ONLY a JSON array of hashtags without # symbol:
["hashtag1", "hashtag2", ...]"""

    try:
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"hashtags-{datetime.now().timestamp()}",
            system_message="You are a social media hashtag expert. Only respond with valid JSON arrays."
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
        # Fallback hashtags
        return {
            "success": False,
            "hashtags": ["business", "smallbusiness", "local", "quality", "service"],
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
