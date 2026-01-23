# Automations Routes - Rule engine for automated actions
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

router = APIRouter(tags=["Automations"])

from routes.auth import get_current_user
from routes.push_notifications import create_notification, create_admin_notification, trigger_automation_notification, NotificationType

async def require_admin(current_user: dict = Depends(get_current_user)):
    if not current_user.get("is_admin"):
        raise HTTPException(status_code=403, detail="Admin access required")
    return current_user

# ============== MODELS ==============

class RuleCondition(BaseModel):
    field: str  # e.g., "post_usage_percent", "days_since_login"
    operator: str  # =, !=, >, >=, <, <=, in, not_in
    value: Any

class RuleAction(BaseModel):
    type: str  # flag_client, show_banner, send_email, notify_admin
    template: Optional[str] = None
    payload: Optional[Dict[str, Any]] = None

class AutomationRuleCreate(BaseModel):
    name: str
    description: Optional[str] = None
    category: str  # upgrade, billing, churn, upsell, engagement
    trigger_type: str  # post_usage, payment_failed, login_inactive, etc.
    conditions: List[RuleCondition]
    actions: List[RuleAction]
    priority: str = "medium"
    cooldown_days: int = 30
    is_active: bool = True

class AutomationRuleUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    conditions: Optional[List[RuleCondition]] = None
    actions: Optional[List[RuleAction]] = None
    priority: Optional[str] = None
    cooldown_days: Optional[int] = None
    is_active: Optional[bool] = None

# ============== DEFAULT RULES ==============

DEFAULT_RULES = [
    {
        "name": "Starter to Growth - Post Usage",
        "description": "Suggest upgrade when starter client uses 80%+ of post limit",
        "category": "upgrade",
        "trigger_type": "post_usage",
        "conditions": [
            {"field": "tier", "operator": "=", "value": "starter"},
            {"field": "post_usage_percent", "operator": ">=", "value": 80}
        ],
        "actions": [
            {"type": "flag_client", "payload": {"flag": "upgrade_opportunity"}},
            {"type": "show_banner", "template": "upgrade_growth"},
            {"type": "notify_admin", "template": "client_upgrade_ready"}
        ],
        "priority": "high",
        "cooldown_days": 30
    },
    {
        "name": "Growth to Scale - High Usage",
        "description": "Suggest Scale when Growth client maxes out",
        "category": "upgrade",
        "trigger_type": "post_usage",
        "conditions": [
            {"field": "tier", "operator": "=", "value": "growth"},
            {"field": "post_usage_percent", "operator": ">=", "value": 90}
        ],
        "actions": [
            {"type": "flag_client", "payload": {"flag": "upgrade_opportunity"}},
            {"type": "show_banner", "template": "upgrade_scale"},
            {"type": "notify_admin", "template": "client_upgrade_ready"}
        ],
        "priority": "high",
        "cooldown_days": 30
    },
    {
        "name": "Churn Risk - Inactive Login",
        "description": "Flag churn risk when client hasn't logged in for 14+ days",
        "category": "churn",
        "trigger_type": "login_inactive",
        "conditions": [
            {"field": "days_since_login", "operator": ">=", "value": 14}
        ],
        "actions": [
            {"type": "flag_client", "payload": {"flag": "churn_risk", "level": "medium"}},
            {"type": "send_email", "template": "re_engagement"},
            {"type": "notify_admin", "template": "client_inactive"}
        ],
        "priority": "high",
        "cooldown_days": 7
    },
    {
        "name": "Churn Risk - Critical",
        "description": "Critical churn risk after 21+ days inactive",
        "category": "churn",
        "trigger_type": "login_inactive",
        "conditions": [
            {"field": "days_since_login", "operator": ">=", "value": 21}
        ],
        "actions": [
            {"type": "flag_client", "payload": {"flag": "churn_risk", "level": "critical"}},
            {"type": "notify_admin", "template": "urgent_churn_risk"},
            {"type": "create_task", "payload": {"type": "call", "priority": "urgent"}}
        ],
        "priority": "high",
        "cooldown_days": 3
    },
    {
        "name": "Payment Overdue",
        "description": "Handle overdue payments",
        "category": "billing",
        "trigger_type": "payment_overdue",
        "conditions": [
            {"field": "days_overdue", "operator": ">=", "value": 7}
        ],
        "actions": [
            {"type": "send_email", "template": "payment_reminder"},
            {"type": "notify_admin", "template": "payment_overdue"}
        ],
        "priority": "high",
        "cooldown_days": 3
    },
    {
        "name": "Website Upsell",
        "description": "Suggest website when client has none",
        "category": "upsell",
        "trigger_type": "no_website",
        "conditions": [
            {"field": "has_website", "operator": "=", "value": False},
            {"field": "wants_website", "operator": "=", "value": True}
        ],
        "actions": [
            {"type": "show_banner", "template": "website_upsell"},
            {"type": "flag_client", "payload": {"flag": "website_opportunity"}}
        ],
        "priority": "medium",
        "cooldown_days": 14
    },
    {
        "name": "App Upsell - Automation Critical",
        "description": "Suggest app when automation is critical",
        "category": "upsell",
        "trigger_type": "automation_level",
        "conditions": [
            {"field": "automation_importance", "operator": "=", "value": "critical"},
            {"field": "has_app", "operator": "=", "value": False}
        ],
        "actions": [
            {"type": "show_banner", "template": "app_upsell"},
            {"type": "flag_client", "payload": {"flag": "app_opportunity"}}
        ],
        "priority": "medium",
        "cooldown_days": 14
    },
    {
        "name": "Approval Reminder",
        "description": "Remind clients about pending approvals",
        "category": "engagement",
        "trigger_type": "pending_approval",
        "conditions": [
            {"field": "pending_approvals", "operator": ">=", "value": 3}
        ],
        "actions": [
            {"type": "send_email", "template": "approval_reminder"},
            {"type": "show_banner", "template": "approve_content"}
        ],
        "priority": "medium",
        "cooldown_days": 2
    }
]

# ============== ROUTES ==============

@router.get("/automations/rules")
async def list_automation_rules(admin: dict = Depends(require_admin)):
    """List all automation rules"""
    rules = await db.automation_rules.find({}, {"_id": 0}).to_list(100)
    
    # If no rules exist, seed with defaults
    if not rules:
        now = datetime.now(timezone.utc).isoformat()
        for rule in DEFAULT_RULES:
            rule["id"] = str(uuid.uuid4())
            rule["is_active"] = True
            rule["times_triggered"] = 0
            rule["last_triggered_at"] = None
            rule["created_at"] = now
            rule["updated_at"] = now
            await db.automation_rules.insert_one(rule)
        
        rules = await db.automation_rules.find({}, {"_id": 0}).to_list(100)
    
    return {"rules": rules, "total": len(rules)}

@router.get("/automations/rules/{rule_id}")
async def get_automation_rule(rule_id: str, admin: dict = Depends(require_admin)):
    """Get single automation rule"""
    rule = await db.automation_rules.find_one({"id": rule_id}, {"_id": 0})
    if not rule:
        raise HTTPException(status_code=404, detail="Rule not found")
    
    # Get recent events for this rule
    events = await db.automation_events.find(
        {"rule_id": rule_id},
        {"_id": 0}
    ).sort("triggered_at", -1).limit(10).to_list(10)
    
    rule["recent_events"] = events
    return rule

@router.post("/automations/rules")
async def create_automation_rule(rule_data: AutomationRuleCreate, admin: dict = Depends(require_admin)):
    """Create a new automation rule"""
    now = datetime.now(timezone.utc).isoformat()
    
    rule = {
        "id": str(uuid.uuid4()),
        "name": rule_data.name,
        "description": rule_data.description,
        "category": rule_data.category,
        "trigger_type": rule_data.trigger_type,
        "conditions": [c.dict() for c in rule_data.conditions],
        "actions": [a.dict() for a in rule_data.actions],
        "priority": rule_data.priority,
        "cooldown_days": rule_data.cooldown_days,
        "is_active": rule_data.is_active,
        "times_triggered": 0,
        "last_triggered_at": None,
        "created_at": now,
        "updated_at": now
    }
    
    await db.automation_rules.insert_one(rule)
    rule.pop("_id", None)
    
    return {"status": "created", "rule": rule}

@router.patch("/automations/rules/{rule_id}")
async def update_automation_rule(rule_id: str, updates: AutomationRuleUpdate, admin: dict = Depends(require_admin)):
    """Update an automation rule"""
    rule = await db.automation_rules.find_one({"id": rule_id})
    if not rule:
        raise HTTPException(status_code=404, detail="Rule not found")
    
    update_data = {k: v for k, v in updates.dict().items() if v is not None}
    if "conditions" in update_data:
        update_data["conditions"] = [c.dict() if hasattr(c, 'dict') else c for c in update_data["conditions"]]
    if "actions" in update_data:
        update_data["actions"] = [a.dict() if hasattr(a, 'dict') else a for a in update_data["actions"]]
    
    update_data["updated_at"] = datetime.now(timezone.utc).isoformat()
    
    await db.automation_rules.update_one({"id": rule_id}, {"$set": update_data})
    
    return {"status": "updated", "rule_id": rule_id}

@router.delete("/automations/rules/{rule_id}")
async def delete_automation_rule(rule_id: str, admin: dict = Depends(require_admin)):
    """Delete an automation rule"""
    result = await db.automation_rules.delete_one({"id": rule_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Rule not found")
    
    return {"status": "deleted", "rule_id": rule_id}

@router.post("/automations/rules/{rule_id}/toggle")
async def toggle_automation_rule(rule_id: str, admin: dict = Depends(require_admin)):
    """Toggle rule active/inactive"""
    rule = await db.automation_rules.find_one({"id": rule_id})
    if not rule:
        raise HTTPException(status_code=404, detail="Rule not found")
    
    new_status = not rule.get("is_active", True)
    await db.automation_rules.update_one(
        {"id": rule_id},
        {"$set": {"is_active": new_status, "updated_at": datetime.now(timezone.utc).isoformat()}}
    )
    
    return {"status": "toggled", "is_active": new_status}

# ============== RULE EVALUATION ==============

async def evaluate_conditions(conditions: List[Dict], client_data: Dict) -> bool:
    """Evaluate if all conditions are met for a client"""
    for condition in conditions:
        field = condition.get("field")
        operator = condition.get("operator")
        value = condition.get("value")
        
        client_value = client_data.get(field)
        
        if operator == "=" and client_value != value:
            return False
        elif operator == "!=" and client_value == value:
            return False
        elif operator == ">" and (client_value is None or client_value <= value):
            return False
        elif operator == ">=" and (client_value is None or client_value < value):
            return False
        elif operator == "<" and (client_value is None or client_value >= value):
            return False
        elif operator == "<=" and (client_value is None or client_value > value):
            return False
        elif operator == "in" and client_value not in value:
            return False
        elif operator == "not_in" and client_value in value:
            return False
    
    return True

async def execute_actions(actions: List[Dict], client: Dict, rule: Dict):
    """Execute automation actions with integrated notification system"""
    executed = []
    
    for action in actions:
        action_type = action.get("type")
        template = action.get("template")
        payload = action.get("payload", {})
        
        try:
            if action_type == "flag_client":
                flag_name = payload.get("flag")
                flag_level = payload.get("level", "medium")
                await db.users.update_one(
                    {"id": client["id"]},
                    {"$set": {
                        f"flags.{flag_name}": True,
                        f"flags.{flag_name}_level": flag_level,
                        "updated_at": datetime.now(timezone.utc).isoformat()
                    }}
                )
                executed.append(f"flag_client:{flag_name}")
                
            elif action_type == "show_banner":
                # Use integrated notification system
                await trigger_automation_notification(
                    client_id=client["id"],
                    action_type=action_type,
                    template=template,
                    rule_name=rule["name"],
                    additional_data={"rule_id": rule["id"]}
                )
                executed.append(f"show_banner:{template}")
                
            elif action_type == "send_notification":
                # Direct notification to client
                await trigger_automation_notification(
                    client_id=client["id"],
                    action_type=action_type,
                    template=template,
                    rule_name=rule["name"],
                    additional_data=payload
                )
                executed.append(f"send_notification:{template}")
                
            elif action_type == "notify_admin":
                # Notify all admins via the notification system
                await create_admin_notification(
                    notification_type="system_alert",
                    title=f"Automation: {rule['name']}",
                    message=f"Triggered for {client.get('business_name', 'Unknown Client')}",
                    client_id=client["id"],
                    data={
                        "rule_id": rule["id"],
                        "template": template,
                        "trigger_type": rule.get("trigger_type")
                    },
                    priority="high" if rule.get("priority") == "high" else "normal"
                )
                executed.append("notify_admin")
                
            elif action_type == "create_task":
                await db.tasks.insert_one({
                    "id": str(uuid.uuid4()),
                    "client_id": client["id"],
                    "title": f"Follow up: {rule['name']}",
                    "description": f"Auto-generated task for {client.get('business_name')}",
                    "type": payload.get("type", "general"),
                    "priority": payload.get("priority", "medium"),
                    "status": "pending",
                    "rule_id": rule["id"],
                    "created_at": datetime.now(timezone.utc).isoformat()
                })
                executed.append(f"create_task:{payload.get('type')}")
                
            elif action_type == "send_email":
                # Email action - log but note it may fail due to Resend domain issue
                logger.info(f"Email action triggered for {client.get('email')} - template: {template}")
                # Store email intent for manual follow-up if automated email fails
                await db.pending_emails.insert_one({
                    "id": str(uuid.uuid4()),
                    "client_id": client["id"],
                    "client_email": client.get("email"),
                    "template": template,
                    "rule_id": rule["id"],
                    "rule_name": rule["name"],
                    "status": "pending",
                    "created_at": datetime.now(timezone.utc).isoformat()
                })
                executed.append(f"send_email:{template}")
                
            elif action_type == "lock_feature":
                feature_name = payload.get("feature")
                await db.users.update_one(
                    {"id": client["id"]},
                    {"$set": {
                        f"locked_features.{feature_name}": True,
                        "updated_at": datetime.now(timezone.utc).isoformat()
                    }}
                )
                # Notify client about locked feature
                await create_notification(
                    user_id=client["id"],
                    notification_type=NotificationType.SYSTEM_ALERT,
                    title="Feature Access Changed",
                    message=f"Access to {feature_name} has been restricted. Contact support for assistance.",
                    priority="high"
                )
                executed.append(f"lock_feature:{feature_name}")
                
            elif action_type == "suggest_upgrade":
                target_tier = payload.get("target_tier", "growth")
                # Create upgrade suggestion notification
                await create_notification(
                    user_id=client["id"],
                    notification_type=NotificationType.UPGRADE_SUGGESTION,
                    title="Upgrade Opportunity",
                    message=f"You're doing great! Consider upgrading to {target_tier.capitalize()} for more features.",
                    data={
                        "target_tier": target_tier,
                        "rule_id": rule["id"]
                    },
                    action_url="/client?tab=billing"
                )
                executed.append(f"suggest_upgrade:{target_tier}")
                
        except Exception as e:
            logger.error(f"Failed to execute action {action_type}: {e}")
    
    return executed

@router.post("/automations/run")
async def run_automations(
    background_tasks: BackgroundTasks,
    admin: dict = Depends(require_admin),
    rule_id: Optional[str] = None
):
    """Manually trigger automation evaluation"""
    # Get active rules
    query = {"is_active": True}
    if rule_id:
        query["id"] = rule_id
    
    rules = await db.automation_rules.find(query, {"_id": 0}).to_list(100)
    
    # Get all clients
    clients = await db.users.find({"role": "client"}, {"_id": 0, "password_hash": 0}).to_list(1000)
    
    now = datetime.now(timezone.utc)
    start_of_month = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    
    results = {"triggered": [], "skipped": [], "errors": []}
    
    for client in clients:
        # Enrich client data with computed fields
        client_id = client.get("id")
        
        # Post usage
        tier_limits = {"starter": 12, "growth": 30, "scale": 50}
        post_limit = tier_limits.get(client.get("tier", "starter"), 12)
        posts_this_month = await db.content_posts.count_documents({
            "client_id": client_id,
            "created_at": {"$gte": start_of_month.isoformat()}
        })
        client["post_usage_percent"] = round((posts_this_month / max(post_limit, 1)) * 100, 1)
        
        # Days since login
        last_login = client.get("last_login_at")
        if last_login:
            if isinstance(last_login, str):
                last_login = datetime.fromisoformat(last_login.replace('Z', '+00:00'))
            client["days_since_login"] = (now - last_login).days
        else:
            client["days_since_login"] = 999
        
        # Pending approvals
        pending = await db.content_posts.count_documents({
            "client_id": client_id,
            "status": "pending_review"
        })
        client["pending_approvals"] = pending
        
        # Evaluate each rule
        for rule in rules:
            # Check cooldown
            last_event = await db.automation_events.find_one({
                "rule_id": rule["id"],
                "client_id": client_id
            }, sort=[("triggered_at", -1)])
            
            if last_event:
                cooldown_days = rule.get("cooldown_days", 30)
                triggered_at = last_event.get("triggered_at")
                if isinstance(triggered_at, str):
                    triggered_at = datetime.fromisoformat(triggered_at.replace('Z', '+00:00'))
                if (now - triggered_at).days < cooldown_days:
                    continue  # Still in cooldown
            
            # Evaluate conditions
            if await evaluate_conditions(rule.get("conditions", []), client):
                # Execute actions
                actions_taken = await execute_actions(rule.get("actions", []), client, rule)
                
                # Log event
                await db.automation_events.insert_one({
                    "id": str(uuid.uuid4()),
                    "rule_id": rule["id"],
                    "client_id": client_id,
                    "trigger_data": {
                        "post_usage_percent": client.get("post_usage_percent"),
                        "days_since_login": client.get("days_since_login"),
                        "tier": client.get("tier")
                    },
                    "actions_taken": actions_taken,
                    "status": "success",
                    "triggered_at": now.isoformat()
                })
                
                # Update rule stats
                await db.automation_rules.update_one(
                    {"id": rule["id"]},
                    {
                        "$inc": {"times_triggered": 1},
                        "$set": {"last_triggered_at": now.isoformat()}
                    }
                )
                
                results["triggered"].append({
                    "rule": rule["name"],
                    "client": client.get("business_name"),
                    "actions": actions_taken
                })
    
    return {
        "status": "completed",
        "results": results,
        "summary": {
            "rules_evaluated": len(rules),
            "clients_evaluated": len(clients),
            "triggers_fired": len(results["triggered"])
        }
    }

@router.get("/automations/events")
async def list_automation_events(
    admin: dict = Depends(require_admin),
    rule_id: Optional[str] = None,
    client_id: Optional[str] = None,
    limit: int = 50
):
    """List automation events/logs"""
    query = {}
    if rule_id:
        query["rule_id"] = rule_id
    if client_id:
        query["client_id"] = client_id
    
    events = await db.automation_events.find(query, {"_id": 0}).sort("triggered_at", -1).limit(limit).to_list(limit)
    
    # Enrich with names
    for event in events:
        rule = await db.automation_rules.find_one({"id": event.get("rule_id")}, {"name": 1})
        event["rule_name"] = rule.get("name") if rule else "Unknown"
        
        client = await db.users.find_one({"id": event.get("client_id")}, {"business_name": 1})
        event["client_name"] = client.get("business_name") if client else "Unknown"
    
    return {"events": events, "total": len(events)}
