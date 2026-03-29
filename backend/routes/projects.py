"""
Extended Client Projects API
Adds structured delivery workflows while keeping legacy project flows compatible.
"""

import logging
import uuid
from datetime import datetime, timezone
from typing import Any, List, Literal, Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from routes.auth import get_current_user
from shared.database import db
from shared.project_workflow import (
    add_project_feedback,
    append_project_update,
    build_stage_entries,
    complete_current_stage,
    current_stage_from_entries,
    ensure_project_stage_presets_seeded,
    get_preset_for_project_type,
    get_project_stage_presets,
    infer_project_type,
    normalize_project_document,
    now_iso,
    set_stage_active,
    stage_label_map,
)

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/projects", tags=["Projects"])
CLIENT_REVIEW_STAGE_IDS = {"review_revisions", "final_approval"}


class ProjectCreate(BaseModel):
    client_id: str
    service_id: Optional[str] = None
    service_name: str
    status: Literal["pending", "in_progress", "completed"] = "pending"
    stage: Optional[str] = None
    progress: int = 0
    notes: Optional[str] = ""
    project_type: Optional[Literal["social", "website", "app", "branding", "campaign", "automation", "custom"]] = None
    primary_service_tag: Optional[str] = None


class ProjectUpdate(BaseModel):
    status: Optional[Literal["pending", "in_progress", "completed"]] = None
    stage: Optional[str] = None
    progress: Optional[int] = None
    notes: Optional[str] = None


class ProjectUpdateCreate(BaseModel):
    message: str
    visible_to_client: bool = True


class ProjectFeedbackCreate(BaseModel):
    stage: Optional[str] = None
    message: str
    attachments: List[str] = Field(default_factory=list)


class ProjectFeedbackResolve(BaseModel):
    response_message: Optional[str] = None


class StageTargetDateUpdate(BaseModel):
    target_date: Optional[str] = None


async def require_admin(current_user: dict = Depends(get_current_user)):
    if not current_user.get("is_admin") and current_user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    return current_user


async def create_client_notification(
    user_id: str,
    title: str,
    message: str,
    data: Optional[dict] = None,
    notification_type: str = "project_update",
):
    from routes.push_notifications import create_notification

    payload = {**(data or {}), "dashboard_tab": "services"}
    await create_notification(
        user_id=user_id,
        notification_type=notification_type,
        title=title,
        message=message,
        data=payload,
        action="view_projects",
    )


async def notify_admins(message: str, title: str, client_id: Optional[str] = None, data: Optional[dict] = None):
    try:
        from routes.push_notifications import create_admin_notification

        await create_admin_notification(
            notification_type="system_alert",
            message=message,
            title=title,
            client_id=client_id,
            data=data,
            priority="normal",
        )
    except Exception as exc:
        logger.warning(f"Could not create admin notification: {exc}")


async def get_project_or_404(project_id: str) -> dict:
    project = await db.projects.find_one({"id": project_id}, {"_id": 0})
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return normalize_project_document(project)


async def save_project(project_id: str, project_doc: dict):
    payload = {k: v for k, v in project_doc.items() if k not in {"workflow_ready", "current_stage_name"}}
    payload["updated_at"] = payload.get("updated_at") or now_iso()
    await db.projects.update_one({"id": project_id}, {"$set": payload})
    return await get_project_or_404(project_id)


async def build_project_document(
    client_id: str,
    service_id: str,
    service_name: str,
    notes: str = "",
    status: str = "pending",
    stage: Optional[str] = None,
    progress: int = 0,
    project_type: Optional[str] = None,
    primary_service_tag: Optional[str] = None,
) -> dict:
    now = now_iso()
    resolved_project_type = project_type or await infer_project_type(service_id=service_id or "", service_name=service_name, primary_service_tag=primary_service_tag)
    preset = await get_preset_for_project_type(resolved_project_type)
    stages = build_stage_entries(preset)
    if stage:
        target_index = next((idx for idx, item in enumerate(stages) if item["id"] == stage), 0)
        stage_base = {
            "id": str(uuid.uuid4()),
            "client_id": client_id,
            "service_id": service_id or "",
            "service_name": service_name,
            "project_type": resolved_project_type,
            "workflow_version": 2,
            "stage_preset_key": resolved_project_type,
            "stages": stages,
            "status": status,
            "notes": notes,
            "project_updates": [],
            "project_feedback": [],
            "created_at": now,
            "updated_at": now,
        }
        stage_base = set_stage_active(stage_base, target_index, mark_previous_complete=progress > 0)
        stage_base["status"] = status
        stage_base["progress_percentage"] = max(0, min(100, progress or stage_base.get("progress_percentage", 0)))
        stage_base["progress"] = stage_base["progress_percentage"]
        stage_base["current_stage"] = stage_base.get("stage")
        project_doc = stage_base
    else:
        project_doc = {
            "id": str(uuid.uuid4()),
            "client_id": client_id,
            "service_id": service_id or "",
            "service_name": service_name,
            "project_type": resolved_project_type,
            "workflow_version": 2,
            "stage_preset_key": resolved_project_type,
            "status": status,
            "current_stage": stages[0]["id"] if stages else "discovery",
            "stage": stages[0]["id"] if stages else "discovery",
            "stages": stages,
            "progress_percentage": max(0, min(100, progress)),
            "progress": max(0, min(100, progress)),
            "notes": notes,
            "project_updates": [],
            "project_feedback": [],
            "created_at": now,
            "updated_at": now,
        }

    initial_message = notes or f"Project created for {service_name}"
    project_doc = append_project_update(project_doc, initial_message, "system", visible_to_client=True)
    return normalize_project_document(project_doc)


async def create_project_for_service(
    client_id: str,
    service_id: str,
    service_name: str,
    notes: str = "",
    primary_service_tag: Optional[str] = None,
) -> dict:
    project_doc = await build_project_document(
        client_id=client_id,
        service_id=service_id,
        service_name=service_name,
        notes=notes,
        primary_service_tag=primary_service_tag,
    )
    await db.projects.insert_one(project_doc)
    project_doc.pop("_id", None)
    return project_doc


@router.get("/stage-presets")
async def get_stage_presets():
    await ensure_project_stage_presets_seeded()
    presets = await get_project_stage_presets()
    return {
        "presets": {key: [stage["id"] for stage in value] for key, value in presets.items()},
        "definitions": presets,
        "labels": stage_label_map(),
    }


@router.get("/client/{client_id}")
async def get_client_projects(client_id: str, current_user: dict = Depends(get_current_user)):
    is_admin = current_user.get("is_admin") or current_user.get("role") == "admin"
    if not is_admin and current_user.get("id") != client_id:
        raise HTTPException(status_code=403, detail="Not authorized")

    projects = await db.projects.find({"client_id": client_id}, {"_id": 0}).sort("created_at", -1).to_list(100)
    return [normalize_project_document(project) for project in projects]


@router.get("/my")
async def get_my_projects(current_user: dict = Depends(get_current_user)):
    projects = await db.projects.find({"client_id": current_user["id"]}, {"_id": 0}).sort("created_at", -1).to_list(100)
    return [normalize_project_document(project) for project in projects]


@router.get("/{project_id}")
async def get_project(project_id: str, current_user: dict = Depends(get_current_user)):
    project = await get_project_or_404(project_id)
    is_admin = current_user.get("is_admin") or current_user.get("role") == "admin"
    if not is_admin and project.get("client_id") != current_user.get("id"):
        raise HTTPException(status_code=403, detail="Not authorized")
    return project


@router.post("/")
async def create_project(data: ProjectCreate, admin: dict = Depends(require_admin)):
    client = await db.users.find_one({"id": data.client_id}, {"_id": 0, "id": 1})
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")

    project_doc = await build_project_document(
        client_id=data.client_id,
        service_id=data.service_id or "",
        service_name=data.service_name,
        notes=data.notes or "",
        status=data.status,
        stage=data.stage,
        progress=max(0, min(100, data.progress)),
        project_type=data.project_type,
        primary_service_tag=data.primary_service_tag,
    )
    await db.projects.insert_one(project_doc)
    project_doc.pop("_id", None)
    return project_doc


@router.put("/{project_id}")
async def update_project(project_id: str, data: ProjectUpdate, admin: dict = Depends(require_admin)):
    project = await get_project_or_404(project_id)

    if data.stage is not None and project.get("workflow_ready"):
        stages = project.get("stages", [])
        target_index = next((idx for idx, stage in enumerate(stages) if stage.get("id") == data.stage), None)
        if target_index is None:
            raise HTTPException(status_code=400, detail="Invalid stage")
        project = set_stage_active(project, target_index)
    elif data.stage is not None:
        project["stage"] = data.stage
        project["current_stage"] = data.stage

    if data.status is not None:
        project["status"] = data.status
    if data.progress is not None:
        progress = max(0, min(100, data.progress))
        project["progress_percentage"] = progress
        project["progress"] = progress
    if data.notes is not None:
        project["notes"] = data.notes
    project["updated_at"] = now_iso()

    return await save_project(project_id, normalize_project_document(project))


@router.post("/{project_id}/stage/complete")
async def complete_project_stage(project_id: str, admin: dict = Depends(require_admin)):
    project = await get_project_or_404(project_id)
    if not project.get("workflow_ready"):
        raise HTTPException(status_code=400, detail="Workflow actions are only available for newer projects")

    before = current_stage_from_entries(project.get("stages", []))
    project = complete_current_stage(project)
    after = current_stage_from_entries(project.get("stages", []))
    if project.get("status") == "completed":
        project = append_project_update(project, "Project completed and moved to final delivery state.", admin.get("email", "admin"), True)
        await create_client_notification(
            project["client_id"],
            "Your project is complete",
            f"{project['service_name']} is complete.",
            {"project_id": project_id},
            notification_type="project_completed",
        )
    elif after and before and after.get("id") != before.get("id"):
        project = append_project_update(project, f"Project moved to {after['name']}.", admin.get("email", "admin"), True)
        await create_client_notification(
            project["client_id"],
            "Project stage updated",
            f"Your project moved to {after['name']}.",
            {"project_id": project_id, "stage": after['id']},
            notification_type="project_feedback_required" if after.get("id") in CLIENT_REVIEW_STAGE_IDS else "project_update",
        )
        if after.get("id") in {"review_revisions", "final_approval"}:
            await create_client_notification(
                project["client_id"],
                "Your feedback is required",
                f"SWAVE is ready for your input in {after['name']}.",
                {"project_id": project_id, "stage": after['id']},
                notification_type="project_feedback_required",
            )

    return await save_project(project_id, project)


@router.post("/{project_id}/stage/back")
async def move_project_stage_back(project_id: str, admin: dict = Depends(require_admin)):
    project = await get_project_or_404(project_id)
    if not project.get("workflow_ready"):
        raise HTTPException(status_code=400, detail="Workflow actions are only available for newer projects")

    stages = project.get("stages", [])
    current = current_stage_from_entries(stages)
    current_index = next((idx for idx, stage in enumerate(stages) if stage.get("id") == current.get("id")), 0)
    project = set_stage_active(project, max(0, current_index - 1))
    project = append_project_update(project, f"Project moved back to {project.get('current_stage_name', 'the previous stage')}.", admin.get("email", "admin"), False)
    return await save_project(project_id, project)


@router.post("/{project_id}/stage/forward")
async def move_project_stage_forward(project_id: str, admin: dict = Depends(require_admin)):
    project = await get_project_or_404(project_id)
    if not project.get("workflow_ready"):
        raise HTTPException(status_code=400, detail="Workflow actions are only available for newer projects")

    stages = project.get("stages", [])
    current = current_stage_from_entries(stages)
    current_index = next((idx for idx, stage in enumerate(stages) if stage.get("id") == current.get("id")), 0)
    project = set_stage_active(project, min(len(stages) - 1, current_index + 1), mark_previous_complete=True)
    current_after = current_stage_from_entries(project.get("stages", []))
    if current_after:
        project = append_project_update(project, f"Project moved to {current_after['name']}.", admin.get("email", "admin"), True)
        await create_client_notification(
            project["client_id"],
            "Project stage updated",
            f"Your project moved to {current_after['name']}.",
            {"project_id": project_id, "stage": current_after['id']},
            notification_type="project_feedback_required" if current_after.get("id") in CLIENT_REVIEW_STAGE_IDS else "project_update",
        )
    return await save_project(project_id, project)


@router.post("/{project_id}/updates")
async def add_project_update(project_id: str, data: ProjectUpdateCreate, admin: dict = Depends(require_admin)):
    project = await get_project_or_404(project_id)
    clean_message = data.message.strip()
    if not clean_message:
        raise HTTPException(status_code=400, detail="Project update message is required")

    project = append_project_update(project, clean_message, admin.get("email", "admin"), data.visible_to_client)
    if data.visible_to_client:
        await create_client_notification(
            project["client_id"],
            "Project update from SWAVE",
            clean_message,
            {"project_id": project_id},
            notification_type="project_update",
        )
    return await save_project(project_id, project)


@router.post("/{project_id}/stages/{stage_id}/target-date")
async def set_project_stage_target_date(project_id: str, stage_id: str, data: StageTargetDateUpdate, admin: dict = Depends(require_admin)):
    project = await get_project_or_404(project_id)
    if not project.get("workflow_ready"):
        raise HTTPException(status_code=400, detail="Target dates are only available for workflow-enabled projects")

    stages = []
    found = False
    for item in project.get("stages", []):
        stage = dict(item)
        if stage.get("id") == stage_id:
            found = True
            stage["target_date"] = data.target_date
        stages.append(stage)

    if not found:
        raise HTTPException(status_code=404, detail="Stage not found")

    project["stages"] = stages
    label = next((stage.get("name") for stage in stages if stage.get("id") == stage_id), stage_id)
    if data.target_date:
        project = append_project_update(project, f"Target date set for {label}.", admin.get("email", "admin"), False)
    return await save_project(project_id, project)


@router.post("/{project_id}/feedback")
async def submit_project_feedback(project_id: str, data: ProjectFeedbackCreate, current_user: dict = Depends(get_current_user)):
    project = await get_project_or_404(project_id)
    is_admin = current_user.get("is_admin") or current_user.get("role") == "admin"
    if not is_admin and project.get("client_id") != current_user.get("id"):
        raise HTTPException(status_code=403, detail="Not authorized")

    clean_message = data.message.strip()
    if not clean_message:
        raise HTTPException(status_code=400, detail="Feedback message is required")

    feedback = {
        "id": str(uuid.uuid4()),
        "stage": data.stage or project.get("current_stage"),
        "message": clean_message,
        "attachments": data.attachments,
        "status": "open",
        "created_at": now_iso(),
        "created_by": current_user.get("id"),
        "response_message": None,
        "resolved_at": None,
        "resolved_by": None,
    }
    project = add_project_feedback(project, feedback)
    project = append_project_update(project, f"Feedback submitted for {stage_label_map().get(feedback['stage'], feedback['stage'])}.", current_user.get("email", "client"), False)
    await notify_admins(
        title="Client submitted project feedback",
        message=f"Feedback submitted for {project['service_name']}",
        client_id=project.get("client_id"),
        data={"project_id": project_id, "feedback_id": feedback["id"]},
    )
    return await save_project(project_id, project)


@router.post("/{project_id}/approve-stage")
async def approve_project_stage(project_id: str, current_user: dict = Depends(get_current_user)):
    project = await get_project_or_404(project_id)
    if project.get("client_id") != current_user.get("id"):
        raise HTTPException(status_code=403, detail="Not authorized")
    if not project.get("workflow_ready"):
        raise HTTPException(status_code=400, detail="Approvals are only available for newer workflow projects")

    current_stage = current_stage_from_entries(project.get("stages", []))
    if current_stage.get("id") not in CLIENT_REVIEW_STAGE_IDS:
        raise HTTPException(status_code=400, detail="Stage approval is only available during review or final approval")

    open_feedback = [
        item for item in project.get("project_feedback", [])
        if item.get("status") == "open" and item.get("stage") == current_stage.get("id")
    ]
    if open_feedback:
        raise HTTPException(status_code=400, detail="Resolve outstanding feedback before approving this stage")

    project = append_project_update(project, f"Client approved {current_stage.get('name', 'the current stage')}.", current_user.get("email", "client"), False)
    await notify_admins(
        title="Client approved project stage",
        message=f"Client approved {current_stage.get('name', 'the current stage')} for {project['service_name']}",
        client_id=project.get("client_id"),
        data={"project_id": project_id, "stage": current_stage.get("id")},
    )
    project = complete_current_stage(project)
    return await save_project(project_id, project)


@router.post("/{project_id}/request-revision")
async def request_project_revision(project_id: str, data: ProjectFeedbackCreate, current_user: dict = Depends(get_current_user)):
    project = await get_project_or_404(project_id)
    if project.get("client_id") != current_user.get("id"):
        raise HTTPException(status_code=403, detail="Not authorized")
    if not project.get("workflow_ready"):
        raise HTTPException(status_code=400, detail="Revision requests are only available for workflow projects")

    current_stage = current_stage_from_entries(project.get("stages", []))
    if current_stage.get("id") not in CLIENT_REVIEW_STAGE_IDS:
        raise HTTPException(status_code=400, detail="Revision requests are only available during review or final approval")

    clean_message = data.message.strip()
    if not clean_message:
        raise HTTPException(status_code=400, detail="Revision message is required")

    feedback = {
        "id": str(uuid.uuid4()),
        "stage": data.stage or project.get("current_stage"),
        "message": clean_message,
        "attachments": data.attachments,
        "status": "open",
        "created_at": now_iso(),
        "created_by": current_user.get("id"),
        "feedback_type": "revision_request",
        "response_message": None,
        "resolved_at": None,
        "resolved_by": None,
    }
    project = add_project_feedback(project, feedback)
    project = append_project_update(project, f"Client requested revisions for {stage_label_map().get(feedback['stage'], feedback['stage'])}.", current_user.get("email", "client"), False)
    await notify_admins(
        title="Client requested revisions",
        message=f"Revision requested for {project['service_name']}",
        client_id=project.get("client_id"),
        data={"project_id": project_id, "feedback_id": feedback["id"]},
    )
    return await save_project(project_id, project)


@router.post("/{project_id}/feedback/{feedback_id}/resolve")
async def resolve_project_feedback(project_id: str, feedback_id: str, data: ProjectFeedbackResolve, admin: dict = Depends(require_admin)):
    project = await get_project_or_404(project_id)
    feedback_items = []
    found = False
    for item in project.get("project_feedback", []):
        entry = dict(item)
        if entry.get("id") == feedback_id:
            found = True
            entry["status"] = "resolved"
            entry["response_message"] = data.response_message or "Resolved by SWAVE team"
            entry["resolved_at"] = now_iso()
            entry["resolved_by"] = admin.get("id")
        feedback_items.append(entry)
    if not found:
        raise HTTPException(status_code=404, detail="Feedback not found")

    project["project_feedback"] = feedback_items
    project = append_project_update(project, data.response_message or "Client feedback resolved.", admin.get("email", "admin"), True)
    await create_client_notification(
        project["client_id"],
        "Project feedback addressed",
        data.response_message or "SWAVE has responded to your project feedback.",
        {"project_id": project_id, "feedback_id": feedback_id},
        notification_type="project_update",
    )
    return await save_project(project_id, project)


@router.delete("/{project_id}")
async def delete_project(project_id: str, admin: dict = Depends(require_admin)):
    result = await db.projects.delete_one({"id": project_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Project not found")
    return {"status": "deleted", "project_id": project_id}


