# Real Platform Insights - Sync & Storage
# Replaces mocked social listening with real connected-account data
from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from typing import Optional
import uuid
import os
import logging
from datetime import datetime, timezone, timedelta

import sys
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from shared.database import db
from routes.auth import get_current_user
from utils.encryption import decrypt_credential

logger = logging.getLogger(__name__)

router = APIRouter(tags=["Platform Insights"])

META_APP_ID = os.environ.get("META_APP_ID")

# ============== AUTH ==============

async def require_admin(current_user: dict = Depends(get_current_user)):
    if not current_user.get("is_admin") and current_user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    return current_user

async def require_client_or_admin(current_user: dict = Depends(get_current_user)):
    return current_user

def resolve_client_id(user, explicit=None):
    if user.get("is_admin") and explicit:
        return explicit
    return user.get("parent_user_id") or user["id"]

# ============== ENDPOINTS ==============

@router.get("/platform-insights/account/{client_id}")
async def get_account_insights(client_id: str, days: int = 30, user: dict = Depends(require_client_or_admin)):
    """Get real platform insights for a client's connected account."""
    # Get connected account
    account = await db.connected_accounts.find_one(
        {"client_id": client_id, "platform": "instagram"},
        {"_id": 0, "access_token_encrypted": 0, "page_token_encrypted": 0}
    )

    if not account or account.get("status") != "connected":
        return {
            "connected": False,
            "message": "No connected Instagram account",
            "account": None,
            "metrics": None,
            "history": [],
            "posts_performance": []
        }

    # Get latest snapshot
    latest = await db.platform_insights.find_one(
        {"client_id": client_id, "platform": "instagram"},
        {"_id": 0},
        sort=[("snapshot_date", -1)]
    )

    # Get history for trend
    cutoff = (datetime.now(timezone.utc) - timedelta(days=days)).isoformat()
    history = await db.platform_insights.find(
        {"client_id": client_id, "platform": "instagram", "created_at": {"$gte": cutoff}},
        {"_id": 0}
    ).sort("snapshot_date", 1).to_list(90)

    # Get post-level performance
    posts_perf = await db.content_posts.find(
        {"client_id": client_id, "platform_post_id": {"$exists": True, "$ne": None}},
        {"_id": 0, "id": 1, "title": 1, "platform_post_id": 1, "platform_published_at": 1,
         "platform_metrics": 1, "content_type": 1, "media_urls": 1}
    ).sort("platform_published_at", -1).limit(20).to_list(20)

    return {
        "connected": True,
        "account": {
            "username": account.get("platform_username"),
            "name": account.get("platform_name"),
            "profile_picture_url": account.get("profile_picture_url"),
            "account_type": account.get("account_type"),
            "followers_count": account.get("followers_count", 0),
            "media_count": account.get("media_count", 0),
            "last_sync_at": account.get("last_sync_at"),
        },
        "metrics": latest.get("account_metrics") if latest else None,
        "snapshot_date": latest.get("snapshot_date") if latest else None,
        "history": history,
        "posts_performance": posts_perf
    }


@router.get("/platform-insights/summary")
async def get_insights_summary(user: dict = Depends(require_admin)):
    """Admin: summary of all connected account insights."""
    accounts = await db.connected_accounts.find(
        {"platform": "instagram", "status": "connected"},
        {"_id": 0, "access_token_encrypted": 0, "page_token_encrypted": 0}
    ).to_list(200)

    summaries = []
    for acc in accounts:
        cid = acc["client_id"]
        client = await db.users.find_one({"id": cid}, {"_id": 0, "business_name": 1})
        latest = await db.platform_insights.find_one(
            {"client_id": cid, "platform": "instagram"},
            {"_id": 0},
            sort=[("snapshot_date", -1)]
        )
        summaries.append({
            "client_id": cid,
            "business_name": client.get("business_name") if client else "Unknown",
            "username": acc.get("platform_username"),
            "followers_count": acc.get("followers_count", 0),
            "last_sync_at": acc.get("last_sync_at"),
            "latest_metrics": latest.get("account_metrics") if latest else None,
            "snapshot_date": latest.get("snapshot_date") if latest else None,
        })

    return {"accounts": summaries, "total": len(summaries)}


@router.post("/platform-insights/sync-now")
async def manual_sync_now(client_id: Optional[str] = None, user: dict = Depends(require_admin)):
    """Admin: trigger an immediate sync for one or all connected accounts."""
    if client_id:
        result = await sync_account_insights(client_id)
        return {"status": "completed", "results": [result]}
    else:
        results = await run_insights_sync_job()
        return {"status": "completed", "results": results}


@router.get("/platform-insights/client-metrics")
async def get_client_metrics(user: dict = Depends(require_client_or_admin)):
    """Client: get own platform metrics for dashboard display."""
    cid = resolve_client_id(user)

    account = await db.connected_accounts.find_one(
        {"client_id": cid, "platform": "instagram", "status": "connected"},
        {"_id": 0, "access_token_encrypted": 0, "page_token_encrypted": 0}
    )

    if not account:
        return {"connected": False, "metrics": None, "account": None}

    latest = await db.platform_insights.find_one(
        {"client_id": cid, "platform": "instagram"},
        {"_id": 0},
        sort=[("snapshot_date", -1)]
    )

    # Get published post count
    published_count = await db.content_posts.count_documents({
        "client_id": cid, "platform_post_id": {"$exists": True, "$ne": None}
    })

    return {
        "connected": True,
        "account": {
            "username": account.get("platform_username"),
            "profile_picture_url": account.get("profile_picture_url"),
            "followers_count": account.get("followers_count", 0),
        },
        "metrics": latest.get("account_metrics") if latest else None,
        "snapshot_date": latest.get("snapshot_date") if latest else None,
        "last_sync_at": account.get("last_sync_at"),
        "posts_published_via_swave": published_count
    }


# ============== SYNC ENGINE ==============

async def sync_account_insights(client_id: str) -> dict:
    """Sync real insights for a single connected account."""
    account = await db.connected_accounts.find_one(
        {"client_id": client_id, "platform": "instagram", "status": "connected"}
    )

    if not account:
        return {"client_id": client_id, "status": "skipped", "reason": "no_connected_account"}

    if not account.get("access_token_encrypted"):
        return {"client_id": client_id, "status": "skipped", "reason": "no_token"}

    if not META_APP_ID:
        # Without Meta credentials, pull what we can from stored account data
        return await _store_cached_snapshot(client_id, account)

    try:
        token = decrypt_credential(account["access_token_encrypted"])
    except Exception:
        return {"client_id": client_id, "status": "error", "reason": "token_decrypt_failed"}

    ig_user_id = account.get("platform_user_id")
    if not ig_user_id:
        return {"client_id": client_id, "status": "error", "reason": "no_ig_user_id"}

    import httpx
    now = datetime.now(timezone.utc)
    now_iso = now.isoformat()

    try:
        async with httpx.AsyncClient(timeout=20) as http:
            # Fetch account info (always available with instagram_basic)
            profile_resp = await http.get(
                f"https://graph.facebook.com/v21.0/{ig_user_id}",
                params={
                    "access_token": token,
                    "fields": "id,username,name,profile_picture_url,followers_count,follows_count,media_count"
                }
            )
            profile_data = profile_resp.json()

            if "error" in profile_data:
                err = profile_data["error"]
                logger.warning(f"IG profile fetch failed for {client_id}: {err.get('message')}")
                # Token might be expired
                if err.get("code") == 190:
                    await db.connected_accounts.update_one(
                        {"client_id": client_id, "platform": "instagram"},
                        {"$set": {"status": "token_expired", "publish_ready": False, "error_message": err.get("message")}}
                    )
                return {"client_id": client_id, "status": "error", "reason": err.get("message", "api_error")}

            # Update account record with fresh data
            await db.connected_accounts.update_one(
                {"client_id": client_id, "platform": "instagram"},
                {"$set": {
                    "followers_count": profile_data.get("followers_count", 0),
                    "media_count": profile_data.get("media_count", 0),
                    "platform_username": profile_data.get("username"),
                    "platform_name": profile_data.get("name"),
                    "profile_picture_url": profile_data.get("profile_picture_url"),
                    "last_sync_at": now_iso,
                    "updated_at": now_iso,
                    "error_message": None
                }}
            )

            # Fetch account-level insights if we have instagram_manage_insights permission
            account_metrics = {
                "followers_count": profile_data.get("followers_count", 0),
                "follows_count": profile_data.get("follows_count", 0),
                "media_count": profile_data.get("media_count", 0),
            }

            has_insights_perm = "instagram_manage_insights" in (account.get("permissions_granted") or [])

            if has_insights_perm:
                try:
                    insights_resp = await http.get(
                        f"https://graph.facebook.com/v21.0/{ig_user_id}/insights",
                        params={
                            "access_token": token,
                            "metric": "impressions,reach,profile_views,accounts_engaged",
                            "period": "day",
                            "since": int((now - timedelta(days=28)).timestamp()),
                            "until": int(now.timestamp())
                        }
                    )
                    insights_data = insights_resp.json()

                    for metric in insights_data.get("data", []):
                        name = metric.get("name")
                        values = metric.get("values", [])
                        total = sum(v.get("value", 0) for v in values if isinstance(v.get("value"), (int, float)))
                        account_metrics[name] = total
                except Exception as e:
                    logger.warning(f"Insights fetch failed for {client_id}: {e}")

            # Fetch recent media performance
            try:
                media_resp = await http.get(
                    f"https://graph.facebook.com/v21.0/{ig_user_id}/media",
                    params={
                        "access_token": token,
                        "fields": "id,caption,media_type,timestamp,like_count,comments_count,permalink",
                        "limit": 25
                    }
                )
                media_data = media_resp.json()
                media_items = media_data.get("data", [])

                # Update content_posts with real metrics where we can match
                for item in media_items:
                    ig_media_id = item.get("id")
                    metrics = {
                        "likes": item.get("like_count", 0),
                        "comments": item.get("comments_count", 0),
                    }
                    # Try to match to SWAVE content posts
                    await db.content_posts.update_many(
                        {"client_id": client_id, "platform_post_id": ig_media_id},
                        {"$set": {"platform_metrics": metrics, "updated_at": now_iso}}
                    )

                account_metrics["recent_posts_fetched"] = len(media_items)
                account_metrics["total_recent_likes"] = sum(m.get("like_count", 0) for m in media_items)
                account_metrics["total_recent_comments"] = sum(m.get("comments_count", 0) for m in media_items)

            except Exception as e:
                logger.warning(f"Media fetch failed for {client_id}: {e}")

        # Store snapshot
        snapshot = {
            "id": str(uuid.uuid4()),
            "client_id": client_id,
            "platform": "instagram",
            "snapshot_date": now.strftime("%Y-%m-%d"),
            "account_metrics": account_metrics,
            "created_at": now_iso
        }
        await db.platform_insights.insert_one(snapshot)

        return {"client_id": client_id, "status": "synced", "metrics": account_metrics}

    except Exception as e:
        logger.error(f"Insights sync error for {client_id}: {e}", exc_info=True)
        return {"client_id": client_id, "status": "error", "reason": str(e)}


async def _store_cached_snapshot(client_id: str, account: dict) -> dict:
    """Store a snapshot from cached account data when API isn't available."""
    now = datetime.now(timezone.utc)
    metrics = {
        "followers_count": account.get("followers_count", 0),
        "media_count": account.get("media_count", 0),
        "source": "cached"
    }

    # Check if we already have a snapshot today
    today = now.strftime("%Y-%m-%d")
    existing = await db.platform_insights.find_one(
        {"client_id": client_id, "platform": "instagram", "snapshot_date": today}
    )
    if not existing:
        await db.platform_insights.insert_one({
            "id": str(uuid.uuid4()),
            "client_id": client_id,
            "platform": "instagram",
            "snapshot_date": today,
            "account_metrics": metrics,
            "created_at": now.isoformat()
        })

    return {"client_id": client_id, "status": "cached_snapshot", "metrics": metrics}


async def run_insights_sync_job() -> list:
    """Background job: sync insights for all connected accounts."""
    accounts = await db.connected_accounts.find(
        {"platform": "instagram", "status": "connected"},
        {"_id": 0, "client_id": 1}
    ).to_list(200)

    results = []
    for acc in accounts:
        result = await sync_account_insights(acc["client_id"])
        results.append(result)
    return results


async def sync_post_metrics_job():
    """Background job: update metrics for recently published posts."""
    if not META_APP_ID:
        return

    # Find posts published in the last 7 days
    cutoff = (datetime.now(timezone.utc) - timedelta(days=7)).isoformat()
    posts = await db.content_posts.find({
        "platform_post_id": {"$exists": True, "$ne": None},
        "platform_published_at": {"$gte": cutoff}
    }, {"_id": 0, "id": 1, "client_id": 1, "platform_post_id": 1}).to_list(100)

    for post in posts:
        cid = post.get("client_id")
        ig_media_id = post.get("platform_post_id")
        if not cid or not ig_media_id:
            continue

        account = await db.connected_accounts.find_one(
            {"client_id": cid, "platform": "instagram", "status": "connected"}
        )
        if not account or not account.get("access_token_encrypted"):
            continue

        try:
            token = decrypt_credential(account["access_token_encrypted"])
            import httpx
            async with httpx.AsyncClient(timeout=15) as http:
                resp = await http.get(
                    f"https://graph.facebook.com/v21.0/{ig_media_id}",
                    params={"access_token": token, "fields": "like_count,comments_count,timestamp"}
                )
                data = resp.json()
                if "error" not in data:
                    metrics = {
                        "likes": data.get("like_count", 0),
                        "comments": data.get("comments_count", 0),
                    }
                    await db.content_posts.update_one(
                        {"id": post["id"]},
                        {"$set": {"platform_metrics": metrics, "updated_at": datetime.now(timezone.utc).isoformat()}}
                    )
        except Exception as e:
            logger.warning(f"Post metric sync failed for {post['id']}: {e}")
