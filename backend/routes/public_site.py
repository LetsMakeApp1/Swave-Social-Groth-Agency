from copy import deepcopy
from datetime import datetime, timezone
from typing import Any, Dict, Optional
import logging

from fastapi import APIRouter, Depends, File, Form, HTTPException, Response, UploadFile
from pydantic import BaseModel

from routes.auth import get_current_user
from shared.database import db
from shared.public_site_defaults import get_default_public_page_content

logger = logging.getLogger(__name__)

router = APIRouter(tags=["Public Site"])


async def require_admin(current_user: dict = Depends(get_current_user)):
    if not current_user.get("is_admin") and current_user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    return current_user


class PublicSiteDraftUpdate(BaseModel):
    content: Dict[str, Any]


class PublicSiteMediaUpdate(BaseModel):
    page: Optional[str] = None
    section: Optional[str] = None
    label: Optional[str] = None
    alt_text: Optional[str] = None


def merge_dicts(base: Dict[str, Any], override: Dict[str, Any]) -> Dict[str, Any]:
    merged = deepcopy(base)
    for key, value in (override or {}).items():
        if isinstance(value, dict) and isinstance(merged.get(key), dict):
            merged[key] = merge_dicts(merged[key], value)
        else:
            merged[key] = value
    return merged


def normalize_public_content(page: str, content: Optional[Dict[str, Any]]) -> Dict[str, Any]:
    defaults = get_default_public_page_content(page)
    return merge_dicts(defaults, content or {})


async def ensure_public_page(page: str) -> Dict[str, Any]:
    existing = await db.public_site_content.find_one({"page": page}, {"_id": 0})
    if existing:
        return existing

    now = datetime.now(timezone.utc).isoformat()
    default_content = get_default_public_page_content(page)
    doc = {
        "page": page,
        "draft": default_content,
        "published": default_content,
        "previous_published": default_content,
        "updated_at": now,
        "updated_by": "system",
        "published_at": now,
        "published_by": "system",
    }
    await db.public_site_content.insert_one(deepcopy(doc))
    return doc


def serialize_public_page(doc: Dict[str, Any]) -> Dict[str, Any]:
    page = doc.get("page", "homepage")
    return {
        "page": page,
        "draft": normalize_public_content(page, doc.get("draft")),
        "published": normalize_public_content(page, doc.get("published")),
        "previous_published": normalize_public_content(page, doc.get("previous_published")),
        "updated_at": doc.get("updated_at"),
        "updated_by": doc.get("updated_by"),
        "published_at": doc.get("published_at"),
        "published_by": doc.get("published_by"),
    }


def serialize_media(record: Dict[str, Any]) -> Dict[str, Any]:
    return {
        "id": record.get("id"),
        "page": record.get("page"),
        "section": record.get("section"),
        "label": record.get("label"),
        "alt_text": record.get("alt_text"),
        "original_filename": record.get("original_filename"),
        "content_type": record.get("content_type"),
        "size": record.get("size"),
        "created_at": record.get("created_at"),
        "created_by": record.get("created_by"),
        "url": f"/api/public-site/media/{record.get('id')}",
        "storage_path": record.get("storage_path"),
    }


@router.get("/admin/public-site/media")
async def list_public_site_media(page: Optional[str] = None, section: Optional[str] = None, admin: dict = Depends(require_admin)):
    query: Dict[str, Any] = {"is_deleted": False}
    if page:
        query["page"] = page
    if section:
        query["section"] = section
    items = await db.public_site_media.find(query, {"_id": 0}).sort("created_at", -1).to_list(200)
    return {"items": [serialize_media(item) for item in items]}


@router.get("/admin/public-site/{page}")
async def get_public_site_page(page: str, admin: dict = Depends(require_admin)):
    doc = await ensure_public_page(page)
    return serialize_public_page(doc)


@router.put("/admin/public-site/{page}/draft")
async def update_public_site_draft(page: str, payload: PublicSiteDraftUpdate, admin: dict = Depends(require_admin)):
    current = await ensure_public_page(page)
    normalized = normalize_public_content(page, payload.content)
    now = datetime.now(timezone.utc).isoformat()
    await db.public_site_content.update_one(
        {"page": page},
        {"$set": {"draft": normalized, "updated_at": now, "updated_by": admin.get("id") or admin.get("email")}}
    )
    updated = await db.public_site_content.find_one({"page": page}, {"_id": 0})
    return serialize_public_page(updated or current)


@router.post("/admin/public-site/{page}/publish")
async def publish_public_site_page(page: str, admin: dict = Depends(require_admin)):
    current = await ensure_public_page(page)
    now = datetime.now(timezone.utc).isoformat()
    published = normalize_public_content(page, current.get("draft"))
    await db.public_site_content.update_one(
        {"page": page},
        {"$set": {
            "previous_published": normalize_public_content(page, current.get("published")),
            "published": published,
            "published_at": now,
            "published_by": admin.get("id") or admin.get("email"),
            "updated_at": now,
            "updated_by": admin.get("id") or admin.get("email"),
        }}
    )
    updated = await db.public_site_content.find_one({"page": page}, {"_id": 0})
    return serialize_public_page(updated or current)


@router.post("/admin/public-site/{page}/rollback")
async def rollback_public_site_page(page: str, admin: dict = Depends(require_admin)):
    current = await ensure_public_page(page)
    previous = normalize_public_content(page, current.get("previous_published"))
    now = datetime.now(timezone.utc).isoformat()
    await db.public_site_content.update_one(
        {"page": page},
        {"$set": {
            "draft": previous,
            "published": previous,
            "updated_at": now,
            "updated_by": admin.get("id") or admin.get("email"),
            "published_at": now,
            "published_by": admin.get("id") or admin.get("email"),
        }}
    )
    updated = await db.public_site_content.find_one({"page": page}, {"_id": 0})
    return serialize_public_page(updated or current)


@router.get("/public-site/{page}")
async def get_public_site_page_public(page: str):
    doc = await ensure_public_page(page)
    serialized = serialize_public_page(doc)
    return {
        "page": page,
        "content": serialized["published"],
        "updated_at": serialized.get("published_at") or serialized.get("updated_at"),
    }


@router.post("/admin/public-site/media")
async def upload_public_site_media(
    file: UploadFile = File(...),
    page: str = Form("homepage"),
    section: str = Form("homepage"),
    label: str = Form(""),
    alt_text: str = Form(""),
    admin: dict = Depends(require_admin),
):
    allowed_types = {"image/jpeg", "image/png", "image/webp", "image/gif"}
    if file.content_type not in allowed_types:
        raise HTTPException(status_code=400, detail="Unsupported image type")

    contents = await file.read()
    if len(contents) > 10 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="Image too large")

    try:
        from utils.storage import upload_file

        upload = upload_file(contents, file.filename, file.content_type or "application/octet-stream", subfolder="public-site")
    except Exception as exc:
        logger.error(f"Failed to upload public site media: {exc}")
        raise HTTPException(status_code=500, detail="Failed to upload image")

    record = {
        "id": upload["file_id"],
        "page": page,
        "section": section,
        "label": label or file.filename,
        "alt_text": alt_text,
        "original_filename": file.filename,
        "content_type": file.content_type,
        "size": upload.get("size"),
        "storage_path": upload["storage_path"],
        "created_at": datetime.now(timezone.utc).isoformat(),
        "created_by": admin.get("id") or admin.get("email"),
        "is_deleted": False,
    }
    await db.public_site_media.update_one({"id": record["id"]}, {"$set": record}, upsert=True)
    return serialize_media(record)


@router.put("/admin/public-site/media/{media_id}")
async def update_public_site_media(media_id: str, payload: PublicSiteMediaUpdate, admin: dict = Depends(require_admin)):
    update_data = {key: value for key, value in payload.model_dump().items() if value is not None}
    if not update_data:
        raise HTTPException(status_code=400, detail="No media updates provided")
    result = await db.public_site_media.update_one({"id": media_id, "is_deleted": False}, {"$set": update_data})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Media not found")
    updated = await db.public_site_media.find_one({"id": media_id, "is_deleted": False}, {"_id": 0})
    return serialize_media(updated)


@router.delete("/admin/public-site/media/{media_id}")
async def delete_public_site_media(media_id: str, admin: dict = Depends(require_admin)):
    result = await db.public_site_media.update_one(
        {"id": media_id, "is_deleted": False},
        {"$set": {"is_deleted": True, "deleted_at": datetime.now(timezone.utc).isoformat(), "deleted_by": admin.get("id") or admin.get("email")}}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Media not found")
    return {"status": "deleted", "media_id": media_id}


@router.get("/public-site/media/{media_id}")
async def serve_public_site_media(media_id: str):
    media = await db.public_site_media.find_one({"id": media_id, "is_deleted": False}, {"_id": 0})
    if not media:
        raise HTTPException(status_code=404, detail="Media not found")

    try:
        from utils.storage import get_object

        data, content_type = get_object(media["storage_path"])
    except Exception as exc:
        logger.error(f"Failed to read public site media {media_id}: {exc}")
        raise HTTPException(status_code=404, detail="Media unavailable")

    return Response(content=data, media_type=media.get("content_type") or content_type)
