"""
Social Listening Routes - Monitor client-related data for insights and strategies
"""
from fastapi import APIRouter, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime, timezone
from motor.motor_asyncio import AsyncIOMotorClient
import uuid
import os
import jwt

router = APIRouter()

# Database setup
MONGO_URL = os.environ.get("MONGO_URL", "mongodb://localhost:27017")
DB_NAME = os.environ.get("DB_NAME", "swave_db")
client = AsyncIOMotorClient(MONGO_URL)
db = client[DB_NAME]

# Auth setup
security = HTTPBearer(auto_error=False)
JWT_SECRET = os.environ.get("JWT_SECRET", "swave-jwt-secret-key-2024")
JWT_ALGORITHM = "HS256"


async def require_admin(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Require admin authentication"""
    if not credentials:
        raise HTTPException(status_code=401, detail="Not authenticated")
    try:
        token = credentials.credentials
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user = await db.users.find_one({"id": payload["user_id"]}, {"_id": 0, "password_hash": 0})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        if user.get("role") != "admin":
            raise HTTPException(status_code=403, detail="Admin access required")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")


# ============== MODELS ==============

class SocialListeningConfig(BaseModel):
    keywords: List[str] = []
    hashtags: List[str] = []
    competitors: List[str] = []
    platforms: List[str] = ["instagram", "facebook", "twitter", "tiktok"]
    sentiment_tracking: bool = True
    mention_alerts: bool = True
    trend_analysis: bool = True


class SocialInsight(BaseModel):
    type: str  # "mention", "trend", "competitor", "sentiment"
    platform: str
    content: str
    sentiment: Optional[str] = None  # "positive", "negative", "neutral"
    engagement: Optional[int] = None
    source_url: Optional[str] = None
    captured_at: Optional[str] = None


# ============== ENDPOINTS ==============

@router.get("/social-listening/config/{client_id}")
async def get_client_listening_config(client_id: str, admin: dict = Depends(require_admin)):
    """Get social listening configuration for a client"""
    config = await db.social_listening_configs.find_one(
        {"client_id": client_id},
        {"_id": 0}
    )
    
    if not config:
        # Return default config
        return {
            "client_id": client_id,
            "keywords": [],
            "hashtags": [],
            "competitors": [],
            "platforms": ["instagram", "facebook", "twitter", "tiktok"],
            "sentiment_tracking": True,
            "mention_alerts": True,
            "trend_analysis": True,
            "created_at": None,
            "updated_at": None
        }
    
    return config


@router.put("/social-listening/config/{client_id}")
async def update_client_listening_config(client_id: str, config: SocialListeningConfig, admin: dict = Depends(require_admin)):
    """Update social listening configuration for a client"""
    now = datetime.now(timezone.utc).isoformat()
    
    update_data = {
        "client_id": client_id,
        **config.dict(),
        "updated_at": now
    }
    
    await db.social_listening_configs.update_one(
        {"client_id": client_id},
        {"$set": update_data, "$setOnInsert": {"created_at": now}},
        upsert=True
    )
    
    return {"status": "updated", "client_id": client_id}


@router.get("/social-listening/insights/{client_id}")
async def get_client_insights(client_id: str, limit: int = 50, admin: dict = Depends(require_admin)):
    """Get captured social insights for a client"""
    insights = await db.social_insights.find(
        {"client_id": client_id},
        {"_id": 0}
    ).sort("captured_at", -1).limit(limit).to_list(limit)
    
    # Also get summary stats
    total_mentions = await db.social_insights.count_documents({"client_id": client_id, "type": "mention"})
    total_trends = await db.social_insights.count_documents({"client_id": client_id, "type": "trend"})
    
    sentiment_pipeline = [
        {"$match": {"client_id": client_id, "sentiment": {"$exists": True}}},
        {"$group": {"_id": "$sentiment", "count": {"$sum": 1}}}
    ]
    sentiment_counts = await db.social_insights.aggregate(sentiment_pipeline).to_list(10)
    sentiment_breakdown = {item["_id"]: item["count"] for item in sentiment_counts}
    
    return {
        "insights": insights,
        "summary": {
            "total_mentions": total_mentions,
            "total_trends": total_trends,
            "sentiment_breakdown": sentiment_breakdown
        }
    }


@router.post("/social-listening/insights/{client_id}")
async def add_social_insight(client_id: str, insight: SocialInsight, admin: dict = Depends(require_admin)):
    """Manually add a social insight for a client"""
    now = datetime.now(timezone.utc).isoformat()
    
    insight_data = {
        "id": str(uuid.uuid4()),
        "client_id": client_id,
        **insight.dict(),
        "captured_at": insight.captured_at or now,
        "created_at": now
    }
    
    await db.social_insights.insert_one(insight_data)
    
    return {"status": "added", "insight_id": insight_data["id"]}


@router.get("/social-listening/strategies/{client_id}")
async def get_ai_strategies(client_id: str, admin: dict = Depends(require_admin)):
    """Generate AI-powered strategies based on captured insights"""
    # Get client info
    client = await db.users.find_one({"id": client_id}, {"_id": 0, "business_name": 1, "tier": 1})
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")
    
    # Get recent insights
    insights = await db.social_insights.find(
        {"client_id": client_id},
        {"_id": 0}
    ).sort("captured_at", -1).limit(20).to_list(20)
    
    # Generate strategies based on insights
    strategies = []
    
    # Analyze sentiment
    positive_count = len([i for i in insights if i.get("sentiment") == "positive"])
    negative_count = len([i for i in insights if i.get("sentiment") == "negative"])
    
    if negative_count > positive_count:
        strategies.append({
            "type": "reputation",
            "priority": "high",
            "title": "Address Negative Sentiment",
            "description": "Recent social mentions show more negative than positive sentiment. Consider creating content that addresses common concerns.",
            "action_items": [
                "Review negative mentions for common themes",
                "Create FAQ or response content",
                "Engage directly with concerned users"
            ]
        })
    elif positive_count > 0:
        strategies.append({
            "type": "amplification",
            "priority": "medium",
            "title": "Amplify Positive Sentiment",
            "description": "Leverage positive mentions by resharing testimonials and success stories.",
            "action_items": [
                "Curate best testimonials for social proof",
                "Create case study content",
                "Encourage more reviews from happy customers"
            ]
        })
    
    # Trend-based strategy
    trend_insights = [i for i in insights if i.get("type") == "trend"]
    if trend_insights:
        strategies.append({
            "type": "trend",
            "priority": "high",
            "title": "Capitalize on Trending Topics",
            "description": f"Found {len(trend_insights)} relevant trends. Create timely content to increase visibility.",
            "action_items": [
                "Review trending topics for relevance",
                "Create quick-turnaround content",
                "Use trending hashtags strategically"
            ]
        })
    
    # Competitor-based strategy
    competitor_insights = [i for i in insights if i.get("type") == "competitor"]
    if competitor_insights:
        strategies.append({
            "type": "competitive",
            "priority": "medium",
            "title": "Competitive Positioning",
            "description": "Competitor activity detected. Analyze their approach and differentiate your content.",
            "action_items": [
                "Document competitor content themes",
                "Identify gaps in competitor coverage",
                "Create unique value proposition content"
            ]
        })
    
    # Default strategy if no insights
    if not strategies:
        strategies.append({
            "type": "growth",
            "priority": "medium",
            "title": "Build Social Presence",
            "description": "Start capturing social data by configuring keywords and hashtags to track.",
            "action_items": [
                "Set up brand keywords",
                "Add industry hashtags",
                "Identify key competitors to monitor"
            ]
        })
    
    return {
        "client_id": client_id,
        "client_name": client.get("business_name"),
        "strategies": strategies,
        "insights_analyzed": len(insights),
        "generated_at": datetime.now(timezone.utc).isoformat()
    }


@router.get("/social-listening/overview")
async def get_social_listening_overview(admin: dict = Depends(require_admin)):
    """Get overview of all clients' social listening data"""
    # Get all configs
    configs = await db.social_listening_configs.find({}, {"_id": 0}).to_list(100)
    
    # Get insight counts per client
    pipeline = [
        {"$group": {
            "_id": "$client_id",
            "total_insights": {"$sum": 1},
            "latest_insight": {"$max": "$captured_at"}
        }}
    ]
    insight_stats = await db.social_insights.aggregate(pipeline).to_list(100)
    insight_map = {s["_id"]: s for s in insight_stats}
    
    # Combine data
    overview = []
    for config in configs:
        client_id = config.get("client_id")
        stats = insight_map.get(client_id, {"total_insights": 0, "latest_insight": None})
        
        # Get client name
        client = await db.users.find_one({"id": client_id}, {"_id": 0, "business_name": 1})
        
        overview.append({
            "client_id": client_id,
            "client_name": client.get("business_name") if client else "Unknown",
            "keywords_count": len(config.get("keywords", [])),
            "hashtags_count": len(config.get("hashtags", [])),
            "competitors_count": len(config.get("competitors", [])),
            "platforms": config.get("platforms", []),
            "total_insights": stats["total_insights"],
            "latest_insight": stats["latest_insight"],
            "updated_at": config.get("updated_at")
        })
    
    return {"clients": overview, "total_clients": len(overview)}
