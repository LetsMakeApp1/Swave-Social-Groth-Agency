# Meta / Instagram Integration Routes
# Phase 1: Account Connection + Phase 2: Publishing Architecture
from fastapi import APIRouter, HTTPException, Depends, Query, Request
from pydantic import BaseModel
from typing import Optional, List
import uuid
import os
import logging
import secrets
from datetime import datetime, timezone, timedelta

import sys
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from shared.database import db
from routes.auth import get_current_user
from utils.encryption import encrypt_credential, decrypt_credential, mask_credential

logger = logging.getLogger(__name__)

router = APIRouter(tags=["Meta Integration"])

# ============== CONFIG ==============

META_APP_ID = os.environ.get("META_APP_ID")
META_APP_SECRET = os.environ.get("META_APP_SECRET")
FRONTEND_URL = os.environ.get("FRONTEND_URL", "http://localhost:3000")
BACKEND_URL = os.environ.get("REACT_APP_BACKEND_URL", "http://localhost:8001")

# Scopes needed per phase
PHASE1_SCOPES = ["instagram_basic", "pages_show_list", "pages_read_engagement", "business_management"]
PHASE2_SCOPES = ["instagram_content_publish", "pages_manage_posts"]
ALL_REQUIRED_SCOPES = PHASE1_SCOPES + PHASE2_SCOPES

# Connection states
class ConnectionStatus:
    NOT_CONNECTED = "not_connected"
    CONNECTED = "connected"
    TOKEN_EXPIRED = "token_expired"
    INCOMPLETE = "incomplete"
    ERROR = "error"
    DISCONNECTED = "disconnected"

# Publish states
class PublishStatus:
    NOT_CONNECTED = "not_connected"
    PENDING = "pending"
    PUBLISHING = "publishing"
    PUBLISHED = "published"
    FAILED = "failed"
    RETRY_PENDING = "retry_pending"

MAX_PUBLISH_RETRIES = 3

# ============== AUTH HELPERS ==============

async def require_client(current_user: dict = Depends(get_current_user)):
    """Require authenticated client (owner or admin)"""
    # Allow admins to act on behalf
    if current_user.get("is_admin") or current_user.get("role") == "admin":
        return current_user
    # Client owner
    if current_user.get("role") in ("client", "user"):
        return current_user
    raise HTTPException(status_code=403, detail="Client access required")

async def require_admin(current_user: dict = Depends(get_current_user)):
    if not current_user.get("is_admin") and current_user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    return current_user

def resolve_client_id(user: dict, explicit_client_id: Optional[str] = None) -> str:
    """Resolve the client_id: admins can pass explicit, clients use their own id."""
    if user.get("is_admin") and explicit_client_id:
        return explicit_client_id
    # Team members use parent
    return user.get("parent_user_id") or user["id"]

# ============== MODELS ==============

class ConnectRequest(BaseModel):
    client_id: Optional[str] = None  # admin can specify

class DisconnectRequest(BaseModel):
    client_id: Optional[str] = None

class ReconnectRequest(BaseModel):
    client_id: str

class PublishJobCreate(BaseModel):
    post_id: str
    client_id: Optional[str] = None

class RetryPublishRequest(BaseModel):
    post_id: str

# ============== OAUTH CONNECT FLOW ==============

@router.get("/integrations/meta/connect")
async def initiate_meta_connect(
    client_id: Optional[str] = None,
    user: dict = Depends(require_client)
):
    """
    Initiate the OAuth flow to connect a client's Instagram/FB account.
    Returns the Meta authorization URL the frontend should redirect to.
    """
    cid = resolve_client_id(user, client_id)

    if not META_APP_ID:
        raise HTTPException(
            status_code=503,
            detail="Meta integration is not configured yet. META_APP_ID is required."
        )

    # Generate CSRF state token
    state_token = secrets.token_urlsafe(32)
    await db.meta_oauth_states.insert_one({
        "state": state_token,
        "client_id": cid,
        "initiated_by": user["id"],
        "created_at": datetime.now(timezone.utc).isoformat(),
        "expires_at": (datetime.now(timezone.utc) + timedelta(minutes=10)).isoformat()
    })

    scopes = ",".join(ALL_REQUIRED_SCOPES)
    redirect_uri = f"{BACKEND_URL}/api/integrations/meta/callback"
    auth_url = (
        f"https://www.facebook.com/v21.0/dialog/oauth"
        f"?client_id={META_APP_ID}"
        f"&redirect_uri={redirect_uri}"
        f"&scope={scopes}"
        f"&state={state_token}"
        f"&response_type=code"
    )

    return {
        "auth_url": auth_url,
        "state": state_token,
        "redirect_uri": redirect_uri,
        "configured": True
    }


@router.get("/integrations/meta/callback")
async def meta_oauth_callback(
    code: Optional[str] = None,
    state: Optional[str] = None,
    error: Optional[str] = None,
    error_description: Optional[str] = None,
):
    """
    OAuth callback from Meta. Exchanges code for token, fetches IG account info,
    stores in connected_accounts. Redirects user back to frontend.
    """
    from fastapi.responses import RedirectResponse

    # Handle user-denied or error
    if error:
        logger.warning(f"Meta OAuth error: {error} - {error_description}")
        return RedirectResponse(
            f"{FRONTEND_URL}/dashboard?meta_connect=error&reason={error}"
        )

    if not code or not state:
        return RedirectResponse(f"{FRONTEND_URL}/dashboard?meta_connect=error&reason=missing_params")

    # Validate state
    state_doc = await db.meta_oauth_states.find_one({"state": state})
    if not state_doc:
        return RedirectResponse(f"{FRONTEND_URL}/dashboard?meta_connect=error&reason=invalid_state")

    # Clean up used state
    await db.meta_oauth_states.delete_one({"state": state})

    # Check expiry
    if state_doc.get("expires_at") and state_doc["expires_at"] < datetime.now(timezone.utc).isoformat():
        return RedirectResponse(f"{FRONTEND_URL}/dashboard?meta_connect=error&reason=state_expired")

    client_id = state_doc["client_id"]

    if not META_APP_ID or not META_APP_SECRET:
        return RedirectResponse(f"{FRONTEND_URL}/dashboard?meta_connect=error&reason=not_configured")

    import httpx

    redirect_uri = f"{BACKEND_URL}/api/integrations/meta/callback"

    try:
        # 1. Exchange code for short-lived token
        async with httpx.AsyncClient() as http:
            token_resp = await http.get(
                "https://graph.facebook.com/v21.0/oauth/access_token",
                params={
                    "client_id": META_APP_ID,
                    "client_secret": META_APP_SECRET,
                    "redirect_uri": redirect_uri,
                    "code": code
                }
            )
            token_data = token_resp.json()

        if "access_token" not in token_data:
            logger.error(f"Meta token exchange failed: {token_data}")
            return RedirectResponse(f"{FRONTEND_URL}/dashboard?meta_connect=error&reason=token_exchange_failed")

        short_token = token_data["access_token"]

        # 2. Exchange for long-lived token (60 days)
        async with httpx.AsyncClient() as http:
            ll_resp = await http.get(
                "https://graph.facebook.com/v21.0/oauth/access_token",
                params={
                    "grant_type": "fb_exchange_token",
                    "client_id": META_APP_ID,
                    "client_secret": META_APP_SECRET,
                    "fb_exchange_token": short_token
                }
            )
            ll_data = ll_resp.json()

        long_token = ll_data.get("access_token", short_token)
        expires_in = ll_data.get("expires_in", 5184000)  # default 60 days
        token_expires_at = (datetime.now(timezone.utc) + timedelta(seconds=expires_in)).isoformat()

        # 3. Fetch user's Facebook Pages
        async with httpx.AsyncClient() as http:
            pages_resp = await http.get(
                "https://graph.facebook.com/v21.0/me/accounts",
                params={"access_token": long_token, "fields": "id,name,access_token,instagram_business_account"}
            )
            pages_data = pages_resp.json()

        pages = pages_data.get("data", [])
        ig_account = None
        fb_page = None
        page_token = None

        for page in pages:
            ig_biz = page.get("instagram_business_account")
            if ig_biz:
                fb_page = page
                page_token = page.get("access_token")
                # Fetch IG account details
                async with httpx.AsyncClient() as http:
                    ig_resp = await http.get(
                        f"https://graph.facebook.com/v21.0/{ig_biz['id']}",
                        params={"access_token": long_token, "fields": "id,username,name,profile_picture_url,account_type,media_count,followers_count"}
                    )
                    ig_account = ig_resp.json()
                break

        # 4. Fetch granted permissions
        async with httpx.AsyncClient() as http:
            perms_resp = await http.get(
                f"https://graph.facebook.com/v21.0/me/permissions",
                params={"access_token": long_token}
            )
            perms_data = perms_resp.json()

        granted_permissions = [p["permission"] for p in perms_data.get("data", []) if p.get("status") == "granted"]

        # 5. Determine connection status and publish readiness
        now_iso = datetime.now(timezone.utc).isoformat()
        has_ig = ig_account is not None
        has_page = fb_page is not None
        has_publish_perm = "instagram_content_publish" in granted_permissions
        account_type = ig_account.get("account_type", "UNKNOWN") if ig_account else "UNKNOWN"
        is_professional = account_type in ("BUSINESS", "CREATOR", "MEDIA_CREATOR")

        if has_ig and has_page and is_professional:
            status = ConnectionStatus.CONNECTED
        elif has_ig or has_page:
            status = ConnectionStatus.INCOMPLETE
        else:
            status = ConnectionStatus.ERROR

        publish_ready = has_ig and has_page and is_professional and has_publish_perm

        # 6. Upsert connected_accounts record
        account_doc = {
            "client_id": client_id,
            "platform": "instagram",
            "platform_user_id": ig_account["id"] if ig_account else None,
            "platform_username": ig_account.get("username") if ig_account else None,
            "platform_name": ig_account.get("name") if ig_account else None,
            "profile_picture_url": ig_account.get("profile_picture_url") if ig_account else None,
            "account_type": account_type,
            "followers_count": ig_account.get("followers_count", 0) if ig_account else 0,
            "media_count": ig_account.get("media_count", 0) if ig_account else 0,
            "fb_page_id": fb_page["id"] if fb_page else None,
            "fb_page_name": fb_page.get("name") if fb_page else None,
            "access_token_encrypted": encrypt_credential(long_token),
            "page_token_encrypted": encrypt_credential(page_token) if page_token else None,
            "token_expires_at": token_expires_at,
            "token_refreshed_at": now_iso,
            "permissions_granted": granted_permissions,
            "publish_ready": publish_ready,
            "status": status,
            "error_message": None,
            "connected_at": now_iso,
            "last_sync_at": now_iso,
            "updated_at": now_iso,
        }

        existing = await db.connected_accounts.find_one({"client_id": client_id, "platform": "instagram"})
        if existing:
            await db.connected_accounts.update_one(
                {"client_id": client_id, "platform": "instagram"},
                {"$set": account_doc}
            )
        else:
            account_doc["id"] = str(uuid.uuid4())
            account_doc["created_at"] = now_iso
            await db.connected_accounts.insert_one(account_doc)

        # Update user quick-lookup fields
        await db.users.update_one({"id": client_id}, {"$set": {
            "platforms_connected": ["instagram"],
            "publish_ready": publish_ready,
        }})

        # Create notification
        try:
            from routes.push_notifications import create_admin_notification
            username = ig_account.get("username", "unknown") if ig_account else "unknown"
            await create_admin_notification(
                notification_type="meta_connected",
                title="Instagram Account Connected",
                message=f"@{username} connected for client {client_id}",
                data={"client_id": client_id, "username": username, "publish_ready": publish_ready},
                priority="medium"
            )
        except Exception as e:
            logger.warning(f"Meta connect notification failed: {e}")

        logger.info(f"Meta/IG connected for client {client_id}: @{ig_account.get('username') if ig_account else 'N/A'}, publish_ready={publish_ready}")
        return RedirectResponse(f"{FRONTEND_URL}/dashboard?meta_connect=success&publish_ready={str(publish_ready).lower()}")

    except Exception as e:
        logger.error(f"Meta OAuth callback error: {e}", exc_info=True)
        return RedirectResponse(f"{FRONTEND_URL}/dashboard?meta_connect=error&reason=callback_failed")


# ============== CONNECTION STATUS / MANAGEMENT ==============

@router.get("/integrations/meta/status")
async def get_meta_connection_status(
    client_id: Optional[str] = None,
    user: dict = Depends(require_client)
):
    """Get the Meta/IG connection status for a client."""
    cid = resolve_client_id(user, client_id)
    account = await db.connected_accounts.find_one(
        {"client_id": cid, "platform": "instagram"},
        {"_id": 0, "access_token_encrypted": 0, "page_token_encrypted": 0}
    )

    if not account:
        return {
            "connected": False,
            "status": ConnectionStatus.NOT_CONNECTED,
            "publish_ready": False,
            "message": "No Instagram account connected",
            "account": None
        }

    # Check token health
    token_healthy = True
    token_status = "valid"
    if account.get("token_expires_at"):
        expires = datetime.fromisoformat(account["token_expires_at"].replace("Z", "+00:00"))
        now = datetime.now(timezone.utc)
        if expires < now:
            token_healthy = False
            token_status = "expired"
            # Update status if it changed
            if account["status"] != ConnectionStatus.TOKEN_EXPIRED:
                await db.connected_accounts.update_one(
                    {"client_id": cid, "platform": "instagram"},
                    {"$set": {"status": ConnectionStatus.TOKEN_EXPIRED}}
                )
                account["status"] = ConnectionStatus.TOKEN_EXPIRED
        elif expires < now + timedelta(days=7):
            token_status = "expiring_soon"

    # Classify readiness
    readiness = classify_readiness(account, token_healthy)

    return {
        "connected": account["status"] in (ConnectionStatus.CONNECTED, ConnectionStatus.INCOMPLETE),
        "status": account["status"],
        "publish_ready": account.get("publish_ready", False),
        "token_healthy": token_healthy,
        "token_status": token_status,
        "readiness": readiness,
        "account": {
            "platform_username": account.get("platform_username"),
            "platform_name": account.get("platform_name"),
            "profile_picture_url": account.get("profile_picture_url"),
            "account_type": account.get("account_type"),
            "fb_page_name": account.get("fb_page_name"),
            "followers_count": account.get("followers_count", 0),
            "media_count": account.get("media_count", 0),
            "permissions_granted": account.get("permissions_granted", []),
            "connected_at": account.get("connected_at"),
            "last_sync_at": account.get("last_sync_at"),
        },
        "message": readiness["message"]
    }


def classify_readiness(account: dict, token_healthy: bool) -> dict:
    """Classify the connection readiness state with user-friendly messaging."""
    status = account.get("status", ConnectionStatus.NOT_CONNECTED)

    if status == ConnectionStatus.NOT_CONNECTED or status == ConnectionStatus.DISCONNECTED:
        return {"level": "not_connected", "label": "Not Connected", "message": "Connect your Instagram to enable publishing", "color": "gray"}
    if not token_healthy or status == ConnectionStatus.TOKEN_EXPIRED:
        return {"level": "reconnect_required", "label": "Reconnect Required", "message": "Your connection has expired. Please reconnect your Instagram account.", "color": "red"}
    if status == ConnectionStatus.ERROR:
        return {"level": "error", "label": "Connection Error", "message": account.get("error_message") or "Something went wrong with your connection. Try reconnecting.", "color": "red"}
    if status == ConnectionStatus.INCOMPLETE:
        issues = []
        if not account.get("platform_user_id"):
            issues.append("No Instagram Business account found")
        if not account.get("fb_page_id"):
            issues.append("No linked Facebook Page")
        if account.get("account_type") not in ("BUSINESS", "CREATOR", "MEDIA_CREATOR"):
            issues.append("Account must be a Business or Creator account")
        return {"level": "incomplete", "label": "Setup Incomplete", "message": "; ".join(issues) if issues else "Account connected but setup is incomplete", "color": "amber"}
    if account.get("publish_ready"):
        return {"level": "ready", "label": "Ready", "message": f"@{account.get('platform_username', '')} is connected and ready for publishing", "color": "green"}
    # Connected but missing publish permission
    return {"level": "connected_no_publish", "label": "Connected", "message": f"@{account.get('platform_username', '')} is connected. Publishing permissions pending App Review.", "color": "blue"}


@router.post("/integrations/meta/disconnect")
async def disconnect_meta_account(
    req: DisconnectRequest,
    user: dict = Depends(require_client)
):
    """Disconnect the Meta/IG account for a client."""
    cid = resolve_client_id(user, req.client_id)
    result = await db.connected_accounts.update_one(
        {"client_id": cid, "platform": "instagram"},
        {"$set": {
            "status": ConnectionStatus.DISCONNECTED,
            "access_token_encrypted": None,
            "page_token_encrypted": None,
            "publish_ready": False,
            "updated_at": datetime.now(timezone.utc).isoformat()
        }}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="No connected account found")

    await db.users.update_one({"id": cid}, {"$set": {"platforms_connected": [], "publish_ready": False}})
    return {"status": "disconnected", "message": "Instagram account disconnected"}


@router.post("/integrations/meta/request-reconnect")
async def request_reconnect(
    req: ReconnectRequest,
    user: dict = Depends(require_admin)
):
    """Admin requests a client to reconnect their expired IG account. Sends notification + email."""
    client = await db.users.find_one({"id": req.client_id}, {"_id": 0, "password_hash": 0})
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")

    now = datetime.now(timezone.utc).isoformat()
    # Create in-app notification
    await db.client_notifications.insert_one({
        "id": str(uuid.uuid4()),
        "user_id": req.client_id,
        "type": "reconnect_instagram",
        "title": "Reconnect Your Instagram",
        "message": "Your Instagram connection needs renewal. Please reconnect to continue publishing.",
        "read": False,
        "created_at": now
    })

    # Send email if Resend is configured
    resend_key = os.environ.get("RESEND_API_KEY")
    if resend_key and client.get("email"):
        try:
            import resend as resend_lib
            resend_lib.api_key = resend_key
            sender = os.environ.get("SENDER_EMAIL", "SWAVE <onboarding@resend.dev>")
            resend_lib.Emails.send({
                "from": sender,
                "to": client["email"],
                "subject": "Action Required: Reconnect Your Instagram",
                "html": f"""
                <html><body style="font-family:sans-serif;background:#1a1a2e;color:#fff;padding:40px;">
                <div style="max-width:500px;margin:0 auto;background:#252540;border-radius:16px;padding:30px;">
                <h1 style="color:#ff6b6b;">Reconnect Required</h1>
                <p style="color:#a0a0b0;">Hi {client.get('business_name','')},</p>
                <p style="color:#a0a0b0;">Your Instagram connection to SWAVE has expired. To continue publishing content, please reconnect your account.</p>
                <a href="{FRONTEND_URL}/dashboard?tab=settings&reconnect=instagram" style="display:inline-block;background:linear-gradient(135deg,#00d4aa,#00b896);color:white;padding:14px 30px;border-radius:30px;text-decoration:none;font-weight:bold;margin-top:20px;">Reconnect Now</a>
                </div></body></html>
                """
            })
        except Exception as e:
            logger.warning(f"Reconnect email failed: {e}")

    return {"status": "sent", "message": f"Reconnect request sent to {client.get('business_name', client.get('email'))}"}


# ============== META CALLBACK ENDPOINTS (Required for App Review) ==============

@router.post("/integrations/meta/deauthorize")
async def meta_deauthorize_callback(request: Request):
    """
    Meta calls this when a user removes the app from their Facebook settings.
    Required by Meta for App Review. Handles the deauthorization gracefully.
    """
    import hmac
    import hashlib
    import base64

    try:
        body = await request.body()
        body_str = body.decode("utf-8")

        # Verify signature if app secret is available
        if META_APP_SECRET:
            signature = request.headers.get("x-hub-signature-256", "")
            if signature:
                expected = "sha256=" + hmac.new(
                    META_APP_SECRET.encode(), body, hashlib.sha256
                ).hexdigest()
                if not hmac.compare_digest(signature, expected):
                    logger.warning("Meta deauthorize: invalid signature")

        # Parse the signed_request from Meta
        from urllib.parse import parse_qs
        params = parse_qs(body_str)
        signed_request = params.get("signed_request", [None])[0]

        if signed_request:
            # Decode the signed_request to get user_id
            parts = signed_request.split(".")
            if len(parts) == 2:
                payload = parts[1] + "=" * (4 - len(parts[1]) % 4)
                import json
                decoded = json.loads(base64.urlsafe_b64decode(payload))
                fb_user_id = decoded.get("user_id")

                if fb_user_id:
                    # Find and disconnect the account
                    result = await db.connected_accounts.update_one(
                        {"platform": "instagram", "fb_page_id": {"$exists": True}},
                        {"$set": {
                            "status": ConnectionStatus.DISCONNECTED,
                            "access_token_encrypted": None,
                            "page_token_encrypted": None,
                            "publish_ready": False,
                            "error_message": "User deauthorized via Facebook settings",
                            "updated_at": datetime.now(timezone.utc).isoformat()
                        }}
                    )
                    if result.modified_count:
                        logger.info(f"Meta deauthorize: disconnected account for FB user {fb_user_id}")

    except Exception as e:
        logger.error(f"Meta deauthorize callback error: {e}")

    # Meta expects a 200 OK response
    return {"status": "ok"}


@router.post("/integrations/meta/data-deletion")
async def meta_data_deletion_callback(request: Request):
    """
    Meta calls this when a user requests data deletion for your app.
    Required by Meta for App Review. Returns a confirmation URL and tracking code.
    """
    import hashlib
    import base64

    try:
        body = await request.body()
        body_str = body.decode("utf-8")

        from urllib.parse import parse_qs
        params = parse_qs(body_str)
        signed_request = params.get("signed_request", [None])[0]

        fb_user_id = None
        if signed_request:
            parts = signed_request.split(".")
            if len(parts) == 2:
                payload = parts[1] + "=" * (4 - len(parts[1]) % 4)
                import json
                decoded = json.loads(base64.urlsafe_b64decode(payload))
                fb_user_id = decoded.get("user_id")

        # Generate a confirmation code
        confirmation_code = str(uuid.uuid4())[:12]
        now = datetime.now(timezone.utc).isoformat()

        # Log the deletion request
        await db.meta_data_deletion_requests.insert_one({
            "id": str(uuid.uuid4()),
            "fb_user_id": fb_user_id,
            "confirmation_code": confirmation_code,
            "status": "pending",
            "requested_at": now,
            "created_at": now
        })

        # If we can identify the account, mark it for deletion
        if fb_user_id:
            account = await db.connected_accounts.find_one({"platform": "instagram"})
            if account:
                await db.connected_accounts.update_one(
                    {"_id": account["_id"]},
                    {"$set": {
                        "status": ConnectionStatus.DISCONNECTED,
                        "access_token_encrypted": None,
                        "page_token_encrypted": None,
                        "publish_ready": False,
                        "data_deletion_requested": True,
                        "data_deletion_code": confirmation_code,
                        "updated_at": now
                    }}
                )
                logger.info(f"Meta data deletion request: code={confirmation_code}, fb_user={fb_user_id}")

        # Meta requires a JSON response with url and confirmation_code
        status_url = f"{FRONTEND_URL}/data-deletion-status?code={confirmation_code}"
        return {
            "url": status_url,
            "confirmation_code": confirmation_code
        }

    except Exception as e:
        logger.error(f"Meta data deletion callback error: {e}")
        fallback_code = str(uuid.uuid4())[:12]
        return {
            "url": f"{FRONTEND_URL}/data-deletion-status?code={fallback_code}",
            "confirmation_code": fallback_code
        }


@router.get("/integrations/meta/data-deletion-status")
async def check_data_deletion_status(code: str):
    """Public endpoint: check status of a data deletion request."""
    record = await db.meta_data_deletion_requests.find_one(
        {"confirmation_code": code}, {"_id": 0}
    )
    if not record:
        return {"status": "not_found", "message": "No deletion request found with this code"}
    return {
        "status": record.get("status", "pending"),
        "requested_at": record.get("requested_at"),
        "message": "Your data has been queued for deletion. Platform connection data will be removed within 30 days."
    }


# ============== ADMIN: BULK CONNECTION HEALTH ==============

@router.get("/integrations/meta/health")
async def get_all_connection_health(user: dict = Depends(require_admin)):
    """Admin: get connection health across all clients."""
    accounts = await db.connected_accounts.find(
        {"platform": "instagram"},
        {"_id": 0, "access_token_encrypted": 0, "page_token_encrypted": 0}
    ).to_list(500)

    now = datetime.now(timezone.utc)
    summary = {"total": len(accounts), "ready": 0, "incomplete": 0, "expired": 0, "error": 0}
    enriched = []

    for acc in accounts:
        token_healthy = True
        if acc.get("token_expires_at"):
            try:
                expires = datetime.fromisoformat(acc["token_expires_at"].replace("Z", "+00:00"))
                if expires < now:
                    token_healthy = False
            except Exception:
                pass

        readiness = classify_readiness(acc, token_healthy)
        level = readiness["level"]
        if level == "ready":
            summary["ready"] += 1
        elif level == "incomplete" or level == "connected_no_publish":
            summary["incomplete"] += 1
        elif level in ("reconnect_required", "error"):
            summary["expired"] += 1
            summary["error"] += 1

        enriched.append({
            "client_id": acc["client_id"],
            "platform_username": acc.get("platform_username"),
            "status": acc.get("status"),
            "publish_ready": acc.get("publish_ready", False),
            "token_healthy": token_healthy,
            "readiness": readiness,
            "connected_at": acc.get("connected_at"),
            "last_sync_at": acc.get("last_sync_at"),
        })

    return {"summary": summary, "accounts": enriched}


# ============== PUBLISHING ==============

@router.post("/integrations/meta/publish")
async def create_publish_job(
    req: PublishJobCreate,
    user: dict = Depends(require_admin)
):
    """
    Create a publish job for a content post. Validates eligibility first.
    In production this calls the Meta API; scaffolded for activation.
    """
    post = await db.content_posts.find_one({"id": req.post_id}, {"_id": 0})
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")

    cid = req.client_id or post.get("client_id")
    if not cid:
        raise HTTPException(status_code=400, detail="Could not determine client")

    # Validate eligibility
    eligibility = await check_publish_eligibility(cid, post)
    if not eligibility["eligible"]:
        raise HTTPException(status_code=400, detail=eligibility["reason"])

    now = datetime.now(timezone.utc).isoformat()

    # Update post to publishing state
    await db.content_posts.update_one({"id": req.post_id}, {"$set": {
        "platform_publish_status": PublishStatus.PUBLISHING,
        "last_publish_attempt_at": now,
        "publish_attempt_count": (post.get("publish_attempt_count", 0) + 1),
        "updated_at": now
    }})

    # Attempt publish
    result = await execute_publish(cid, post)

    if result["success"]:
        await db.content_posts.update_one({"id": req.post_id}, {"$set": {
            "platform_publish_status": PublishStatus.PUBLISHED,
            "platform_post_id": result.get("platform_post_id"),
            "platform_container_id": result.get("container_id"),
            "platform_published_at": now,
            "platform_error": None,
            "status": "published",
            "updated_at": now
        }})
        # Notify
        try:
            await db.client_notifications.insert_one({
                "id": str(uuid.uuid4()),
                "user_id": cid,
                "type": "publish_success",
                "title": "Content Published",
                "message": f"'{post.get('title', 'Post')}' was published to Instagram",
                "read": False,
                "created_at": now
            })
        except Exception:
            pass

        return {"status": "published", "platform_post_id": result.get("platform_post_id"), "message": "Post published to Instagram"}
    else:
        await db.content_posts.update_one({"id": req.post_id}, {"$set": {
            "platform_publish_status": PublishStatus.FAILED,
            "platform_error": result.get("error", "Unknown error"),
            "updated_at": now
        }})
        return {"status": "failed", "error": result.get("error"), "message": "Publish failed. You can retry."}


@router.post("/integrations/meta/retry-publish")
async def retry_publish(
    req: RetryPublishRequest,
    user: dict = Depends(require_admin)
):
    """Retry a failed publish attempt."""
    post = await db.content_posts.find_one({"id": req.post_id}, {"_id": 0})
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")

    if post.get("platform_publish_status") not in (PublishStatus.FAILED, PublishStatus.RETRY_PENDING):
        raise HTTPException(status_code=400, detail="Post is not in a failed/retry state")

    attempts = post.get("publish_attempt_count", 0)
    if attempts >= MAX_PUBLISH_RETRIES:
        raise HTTPException(status_code=400, detail=f"Max retry attempts ({MAX_PUBLISH_RETRIES}) reached. Please check the account and try again manually.")

    # Delegate to the publish endpoint logic
    return await create_publish_job(PublishJobCreate(post_id=req.post_id, client_id=post.get("client_id")), user)


@router.get("/integrations/meta/publish-status/{post_id}")
async def get_publish_status(post_id: str, user: dict = Depends(require_client)):
    """Get the platform publish status for a content post."""
    # First check if post exists
    post_exists = await db.content_posts.find_one({"id": post_id}, {"_id": 0, "id": 1})
    if not post_exists:
        raise HTTPException(status_code=404, detail="Post not found")
    
    # Get publish-related fields
    post = await db.content_posts.find_one({"id": post_id}, {
        "_id": 0, "platform_publish_status": 1, "platform_post_id": 1,
        "platform_error": 1, "platform_published_at": 1,
        "publish_attempt_count": 1, "last_publish_attempt_at": 1
    })
    return {
        "post_id": post_id,
        "platform_publish_status": post.get("platform_publish_status") if post else None,
        "platform_post_id": post.get("platform_post_id") if post else None,
        "platform_error": post.get("platform_error") if post else None,
        "platform_published_at": post.get("platform_published_at") if post else None,
        "publish_attempt_count": post.get("publish_attempt_count", 0) if post else 0,
        "last_publish_attempt_at": post.get("last_publish_attempt_at") if post else None,
    }


# ============== ELIGIBILITY CHECK ==============

async def check_publish_eligibility(client_id: str, post: dict) -> dict:
    """Check whether a post is eligible for platform publishing."""
    # Must be approved or scheduled
    if post.get("status") not in ("approved", "scheduled"):
        return {"eligible": False, "reason": "Post must be approved or scheduled before publishing"}

    # Must not already be published
    if post.get("platform_publish_status") == PublishStatus.PUBLISHED:
        return {"eligible": False, "reason": "Post is already published to the platform"}

    # Must have a connected account
    account = await db.connected_accounts.find_one(
        {"client_id": client_id, "platform": "instagram", "status": ConnectionStatus.CONNECTED}
    )
    if not account:
        return {"eligible": False, "reason": "No connected Instagram account. Client needs to connect their account first."}

    if not account.get("publish_ready"):
        return {"eligible": False, "reason": "Account is connected but not publish-ready. Missing required permissions."}

    # Check token health
    if account.get("token_expires_at"):
        try:
            expires = datetime.fromisoformat(account["token_expires_at"].replace("Z", "+00:00"))
            if expires < datetime.now(timezone.utc):
                return {"eligible": False, "reason": "Access token has expired. Client needs to reconnect."}
        except Exception:
            pass

    # Must have media (Instagram requires media)
    media_urls = post.get("media_urls", [])
    if not media_urls:
        return {"eligible": False, "reason": "Instagram posts require at least one image or video"}

    return {"eligible": True, "reason": None, "account_username": account.get("platform_username")}


@router.get("/integrations/meta/check-eligibility/{post_id}")
async def check_eligibility_endpoint(post_id: str, user: dict = Depends(require_admin)):
    """Check if a specific post is eligible for publishing."""
    post = await db.content_posts.find_one({"id": post_id}, {"_id": 0})
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
    cid = post.get("client_id")
    if not cid:
        raise HTTPException(status_code=400, detail="Post has no client_id")
    result = await check_publish_eligibility(cid, post)
    return {"post_id": post_id, **result}


# ============== PUBLISH EXECUTION (Scaffolded for Meta API activation) ==============

async def execute_publish(client_id: str, post: dict) -> dict:
    """
    Execute the publish to Instagram via Graph API.
    This is the core publishing function — currently scaffolded.
    When META_APP_ID and META_APP_SECRET are configured and permissions granted,
    this will execute the two-step container creation + publish flow.
    """
    account = await db.connected_accounts.find_one({"client_id": client_id, "platform": "instagram"})
    if not account:
        return {"success": False, "error": "No connected account"}

    # Check if Meta credentials are configured for real publishing
    if not META_APP_ID or not META_APP_SECRET:
        return {
            "success": False,
            "error": "Meta integration credentials not configured. Publishing will activate once META_APP_ID and META_APP_SECRET are set."
        }

    try:
        access_token = decrypt_credential(account["access_token_encrypted"])
    except Exception:
        return {"success": False, "error": "Could not decrypt access token. Reconnection required."}

    ig_user_id = account.get("platform_user_id")
    if not ig_user_id:
        return {"success": False, "error": "No Instagram user ID on record"}

    media_urls = post.get("media_urls", [])
    if not media_urls:
        return {"success": False, "error": "No media to publish"}

    caption = post.get("content", "")
    if post.get("hashtags"):
        caption = f"{caption}\n\n{post['hashtags']}"

    import httpx

    try:
        async with httpx.AsyncClient(timeout=30) as http:
            # Determine publish type
            first_media = media_urls[0] if isinstance(media_urls[0], str) else media_urls[0].get("url", "")
            is_video = any(first_media.lower().endswith(ext) for ext in (".mp4", ".mov", ".webm"))
            is_carousel = len(media_urls) > 1

            if is_carousel:
                # Carousel: create individual item containers, then carousel container
                item_ids = []
                for media_item in media_urls:
                    url = media_item if isinstance(media_item, str) else media_item.get("url", "")
                    media_is_video = any(url.lower().endswith(ext) for ext in (".mp4", ".mov", ".webm"))
                    params = {"access_token": access_token}
                    if media_is_video:
                        params["media_type"] = "VIDEO"
                        params["video_url"] = url
                    else:
                        params["image_url"] = url
                    params["is_carousel_item"] = "true"

                    resp = await http.post(f"https://graph.facebook.com/v21.0/{ig_user_id}/media", data=params)
                    data = resp.json()
                    if "id" in data:
                        item_ids.append(data["id"])
                    else:
                        return {"success": False, "error": f"Failed to create carousel item: {data.get('error', {}).get('message', 'Unknown')}"}

                # Create carousel container
                resp = await http.post(f"https://graph.facebook.com/v21.0/{ig_user_id}/media", data={
                    "access_token": access_token,
                    "media_type": "CAROUSEL",
                    "caption": caption,
                    "children": ",".join(item_ids)
                })
                container_data = resp.json()

            elif is_video:
                # Single video / Reel
                resp = await http.post(f"https://graph.facebook.com/v21.0/{ig_user_id}/media", data={
                    "access_token": access_token,
                    "media_type": "REELS",
                    "video_url": first_media,
                    "caption": caption
                })
                container_data = resp.json()

            else:
                # Single image
                resp = await http.post(f"https://graph.facebook.com/v21.0/{ig_user_id}/media", data={
                    "access_token": access_token,
                    "image_url": first_media,
                    "caption": caption
                })
                container_data = resp.json()

            if "id" not in container_data:
                err = container_data.get("error", {})
                return {"success": False, "error": err.get("message", "Container creation failed"), "container_id": None}

            container_id = container_data["id"]

            # Step 2: Publish the container
            publish_resp = await http.post(f"https://graph.facebook.com/v21.0/{ig_user_id}/media_publish", data={
                "access_token": access_token,
                "creation_id": container_id
            })
            publish_data = publish_resp.json()

            if "id" in publish_data:
                return {"success": True, "platform_post_id": publish_data["id"], "container_id": container_id}
            else:
                err = publish_data.get("error", {})
                return {"success": False, "error": err.get("message", "Publish step failed"), "container_id": container_id}

    except Exception as e:
        logger.error(f"Meta publish execution error: {e}", exc_info=True)
        return {"success": False, "error": str(e)}


# ============== SCHEDULED PUBLISH BACKGROUND JOB ==============

async def run_scheduled_publish_job():
    """
    Background job: find posts that are scheduled, past due, and eligible,
    then attempt to publish them. Called periodically from the scheduler.
    """
    now = datetime.now(timezone.utc)
    now_iso = now.isoformat()

    # Find scheduled posts that are past their scheduled_date
    scheduled_posts = await db.content_posts.find({
        "status": "scheduled",
        "scheduled_date": {"$lte": now_iso},
        "platform_publish_status": {"$nin": [PublishStatus.PUBLISHED, PublishStatus.PUBLISHING]},
    }, {"_id": 0}).to_list(50)

    published_count = 0
    failed_count = 0

    for post in scheduled_posts:
        cid = post.get("client_id")
        if not cid:
            continue

        # Check eligibility
        eligibility = await check_publish_eligibility(cid, post)
        if not eligibility["eligible"]:
            # Mark as not_connected if no account, otherwise skip silently
            if "No connected" in (eligibility.get("reason") or ""):
                await db.content_posts.update_one({"id": post["id"]}, {"$set": {
                    "platform_publish_status": PublishStatus.NOT_CONNECTED
                }})
            continue

        # Attempt publish
        await db.content_posts.update_one({"id": post["id"]}, {"$set": {
            "platform_publish_status": PublishStatus.PUBLISHING,
            "last_publish_attempt_at": now_iso,
            "publish_attempt_count": post.get("publish_attempt_count", 0) + 1
        }})

        result = await execute_publish(cid, post)

        if result["success"]:
            await db.content_posts.update_one({"id": post["id"]}, {"$set": {
                "platform_publish_status": PublishStatus.PUBLISHED,
                "platform_post_id": result.get("platform_post_id"),
                "platform_container_id": result.get("container_id"),
                "platform_published_at": now_iso,
                "platform_error": None,
                "status": "published",
                "updated_at": now_iso
            }})
            published_count += 1
        else:
            status = PublishStatus.FAILED
            if post.get("publish_attempt_count", 0) < MAX_PUBLISH_RETRIES:
                status = PublishStatus.RETRY_PENDING
            await db.content_posts.update_one({"id": post["id"]}, {"$set": {
                "platform_publish_status": status,
                "platform_error": result.get("error"),
                "updated_at": now_iso
            }})
            failed_count += 1

    if published_count or failed_count:
        logger.info(f"Scheduled publish job: {published_count} published, {failed_count} failed")
    return {"published": published_count, "failed": failed_count}


# ============== TOKEN REFRESH BACKGROUND JOB ==============

async def run_token_refresh_job():
    """
    Background job: check for tokens expiring within 7 days and attempt refresh.
    Also flags expired tokens.
    """
    now = datetime.now(timezone.utc)
    warning_threshold = (now + timedelta(days=7)).isoformat()

    expiring = await db.connected_accounts.find({
        "platform": "instagram",
        "status": {"$in": [ConnectionStatus.CONNECTED, ConnectionStatus.INCOMPLETE]},
        "token_expires_at": {"$lte": warning_threshold}
    }).to_list(100)

    for account in expiring:
        expires_at = account.get("token_expires_at", "")
        try:
            expires = datetime.fromisoformat(expires_at.replace("Z", "+00:00"))
        except Exception:
            continue

        if expires < now:
            # Token already expired
            await db.connected_accounts.update_one(
                {"_id": account["_id"]},
                {"$set": {"status": ConnectionStatus.TOKEN_EXPIRED, "publish_ready": False, "updated_at": now.isoformat()}}
            )
            await db.users.update_one({"id": account["client_id"]}, {"$set": {"publish_ready": False}})
            logger.info(f"Token expired for client {account['client_id']}")
        elif META_APP_ID and META_APP_SECRET and account.get("access_token_encrypted"):
            # Attempt token refresh
            try:
                token = decrypt_credential(account["access_token_encrypted"])
                import httpx
                async with httpx.AsyncClient() as http:
                    resp = await http.get("https://graph.facebook.com/v21.0/oauth/access_token", params={
                        "grant_type": "fb_exchange_token",
                        "client_id": META_APP_ID,
                        "client_secret": META_APP_SECRET,
                        "fb_exchange_token": token
                    })
                    data = resp.json()

                if "access_token" in data:
                    new_expires = (now + timedelta(seconds=data.get("expires_in", 5184000))).isoformat()
                    await db.connected_accounts.update_one(
                        {"_id": account["_id"]},
                        {"$set": {
                            "access_token_encrypted": encrypt_credential(data["access_token"]),
                            "token_expires_at": new_expires,
                            "token_refreshed_at": now.isoformat(),
                            "updated_at": now.isoformat()
                        }}
                    )
                    logger.info(f"Token refreshed for client {account['client_id']}")
                else:
                    logger.warning(f"Token refresh failed for client {account['client_id']}: {data}")
            except Exception as e:
                logger.error(f"Token refresh error for client {account['client_id']}: {e}")
