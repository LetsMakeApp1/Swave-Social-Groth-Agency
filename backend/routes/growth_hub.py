# Growth Hub Routes - Achievements, Streaks, Tips, Heatmap
from fastapi import APIRouter, HTTPException, Depends, BackgroundTasks
from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
from datetime import datetime, timezone, timedelta
import uuid
import logging
import os

from motor.motor_asyncio import AsyncIOMotorClient
from dotenv import load_dotenv
from pathlib import Path

ROOT_DIR = Path(__file__).parent.parent
load_dotenv(ROOT_DIR / '.env')

logger = logging.getLogger(__name__)

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

router = APIRouter(tags=["Growth Hub"])

from routes.auth import get_current_user

# ============== ACHIEVEMENT DEFINITIONS ==============

ACHIEVEMENT_DEFINITIONS = {
    "first_post": {
        "id": "first_post",
        "icon": "🚀",
        "name": "First Post",
        "description": "Create your first content post",
        "category": "content",
        "points": 10,
        "condition_type": "post_count",
        "condition_value": 1
    },
    "ten_posts": {
        "id": "ten_posts",
        "icon": "🎯",
        "name": "Content Creator",
        "description": "Create 10 content posts",
        "category": "content",
        "points": 50,
        "condition_type": "post_count",
        "condition_value": 10
    },
    "fifty_posts": {
        "id": "fifty_posts",
        "icon": "📈",
        "name": "Content Machine",
        "description": "Create 50 content posts",
        "category": "content",
        "points": 100,
        "condition_type": "post_count",
        "condition_value": 50
    },
    "hundred_posts": {
        "id": "hundred_posts",
        "icon": "💯",
        "name": "Century Club",
        "description": "Create 100 content posts",
        "category": "content",
        "points": 200,
        "condition_type": "post_count",
        "condition_value": 100
    },
    "first_approval": {
        "id": "first_approval",
        "icon": "⭐",
        "name": "First Approval",
        "description": "Get your first post approved",
        "category": "engagement",
        "points": 15,
        "condition_type": "approved_count",
        "condition_value": 1
    },
    "week_streak": {
        "id": "week_streak",
        "icon": "🔥",
        "name": "7 Day Streak",
        "description": "Engage with your dashboard for 7 days straight",
        "category": "engagement",
        "points": 75,
        "condition_type": "streak",
        "condition_value": 7
    },
    "month_streak": {
        "id": "month_streak",
        "icon": "🏆",
        "name": "30 Day Streak",
        "description": "Engage with your dashboard for 30 days straight",
        "category": "engagement",
        "points": 200,
        "condition_type": "streak",
        "condition_value": 30
    },
    "premium_member": {
        "id": "premium_member",
        "icon": "💎",
        "name": "Premium Member",
        "description": "Upgrade to Growth or Scale tier",
        "category": "loyalty",
        "points": 100,
        "condition_type": "tier",
        "condition_value": ["growth", "scale"]
    },
    "reach_1k": {
        "id": "reach_1k",
        "icon": "👥",
        "name": "1K Reach",
        "description": "Reach 1,000 people with your content",
        "category": "performance",
        "points": 50,
        "condition_type": "total_reach",
        "condition_value": 1000
    },
    "reach_10k": {
        "id": "reach_10k",
        "icon": "🌟",
        "name": "10K Reach",
        "description": "Reach 10,000 people with your content",
        "category": "performance",
        "points": 150,
        "condition_type": "total_reach",
        "condition_value": 10000
    },
    "engagement_master": {
        "id": "engagement_master",
        "icon": "❤️",
        "name": "Engagement Master",
        "description": "Get 500 total engagements on your content",
        "category": "performance",
        "points": 100,
        "condition_type": "total_engagement",
        "condition_value": 500
    },
    "top_performer": {
        "id": "top_performer",
        "icon": "👑",
        "name": "Top Performer",
        "description": "Get 1,000 total engagements on your content",
        "category": "performance",
        "points": 250,
        "condition_type": "total_engagement",
        "condition_value": 1000
    }
}

# ============== GROWTH TIPS DEFINITIONS ==============

GROWTH_TIPS = {
    "timing": [
        {
            "id": "post_evening",
            "title": "Post at 6PM today",
            "description": "Your audience is most active in the evening. Schedule a post for better engagement.",
            "type": "timing",
            "priority": "high",
            "condition": lambda stats: stats.get("last_post_hours", 24) > 12
        },
        {
            "id": "post_weekend",
            "title": "Weekend content performs well",
            "description": "Consider scheduling content for Saturday or Sunday when engagement peaks.",
            "type": "timing",
            "priority": "medium",
            "condition": lambda stats: datetime.now().weekday() < 5
        },
        {
            "id": "consistent_posting",
            "title": "Stay consistent",
            "description": "Posting at the same time each day helps build audience expectations.",
            "type": "timing",
            "priority": "medium",
            "condition": lambda stats: True
        }
    ],
    "content": [
        {
            "id": "try_video",
            "title": "Try video content",
            "description": "Reels and videos get 2x more engagement than static posts.",
            "type": "content",
            "priority": "high",
            "condition": lambda stats: stats.get("video_ratio", 0) < 0.2
        },
        {
            "id": "use_carousels",
            "title": "Use carousel posts",
            "description": "Carousel posts have higher save rates and algorithm boost.",
            "type": "content",
            "priority": "medium",
            "condition": lambda stats: stats.get("carousel_ratio", 0) < 0.15
        },
        {
            "id": "storytelling",
            "title": "Tell your story",
            "description": "Behind-the-scenes content builds stronger connections with your audience.",
            "type": "content",
            "priority": "low",
            "condition": lambda stats: True
        }
    ],
    "engagement": [
        {
            "id": "respond_comments",
            "title": "Engage with comments",
            "description": "Responding to comments within 1 hour boosts visibility by 30%.",
            "type": "engagement",
            "priority": "high",
            "condition": lambda stats: True
        },
        {
            "id": "approve_quickly",
            "title": "Approve pending content",
            "description": f"You have content waiting for approval. Quick approvals keep momentum.",
            "type": "engagement",
            "priority": "high",
            "condition": lambda stats: stats.get("pending_count", 0) > 0
        },
        {
            "id": "add_cta",
            "title": "Add clear CTAs",
            "description": "Posts with clear calls-to-action get 3x more clicks.",
            "type": "engagement",
            "priority": "medium",
            "condition": lambda stats: True
        }
    ],
    "growth": [
        {
            "id": "cross_platform",
            "title": "Expand to more platforms",
            "description": "Cross-posting to multiple platforms can increase your reach significantly.",
            "type": "growth",
            "priority": "medium",
            "condition": lambda stats: stats.get("platform_count", 1) < 3
        },
        {
            "id": "upgrade_tier",
            "title": "Unlock more features",
            "description": "Upgrade your plan to access video content and advanced analytics.",
            "type": "growth",
            "priority": "low",
            "condition": lambda stats: stats.get("tier") == "starter"
        }
    ]
}

# ============== MODELS ==============

class StreakUpdate(BaseModel):
    activity_type: str = "login"  # login, approval, content_view

class AchievementResponse(BaseModel):
    id: str
    icon: str
    name: str
    description: str
    category: str
    points: int
    unlocked: bool
    unlocked_at: Optional[str] = None
    progress: Optional[float] = None
    progress_text: Optional[str] = None

# ============== HELPER FUNCTIONS ==============

async def get_user_stats(user_id: str) -> Dict[str, Any]:
    """Calculate comprehensive user stats for achievements and tips"""
    
    # Get all posts for user
    posts = await db.content_posts.find(
        {"client_id": user_id},
        {"_id": 0}
    ).to_list(1000)
    
    # Get user profile
    user = await db.users.find_one({"id": user_id}, {"_id": 0})
    
    # Calculate stats
    total_posts = len(posts)
    published_posts = [p for p in posts if p.get("status") == "published"]
    approved_posts = [p for p in posts if p.get("status") in ["approved", "published"]]
    pending_posts = [p for p in posts if p.get("status") == "pending_review"]
    
    # Content type ratios
    video_posts = [p for p in posts if p.get("content_type") in ["video", "reel"]]
    carousel_posts = [p for p in posts if p.get("content_type") == "carousel"]
    
    # Platform distribution
    platforms = set(p.get("platform") for p in posts if p.get("platform"))
    
    # Engagement metrics
    total_reach = sum(p.get("reach", 0) for p in published_posts)
    total_engagement = sum(p.get("engagement", 0) for p in published_posts)
    total_likes = sum(p.get("likes", 0) for p in published_posts)
    total_comments = sum(p.get("comments", 0) for p in published_posts)
    
    # Time since last post
    last_post_hours = 24
    if posts:
        sorted_posts = sorted(posts, key=lambda p: p.get("created_at", ""), reverse=True)
        if sorted_posts:
            try:
                last_post_time = datetime.fromisoformat(sorted_posts[0].get("created_at", "").replace('Z', '+00:00'))
                last_post_hours = (datetime.now(timezone.utc) - last_post_time).total_seconds() / 3600
            except:
                pass
    
    return {
        "user_id": user_id,
        "tier": user.get("tier", "starter") if user else "starter",
        "post_count": total_posts,
        "published_count": len(published_posts),
        "approved_count": len(approved_posts),
        "pending_count": len(pending_posts),
        "video_ratio": len(video_posts) / max(total_posts, 1),
        "carousel_ratio": len(carousel_posts) / max(total_posts, 1),
        "platform_count": len(platforms),
        "total_reach": total_reach,
        "total_engagement": total_engagement,
        "total_likes": total_likes,
        "total_comments": total_comments,
        "last_post_hours": last_post_hours
    }

async def get_user_streak(user_id: str) -> Dict[str, Any]:
    """Get user's current streak data"""
    streak_doc = await db.user_streaks.find_one({"user_id": user_id}, {"_id": 0})
    
    if not streak_doc:
        return {
            "current_streak": 0,
            "longest_streak": 0,
            "last_activity_date": None,
            "streak_type": "login"
        }
    
    # Check if streak is still active (within 24 hours)
    last_activity = streak_doc.get("last_activity_date")
    if last_activity:
        try:
            last_dt = datetime.fromisoformat(last_activity.replace('Z', '+00:00'))
            hours_since = (datetime.now(timezone.utc) - last_dt).total_seconds() / 3600
            
            # If more than 48 hours, streak is broken
            if hours_since > 48:
                streak_doc["current_streak"] = 0
        except:
            pass
    
    return streak_doc

async def update_user_streak(user_id: str, activity_type: str = "login") -> Dict[str, Any]:
    """Update user's streak based on activity"""
    now = datetime.now(timezone.utc)
    today = now.date().isoformat()
    
    streak_doc = await db.user_streaks.find_one({"user_id": user_id}, {"_id": 0})
    
    if not streak_doc:
        # First time - create streak document
        streak_doc = {
            "id": str(uuid.uuid4()),
            "user_id": user_id,
            "current_streak": 1,
            "longest_streak": 1,
            "last_activity_date": now.isoformat(),
            "last_activity_day": today,
            "streak_type": activity_type,
            "activity_history": [{"date": today, "type": activity_type}],
            "created_at": now.isoformat()
        }
        await db.user_streaks.insert_one(streak_doc)
        streak_doc.pop("_id", None)
        return streak_doc
    
    last_activity_day = streak_doc.get("last_activity_day")
    
    # If already logged today, no change
    if last_activity_day == today:
        return streak_doc
    
    # Check if this is consecutive day
    try:
        last_dt = datetime.fromisoformat(last_activity_day) if last_activity_day else now - timedelta(days=2)
        days_diff = (now.date() - last_dt.date()).days
        
        if days_diff == 1:
            # Consecutive day - increment streak
            new_streak = streak_doc.get("current_streak", 0) + 1
            longest = max(new_streak, streak_doc.get("longest_streak", 0))
        elif days_diff == 0:
            # Same day
            return streak_doc
        else:
            # Streak broken
            new_streak = 1
            longest = streak_doc.get("longest_streak", 0)
    except:
        new_streak = 1
        longest = streak_doc.get("longest_streak", 0)
    
    # Update activity history (keep last 30 days)
    history = streak_doc.get("activity_history", [])
    history.append({"date": today, "type": activity_type})
    history = history[-30:]
    
    # Update document
    update_data = {
        "current_streak": new_streak,
        "longest_streak": longest,
        "last_activity_date": now.isoformat(),
        "last_activity_day": today,
        "activity_history": history
    }
    
    await db.user_streaks.update_one(
        {"user_id": user_id},
        {"$set": update_data}
    )
    
    streak_doc.update(update_data)
    return streak_doc

async def check_achievements(user_id: str, stats: Dict, streak: Dict) -> List[Dict]:
    """Check and unlock achievements for user"""
    # Get user's unlocked achievements
    user_achievements = await db.user_achievements.find(
        {"user_id": user_id},
        {"_id": 0}
    ).to_list(100)
    
    unlocked_ids = {a["achievement_id"] for a in user_achievements}
    
    results = []
    newly_unlocked = []
    
    for ach_id, ach_def in ACHIEVEMENT_DEFINITIONS.items():
        achievement = {
            "id": ach_id,
            "icon": ach_def["icon"],
            "name": ach_def["name"],
            "description": ach_def["description"],
            "category": ach_def["category"],
            "points": ach_def["points"],
            "unlocked": ach_id in unlocked_ids,
            "unlocked_at": None,
            "progress": 0,
            "progress_text": None
        }
        
        # Get unlock date if unlocked
        if ach_id in unlocked_ids:
            existing = next((a for a in user_achievements if a["achievement_id"] == ach_id), None)
            if existing:
                achievement["unlocked_at"] = existing.get("unlocked_at")
                achievement["progress"] = 100
        else:
            # Calculate progress based on condition type
            cond_type = ach_def["condition_type"]
            cond_value = ach_def["condition_value"]
            current_value = 0
            
            if cond_type == "post_count":
                current_value = stats.get("post_count", 0)
                achievement["progress"] = min(100, (current_value / cond_value) * 100)
                achievement["progress_text"] = f"{current_value}/{cond_value} posts"
            elif cond_type == "approved_count":
                current_value = stats.get("approved_count", 0)
                achievement["progress"] = min(100, (current_value / cond_value) * 100)
                achievement["progress_text"] = f"{current_value}/{cond_value} approved"
            elif cond_type == "streak":
                current_value = streak.get("longest_streak", 0)
                achievement["progress"] = min(100, (current_value / cond_value) * 100)
                achievement["progress_text"] = f"{current_value}/{cond_value} days"
            elif cond_type == "tier":
                if stats.get("tier") in cond_value:
                    current_value = 1
                    achievement["progress"] = 100
                achievement["progress_text"] = f"Current: {stats.get('tier', 'starter').title()}"
            elif cond_type == "total_reach":
                current_value = stats.get("total_reach", 0)
                achievement["progress"] = min(100, (current_value / cond_value) * 100)
                achievement["progress_text"] = f"{current_value:,}/{cond_value:,} reach"
            elif cond_type == "total_engagement":
                current_value = stats.get("total_engagement", 0)
                achievement["progress"] = min(100, (current_value / cond_value) * 100)
                achievement["progress_text"] = f"{current_value:,}/{cond_value:,} engagements"
            
            # Check if should unlock
            should_unlock = False
            if cond_type == "tier":
                should_unlock = stats.get("tier") in cond_value
            else:
                should_unlock = current_value >= cond_value
            
            if should_unlock:
                # Unlock achievement
                now = datetime.now(timezone.utc).isoformat()
                await db.user_achievements.insert_one({
                    "id": str(uuid.uuid4()),
                    "user_id": user_id,
                    "achievement_id": ach_id,
                    "unlocked_at": now,
                    "points": ach_def["points"]
                })
                achievement["unlocked"] = True
                achievement["unlocked_at"] = now
                achievement["progress"] = 100
                newly_unlocked.append(achievement)
                logger.info(f"User {user_id} unlocked achievement: {ach_def['name']}")
        
        results.append(achievement)
    
    return results, newly_unlocked

def get_personalized_tips(stats: Dict, limit: int = 3) -> List[Dict]:
    """Get personalized tips based on user stats"""
    all_tips = []
    
    for category, tips in GROWTH_TIPS.items():
        for tip in tips:
            try:
                if tip["condition"](stats):
                    all_tips.append({
                        "id": tip["id"],
                        "title": tip["title"],
                        "description": tip["description"],
                        "type": tip["type"],
                        "priority": tip["priority"]
                    })
            except Exception as e:
                logger.warning(f"Error evaluating tip condition: {e}")
    
    # Sort by priority
    priority_order = {"high": 0, "medium": 1, "low": 2}
    all_tips.sort(key=lambda t: priority_order.get(t["priority"], 99))
    
    return all_tips[:limit]

async def calculate_engagement_heatmap(user_id: str) -> List[List[int]]:
    """Calculate engagement heatmap based on actual post performance"""
    posts = await db.content_posts.find(
        {"client_id": user_id, "status": "published"},
        {"_id": 0, "published_at": 1, "scheduled_date": 1, "engagement": 1, "reach": 1}
    ).to_list(500)
    
    # Initialize 7x5 grid (days x time slots)
    # Time slots: 9AM, 12PM, 3PM, 6PM, 9PM
    heatmap = [[0 for _ in range(5)] for _ in range(7)]
    counts = [[0 for _ in range(5)] for _ in range(7)]
    
    for post in posts:
        try:
            # Get the post date
            date_str = post.get("published_at") or post.get("scheduled_date")
            if not date_str:
                continue
            
            post_date = datetime.fromisoformat(date_str.replace('Z', '+00:00'))
            day_of_week = post_date.weekday()  # 0 = Monday
            hour = post_date.hour
            
            # Map hour to time slot
            if hour < 10:
                slot = 0  # 9AM
            elif hour < 13:
                slot = 1  # 12PM
            elif hour < 16:
                slot = 2  # 3PM
            elif hour < 19:
                slot = 3  # 6PM
            else:
                slot = 4  # 9PM
            
            # Add engagement score
            engagement_score = (post.get("engagement", 0) + post.get("reach", 0) * 0.1) or 50
            heatmap[day_of_week][slot] += engagement_score
            counts[day_of_week][slot] += 1
        except Exception as e:
            continue
    
    # Calculate averages and normalize to 0-100
    max_val = 1
    for i in range(7):
        for j in range(5):
            if counts[i][j] > 0:
                heatmap[i][j] = heatmap[i][j] / counts[i][j]
            else:
                # Default values for no data - based on general best times
                defaults = [
                    [30, 45, 50, 75, 65],  # Mon
                    [35, 50, 55, 80, 70],  # Tue
                    [40, 55, 60, 85, 75],  # Wed
                    [35, 50, 55, 80, 70],  # Thu
                    [45, 60, 65, 70, 60],  # Fri
                    [60, 70, 65, 60, 55],  # Sat
                    [55, 65, 70, 75, 65],  # Sun
                ]
                heatmap[i][j] = defaults[i][j]
            
            max_val = max(max_val, heatmap[i][j])
    
    # Normalize to 0-100
    for i in range(7):
        for j in range(5):
            heatmap[i][j] = int((heatmap[i][j] / max_val) * 100)
    
    return heatmap

# ============== ROUTES ==============

@router.get("/growth-hub/data")
async def get_growth_hub_data(current_user: dict = Depends(get_current_user)):
    """Get all Growth Hub data in one call"""
    user_id = current_user["id"]
    
    # Update streak for login
    streak = await update_user_streak(user_id, "login")
    
    # Get user stats
    stats = await get_user_stats(user_id)
    
    # Check achievements
    achievements, newly_unlocked = await check_achievements(user_id, stats, streak)
    
    # Get personalized tips
    tips = get_personalized_tips(stats, limit=3)
    
    # Calculate heatmap
    heatmap = await calculate_engagement_heatmap(user_id)
    
    # Calculate value delivered
    estimated_value = (
        stats["post_count"] * 150 +  # EC$150 per post
        stats["total_reach"] * 0.02 +  # EC$0.02 per reach
        stats["total_engagement"] * 0.5  # EC$0.50 per engagement
    )
    
    # Calculate next milestone
    post_count = stats["post_count"]
    if post_count < 10:
        next_milestone = {"name": "10 Posts", "target": 10, "current": post_count}
    elif post_count < 50:
        next_milestone = {"name": "50 Posts", "target": 50, "current": post_count}
    elif post_count < 100:
        next_milestone = {"name": "100 Posts", "target": 100, "current": post_count}
    else:
        next_milestone = {"name": "Master Level", "target": 500, "current": post_count}
    
    next_milestone["progress"] = min(100, (next_milestone["current"] / next_milestone["target"]) * 100)
    next_milestone["remaining"] = max(0, next_milestone["target"] - next_milestone["current"])
    
    # Total points
    total_points = sum(a["points"] for a in achievements if a["unlocked"])
    
    return {
        "stats": stats,
        "streak": {
            "current": streak.get("current_streak", 0),
            "longest": streak.get("longest_streak", 0),
            "last_activity": streak.get("last_activity_date")
        },
        "achievements": {
            "items": achievements,
            "unlocked_count": len([a for a in achievements if a["unlocked"]]),
            "total_count": len(achievements),
            "total_points": total_points,
            "newly_unlocked": newly_unlocked
        },
        "tips": tips,
        "heatmap": heatmap,
        "value_delivered": {
            "total": round(estimated_value, 2),
            "breakdown": {
                "posts": round(stats["post_count"] * 150, 2),
                "reach": round(stats["total_reach"] * 0.02, 2),
                "engagement": round(stats["total_engagement"] * 0.5, 2)
            }
        },
        "next_milestone": next_milestone
    }

@router.get("/growth-hub/achievements")
async def get_achievements(current_user: dict = Depends(get_current_user)):
    """Get user's achievements"""
    user_id = current_user["id"]
    
    stats = await get_user_stats(user_id)
    streak = await get_user_streak(user_id)
    achievements, _ = await check_achievements(user_id, stats, streak)
    
    unlocked = [a for a in achievements if a["unlocked"]]
    locked = [a for a in achievements if not a["unlocked"]]
    
    return {
        "achievements": achievements,
        "unlocked": unlocked,
        "locked": locked,
        "total_points": sum(a["points"] for a in unlocked),
        "completion_rate": (len(unlocked) / len(achievements)) * 100 if achievements else 0
    }

@router.post("/growth-hub/streak")
async def update_streak(
    update: StreakUpdate,
    current_user: dict = Depends(get_current_user)
):
    """Update user's streak"""
    user_id = current_user["id"]
    streak = await update_user_streak(user_id, update.activity_type)
    
    return {
        "current": streak.get("current_streak", 0),
        "longest": streak.get("longest_streak", 0),
        "last_activity": streak.get("last_activity_date"),
        "streak_maintained": streak.get("current_streak", 0) > 0
    }

@router.get("/growth-hub/tips")
async def get_growth_tips(
    limit: int = 5,
    current_user: dict = Depends(get_current_user)
):
    """Get personalized growth tips"""
    user_id = current_user["id"]
    stats = await get_user_stats(user_id)
    tips = get_personalized_tips(stats, limit=limit)
    
    return {"tips": tips, "total": len(tips)}

@router.get("/growth-hub/heatmap")
async def get_engagement_heatmap(current_user: dict = Depends(get_current_user)):
    """Get engagement heatmap data"""
    user_id = current_user["id"]
    heatmap = await calculate_engagement_heatmap(user_id)
    
    return {
        "heatmap": heatmap,
        "days": ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
        "time_slots": ["9AM", "12PM", "3PM", "6PM", "9PM"]
    }

@router.get("/growth-hub/value")
async def get_value_delivered(current_user: dict = Depends(get_current_user)):
    """Get estimated value delivered to client"""
    user_id = current_user["id"]
    stats = await get_user_stats(user_id)
    
    # Calculate value
    post_value = stats["post_count"] * 150
    reach_value = stats["total_reach"] * 0.02
    engagement_value = stats["total_engagement"] * 0.5
    total = post_value + reach_value + engagement_value
    
    return {
        "total": round(total, 2),
        "breakdown": {
            "posts": {"count": stats["post_count"], "value": round(post_value, 2)},
            "reach": {"count": stats["total_reach"], "value": round(reach_value, 2)},
            "engagement": {"count": stats["total_engagement"], "value": round(engagement_value, 2)}
        },
        "currency": "EC$"
    }

@router.get("/growth-hub/leaderboard")
async def get_leaderboard(
    limit: int = 10,
    current_user: dict = Depends(get_current_user)
):
    """Get achievement leaderboard (anonymized)"""
    # Aggregate points by user
    pipeline = [
        {"$group": {
            "_id": "$user_id",
            "total_points": {"$sum": "$points"},
            "achievement_count": {"$sum": 1}
        }},
        {"$sort": {"total_points": -1}},
        {"$limit": limit}
    ]
    
    results = await db.user_achievements.aggregate(pipeline).to_list(limit)
    
    # Anonymize and format
    leaderboard = []
    for i, entry in enumerate(results):
        is_current_user = entry["_id"] == current_user["id"]
        leaderboard.append({
            "rank": i + 1,
            "display_name": "You" if is_current_user else f"Client #{i + 1}",
            "points": entry["total_points"],
            "achievements": entry["achievement_count"],
            "is_you": is_current_user
        })
    
    return {"leaderboard": leaderboard}
