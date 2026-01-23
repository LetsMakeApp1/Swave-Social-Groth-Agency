# Campaigns Routes - Marketing campaigns management
from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from datetime import datetime, timezone
from typing import Optional, List
import uuid
import logging

from motor.motor_asyncio import AsyncIOMotorClient
from dotenv import load_dotenv
from pathlib import Path
import os

ROOT_DIR = Path(__file__).parent.parent
load_dotenv(ROOT_DIR / '.env')

logger = logging.getLogger(__name__)

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

router = APIRouter(tags=["Campaigns"])

from routes.auth import get_current_user

async def require_admin(current_user: dict = Depends(get_current_user)):
    if not current_user.get("is_admin"):
        raise HTTPException(status_code=403, detail="Admin access required")
    return current_user

# ============== MODELS ==============

class CampaignCreate(BaseModel):
    client_id: str
    name: str
    goal: Optional[str] = None
    description: Optional[str] = None
    start_date: Optional[str] = None
    end_date: Optional[str] = None
    target_reach: Optional[int] = None
    target_engagement: Optional[float] = None
    target_leads: Optional[int] = None

class CampaignUpdate(BaseModel):
    name: Optional[str] = None
    goal: Optional[str] = None
    description: Optional[str] = None
    start_date: Optional[str] = None
    end_date: Optional[str] = None
    status: Optional[str] = None
    target_reach: Optional[int] = None
    target_engagement: Optional[float] = None
    target_leads: Optional[int] = None

# ============== ROUTES ==============

@router.get("/campaigns")
async def list_campaigns(
    admin: dict = Depends(require_admin),
    client_id: Optional[str] = None,
    status: Optional[str] = None,
    limit: int = 50
):
    """List all campaigns, optionally filtered by client"""
    query = {}
    if client_id:
        query["client_id"] = client_id
    if status and status != "all":
        query["status"] = status
    
    campaigns = await db.campaigns.find(query, {"_id": 0}).sort("created_at", -1).limit(limit).to_list(limit)
    
    # Enrich with client names and post counts
    for campaign in campaigns:
        client = await db.users.find_one({"id": campaign.get("client_id")}, {"business_name": 1})
        campaign["client_name"] = client.get("business_name") if client else "Unknown"
        campaign["post_count"] = len(campaign.get("post_ids", []))
    
    return {"campaigns": campaigns, "total": len(campaigns)}

@router.get("/campaigns/{campaign_id}")
async def get_campaign(campaign_id: str, admin: dict = Depends(require_admin)):
    """Get single campaign with full details"""
    campaign = await db.campaigns.find_one({"id": campaign_id}, {"_id": 0})
    if not campaign:
        raise HTTPException(status_code=404, detail="Campaign not found")
    
    # Get client info
    client = await db.users.find_one({"id": campaign.get("client_id")}, {"_id": 0, "password_hash": 0})
    campaign["client"] = client
    
    # Get posts in this campaign
    posts = await db.content_posts.find(
        {"campaign_id": campaign_id},
        {"_id": 0}
    ).to_list(100)
    campaign["posts"] = posts
    
    return campaign

@router.post("/campaigns")
async def create_campaign(campaign_data: CampaignCreate, admin: dict = Depends(require_admin)):
    """Create a new campaign"""
    # Verify client exists
    client = await db.users.find_one({"id": campaign_data.client_id, "role": "client"})
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")
    
    now = datetime.now(timezone.utc).isoformat()
    campaign = {
        "id": str(uuid.uuid4()),
        "client_id": campaign_data.client_id,
        "name": campaign_data.name,
        "goal": campaign_data.goal,
        "description": campaign_data.description,
        "start_date": campaign_data.start_date,
        "end_date": campaign_data.end_date,
        "status": "planned",
        "target_reach": campaign_data.target_reach,
        "target_engagement": campaign_data.target_engagement,
        "target_leads": campaign_data.target_leads,
        "actual_reach": 0,
        "actual_engagement": 0.0,
        "actual_leads": 0,
        "post_ids": [],
        "created_by": admin.get("user_id"),
        "created_at": now,
        "updated_at": now
    }
    
    await db.campaigns.insert_one(campaign)
    campaign.pop("_id", None)
    
    return {"status": "created", "campaign": campaign}

@router.patch("/campaigns/{campaign_id}")
async def update_campaign(campaign_id: str, updates: CampaignUpdate, admin: dict = Depends(require_admin)):
    """Update a campaign"""
    campaign = await db.campaigns.find_one({"id": campaign_id})
    if not campaign:
        raise HTTPException(status_code=404, detail="Campaign not found")
    
    update_data = {k: v for k, v in updates.dict().items() if v is not None}
    update_data["updated_at"] = datetime.now(timezone.utc).isoformat()
    
    await db.campaigns.update_one({"id": campaign_id}, {"$set": update_data})
    
    return {"status": "updated", "campaign_id": campaign_id}

@router.delete("/campaigns/{campaign_id}")
async def delete_campaign(campaign_id: str, admin: dict = Depends(require_admin)):
    """Delete a campaign"""
    result = await db.campaigns.delete_one({"id": campaign_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Campaign not found")
    
    # Remove campaign_id from associated posts
    await db.content_posts.update_many(
        {"campaign_id": campaign_id},
        {"$unset": {"campaign_id": ""}}
    )
    
    return {"status": "deleted", "campaign_id": campaign_id}

@router.post("/campaigns/{campaign_id}/posts/{post_id}")
async def add_post_to_campaign(campaign_id: str, post_id: str, admin: dict = Depends(require_admin)):
    """Add a post to a campaign"""
    campaign = await db.campaigns.find_one({"id": campaign_id})
    if not campaign:
        raise HTTPException(status_code=404, detail="Campaign not found")
    
    post = await db.content_posts.find_one({"id": post_id})
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
    
    # Add to campaign
    await db.campaigns.update_one(
        {"id": campaign_id},
        {"$addToSet": {"post_ids": post_id}}
    )
    
    # Update post
    await db.content_posts.update_one(
        {"id": post_id},
        {"$set": {"campaign_id": campaign_id}}
    )
    
    return {"status": "added", "campaign_id": campaign_id, "post_id": post_id}

@router.delete("/campaigns/{campaign_id}/posts/{post_id}")
async def remove_post_from_campaign(campaign_id: str, post_id: str, admin: dict = Depends(require_admin)):
    """Remove a post from a campaign"""
    await db.campaigns.update_one(
        {"id": campaign_id},
        {"$pull": {"post_ids": post_id}}
    )
    
    await db.content_posts.update_one(
        {"id": post_id},
        {"$unset": {"campaign_id": ""}}
    )
    
    return {"status": "removed", "campaign_id": campaign_id, "post_id": post_id}

@router.get("/campaigns/{campaign_id}/analytics")
async def get_campaign_analytics(campaign_id: str, admin: dict = Depends(require_admin)):
    """Get analytics for a campaign"""
    campaign = await db.campaigns.find_one({"id": campaign_id}, {"_id": 0})
    if not campaign:
        raise HTTPException(status_code=404, detail="Campaign not found")
    
    # Get all posts in campaign
    posts = await db.content_posts.find(
        {"campaign_id": campaign_id},
        {"_id": 0}
    ).to_list(100)
    
    # Aggregate metrics
    total_reach = sum(p.get("reach", 0) for p in posts)
    total_engagement = sum(p.get("engagement", 0) for p in posts)
    total_likes = sum(p.get("likes", 0) for p in posts)
    total_comments = sum(p.get("comments", 0) for p in posts)
    total_shares = sum(p.get("shares", 0) for p in posts)
    
    published_posts = [p for p in posts if p.get("status") == "published"]
    
    return {
        "campaign_id": campaign_id,
        "posts": {
            "total": len(posts),
            "published": len(published_posts),
            "scheduled": sum(1 for p in posts if p.get("status") == "scheduled"),
            "pending": sum(1 for p in posts if p.get("status") == "pending_review")
        },
        "metrics": {
            "reach": total_reach,
            "engagement": total_engagement,
            "likes": total_likes,
            "comments": total_comments,
            "shares": total_shares,
            "engagement_rate": round((total_engagement / max(total_reach, 1)) * 100, 2)
        },
        "targets": {
            "reach": {"target": campaign.get("target_reach"), "actual": total_reach},
            "engagement": {"target": campaign.get("target_engagement"), "actual": round(total_engagement / max(len(published_posts), 1), 2)},
            "leads": {"target": campaign.get("target_leads"), "actual": campaign.get("actual_leads", 0)}
        },
        "top_posts": sorted(posts, key=lambda x: x.get("engagement", 0), reverse=True)[:3]
    }
