# Campaign Notifications Routes - Performance alerts and suggestions
from fastapi import APIRouter, HTTPException, Depends, BackgroundTasks
from pydantic import BaseModel
from datetime import datetime, timezone, timedelta
from typing import Optional, List, Dict, Any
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

router = APIRouter(tags=["Campaign Notifications"])

from routes.auth import get_current_user

async def require_admin(current_user: dict = Depends(get_current_user)):
    if not current_user.get("is_admin"):
        raise HTTPException(status_code=403, detail="Admin access required")
    return current_user

# ============== MODELS ==============

class NotificationCreate(BaseModel):
    campaign_id: str
    type: str  # milestone, warning, suggestion, achievement
    title: str
    message: str
    data: Optional[Dict[str, Any]] = None

class NotificationUpdate(BaseModel):
    read: Optional[bool] = None
    dismissed: Optional[bool] = None

# ============== NOTIFICATION TYPES ==============

NOTIFICATION_TEMPLATES = {
    "reach_milestone_50": {
        "type": "milestone",
        "title": "🎯 50% Reach Target Hit!",
        "message": "Campaign '{campaign_name}' has reached 50% of its target reach ({current}/{target})"
    },
    "reach_milestone_100": {
        "type": "achievement",
        "title": "🏆 Reach Target Achieved!",
        "message": "Campaign '{campaign_name}' has reached its target reach of {target}!"
    },
    "engagement_high": {
        "type": "achievement",
        "title": "⚡ High Engagement Rate!",
        "message": "Campaign '{campaign_name}' has {rate}% engagement rate - above average!"
    },
    "engagement_low": {
        "type": "suggestion",
        "title": "💡 Engagement Suggestion",
        "message": "Campaign '{campaign_name}' has low engagement ({rate}%). Consider: {suggestion}"
    },
    "deadline_approaching": {
        "type": "warning",
        "title": "⏰ Campaign Ending Soon",
        "message": "Campaign '{campaign_name}' ends in {days} days. {posts_remaining} posts remaining."
    },
    "posts_behind_schedule": {
        "type": "warning",
        "title": "📅 Behind Schedule",
        "message": "Campaign '{campaign_name}' has only {published}/{total} posts published with {days} days left."
    },
    "best_performing_post": {
        "type": "achievement",
        "title": "🌟 Top Performer!",
        "message": "Post '{post_title}' in campaign '{campaign_name}' has {engagement} engagements!"
    },
    "optimization_suggestion": {
        "type": "suggestion",
        "title": "💡 Optimization Tip",
        "message": "{suggestion}"
    }
}

# ============== ROUTES ==============

@router.get("/campaign-notifications")
async def get_campaign_notifications(
    admin: dict = Depends(require_admin),
    campaign_id: Optional[str] = None,
    unread_only: bool = False,
    limit: int = 50
):
    """Get campaign performance notifications"""
    query = {"dismissed": {"$ne": True}}
    if campaign_id:
        query["campaign_id"] = campaign_id
    if unread_only:
        query["read"] = False
    
    notifications = await db.campaign_notifications.find(
        query, {"_id": 0}
    ).sort("created_at", -1).limit(limit).to_list(limit)
    
    # Count unread
    unread_count = await db.campaign_notifications.count_documents({
        "read": False,
        "dismissed": {"$ne": True}
    })
    
    return {
        "notifications": notifications,
        "total": len(notifications),
        "unread_count": unread_count
    }

@router.post("/campaign-notifications/{notification_id}/read")
async def mark_notification_read(notification_id: str, admin: dict = Depends(require_admin)):
    """Mark a notification as read"""
    await db.campaign_notifications.update_one(
        {"id": notification_id},
        {"$set": {"read": True, "read_at": datetime.now(timezone.utc).isoformat()}}
    )
    return {"status": "marked_read"}

@router.post("/campaign-notifications/{notification_id}/dismiss")
async def dismiss_notification(notification_id: str, admin: dict = Depends(require_admin)):
    """Dismiss a notification"""
    await db.campaign_notifications.update_one(
        {"id": notification_id},
        {"$set": {"dismissed": True, "dismissed_at": datetime.now(timezone.utc).isoformat()}}
    )
    return {"status": "dismissed"}

@router.post("/campaign-notifications/read-all")
async def mark_all_read(admin: dict = Depends(require_admin)):
    """Mark all notifications as read"""
    result = await db.campaign_notifications.update_many(
        {"read": False},
        {"$set": {"read": True, "read_at": datetime.now(timezone.utc).isoformat()}}
    )
    return {"status": "marked_all_read", "count": result.modified_count}

# ============== PERFORMANCE CHECK ==============

@router.post("/campaign-notifications/check-performance")
async def check_campaign_performance(
    background_tasks: BackgroundTasks,
    admin: dict = Depends(require_admin),
    campaign_id: Optional[str] = None
):
    """Check campaign performance and generate notifications"""
    now = datetime.now(timezone.utc)
    
    # Get campaigns to check
    query = {"status": "active"}
    if campaign_id:
        query["id"] = campaign_id
    
    campaigns = await db.campaigns.find(query, {"_id": 0}).to_list(100)
    
    notifications_created = []
    
    for campaign in campaigns:
        campaign_notifications = await generate_campaign_notifications(campaign, now)
        notifications_created.extend(campaign_notifications)
    
    return {
        "status": "completed",
        "campaigns_checked": len(campaigns),
        "notifications_created": len(notifications_created),
        "notifications": notifications_created
    }

async def generate_campaign_notifications(campaign: Dict, now: datetime) -> List[Dict]:
    """Generate performance notifications for a campaign"""
    notifications = []
    campaign_id = campaign.get("id")
    campaign_name = campaign.get("name", "Unknown")
    
    # Get posts in campaign
    posts = await db.content_posts.find(
        {"campaign_id": campaign_id},
        {"_id": 0}
    ).to_list(100)
    
    # Calculate metrics
    total_posts = len(posts)
    published_posts = [p for p in posts if p.get("status") == "published"]
    total_reach = sum(p.get("reach", 0) for p in published_posts)
    total_engagement = sum(p.get("engagement", 0) for p in published_posts)
    
    # Calculate engagement rate
    engagement_rate = round((total_engagement / max(total_reach, 1)) * 100, 2) if total_reach > 0 else 0
    
    target_reach = campaign.get("target_reach") or 0
    target_engagement = campaign.get("target_engagement") or 0
    
    # Check if we've already notified recently (cooldown)
    async def should_notify(notification_type: str, cooldown_hours: int = 24) -> bool:
        existing = await db.campaign_notifications.find_one({
            "campaign_id": campaign_id,
            "template": notification_type,
            "created_at": {"$gte": (now - timedelta(hours=cooldown_hours)).isoformat()}
        })
        return existing is None
    
    # 1. Reach Milestones
    if target_reach > 0:
        reach_percent = (total_reach / target_reach) * 100
        
        if reach_percent >= 100 and await should_notify("reach_milestone_100", 168):  # 7 days cooldown
            notif = await create_notification(
                campaign_id=campaign_id,
                template="reach_milestone_100",
                data={
                    "campaign_name": campaign_name,
                    "current": total_reach,
                    "target": target_reach,
                    "percent": round(reach_percent, 1)
                }
            )
            notifications.append(notif)
        elif reach_percent >= 50 and reach_percent < 100 and await should_notify("reach_milestone_50", 168):
            notif = await create_notification(
                campaign_id=campaign_id,
                template="reach_milestone_50",
                data={
                    "campaign_name": campaign_name,
                    "current": total_reach,
                    "target": target_reach,
                    "percent": round(reach_percent, 1)
                }
            )
            notifications.append(notif)
    
    # 2. Engagement Alerts
    if len(published_posts) >= 3:  # Need at least 3 posts to judge
        if engagement_rate >= 5.0 and await should_notify("engagement_high", 48):
            notif = await create_notification(
                campaign_id=campaign_id,
                template="engagement_high",
                data={
                    "campaign_name": campaign_name,
                    "rate": engagement_rate
                }
            )
            notifications.append(notif)
        elif engagement_rate < 2.0 and await should_notify("engagement_low", 48):
            suggestions = [
                "Try posting at different times",
                "Add more engaging CTAs",
                "Use more video content",
                "Increase hashtag variety"
            ]
            import random
            notif = await create_notification(
                campaign_id=campaign_id,
                template="engagement_low",
                data={
                    "campaign_name": campaign_name,
                    "rate": engagement_rate,
                    "suggestion": random.choice(suggestions)
                }
            )
            notifications.append(notif)
    
    # 3. Deadline Warnings
    end_date = campaign.get("end_date")
    if end_date:
        if isinstance(end_date, str):
            end_date = datetime.fromisoformat(end_date.replace('Z', '+00:00'))
        
        days_remaining = (end_date - now).days
        
        if 0 < days_remaining <= 7 and await should_notify("deadline_approaching", 24):
            scheduled_posts = [p for p in posts if p.get("status") in ["scheduled", "pending_review"]]
            notif = await create_notification(
                campaign_id=campaign_id,
                template="deadline_approaching",
                data={
                    "campaign_name": campaign_name,
                    "days": days_remaining,
                    "posts_remaining": len(scheduled_posts)
                }
            )
            notifications.append(notif)
    
    # 4. Behind Schedule Warning
    if total_posts > 0 and campaign.get("start_date") and campaign.get("end_date"):
        start_date = campaign.get("start_date")
        end_date = campaign.get("end_date")
        
        if isinstance(start_date, str):
            start_date = datetime.fromisoformat(start_date.replace('Z', '+00:00'))
        if isinstance(end_date, str):
            end_date = datetime.fromisoformat(end_date.replace('Z', '+00:00'))
        
        total_days = (end_date - start_date).days or 1
        days_elapsed = (now - start_date).days
        expected_progress = (days_elapsed / total_days) * 100
        actual_progress = (len(published_posts) / total_posts) * 100 if total_posts > 0 else 0
        
        if expected_progress - actual_progress > 20 and await should_notify("posts_behind_schedule", 48):
            notif = await create_notification(
                campaign_id=campaign_id,
                template="posts_behind_schedule",
                data={
                    "campaign_name": campaign_name,
                    "published": len(published_posts),
                    "total": total_posts,
                    "days": max((end_date - now).days, 0)
                }
            )
            notifications.append(notif)
    
    # 5. Best Performing Post
    if published_posts:
        top_post = max(published_posts, key=lambda p: p.get("engagement", 0))
        if top_post.get("engagement", 0) > 100 and await should_notify("best_performing_post", 168):
            notif = await create_notification(
                campaign_id=campaign_id,
                template="best_performing_post",
                data={
                    "campaign_name": campaign_name,
                    "post_title": top_post.get("title", "Untitled"),
                    "engagement": top_post.get("engagement", 0)
                }
            )
            notifications.append(notif)
    
    # 6. Optimization Suggestions based on patterns
    if len(published_posts) >= 5 and await should_notify("optimization_suggestion", 72):
        # Analyze post timing
        suggestions = []
        
        # Check content type distribution
        content_types = [p.get("content_type", "image") for p in published_posts]
        video_count = content_types.count("video") + content_types.count("reel")
        if video_count < len(published_posts) * 0.2:
            suggestions.append(f"Campaign '{campaign_name}': Try adding more video/reel content for higher engagement")
        
        # Check platform distribution
        platforms = [p.get("platform") for p in posts]
        if platforms.count("instagram") > len(platforms) * 0.7:
            suggestions.append(f"Campaign '{campaign_name}': Consider cross-posting to other platforms for wider reach")
        
        if suggestions:
            notif = await create_notification(
                campaign_id=campaign_id,
                template="optimization_suggestion",
                data={
                    "campaign_name": campaign_name,
                    "suggestion": suggestions[0]
                }
            )
            notifications.append(notif)
    
    return notifications

async def create_notification(campaign_id: str, template: str, data: Dict) -> Dict:
    """Create a campaign notification"""
    template_data = NOTIFICATION_TEMPLATES.get(template, {})
    
    # Format message with data
    title = template_data.get("title", "Notification")
    message = template_data.get("message", "")
    
    try:
        message = message.format(**data)
    except KeyError as e:
        logger.warning(f"Missing data for notification template: {e}")
    
    notification = {
        "id": str(uuid.uuid4()),
        "campaign_id": campaign_id,
        "template": template,
        "type": template_data.get("type", "info"),
        "title": title,
        "message": message,
        "data": data,
        "read": False,
        "dismissed": False,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.campaign_notifications.insert_one(notification)
    notification.pop("_id", None)
    
    logger.info(f"Created campaign notification: {template} for campaign {campaign_id}")
    
    return notification

# ============== SUGGESTIONS ENDPOINT ==============

@router.get("/campaigns/{campaign_id}/suggestions")
async def get_campaign_suggestions(campaign_id: str, admin: dict = Depends(require_admin)):
    """Get optimization suggestions for a specific campaign"""
    campaign = await db.campaigns.find_one({"id": campaign_id}, {"_id": 0})
    if not campaign:
        raise HTTPException(status_code=404, detail="Campaign not found")
    
    posts = await db.content_posts.find(
        {"campaign_id": campaign_id},
        {"_id": 0}
    ).to_list(100)
    
    published_posts = [p for p in posts if p.get("status") == "published"]
    
    suggestions = []
    
    # Analyze and generate suggestions
    if len(posts) == 0:
        suggestions.append({
            "type": "action",
            "priority": "high",
            "title": "Add content to campaign",
            "description": "This campaign has no posts yet. Start creating content to launch your campaign."
        })
    
    elif len(published_posts) == 0:
        suggestions.append({
            "type": "action",
            "priority": "high",
            "title": "Publish your first post",
            "description": f"You have {len(posts)} posts ready but none published yet."
        })
    
    else:
        # Content type analysis
        content_types = [p.get("content_type", "image") for p in posts]
        video_ratio = (content_types.count("video") + content_types.count("reel")) / len(posts)
        
        if video_ratio < 0.2:
            suggestions.append({
                "type": "optimization",
                "priority": "medium",
                "title": "Add video content",
                "description": "Video content typically gets 2-3x more engagement. Consider adding reels or video posts."
            })
        
        # Platform analysis
        platforms = set(p.get("platform") for p in posts)
        if len(platforms) == 1:
            suggestions.append({
                "type": "growth",
                "priority": "medium",
                "title": "Expand to multiple platforms",
                "description": "Cross-posting to multiple platforms can increase your reach significantly."
            })
        
        # Engagement analysis
        total_reach = sum(p.get("reach", 0) for p in published_posts)
        total_engagement = sum(p.get("engagement", 0) for p in published_posts)
        engagement_rate = (total_engagement / max(total_reach, 1)) * 100 if total_reach > 0 else 0
        
        if engagement_rate < 2:
            suggestions.append({
                "type": "optimization",
                "priority": "high",
                "title": "Improve engagement",
                "description": "Try different posting times, stronger CTAs, or more interactive content like polls and questions."
            })
        elif engagement_rate > 5:
            suggestions.append({
                "type": "success",
                "priority": "low",
                "title": "Great engagement!",
                "description": f"Your {engagement_rate:.1f}% engagement rate is excellent. Keep up the good work!"
            })
        
        # Timing analysis
        target_reach = campaign.get("target_reach")
        if target_reach and total_reach < target_reach * 0.5:
            days_left = 0
            if campaign.get("end_date"):
                end_date = campaign.get("end_date")
                if isinstance(end_date, str):
                    end_date = datetime.fromisoformat(end_date.replace('Z', '+00:00'))
                days_left = (end_date - datetime.now(timezone.utc)).days
            
            if days_left > 0:
                suggestions.append({
                    "type": "warning",
                    "priority": "high",
                    "title": "Behind reach target",
                    "description": f"Only {int((total_reach/target_reach)*100)}% of reach target achieved with {days_left} days left. Consider boosting posts or increasing frequency."
                })
    
    return {
        "campaign_id": campaign_id,
        "campaign_name": campaign.get("name"),
        "suggestions": suggestions,
        "metrics": {
            "total_posts": len(posts),
            "published_posts": len(published_posts),
            "total_reach": sum(p.get("reach", 0) for p in published_posts),
            "total_engagement": sum(p.get("engagement", 0) for p in published_posts)
        }
    }
