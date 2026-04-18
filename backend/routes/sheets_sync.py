# Google Sheets Content Sync
# Reads a publicly shared Google Sheet and syncs rows into content_posts
import re
import csv
import io
import logging
import uuid
import httpx
from datetime import datetime, timezone, timedelta
from typing import Optional, Dict, Any, List
from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel

from shared.database import db
from routes.auth import get_current_user

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/sheets-sync", tags=["Sheets Sync"])

async def require_admin(current_user: dict = Depends(get_current_user)):
    if not current_user.get("is_admin") and current_user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    return current_user

# ─── Helpers ─────────────────────────────────────────────────

SHEET_ID_RE = re.compile(r"/spreadsheets/d/([a-zA-Z0-9_-]+)")

def extract_sheet_id(url: str) -> str:
    m = SHEET_ID_RE.search(url)
    if not m:
        raise ValueError("Could not find a Google Sheet ID in the URL")
    return m.group(1)


def csv_export_url(sheet_id: str, gid: int = 0) -> str:
    return f"https://docs.google.com/spreadsheets/d/{sheet_id}/export?format=csv&gid={gid}"


async def fetch_sheet_csv(sheet_id: str, gid: int = 0) -> str:
    url = csv_export_url(sheet_id, gid)
    async with httpx.AsyncClient(follow_redirects=True, timeout=30) as client:
        resp = await client.get(url)
        if resp.status_code != 200:
            raise RuntimeError(f"Google Sheets returned HTTP {resp.status_code}")
        return resp.text


def normalize_header(h: str) -> str:
    return re.sub(r"[^a-z0-9]+", "_", h.strip().lower()).strip("_")


# Column → content_post field mapping
COLUMN_MAP = {
    "post_id":              "sheet_post_id",
    "client":               "_client_name",
    "campaign_name":        "campaign_name",
    "client_folder_link":   "client_folder_link",
    "content_month":        "content_month",
    "content_pillar":       "content_pillar",
    "objective":            "objective",
    "platform":             "platform",
    "format":               "content_type",
    "product_offer":        "product_offer",
    "hook_first_line":      "title",
    "brief_visual_direction": "brief",
    "canva_link":           "canva_preview_link",
    "caption_draft":        "_caption_draft",
    "final_caption":        "content",
    "hashtags":             "hashtags",
    "cta":                  "cta",
    "asset_owner":          "asset_owner",
    "caption_owner":        "caption_owner",
    "internal_reviewer":    "internal_reviewer",
    "status":               "_sheet_status",
    "priority":             "priority",
    "internal_review_notes": "internal_review_notes",
    "client_review_status": "client_review_status",
    "client_review_sent_date": "client_review_sent_date",
    "client_notes":         "client_notes",
    "approved":             "_approved",
    "client_approval_date": "client_approval_date",
    "crm_shared":           "crm_shared",
    "scheduled_date":       "scheduled_date",
    "posted":               "_posted",
    "publish_link":         "publish_link",
    "last_updated":         "_last_updated",
}

STATUS_MAP = {
    "draft": "draft",
    "in progress": "draft",
    "in review": "pending_review",
    "pending review": "pending_review",
    "pending_review": "pending_review",
    "reviewed": "pending_review",
    "approved": "approved",
    "scheduled": "scheduled",
    "published": "published",
    "posted": "published",
    "live": "published",
    "failed": "failed",
    "revision": "draft",
    "revision requested": "draft",
}

FORMAT_MAP = {
    "reel": "reel",
    "reels": "reel",
    "video": "reel",
    "image": "image",
    "photo": "image",
    "static": "image",
    "carousel": "carousel",
    "story": "story",
    "stories": "story",
}


def parse_date(val: str) -> str:
    if not val or not val.strip():
        return ""
    val = val.strip()
    for fmt in ("%Y-%m-%d", "%m/%d/%Y", "%d/%m/%Y", "%Y/%m/%d", "%d-%m-%Y", "%m-%d-%Y", "%B %d, %Y", "%b %d, %Y"):
        try:
            return datetime.strptime(val, fmt).strftime("%Y-%m-%d")
        except ValueError:
            continue
    return val


def map_row(headers: List[str], row: List[str]) -> Dict[str, Any]:
    mapped: Dict[str, Any] = {}
    for i, header in enumerate(headers):
        norm = normalize_header(header)
        field = COLUMN_MAP.get(norm)
        if field and i < len(row):
            mapped[field] = row[i].strip() if row[i] else ""
    return mapped


async def resolve_client_id(client_name: str) -> Optional[str]:
    if not client_name:
        return None
    client = await db.users.find_one(
        {"business_name": {"$regex": f"^{re.escape(client_name)}$", "$options": "i"}, "role": {"$in": ["client", "user"]}},
        {"id": 1}
    )
    return client["id"] if client else None


# ─── API Models ──────────────────────────────────────────────

class SheetConfig(BaseModel):
    sheet_url: str
    gid: int = 0


# ─── Endpoints ───────────────────────────────────────────────

@router.post("/configure")
async def configure_sheet(config: SheetConfig, admin: dict = Depends(require_admin)):
    try:
        sheet_id = extract_sheet_id(config.sheet_url)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    now = datetime.now(timezone.utc).isoformat()
    await db.admin_settings.update_one(
        {"type": "sheets_sync"},
        {"$set": {
            "type": "sheets_sync",
            "sheet_url": config.sheet_url,
            "sheet_id": sheet_id,
            "gid": config.gid,
            "configured_by": admin["id"],
            "configured_at": now,
            "updated_at": now,
        }},
        upsert=True,
    )
    return {"status": "configured", "sheet_id": sheet_id}


@router.get("/status")
async def get_sync_status(admin: dict = Depends(require_admin)):
    cfg = await db.admin_settings.find_one({"type": "sheets_sync"}, {"_id": 0})
    if not cfg:
        return {"configured": False}
    return {
        "configured": True,
        "sheet_url": cfg.get("sheet_url"),
        "sheet_id": cfg.get("sheet_id"),
        "last_sync": cfg.get("last_sync_at"),
        "last_sync_result": cfg.get("last_sync_result"),
        "rows_synced": cfg.get("rows_synced", 0),
    }


@router.post("/sync-now")
async def sync_now(admin: dict = Depends(require_admin)):
    cfg = await db.admin_settings.find_one({"type": "sheets_sync"}, {"_id": 0})
    if not cfg or not cfg.get("sheet_id"):
        raise HTTPException(status_code=400, detail="No Google Sheet configured. Go to Settings > Google Sheets to add one.")

    result = await run_sheet_sync(cfg["sheet_id"], cfg.get("gid", 0))

    now = datetime.now(timezone.utc).isoformat()
    await db.admin_settings.update_one(
        {"type": "sheets_sync"},
        {"$set": {"last_sync_at": now, "last_sync_result": result["status"], "rows_synced": result.get("created", 0) + result.get("updated", 0)}},
    )
    return result


@router.delete("/configure")
async def remove_sheet_config(admin: dict = Depends(require_admin)):
    await db.admin_settings.delete_one({"type": "sheets_sync"})
    return {"status": "removed"}


# ─── Core Sync Logic ─────────────────────────────────────────

async def run_sheet_sync(sheet_id: str, gid: int = 0) -> dict:
    try:
        raw_csv = await fetch_sheet_csv(sheet_id, gid)
    except Exception as e:
        logger.error(f"Sheet fetch failed: {e}")
        return {"status": "error", "detail": str(e)}

    reader = csv.reader(io.StringIO(raw_csv))
    rows = list(reader)
    if len(rows) < 2:
        return {"status": "empty", "detail": "Sheet has no data rows"}

    headers = rows[0]
    data_rows = rows[1:]

    created = 0
    updated = 0
    skipped = 0
    errors = []
    now = datetime.now(timezone.utc).isoformat()

    for row_num, row in enumerate(data_rows, start=2):
        try:
            mapped = map_row(headers, row)
            if not mapped.get("title") and not mapped.get("content") and not mapped.get("_caption_draft"):
                skipped += 1
                continue

            # Resolve client
            client_name = mapped.pop("_client_name", "")
            client_id = await resolve_client_id(client_name)

            # Use final caption, fall back to draft
            if not mapped.get("content"):
                mapped["content"] = mapped.pop("_caption_draft", "")
            else:
                mapped.pop("_caption_draft", None)

            # Map status
            raw_status = mapped.pop("_sheet_status", "").lower()
            mapped["status"] = STATUS_MAP.get(raw_status, "draft")

            # Map format
            raw_format = (mapped.get("content_type") or "").lower()
            mapped["content_type"] = FORMAT_MAP.get(raw_format, raw_format or "image")

            # Parse dates
            if mapped.get("scheduled_date"):
                mapped["scheduled_date"] = parse_date(mapped["scheduled_date"])

            # Approval
            approved_raw = mapped.pop("_approved", "").lower()
            if approved_raw in ("yes", "true", "1", "y"):
                if mapped["status"] not in ("published", "scheduled"):
                    mapped["status"] = "approved"

            # Posted
            posted_raw = mapped.pop("_posted", "").lower()
            if posted_raw in ("yes", "true", "1", "y"):
                mapped["status"] = "published"

            mapped.pop("_last_updated", None)

            # Platform normalization
            raw_platform = (mapped.get("platform") or "").lower().strip()
            platform_map = {"ig": "instagram", "fb": "facebook", "tt": "tiktok", "li": "linkedin", "tw": "twitter", "yt": "youtube"}
            mapped["platform"] = platform_map.get(raw_platform, raw_platform or "instagram")
            if mapped["platform"] not in mapped.get("platforms", []):
                mapped["platforms"] = [mapped["platform"]]

            # Dedup by sheet_post_id
            sheet_post_id = mapped.get("sheet_post_id", "").strip()
            if not sheet_post_id:
                sheet_post_id = f"row_{row_num}"
                mapped["sheet_post_id"] = sheet_post_id

            existing = await db.content_posts.find_one({"sheet_post_id": sheet_post_id}, {"_id": 0, "id": 1})

            if existing:
                await db.content_posts.update_one(
                    {"id": existing["id"]},
                    {"$set": {**mapped, "client_id": client_id or existing.get("client_id"), "updated_at": now, "sync_source": "google_sheets"}}
                )
                updated += 1
            else:
                post_doc = {
                    "id": str(uuid.uuid4()),
                    **mapped,
                    "client_id": client_id,
                    "client_name": client_name,
                    "media_urls": [],
                    "sync_source": "google_sheets",
                    "created_at": now,
                    "updated_at": now,
                    "audit_history": [],
                }
                await db.content_posts.insert_one(post_doc)
                created += 1

        except Exception as exc:
            errors.append(f"Row {row_num}: {exc}")
            logger.warning(f"Sheet sync row {row_num} error: {exc}")

    return {"status": "ok", "created": created, "updated": updated, "skipped": skipped, "errors": errors[:10], "total_rows": len(data_rows)}


# ─── Scheduled Sync (called from server.py scheduler) ────────

async def scheduled_sheet_sync():
    cfg = await db.admin_settings.find_one({"type": "sheets_sync"}, {"_id": 0})
    if not cfg or not cfg.get("sheet_id"):
        return
    try:
        result = await run_sheet_sync(cfg["sheet_id"], cfg.get("gid", 0))
        now = datetime.now(timezone.utc).isoformat()
        await db.admin_settings.update_one(
            {"type": "sheets_sync"},
            {"$set": {"last_sync_at": now, "last_sync_result": result["status"], "rows_synced": result.get("created", 0) + result.get("updated", 0)}},
        )
        logger.info(f"Scheduled sheets sync: {result}")
    except Exception as exc:
        logger.error(f"Scheduled sheets sync failed: {exc}")
