"""
Lightweight Client Projects API
Tracks non-social services (website, app, custom) with simple stage/progress tracking.
"""
import uuid
import logging
from datetime import datetime, timezone
from typing import Optional, List, Literal
from pydantic import BaseModel
from fastapi import APIRouter, HTTPException, Depends

from shared.database import db
from routes.auth import get_current_user

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/projects", tags=["Projects"])

# ============== MODELS ==============

class ProjectCreate(BaseModel):
    client_id: str
    service_id: Optional[str] = None
    service_name: str
    status: Literal["pending", "in_progress", "completed"] = "pending"
    stage: Optional[str] = "discovery"
    progress: int = 0
    notes: Optional[str] = ""

class ProjectUpdate(BaseModel):
    status: Optional[Literal["pending", "in_progress", "completed"]] = None
    stage: Optional[str] = None
    progress: Optional[int] = None
    notes: Optional[str] = None

# ============== STAGE PRESETS ==============

STAGE_PRESETS = {
    "website": ["discovery", "design", "development", "review", "launch"],
    "app": ["planning", "ui_ux", "development", "testing", "deployment"],
    "default": ["discovery", "planning", "design", "development", "review", "completed"]
}

STAGE_LABELS = {
    "discovery": "Discovery",
    "planning": "Planning",
    "design": "Design",
    "ui_ux": "UI/UX",
    "development": "Development",
    "review": "Review",
    "testing": "Testing",
    "launch": "Launch",
    "deployment": "Deployment",
    "completed": "Completed"
}

def get_stage_preset(service_id: str, service_name: str) -> List[str]:
    sid = (service_id or "").lower()
    sname = (service_name or "").lower()
    if "website" in sid or "website" in sname:
        return STAGE_PRESETS["website"]
    if "app" in sid or "app" in sname or "mobile" in sname:
        return STAGE_PRESETS["app"]
    return STAGE_PRESETS["default"]

# ============== AUTH HELPERS ==============

async def require_admin(current_user: dict = Depends(get_current_user)):
    if not current_user.get("is_admin") and current_user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    return current_user

# ============== HELPER: CREATE PROJECT ==============

async def create_project_for_service(client_id: str, service_id: str, service_name: str, notes: str = "") -> dict:
    """Reusable helper to create a project. Called from proposals, admin client create, etc."""
    now = datetime.now(timezone.utc).isoformat()
    stages = get_stage_preset(service_id, service_name)
    project_doc = {
        "id": str(uuid.uuid4()),
        "client_id": client_id,
        "service_id": service_id or "",
        "service_name": service_name,
        "status": "pending",
        "stage": stages[0] if stages else "discovery",
        "stages": stages,
        "progress": 0,
        "notes": notes,
        "created_at": now,
        "updated_at": now
    }
    await db.projects.insert_one(project_doc)
    project_doc.pop("_id", None)
    return project_doc

# ============== ROUTES ==============

@router.get("/client/{client_id}")
async def get_client_projects(client_id: str, current_user: dict = Depends(get_current_user)):
    """Get all projects for a client. Accessible by the client themselves or an admin."""
    is_admin = current_user.get("is_admin") or current_user.get("role") == "admin"
    if not is_admin and current_user.get("id") != client_id:
        raise HTTPException(status_code=403, detail="Not authorized")

    projects = await db.projects.find({"client_id": client_id}, {"_id": 0}).sort("created_at", -1).to_list(100)
    return projects

@router.get("/my")
async def get_my_projects(current_user: dict = Depends(get_current_user)):
    """Get projects for the currently logged-in client."""
    projects = await db.projects.find({"client_id": current_user["id"]}, {"_id": 0}).sort("created_at", -1).to_list(100)
    return projects

@router.post("/")
async def create_project(data: ProjectCreate, admin: dict = Depends(require_admin)):
    """Admin creates a project manually."""
    # Verify client exists
    client = await db.users.find_one({"id": data.client_id}, {"_id": 0, "id": 1})
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")

    stages = get_stage_preset(data.service_id or "", data.service_name)
    now = datetime.now(timezone.utc).isoformat()
    project_doc = {
        "id": str(uuid.uuid4()),
        "client_id": data.client_id,
        "service_id": data.service_id or "",
        "service_name": data.service_name,
        "status": data.status,
        "stage": data.stage or (stages[0] if stages else "discovery"),
        "stages": stages,
        "progress": max(0, min(100, data.progress)),
        "notes": data.notes or "",
        "created_at": now,
        "updated_at": now
    }
    await db.projects.insert_one(project_doc)
    project_doc.pop("_id", None)
    return project_doc

@router.put("/{project_id}")
async def update_project(project_id: str, data: ProjectUpdate, admin: dict = Depends(require_admin)):
    """Admin updates a project's stage, status, progress, or notes."""
    project = await db.projects.find_one({"id": project_id}, {"_id": 0})
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    update_fields = {"updated_at": datetime.now(timezone.utc).isoformat()}
    if data.status is not None:
        update_fields["status"] = data.status
    if data.stage is not None:
        update_fields["stage"] = data.stage
    if data.progress is not None:
        update_fields["progress"] = max(0, min(100, data.progress))
    if data.notes is not None:
        update_fields["notes"] = data.notes

    await db.projects.update_one({"id": project_id}, {"$set": update_fields})
    updated = await db.projects.find_one({"id": project_id}, {"_id": 0})
    return updated

@router.delete("/{project_id}")
async def delete_project(project_id: str, admin: dict = Depends(require_admin)):
    """Admin deletes a project."""
    result = await db.projects.delete_one({"id": project_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Project not found")
    return {"status": "deleted", "project_id": project_id}

@router.get("/stage-presets")
async def get_stage_presets():
    """Return available stage presets and labels (public)."""
    return {"presets": STAGE_PRESETS, "labels": STAGE_LABELS}
