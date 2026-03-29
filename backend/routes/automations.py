# Automations Routes - Rule engine for automated actions
from fastapi import APIRouter, HTTPException, Depends, BackgroundTasks
from pydantic import BaseModel
from datetime import datetime, timezone, timedelta
from typing import Optional, List, Dict, Any
import uuid
import logging
import asyncio

from motor.motor_asyncio import AsyncIOMotorClient
from dotenv import load_dotenv
from pathlib import Path
import os
import resend

ROOT_DIR = Path(__file__).parent.parent
load_dotenv(ROOT_DIR / '.env')

logger = logging.getLogger(__name__)

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

router = APIRouter(tags=["Automations"])

from routes.auth import get_current_user
from routes.push_notifications import create_notification, create_admin_notification, trigger_automation_notification, NotificationType
from shared.project_workflow import normalize_project_document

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


class ApprovalReminderSettingsUpdate(BaseModel):
    enabled: bool
    reminder_hours: List[int]
    in_app_enabled: bool
    email_enabled: bool
    remind_client: bool
    remind_admin: bool
    monitor_projects: bool
    monitor_content: bool
    monitor_proposals: bool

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

DEFAULT_APPROVAL_REMINDER_SETTINGS = {
    "type": "approval_reminder_settings",
    "enabled": True,
    "reminder_hours": [24, 72, 168],
    "in_app_enabled": True,
    "email_enabled": True,
    "remind_client": True,
    "remind_admin": True,
    "monitor_projects": True,
    "monitor_content": True,
    "monitor_proposals": True,
}

CLIENT_PROJECT_REVIEW_STAGES = {"review_revisions", "final_approval"}


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def parse_datetime(value: Optional[str]) -> Optional[datetime]:
    if not value:
        return None
    if isinstance(value, datetime):
        return value if value.tzinfo else value.replace(tzinfo=timezone.utc)
    try:
        return datetime.fromisoformat(str(value).replace('Z', '+00:00'))
    except Exception:
        return None


async def get_approval_reminder_settings() -> Dict[str, Any]:
    settings = await db.automation_settings.find_one({"type": "approval_reminder_settings"}, {"_id": 0})
    if not settings:
        settings = {**DEFAULT_APPROVAL_REMINDER_SETTINGS, "created_at": now_iso(), "updated_at": now_iso()}
        await db.automation_settings.insert_one(settings)
        settings.pop("_id", None)
    settings["reminder_hours"] = sorted({max(1, int(value)) for value in settings.get("reminder_hours", [24, 72, 168])})
    return settings


async def send_resend_email(recipient_email: str, subject: str, html_content: str) -> bool:
    resend_api_key = os.environ.get("RESEND_API_KEY")
    sender_email = os.environ.get("SENDER_EMAIL")

    if not resend_api_key or not sender_email:
      return False

    resend.api_key = resend_api_key
    params = {
        "from": sender_email,
        "to": [recipient_email],
        "subject": subject,
        "html": html_content,
    }

    try:
        await asyncio.to_thread(resend.Emails.send, params)
        return True
    except Exception as exc:
        logger.error(f"Failed to send Resend email: {exc}")
        return False


def build_email_shell(title: str, body_html: str, accent: str = "#7B61FF") -> str:
    return f"""
    <html>
      <body style="margin:0;padding:32px;background:#0b1020;font-family:Arial,sans-serif;color:#ffffff;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:640px;margin:0 auto;background:#131a2b;border:1px solid rgba(255,255,255,0.08);border-radius:20px;overflow:hidden;">
          <tr>
            <td style="padding:28px 32px;background:linear-gradient(135deg,{accent},#111827);">
              <p style="margin:0;font-size:12px;letter-spacing:0.18em;text-transform:uppercase;color:#d1d5db;">SWAVE Automation</p>
              <h1 style="margin:12px 0 0;font-size:28px;line-height:1.2;color:#ffffff;">{title}</h1>
            </td>
          </tr>
          <tr>
            <td style="padding:32px;line-height:1.7;color:#d1d5db;font-size:15px;">
              {body_html}
            </td>
          </tr>
        </table>
      </body>
    </html>
    """


def render_automation_email(template: str, client: Dict[str, Any], rule_name: str, payload: Optional[Dict[str, Any]] = None) -> Dict[str, str]:
    payload = payload or {}
    client_name = client.get("name") or client.get("business_name") or "there"

    if template == "re_engagement":
        return {
            "subject": "We’d love to help you get momentum back",
            "html": build_email_shell(
                "Let’s get back in motion",
                f"<p>Hi {client_name},</p><p>It looks like things have been quiet inside your SWAVE workspace. If you need help, direction, or a next step, we’re ready to jump in.</p><p>Log in to review your latest updates and pending items.</p>",
                "#2563EB",
            ),
        }
    if template == "payment_reminder":
        return {
            "subject": "Friendly reminder about your SWAVE billing",
            "html": build_email_shell(
                "Billing reminder",
                f"<p>Hi {client_name},</p><p>This is a friendly reminder that there is billing activity that needs your attention in SWAVE.</p><p>Please review your billing tab to keep delivery moving smoothly.</p>",
                "#10B981",
            ),
        }
    if template == "approval_reminder":
        return {
            "subject": "You have approvals waiting in SWAVE",
            "html": build_email_shell(
                "Approval reminder",
                f"<p>Hi {client_name},</p><p>You have items waiting for review in SWAVE. A quick approval or feedback reply helps keep delivery on schedule.</p><p>Please check your dashboard when you have a moment.</p>",
                "#F59E0B",
            ),
        }
    if template == "stalled_review_client":
        workflow_name = payload.get("workflow_name", "workflow")
        wait_time = payload.get("wait_time_label", "a while")
        return {
            "subject": f"Action needed: {workflow_name} is waiting for your review",
            "html": build_email_shell(
                "Your review is holding up delivery",
                f"<p>Hi {client_name},</p><p>Your <strong>{workflow_name}</strong> has been waiting for review for {wait_time}.</p><p>Please log in to approve it or request changes so SWAVE can keep moving.</p>",
                "#F97316",
            ),
        }
    if template == "stalled_review_admin":
        workflow_name = payload.get("workflow_name", "workflow")
        wait_time = payload.get("wait_time_label", "a while")
        return {
            "subject": f"Follow-up needed: {workflow_name} is stalled in review",
            "html": build_email_shell(
                "A workflow needs follow-up",
                f"<p>{workflow_name} for <strong>{client.get('business_name') or client_name}</strong> has been stalled in review for {wait_time}.</p><p>Please follow up so approval does not stall delivery.</p>",
                "#DC2626",
            ),
        }

    return {
        "subject": f"SWAVE automation: {rule_name}",
        "html": build_email_shell(
            rule_name,
            f"<p>Hi {client_name},</p><p>This is an automated SWAVE update related to <strong>{rule_name}</strong>.</p>",
        ),
    }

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


@router.get("/automations/settings")
async def get_automation_settings(admin: dict = Depends(require_admin)):
    settings = await get_approval_reminder_settings()
    return {"approval_reminders": settings}


@router.patch("/automations/settings")
async def update_automation_settings(payload: ApprovalReminderSettingsUpdate, admin: dict = Depends(require_admin)):
    reminder_hours = sorted({max(1, int(value)) for value in payload.reminder_hours})
    update_doc = {
        "enabled": payload.enabled,
        "reminder_hours": reminder_hours,
        "in_app_enabled": payload.in_app_enabled,
        "email_enabled": payload.email_enabled,
        "remind_client": payload.remind_client,
        "remind_admin": payload.remind_admin,
        "monitor_projects": payload.monitor_projects,
        "monitor_content": payload.monitor_content,
        "monitor_proposals": payload.monitor_proposals,
        "updated_at": now_iso(),
    }
    await db.automation_settings.update_one(
        {"type": "approval_reminder_settings"},
        {"$set": update_doc, "$setOnInsert": {"created_at": now_iso(), "type": "approval_reminder_settings"}},
        upsert=True,
    )
    settings = await get_approval_reminder_settings()
    return {"status": "updated", "approval_reminders": settings}


@router.get("/automations/health")
async def get_automations_health(admin: dict = Depends(require_admin)):
    settings = await get_approval_reminder_settings()
    last_rules_run = await db.scheduler_logs.find_one({"task": "automation_rules"}, {"_id": 0}, sort=[("run_at", -1)])
    last_reminder_run = await db.scheduler_logs.find_one({"task": "stalled_review_reminders"}, {"_id": 0}, sort=[("run_at", -1)])
    email_enabled = bool(os.environ.get("RESEND_API_KEY") and os.environ.get("SENDER_EMAIL"))
    return {
        "approval_reminders": settings,
        "email_enabled": email_enabled,
        "last_rules_run": last_rules_run,
        "last_reminder_run": last_reminder_run,
    }


async def was_reminder_already_sent(reminder_key: str, recipient: str, channel: str, threshold_hours: int) -> bool:
    existing = await db.workflow_reminder_events.find_one(
        {
            "reminder_key": reminder_key,
            "recipient": recipient,
            "channel": channel,
            "threshold_hours": threshold_hours,
        },
        {"_id": 0, "id": 1},
    )
    return existing is not None


async def log_workflow_reminder_event(reminder_event: Dict[str, Any]) -> None:
    await db.workflow_reminder_events.insert_one({"id": str(uuid.uuid4()), **reminder_event, "created_at": now_iso()})


async def send_workflow_reminder(
    *,
    client: Dict[str, Any],
    workflow_name: str,
    workflow_type: str,
    entity_id: str,
    reminder_key: str,
    threshold_hours: int,
    wait_time_label: str,
    client_message: str,
    admin_message: str,
    client_action: str,
    admin_priority: str = "high",
    settings: Dict[str, Any],
):
    sent_count = 0
    metadata = {
        "workflow_name": workflow_name,
        "workflow_type": workflow_type,
        "entity_id": entity_id,
        "threshold_hours": threshold_hours,
        "wait_time_label": wait_time_label,
    }

    if settings.get("in_app_enabled") and settings.get("remind_client"):
        if not await was_reminder_already_sent(reminder_key, "client", "in_app", threshold_hours):
            await create_notification(
                user_id=client["id"],
                notification_type=NotificationType.SYSTEM_ALERT,
                title="Review needed",
                message=client_message,
                data={**metadata, "dashboard_tab": client_action},
                action="view_projects" if client_action == "services" else ("view_content" if client_action == "content" else None),
                priority="high",
            )
            await log_workflow_reminder_event({**metadata, "reminder_key": reminder_key, "recipient": "client", "channel": "in_app"})
            sent_count += 1

    if settings.get("in_app_enabled") and settings.get("remind_admin"):
        if not await was_reminder_already_sent(reminder_key, "admin", "in_app", threshold_hours):
            await create_admin_notification(
                notification_type="system_alert",
                title="Workflow follow-up needed",
                message=admin_message,
                client_id=client["id"],
                data=metadata,
                priority=admin_priority,
            )
            await log_workflow_reminder_event({**metadata, "reminder_key": reminder_key, "recipient": "admin", "channel": "in_app"})
            sent_count += 1

    if settings.get("email_enabled"):
        if settings.get("remind_client") and client.get("email") and not await was_reminder_already_sent(reminder_key, "client", "email", threshold_hours):
            email_payload = render_automation_email("stalled_review_client", client, workflow_name, metadata)
            if await send_resend_email(client["email"], email_payload["subject"], email_payload["html"]):
                await log_workflow_reminder_event({**metadata, "reminder_key": reminder_key, "recipient": "client", "channel": "email"})
                sent_count += 1

        admin_email = os.environ.get("ADMIN_EMAIL")
        if settings.get("remind_admin") and admin_email and not await was_reminder_already_sent(reminder_key, "admin", "email", threshold_hours):
            email_payload = render_automation_email("stalled_review_admin", client, workflow_name, metadata)
            if await send_resend_email(admin_email, email_payload["subject"], email_payload["html"]):
                await log_workflow_reminder_event({**metadata, "reminder_key": reminder_key, "recipient": "admin", "channel": "email"})
                sent_count += 1

    return sent_count


async def run_stalled_review_reminders(triggered_by: str = "manual") -> Dict[str, Any]:
    settings = await get_approval_reminder_settings()
    if not settings.get("enabled"):
        return {"sent": 0, "items": [], "settings_enabled": False}

    now = datetime.now(timezone.utc)
    thresholds = settings.get("reminder_hours", [24, 72, 168])
    total_sent = 0
    items = []

    def qualifying_threshold(hours_waiting: int) -> Optional[int]:
        candidates = [threshold for threshold in thresholds if hours_waiting >= threshold]
        return max(candidates) if candidates else None

    if settings.get("monitor_projects"):
        projects = await db.projects.find({"workflow_ready": True, "status": {"$ne": "completed"}}, {"_id": 0}).to_list(500)
        for raw_project in projects:
            project = normalize_project_document(raw_project)
            current_stage = next((stage for stage in project.get("stages", []) if stage.get("status") == "active"), None)
            if not current_stage or current_stage.get("id") not in CLIENT_PROJECT_REVIEW_STAGES:
                continue
            client = await db.users.find_one({"id": project.get("client_id")}, {"_id": 0, "id": 1, "email": 1, "name": 1, "business_name": 1})
            if not client:
                continue
            stage_started_at = parse_datetime(current_stage.get("started_at") or project.get("updated_at") or project.get("created_at"))
            if not stage_started_at:
                continue
            hours_waiting = int((now - stage_started_at).total_seconds() // 3600)
            threshold_hours = qualifying_threshold(hours_waiting)
            if not threshold_hours:
                continue
            wait_label = f"{threshold_hours} hours" if threshold_hours < 48 else f"{round(threshold_hours / 24)} days"
            reminder_key = f"project:{project['id']}:{current_stage.get('id')}:{current_stage.get('started_at') or project.get('updated_at')}"
            sent = await send_workflow_reminder(
                client=client,
                workflow_name=f"{project.get('service_name', 'Project')} — {current_stage.get('name')}",
                workflow_type="project",
                entity_id=project["id"],
                reminder_key=reminder_key,
                threshold_hours=threshold_hours,
                wait_time_label=wait_label,
                client_message=f"{project.get('service_name', 'Your project')} is waiting for your review in {current_stage.get('name')}.",
                admin_message=f"{project.get('business_name', 'Client')} has a project stalled in {current_stage.get('name')}: {project.get('service_name', 'Project')}",
                client_action="services",
                settings=settings,
            )
            if sent:
                total_sent += sent
                items.append({"type": "project", "entity_id": project["id"], "workflow_name": project.get("service_name"), "threshold_hours": threshold_hours, "sent": sent})

    if settings.get("monitor_content"):
        posts = await db.content_posts.find({"status": "pending_review"}, {"_id": 0}).to_list(500)
        for post in posts:
            pending_since = parse_datetime(post.get("updated_at") or post.get("created_at"))
            if not pending_since:
                continue
            hours_waiting = int((now - pending_since).total_seconds() // 3600)
            threshold_hours = qualifying_threshold(hours_waiting)
            if not threshold_hours:
                continue
            client = await db.users.find_one({"id": post.get("client_id")}, {"_id": 0, "id": 1, "email": 1, "name": 1, "business_name": 1})
            if not client:
                continue
            wait_label = f"{threshold_hours} hours" if threshold_hours < 48 else f"{round(threshold_hours / 24)} days"
            reminder_key = f"content:{post['id']}:{post.get('updated_at') or post.get('created_at')}"
            sent = await send_workflow_reminder(
                client=client,
                workflow_name=f"Content approval — {post.get('title', 'Scheduled post')}",
                workflow_type="content",
                entity_id=post["id"],
                reminder_key=reminder_key,
                threshold_hours=threshold_hours,
                wait_time_label=wait_label,
                client_message=f"A content item is waiting for your approval: {post.get('title', 'Scheduled post')}",
                admin_message=f"{client.get('business_name', 'Client')} has pending content approval waiting too long: {post.get('title', 'Scheduled post')}",
                client_action="content",
                settings=settings,
            )
            if sent:
                total_sent += sent
                items.append({"type": "content", "entity_id": post["id"], "workflow_name": post.get("title"), "threshold_hours": threshold_hours, "sent": sent})

    if settings.get("monitor_proposals"):
        proposals = await db.proposals.find({"status": "reviewing"}, {"_id": 0}).to_list(500)
        for proposal in proposals:
            review_started_at = parse_datetime(proposal.get("reviewed_at") or proposal.get("updated_at") or proposal.get("created_at"))
            if not review_started_at:
                continue
            hours_waiting = int((now - review_started_at).total_seconds() // 3600)
            threshold_hours = qualifying_threshold(hours_waiting)
            if not threshold_hours:
                continue
            client = {
                "id": proposal.get("user_id") or proposal.get("id"),
                "email": proposal.get("email"),
                "name": proposal.get("name"),
                "business_name": proposal.get("business_name"),
            }
            wait_label = f"{threshold_hours} hours" if threshold_hours < 48 else f"{round(threshold_hours / 24)} days"
            reminder_key = f"proposal:{proposal['id']}:{proposal.get('reviewed_at') or proposal.get('updated_at')}"
            sent = await send_workflow_reminder(
                client=client,
                workflow_name=f"Proposal review — {proposal.get('business_name', 'Proposal request')}",
                workflow_type="proposal",
                entity_id=proposal["id"],
                reminder_key=reminder_key,
                threshold_hours=threshold_hours,
                wait_time_label=wait_label,
                client_message=f"Your proposal request for {proposal.get('business_name', 'your business')} is still under review. We’ve nudged the team to keep it moving.",
                admin_message=f"Proposal review for {proposal.get('business_name', 'Proposal request')} has been sitting in review too long.",
                client_action="support",
                settings=settings,
            )
            if sent:
                total_sent += sent
                items.append({"type": "proposal", "entity_id": proposal["id"], "workflow_name": proposal.get("business_name"), "threshold_hours": threshold_hours, "sent": sent})

    await db.scheduler_logs.insert_one({
        "task": "stalled_review_reminders",
        "run_at": now_iso(),
        "triggered_by": triggered_by,
        "sent": total_sent,
        "items": items,
    })

    return {"sent": total_sent, "items": items, "settings_enabled": True}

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
                email_payload = render_automation_email(template or "automation_update", client, rule["name"], payload)
                email_sent = False
                if client.get("email"):
                    email_sent = await send_resend_email(client["email"], email_payload["subject"], email_payload["html"])
                if not email_sent:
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
    
    reminder_results = await run_stalled_review_reminders(triggered_by="manual")

    return {
        "status": "completed",
        "results": results,
        "review_reminders": reminder_results,
        "summary": {
            "rules_evaluated": len(rules),
            "clients_evaluated": len(clients),
            "triggers_fired": len(results["triggered"]),
            "review_reminders_sent": reminder_results.get("sent", 0),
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
