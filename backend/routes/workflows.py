# Auto-Workflow Engine
# Handles automated workflows for content approvals, reminders, and scheduling

from fastapi import APIRouter, BackgroundTasks
from datetime import datetime, timezone, timedelta
import asyncio
from typing import Optional
import os

# Shared imports
import sys
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from shared.database import db, PRICING_TIERS

router = APIRouter(tags=["Workflows"])

# ============== WORKFLOW CONFIGURATION ==============

WORKFLOW_CONFIG = {
    "approval_reminder_hours": 24,  # Send reminder after 24h
    "auto_approve_check_interval_minutes": 60,  # Check every hour
    "inactive_client_days": 14,  # Flag after 14 days no activity
}

# ============== WORKFLOW FUNCTIONS ==============

async def check_pending_approvals():
    """Check for posts pending approval and send reminders or auto-approve"""
    now = datetime.now(timezone.utc)
    
    # Get all pending approval posts
    pending_posts = await db.content_posts.find({
        "status": {"$in": ["pending_approval", "pending_review"]}
    }, {"_id": 0}).to_list(1000)
    
    for post in pending_posts:
        created_at = datetime.fromisoformat(post.get("created_at", now.isoformat()).replace('Z', '+00:00'))
        hours_pending = (now - created_at).total_seconds() / 3600
        
        # Get client tier
        client = await db.users.find_one({"id": post.get("client_id")}, {"_id": 0})
        if not client:
            continue
            
        client_tier = client.get("tier", "starter")
        tier_config = PRICING_TIERS.get(client_tier, PRICING_TIERS["starter"])
        tier_limits = tier_config.get("limits", {})
        
        auto_approve_enabled = tier_limits.get("auto_approve", False)
        approval_window = tier_limits.get("approval_window_hours", 48)
        
        # Check if should auto-approve
        if auto_approve_enabled and hours_pending >= approval_window:
            # Auto-approve the post
            await db.content_posts.update_one(
                {"id": post["id"]},
                {"$set": {
                    "status": "approved",
                    "auto_approved": True,
                    "auto_approved_at": now.isoformat(),
                    "approval_note": f"Auto-approved after {approval_window}h (no response from client)"
                }}
            )
            
            # Log the auto-approval
            await db.workflow_logs.insert_one({
                "type": "auto_approval",
                "post_id": post["id"],
                "client_id": post.get("client_id"),
                "message": f"Post auto-approved after {approval_window} hours",
                "created_at": now.isoformat()
            })
            
            # Create notification for admin
            await db.notifications.insert_one({
                "id": f"notif-{post['id']}-auto",
                "user_id": "admin",
                "type": "info",
                "title": "Post Auto-Approved",
                "message": f"'{post.get('title', 'Post')}' was auto-approved after {approval_window}h",
                "read": False,
                "created_at": now.isoformat()
            })
            
        # Check if should send reminder (for Starter tier or before auto-approve window)
        elif hours_pending >= 24 and hours_pending < approval_window:
            # Check if reminder already sent
            existing_reminder = await db.workflow_logs.find_one({
                "type": "approval_reminder",
                "post_id": post["id"]
            })
            
            if not existing_reminder:
                # Create reminder notification for client
                await db.notifications.insert_one({
                    "id": f"notif-{post['id']}-reminder",
                    "user_id": post.get("client_id"),
                    "type": "warning",
                    "title": "Content Awaiting Your Approval",
                    "message": f"'{post.get('title', 'Post')}' needs your review. Please approve or request changes.",
                    "action": {"tab": "content", "label": "Review Now"},
                    "read": False,
                    "created_at": now.isoformat()
                })
                
                # Log the reminder
                await db.workflow_logs.insert_one({
                    "type": "approval_reminder",
                    "post_id": post["id"],
                    "client_id": post.get("client_id"),
                    "message": "Approval reminder sent to client",
                    "created_at": now.isoformat()
                })


async def schedule_approved_content():
    """Auto-schedule approved content if no date set"""
    now = datetime.now(timezone.utc)
    
    # Find approved posts without scheduled date
    approved_posts = await db.content_posts.find({
        "status": "approved",
        "scheduled_date": {"$exists": False}
    }, {"_id": 0}).to_list(100)
    
    for post in approved_posts:
        # Schedule for optimal time (next day at 12:00 PM)
        next_day = (now + timedelta(days=1)).replace(hour=12, minute=0, second=0, microsecond=0)
        
        await db.content_posts.update_one(
            {"id": post["id"]},
            {"$set": {
                "scheduled_date": next_day.isoformat(),
                "auto_scheduled": True
            }}
        )
        
        # Log the auto-scheduling
        await db.workflow_logs.insert_one({
            "type": "auto_schedule",
            "post_id": post["id"],
            "client_id": post.get("client_id"),
            "message": f"Post auto-scheduled for {next_day.strftime('%Y-%m-%d %H:%M')}",
            "created_at": now.isoformat()
        })


async def check_inactive_clients():
    """Check for clients with no activity and flag them"""
    now = datetime.now(timezone.utc)
    cutoff = (now - timedelta(days=WORKFLOW_CONFIG["inactive_client_days"])).isoformat()
    
    # Get all clients
    clients = await db.users.find({"role": "client"}, {"_id": 0}).to_list(1000)
    
    for client in clients:
        client_id = client.get("id")
        
        # Check for recent activity
        recent_approval = await db.content_posts.find_one({
            "client_id": client_id,
            "approved_at": {"$gte": cutoff}
        })
        
        recent_message = await db.messages.find_one({
            "user_id": client_id,
            "created_at": {"$gte": cutoff}
        })
        
        recent_login = client.get("last_login", "")
        
        is_inactive = (
            not recent_approval and 
            not recent_message and 
            (not recent_login or recent_login < cutoff)
        )
        
        if is_inactive:
            # Check if already flagged
            existing_flag = await db.workflow_logs.find_one({
                "type": "inactive_client",
                "client_id": client_id,
                "created_at": {"$gte": cutoff}
            })
            
            if not existing_flag:
                # Flag the client
                await db.workflow_logs.insert_one({
                    "type": "inactive_client",
                    "client_id": client_id,
                    "message": f"Client inactive for {WORKFLOW_CONFIG['inactive_client_days']}+ days",
                    "created_at": now.isoformat()
                })
                
                # Notify admin
                await db.notifications.insert_one({
                    "id": f"notif-inactive-{client_id}",
                    "user_id": "admin",
                    "type": "warning",
                    "title": "Inactive Client Alert",
                    "message": f"{client.get('business_name', client.get('email'))} has been inactive for {WORKFLOW_CONFIG['inactive_client_days']}+ days",
                    "action": {"tab": "clients", "clientId": client_id, "label": "View Client"},
                    "read": False,
                    "created_at": now.isoformat()
                })


async def process_post_published(post_id: str):
    """Handle workflow when a post is marked as published"""
    now = datetime.now(timezone.utc)
    post = await db.content_posts.find_one({"id": post_id}, {"_id": 0})
    
    if not post:
        return
    
    client_id = post.get("client_id")
    
    # Notify client
    await db.notifications.insert_one({
        "id": f"notif-published-{post_id}",
        "user_id": client_id,
        "type": "success",
        "title": "Content Published!",
        "message": f"'{post.get('title', 'Your post')}' is now live on {post.get('platform', 'social media')}",
        "read": False,
        "created_at": now.isoformat()
    })
    
    # Log
    await db.workflow_logs.insert_one({
        "type": "post_published",
        "post_id": post_id,
        "client_id": client_id,
        "message": "Post published and client notified",
        "created_at": now.isoformat()
    })


# ============== API ENDPOINTS ==============

@router.post("/workflows/run-approvals")
async def run_approval_workflows(background_tasks: BackgroundTasks):
    """Manually trigger approval workflows (for testing or scheduled jobs)"""
    background_tasks.add_task(check_pending_approvals)
    background_tasks.add_task(schedule_approved_content)
    return {"status": "Approval workflows queued"}


@router.post("/workflows/run-all")
async def run_all_workflows(background_tasks: BackgroundTasks):
    """Run all workflow checks"""
    background_tasks.add_task(check_pending_approvals)
    background_tasks.add_task(schedule_approved_content)
    background_tasks.add_task(check_inactive_clients)
    return {"status": "All workflows queued"}


@router.get("/workflows/logs")
async def get_workflow_logs(limit: int = 50):
    """Get recent workflow logs"""
    logs = await db.workflow_logs.find(
        {},
        {"_id": 0}
    ).sort("created_at", -1).limit(limit).to_list(limit)
    return {"logs": logs}


@router.get("/workflows/stats")
async def get_workflow_stats():
    """Get workflow statistics"""
    now = datetime.now(timezone.utc)
    last_24h = (now - timedelta(hours=24)).isoformat()
    last_7d = (now - timedelta(days=7)).isoformat()
    
    # Count by type in last 24h
    auto_approvals_24h = await db.workflow_logs.count_documents({
        "type": "auto_approval",
        "created_at": {"$gte": last_24h}
    })
    
    reminders_24h = await db.workflow_logs.count_documents({
        "type": "approval_reminder",
        "created_at": {"$gte": last_24h}
    })
    
    auto_schedules_7d = await db.workflow_logs.count_documents({
        "type": "auto_schedule",
        "created_at": {"$gte": last_7d}
    })
    
    inactive_flags_7d = await db.workflow_logs.count_documents({
        "type": "inactive_client",
        "created_at": {"$gte": last_7d}
    })
    
    return {
        "last_24h": {
            "auto_approvals": auto_approvals_24h,
            "reminders_sent": reminders_24h
        },
        "last_7d": {
            "auto_schedules": auto_schedules_7d,
            "inactive_client_flags": inactive_flags_7d
        }
    }
