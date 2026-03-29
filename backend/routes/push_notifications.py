# Notifications Routes - Real-time notifications for clients and admins
from fastapi import APIRouter, HTTPException, Depends, BackgroundTasks, WebSocket, WebSocketDisconnect
from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
from datetime import datetime, timezone, timedelta
import uuid
import logging
import json
import os
from enum import Enum

from motor.motor_asyncio import AsyncIOMotorClient
from dotenv import load_dotenv
from pathlib import Path

ROOT_DIR = Path(__file__).parent.parent
load_dotenv(ROOT_DIR / '.env')

logger = logging.getLogger(__name__)

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

router = APIRouter(tags=["Notifications"])

from routes.auth import get_current_user

# ============== NOTIFICATION TYPES ==============

class NotificationType(str, Enum):
    # Achievements & Progress
    ACHIEVEMENT_UNLOCKED = "achievement_unlocked"
    MILESTONE_REACHED = "milestone_reached"
    STREAK_UPDATED = "streak_updated"
    
    # Content
    CONTENT_READY = "content_ready"
    CONTENT_APPROVED = "content_approved"
    CONTENT_PUBLISHED = "content_published"
    APPROVAL_REMINDER = "approval_reminder"
    
    # Billing
    INVOICE_CREATED = "invoice_created"
    PAYMENT_RECEIVED = "payment_received"
    PAYMENT_OVERDUE = "payment_overdue"
    
    # Automation
    UPGRADE_SUGGESTION = "upgrade_suggestion"
    FEATURE_UNLOCKED = "feature_unlocked"
    CHURN_WARNING = "churn_warning"
    
    # System
    WELCOME = "welcome"
    SYSTEM_ALERT = "system_alert"
    NEW_MESSAGE = "new_message"
    PROJECT_UPDATE = "project_update"
    PROJECT_FEEDBACK_REQUIRED = "project_feedback_required"
    PROJECT_COMPLETED = "project_completed"

# Notification templates with icons and colors
NOTIFICATION_TEMPLATES = {
    NotificationType.ACHIEVEMENT_UNLOCKED: {
        "icon": "🏆",
        "color": "yellow",
        "title_template": "Achievement Unlocked!",
        "default_action": "view_achievements"
    },
    NotificationType.MILESTONE_REACHED: {
        "icon": "🎯",
        "color": "purple",
        "title_template": "Milestone Reached!",
        "default_action": "view_progress"
    },
    NotificationType.STREAK_UPDATED: {
        "icon": "🔥",
        "color": "orange",
        "title_template": "Streak Update!",
        "default_action": "view_hub"
    },
    NotificationType.CONTENT_READY: {
        "icon": "✨",
        "color": "pink",
        "title_template": "New Content Ready",
        "default_action": "view_content"
    },
    NotificationType.CONTENT_APPROVED: {
        "icon": "✅",
        "color": "green",
        "title_template": "Content Approved",
        "default_action": "view_content"
    },
    NotificationType.CONTENT_PUBLISHED: {
        "icon": "🚀",
        "color": "blue",
        "title_template": "Content Published!",
        "default_action": "view_content"
    },
    NotificationType.APPROVAL_REMINDER: {
        "icon": "⏰",
        "color": "yellow",
        "title_template": "Approval Reminder",
        "default_action": "view_content"
    },
    NotificationType.INVOICE_CREATED: {
        "icon": "📄",
        "color": "blue",
        "title_template": "New Invoice",
        "default_action": "view_billing"
    },
    NotificationType.PAYMENT_RECEIVED: {
        "icon": "💳",
        "color": "green",
        "title_template": "Payment Received",
        "default_action": "view_billing"
    },
    NotificationType.PAYMENT_OVERDUE: {
        "icon": "⚠️",
        "color": "red",
        "title_template": "Payment Overdue",
        "default_action": "view_billing"
    },
    NotificationType.UPGRADE_SUGGESTION: {
        "icon": "⬆️",
        "color": "purple",
        "title_template": "Upgrade Available",
        "default_action": "view_upgrade"
    },
    NotificationType.FEATURE_UNLOCKED: {
        "icon": "🔓",
        "color": "green",
        "title_template": "Feature Unlocked!",
        "default_action": "view_features"
    },
    NotificationType.CHURN_WARNING: {
        "icon": "💔",
        "color": "red",
        "title_template": "We Miss You!",
        "default_action": "view_hub"
    },
    NotificationType.WELCOME: {
        "icon": "👋",
        "color": "primary",
        "title_template": "Welcome to SWAVE!",
        "default_action": "view_hub"
    },
    NotificationType.SYSTEM_ALERT: {
        "icon": "ℹ️",
        "color": "gray",
        "title_template": "System Update",
        "default_action": None
    },
    NotificationType.NEW_MESSAGE: {
        "icon": "💬",
        "color": "blue",
        "title_template": "New Message",
        "default_action": "view_support"
    },
    NotificationType.PROJECT_UPDATE: {
        "icon": "🛠️",
        "color": "blue",
        "title_template": "Project Update",
        "default_action": "view_projects"
    },
    NotificationType.PROJECT_FEEDBACK_REQUIRED: {
        "icon": "📝",
        "color": "orange",
        "title_template": "Feedback Required",
        "default_action": "view_projects"
    },
    NotificationType.PROJECT_COMPLETED: {
        "icon": "🎉",
        "color": "green",
        "title_template": "Project Complete",
        "default_action": "view_projects"
    }
}

# ============== MODELS ==============

class NotificationCreate(BaseModel):
    type: str
    title: Optional[str] = None
    message: str
    data: Optional[Dict[str, Any]] = None
    action_url: Optional[str] = None
    priority: str = "normal"  # low, normal, high, urgent

class NotificationUpdate(BaseModel):
    read: Optional[bool] = None
    dismissed: Optional[bool] = None

class BulkNotificationCreate(BaseModel):
    user_ids: List[str]
    type: str
    title: str
    message: str
    data: Optional[Dict[str, Any]] = None

# ============== WEBSOCKET CONNECTION MANAGER ==============

class ConnectionManager:
    def __init__(self):
        self.active_connections: Dict[str, List[WebSocket]] = {}
    
    async def connect(self, websocket: WebSocket, user_id: str):
        await websocket.accept()
        if user_id not in self.active_connections:
            self.active_connections[user_id] = []
        self.active_connections[user_id].append(websocket)
        logger.info(f"WebSocket connected for user {user_id}")
    
    def disconnect(self, websocket: WebSocket, user_id: str):
        if user_id in self.active_connections:
            self.active_connections[user_id].remove(websocket)
            if not self.active_connections[user_id]:
                del self.active_connections[user_id]
        logger.info(f"WebSocket disconnected for user {user_id}")
    
    async def send_to_user(self, user_id: str, message: Dict):
        if user_id in self.active_connections:
            for connection in self.active_connections[user_id]:
                try:
                    await connection.send_json(message)
                except Exception as e:
                    logger.error(f"Failed to send WebSocket message: {e}")
    
    async def broadcast_to_admins(self, message: Dict):
        # Get all admin user IDs
        admins = await db.users.find({"is_admin": True}, {"id": 1}).to_list(100)
        for admin in admins:
            await self.send_to_user(admin["id"], message)

manager = ConnectionManager()

# ============== HELPER FUNCTIONS ==============

async def create_notification(
    user_id: str,
    notification_type: str,
    message: str,
    title: Optional[str] = None,
    data: Optional[Dict] = None,
    action_url: Optional[str] = None,
    action: Optional[str] = None,
    priority: str = "normal"
) -> Dict:
    """Create a notification and optionally send via WebSocket"""
    template = NOTIFICATION_TEMPLATES.get(notification_type, {})
    
    notification = {
        "id": str(uuid.uuid4()),
        "user_id": user_id,
        "type": notification_type,
        "icon": template.get("icon", "📬"),
        "color": template.get("color", "gray"),
        "title": title or template.get("title_template", "Notification"),
        "message": message,
        "data": data or {},
        "action_url": action_url,
        "action": action if action is not None else template.get("default_action"),
        "priority": priority,
        "read": False,
        "dismissed": False,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.notifications.insert_one(notification)
    notification.pop("_id", None)
    
    # Try to send via WebSocket
    try:
        await manager.send_to_user(user_id, {
            "type": "new_notification",
            "notification": notification
        })
    except Exception as e:
        logger.warning(f"Could not send real-time notification: {e}")
    
    return notification

async def create_admin_notification(
    notification_type: str,
    message: str,
    title: Optional[str] = None,
    client_id: Optional[str] = None,
    data: Optional[Dict] = None,
    priority: str = "normal"
) -> List[Dict]:
    """Create notification for all admins"""
    admins = await db.users.find({"is_admin": True}, {"id": 1}).to_list(100)
    notifications = []
    
    for admin in admins:
        notif = await create_notification(
            user_id=admin["id"],
            notification_type=notification_type,
            message=message,
            title=title,
            data={**(data or {}), "client_id": client_id} if client_id else data,
            priority=priority
        )
        notifications.append(notif)
    
    return notifications

# ============== CLIENT ROUTES ==============

@router.get("/notifications")
async def get_notifications(
    current_user: dict = Depends(get_current_user),
    unread_only: bool = False,
    limit: int = 50
):
    """Get notifications for current user"""
    query = {
        "user_id": current_user["id"],
        "dismissed": {"$ne": True}
    }
    if unread_only:
        query["read"] = False
    
    notifications = await db.notifications.find(
        query, {"_id": 0}
    ).sort("created_at", -1).limit(limit).to_list(limit)
    
    unread_count = await db.notifications.count_documents({
        "user_id": current_user["id"],
        "read": False,
        "dismissed": {"$ne": True}
    })
    
    return {
        "notifications": notifications,
        "unread_count": unread_count,
        "total": len(notifications)
    }

@router.post("/notifications/{notification_id}/read")
async def mark_notification_read(
    notification_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Mark a notification as read"""
    result = await db.notifications.update_one(
        {"id": notification_id, "user_id": current_user["id"]},
        {"$set": {"read": True, "read_at": datetime.now(timezone.utc).isoformat()}}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Notification not found")
    
    return {"status": "marked_read"}

@router.post("/notifications/{notification_id}/dismiss")
async def dismiss_notification(
    notification_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Dismiss a notification"""
    result = await db.notifications.update_one(
        {"id": notification_id, "user_id": current_user["id"]},
        {"$set": {"dismissed": True, "dismissed_at": datetime.now(timezone.utc).isoformat()}}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Notification not found")
    
    return {"status": "dismissed"}

@router.post("/notifications/read-all")
async def mark_all_read(current_user: dict = Depends(get_current_user)):
    """Mark all notifications as read"""
    result = await db.notifications.update_many(
        {"user_id": current_user["id"], "read": False},
        {"$set": {"read": True, "read_at": datetime.now(timezone.utc).isoformat()}}
    )
    
    return {"status": "marked_all_read", "count": result.modified_count}

@router.delete("/notifications/clear-all")
async def clear_all_notifications(current_user: dict = Depends(get_current_user)):
    """Clear all notifications (dismiss all)"""
    result = await db.notifications.update_many(
        {"user_id": current_user["id"]},
        {"$set": {"dismissed": True, "dismissed_at": datetime.now(timezone.utc).isoformat()}}
    )
    
    return {"status": "cleared", "count": result.modified_count}

# ============== ADMIN ROUTES ==============

async def require_admin(current_user: dict = Depends(get_current_user)):
    if not current_user.get("is_admin"):
        raise HTTPException(status_code=403, detail="Admin access required")
    return current_user

@router.post("/admin/notifications/send")
async def send_notification(
    notification: NotificationCreate,
    user_id: str,
    admin: dict = Depends(require_admin)
):
    """Admin: Send notification to specific user"""
    notif = await create_notification(
        user_id=user_id,
        notification_type=notification.type,
        message=notification.message,
        title=notification.title,
        data=notification.data,
        action_url=notification.action_url,
        priority=notification.priority
    )
    
    return {"status": "sent", "notification": notif}

@router.post("/admin/notifications/broadcast")
async def broadcast_notification(
    notification: BulkNotificationCreate,
    admin: dict = Depends(require_admin)
):
    """Admin: Broadcast notification to multiple users"""
    notifications = []
    
    for user_id in notification.user_ids:
        notif = await create_notification(
            user_id=user_id,
            notification_type=notification.type,
            message=notification.message,
            title=notification.title,
            data=notification.data
        )
        notifications.append(notif)
    
    return {
        "status": "broadcast_complete",
        "sent_count": len(notifications)
    }

@router.post("/admin/notifications/broadcast-all-clients")
async def broadcast_to_all_clients(
    notification: NotificationCreate,
    admin: dict = Depends(require_admin)
):
    """Admin: Broadcast notification to all clients"""
    clients = await db.users.find(
        {"role": "client"},
        {"id": 1}
    ).to_list(1000)
    
    notifications = []
    for client in clients:
        notif = await create_notification(
            user_id=client["id"],
            notification_type=notification.type,
            message=notification.message,
            title=notification.title,
            data=notification.data
        )
        notifications.append(notif)
    
    return {
        "status": "broadcast_complete",
        "sent_count": len(notifications)
    }

# ============== WEBSOCKET ENDPOINT ==============

@router.websocket("/ws/notifications/{user_id}")
async def websocket_notifications(websocket: WebSocket, user_id: str):
    """WebSocket endpoint for real-time notifications"""
    await manager.connect(websocket, user_id)
    
    try:
        # Send unread count on connect
        unread_count = await db.notifications.count_documents({
            "user_id": user_id,
            "read": False,
            "dismissed": {"$ne": True}
        })
        await websocket.send_json({
            "type": "connection_established",
            "unread_count": unread_count
        })
        
        # Keep connection alive
        while True:
            data = await websocket.receive_text()
            
            # Handle ping/pong
            if data == "ping":
                await websocket.send_text("pong")
            
            # Handle mark read via WebSocket
            elif data.startswith("read:"):
                notification_id = data.split(":")[1]
                await db.notifications.update_one(
                    {"id": notification_id, "user_id": user_id},
                    {"$set": {"read": True}}
                )
                await websocket.send_json({"type": "marked_read", "id": notification_id})
                
    except WebSocketDisconnect:
        manager.disconnect(websocket, user_id)
    except Exception as e:
        logger.error(f"WebSocket error: {e}")
        manager.disconnect(websocket, user_id)

# ============== HELPER: TRIGGER NOTIFICATIONS FROM AUTOMATIONS ==============

async def trigger_automation_notification(
    client_id: str,
    action_type: str,
    template: str,
    rule_name: str,
    additional_data: Optional[Dict] = None
):
    """Triggered by automation rules to send appropriate notifications"""
    
    # Get client info
    client = await db.users.find_one({"id": client_id}, {"_id": 0, "business_name": 1, "email": 1})
    client_name = client.get("business_name", "Client") if client else "Client"
    
    notification_map = {
        "upgrade_growth": {
            "type": NotificationType.UPGRADE_SUGGESTION,
            "title": "Ready to Grow?",
            "message": "You're using most of your post limit! Upgrade to Growth for more content and video features."
        },
        "upgrade_scale": {
            "type": NotificationType.UPGRADE_SUGGESTION,
            "title": "Scale Your Success",
            "message": "You're maximizing your Growth plan! Scale plan gives you unlimited posts and priority support."
        },
        "re_engagement": {
            "type": NotificationType.CHURN_WARNING,
            "title": "We Miss You!",
            "message": "It's been a while since you logged in. Check out your latest content waiting for approval!"
        },
        "approve_content": {
            "type": NotificationType.APPROVAL_REMINDER,
            "title": "Content Waiting",
            "message": "You have content ready for your review. Approve it to keep your social media active!"
        },
        "website_upsell": {
            "type": NotificationType.FEATURE_UNLOCKED,
            "title": "Website Opportunity",
            "message": "A professional website can boost your brand. Let us build one for you!"
        },
        "app_upsell": {
            "type": NotificationType.FEATURE_UNLOCKED,
            "title": "App Development",
            "message": "Ready to take your business mobile? We can build a custom app for you."
        }
    }
    
    config = notification_map.get(template)
    if config:
        await create_notification(
            user_id=client_id,
            notification_type=config["type"],
            title=config["title"],
            message=config["message"],
            data={
                "rule_name": rule_name,
                "template": template,
                **(additional_data or {})
            }
        )
    
    # Also notify admins for certain templates
    admin_templates = ["upgrade_growth", "upgrade_scale", "re_engagement"]
    if template in admin_templates:
        await create_admin_notification(
            notification_type="system_alert",
            title=f"Automation: {rule_name}",
            message=f"Triggered for {client_name}",
            client_id=client_id,
            data={"template": template}
        )
