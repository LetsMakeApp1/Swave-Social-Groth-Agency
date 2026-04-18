"""
Team Member Routes (SWAVE Client Team Access)

Owner-only endpoints for inviting / listing / updating / removing team members
under a client account.

Growth and Scale tiers only.
"""
from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from pydantic import BaseModel, EmailStr, Field
from typing import Optional
from datetime import datetime, timezone
import secrets
import string
import uuid
import os
import logging

import resend

from shared.database import db
from shared.team_roles import (
    TIER_TEAM_SEATS,
    TEAM_ELIGIBLE_TIERS,
    get_assignable_roles,
    is_valid_assignable_role,
    permissions_for_role,
    role_label,
    max_team_seats_for_tier,
)
from routes.auth import get_current_user, hash_password

logger = logging.getLogger(__name__)

RESEND_API_KEY = os.environ.get("RESEND_API_KEY")
SENDER_EMAIL = os.environ.get("SENDER_EMAIL", "onboarding@resend.dev")
FRONTEND_URL = os.environ.get("FRONTEND_URL", "http://localhost:3000")
if RESEND_API_KEY:
    resend.api_key = RESEND_API_KEY

router = APIRouter(prefix="/team", tags=["Team"])


# ============================== Helpers ======================================

def _owner_id(user: dict) -> str:
    """Resolve the owning account id regardless of whether the caller is a team member."""
    return user.get("parent_user_id") or user["id"]


async def _require_owner(current_user: dict) -> dict:
    """Only the owning account can manage team members."""
    if current_user.get("is_client_team_member") or current_user.get("parent_user_id"):
        raise HTTPException(status_code=403, detail="Only the account owner can manage team members.")
    if current_user.get("is_admin"):
        raise HTTPException(status_code=403, detail="Admins cannot manage client team members.")
    return current_user


def _generate_temp_password(length: int = 12) -> str:
    """Generate a readable temp password."""
    alphabet = string.ascii_letters + string.digits
    return "".join(secrets.choice(alphabet) for _ in range(length))


def _serialize_member(m: dict) -> dict:
    return {
        "id": m["id"],
        "email": m.get("email"),
        "name": m.get("business_name") or m.get("name") or "",
        "team_role": m.get("team_role"),
        "role_label": role_label(m.get("team_role", "")),
        "permissions": m.get("permissions", {}),
        "is_active": m.get("is_active", True),
        "last_login_at": m.get("last_login_at"),
        "invited_at": m.get("invited_at"),
        "created_at": m.get("created_at"),
    }


async def _send_team_invite_email(
    email: str,
    name: str,
    temp_password: str,
    owner_business_name: str,
    role_name: str,
):
    if not RESEND_API_KEY:
        logger.warning("RESEND_API_KEY missing, skipping team invite email for %s", email)
        return
    login_url = f"{FRONTEND_URL}/login"
    html = f"""
    <!DOCTYPE html>
    <html><body style="margin:0;padding:0;background:#0a0a0f;font-family:Segoe UI,Tahoma,sans-serif;">
      <table width="100%" style="background:#0a0a0f;padding:40px 20px;">
        <tr><td align="center">
          <table width="600" style="background:linear-gradient(135deg,#1a1a2e 0%,#16213e 100%);border-radius:16px;overflow:hidden;">
            <tr><td style="background:linear-gradient(135deg,#ff6b6b 0%,#ff8e53 100%);padding:36px;text-align:center;">
              <h1 style="color:#fff;margin:0;font-size:26px;">You've been invited to SWAVE</h1>
              <p style="color:rgba(255,255,255,0.9);margin:8px 0 0;font-size:15px;">Role: {role_name}</p>
            </td></tr>
            <tr><td style="padding:36px;color:#fff;">
              <p style="font-size:16px;margin:0 0 16px;">Hi {name or 'there'},</p>
              <p style="color:#a0a0a0;font-size:15px;line-height:1.6;margin:0 0 24px;">
                <strong>{owner_business_name}</strong> has invited you to collaborate on their SWAVE Growth Cockpit as
                <strong style="color:#ff6b6b;">{role_name}</strong>. Here are your login credentials:
              </p>
              <table width="100%" style="background:rgba(255,107,107,0.1);border:1px solid rgba(255,107,107,0.3);border-radius:12px;margin-bottom:24px;">
                <tr><td style="padding:22px;">
                  <p style="color:#a0a0a0;font-size:13px;margin:0 0 6px;text-transform:uppercase;letter-spacing:1px;">Email</p>
                  <p style="color:#fff;font-size:16px;margin:0 0 16px;font-family:monospace;background:rgba(0,0,0,0.3);padding:10px;border-radius:6px;">{email}</p>
                  <p style="color:#a0a0a0;font-size:13px;margin:0 0 6px;text-transform:uppercase;letter-spacing:1px;">Temporary Password</p>
                  <p style="color:#fff;font-size:16px;margin:0;font-family:monospace;background:rgba(0,0,0,0.3);padding:10px;border-radius:6px;">{temp_password}</p>
                </td></tr>
              </table>
              <p style="color:#a0a0a0;font-size:13px;margin:0 0 24px;">Please change your password after your first login.</p>
              <table width="100%"><tr><td align="center">
                <a href="{login_url}" style="display:inline-block;background:linear-gradient(135deg,#ff6b6b 0%,#ff8e53 100%);color:#fff;text-decoration:none;padding:14px 36px;border-radius:50px;font-weight:600;">
                  Sign in to SWAVE →
                </a>
              </td></tr></table>
            </td></tr>
            <tr><td style="background:rgba(0,0,0,0.3);padding:20px;text-align:center;">
              <p style="color:#666;font-size:12px;margin:0;">If you weren't expecting this, you can ignore this email.</p>
            </td></tr>
          </table>
        </td></tr>
      </table>
    </body></html>
    """
    try:
        resend.Emails.send({
            "from": SENDER_EMAIL,
            "to": [email],
            "subject": f"You've been added to {owner_business_name}'s SWAVE account",
            "html": html,
        })
        logger.info("Team invite email sent to %s", email)
    except Exception as e:
        logger.error("Failed to send team invite email to %s: %s", email, e)


# ============================== Models =======================================

class InviteTeamMember(BaseModel):
    email: EmailStr
    name: str = Field(..., min_length=1, max_length=120)
    team_role: str


class UpdateTeamMember(BaseModel):
    team_role: Optional[str] = None
    is_active: Optional[bool] = None
    name: Optional[str] = None


# ============================== Endpoints ====================================

@router.get("/roles")
async def list_roles(current_user: dict = Depends(get_current_user)):
    """Return assignable roles, tier seat limits and current usage for the caller's account."""
    owner_id = _owner_id(current_user)
    owner = await db.users.find_one({"id": owner_id}, {"_id": 0, "password_hash": 0})
    if not owner:
        raise HTTPException(status_code=404, detail="Owner account not found")

    tier = (owner.get("tier") or "starter").lower()
    seats_max = max_team_seats_for_tier(tier)
    seats_used = await db.users.count_documents({"parent_user_id": owner_id})

    return {
        "tier": tier,
        "eligible": tier in TEAM_ELIGIBLE_TIERS,
        "seats_max": seats_max,
        "seats_used": seats_used,
        "seats_remaining": max(seats_max - seats_used, 0),
        "tier_seat_limits": TIER_TEAM_SEATS,
        "roles": get_assignable_roles(),
    }


@router.get("/members")
async def list_members(current_user: dict = Depends(get_current_user)):
    """List team members under the caller's owning account."""
    owner_id = _owner_id(current_user)
    members = await db.users.find(
        {"parent_user_id": owner_id},
        {"_id": 0, "password_hash": 0},
    ).sort("created_at", 1).to_list(100)
    return {"members": [_serialize_member(m) for m in members]}


@router.post("/invite")
async def invite_member(
    data: InviteTeamMember,
    background_tasks: BackgroundTasks,
    current_user: dict = Depends(get_current_user),
):
    """Invite (create) a new team member under this owner's account."""
    await _require_owner(current_user)
    owner_id = current_user["id"]

    # Tier eligibility
    tier = (current_user.get("tier") or "starter").lower()
    if tier not in TEAM_ELIGIBLE_TIERS:
        raise HTTPException(
            status_code=403,
            detail="Team access is available on Growth and Scale plans. Please upgrade your plan to invite team members.",
        )

    # Seat limit
    seats_max = max_team_seats_for_tier(tier)
    seats_used = await db.users.count_documents({"parent_user_id": owner_id})
    if seats_used >= seats_max:
        raise HTTPException(
            status_code=403,
            detail=f"You've reached your team seat limit for the {tier.capitalize()} plan ({seats_max} additional seats).",
        )

    # Role validation
    role_key = (data.team_role or "").lower()
    if not is_valid_assignable_role(role_key):
        raise HTTPException(status_code=400, detail="Invalid role selected.")

    # Email uniqueness (case-insensitive)
    normalized_email = data.email.strip().lower()
    existing = await db.users.find_one({"email": normalized_email})
    if existing:
        raise HTTPException(status_code=400, detail="A user with that email already exists.")

    temp_password = _generate_temp_password()
    now = datetime.now(timezone.utc).isoformat()
    member_id = str(uuid.uuid4())

    member_doc = {
        "id": member_id,
        "email": normalized_email,
        "password_hash": hash_password(temp_password),
        "business_name": data.name.strip(),  # store display name
        "role": "client",
        "is_admin": False,
        "is_client_team_member": True,
        "parent_user_id": owner_id,
        "team_role": role_key,
        "permissions": permissions_for_role(role_key),
        "tier": current_user.get("tier"),  # inherit owner's tier for display
        "is_active": True,
        "must_change_password": True,
        "invited_by": owner_id,
        "invited_at": now,
        "created_at": now,
        # Team members skip onboarding — owner handles it
        "onboarding_status": "converted",
        "onboarding_complete": True,
        "subscription_status": "active",
        "organization_status": "active",
        "onboarding_checklist": {},
    }

    await db.users.insert_one(member_doc)

    # Welcome email in background
    background_tasks.add_task(
        _send_team_invite_email,
        normalized_email,
        data.name.strip(),
        temp_password,
        current_user.get("business_name", "Your Team"),
        role_label(role_key),
    )

    logger.info("Team member invited: owner=%s member=%s role=%s", owner_id, member_id, role_key)

    return {
        "status": "invited",
        "member": _serialize_member(member_doc),
        "temp_password": temp_password,  # returned once for owner visibility
    }


@router.patch("/members/{member_id}")
async def update_member(
    member_id: str,
    data: UpdateTeamMember,
    current_user: dict = Depends(get_current_user),
):
    """Update a team member's role, active status, or display name."""
    await _require_owner(current_user)
    owner_id = current_user["id"]

    member = await db.users.find_one({"id": member_id, "parent_user_id": owner_id}, {"_id": 0, "password_hash": 0})
    if not member:
        raise HTTPException(status_code=404, detail="Team member not found")

    update = {"updated_at": datetime.now(timezone.utc).isoformat()}
    if data.team_role is not None:
        role_key = data.team_role.lower()
        if not is_valid_assignable_role(role_key):
            raise HTTPException(status_code=400, detail="Invalid role selected.")
        update["team_role"] = role_key
        update["permissions"] = permissions_for_role(role_key)
    if data.is_active is not None:
        update["is_active"] = bool(data.is_active)
    if data.name is not None and data.name.strip():
        update["business_name"] = data.name.strip()

    await db.users.update_one({"id": member_id}, {"$set": update})
    updated = await db.users.find_one({"id": member_id}, {"_id": 0, "password_hash": 0})
    return {"status": "updated", "member": _serialize_member(updated)}


@router.delete("/members/{member_id}")
async def remove_member(member_id: str, current_user: dict = Depends(get_current_user)):
    """Permanently remove a team member."""
    await _require_owner(current_user)
    owner_id = current_user["id"]

    result = await db.users.delete_one({"id": member_id, "parent_user_id": owner_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Team member not found")
    logger.info("Team member removed: owner=%s member=%s", owner_id, member_id)
    return {"status": "removed", "id": member_id}



# ============================== Audit Trail ==================================

@router.get("/audit")
async def team_audit_log(
    limit: int = 100,
    current_user: dict = Depends(get_current_user),
):
    """Owner-only: a unified audit trail of actions taken by the owner and
    each team member across content approvals, content feedback, invoice
    payments, and login activity.
    """
    await _require_owner(current_user)
    owner_id = current_user["id"]

    # Build a lookup of actors: owner + team members
    members = await db.users.find(
        {"parent_user_id": owner_id},
        {"_id": 0, "password_hash": 0},
    ).to_list(100)

    actor_ids = [owner_id] + [m["id"] for m in members]
    actor_map = {owner_id: {
        "id": owner_id,
        "email": current_user.get("email"),
        "name": current_user.get("business_name", "Owner"),
        "role_label": "Owner",
    }}
    for m in members:
        actor_map[m["id"]] = {
            "id": m["id"],
            "email": m.get("email"),
            "name": m.get("business_name") or "",
            "role_label": role_label(m.get("team_role", "")),
        }

    events = []

    # --- Content approvals / feedback --------------------------------------
    posts = await db.content_posts.find(
        {
            "client_id": owner_id,
            "audit_history": {"$exists": True, "$ne": []},
        },
        {"_id": 0, "id": 1, "caption": 1, "title": 1, "audit_history": 1, "status": 1},
    ).to_list(300)

    for post in posts:
        post_title = (post.get("title") or post.get("caption") or "").strip()[:80]
        if not post_title:
            post_title = f"Post {post['id'][:8]}"
        for entry in post.get("audit_history", []):
            action = entry.get("action") or entry.get("type") or ""
            actor_id = entry.get("actor_id") or entry.get("user_id")
            if actor_id not in actor_map:
                continue  # Skip SWAVE-side actions
            if action not in {"client_approved", "client_feedback"}:
                continue
            ts = entry.get("timestamp") or entry.get("at")
            events.append({
                "type": action,
                "summary": (
                    f"Approved content \u2014 \u201c{post_title}\u201d"
                    if action == "client_approved"
                    else f"Requested changes on \u201c{post_title}\u201d"
                ),
                "detail": entry.get("meta", {}).get("feedback") if action == "client_feedback" else None,
                "actor": actor_map.get(actor_id),
                "timestamp": ts,
                "resource": {"type": "content_post", "id": post["id"]},
            })

    # --- Invoice payments --------------------------------------------------
    payments = await db.payment_transactions.find(
        {"user_id": {"$in": actor_ids}, "status": {"$in": ["succeeded", "completed", "paid"]}},
        {"_id": 0, "user_id": 1, "invoice_id": 1, "amount_ec": 1, "amount": 1, "created_at": 1, "updated_at": 1},
    ).to_list(200)
    for p in payments:
        actor = actor_map.get(p.get("user_id"))
        if not actor:
            continue
        amount = p.get("amount_ec") or p.get("amount")
        events.append({
            "type": "invoice_paid",
            "summary": f"Paid invoice EC${amount}" if amount else "Paid invoice",
            "detail": None,
            "actor": actor,
            "timestamp": p.get("updated_at") or p.get("created_at"),
            "resource": {"type": "invoice", "id": p.get("invoice_id")},
        })

    # --- Logins (from user records) ----------------------------------------
    for mid, actor in actor_map.items():
        if mid == owner_id:
            # Owner last login
            last_login = current_user.get("last_login_at")
        else:
            member = next((m for m in members if m["id"] == mid), None)
            last_login = member.get("last_login_at") if member else None
        if last_login:
            events.append({
                "type": "login",
                "summary": f"Signed in as {actor['role_label']}",
                "detail": None,
                "actor": actor,
                "timestamp": last_login,
                "resource": None,
            })

    # Sort newest first and cap
    def _key(e):
        return e.get("timestamp") or ""
    events.sort(key=_key, reverse=True)

    return {
        "events": events[:limit],
        "actor_count": len(actor_map),
    }
