import re
import uuid
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from shared.database import db


PROJECT_TYPE_BY_SERVICE_TAG = {
    "social_management": "social",
    "content_creation": "social",
    "website_build": "website",
    "conversion_optimization": "website",
    "app_development": "app",
    "brand_strategy": "branding",
    "paid_advertising": "campaign",
    "automation_setup": "automation",
}

PROJECT_STAGE_PRESET_DEFINITIONS = {
    "website": [
        {"id": "discovery", "name": "Discovery"},
        {"id": "planning_strategy", "name": "Planning / Strategy"},
        {"id": "wireframe_structure", "name": "Wireframe / Structure"},
        {"id": "design_ui_ux", "name": "Design (UI/UX)"},
        {"id": "development", "name": "Development"},
        {"id": "review_revisions", "name": "Review / Revisions"},
        {"id": "final_approval", "name": "Final Approval"},
        {"id": "launch", "name": "Launch"},
        {"id": "post_launch_support", "name": "Post-Launch Support"},
    ],
    "app": [
        {"id": "discovery", "name": "Discovery"},
        {"id": "planning_strategy", "name": "Planning / Strategy"},
        {"id": "wireframe_structure", "name": "Wireframe / Structure"},
        {"id": "design_ui_ux", "name": "Design (UI/UX)"},
        {"id": "development", "name": "Development"},
        {"id": "review_revisions", "name": "Review / Revisions"},
        {"id": "final_approval", "name": "Final Approval"},
        {"id": "launch", "name": "Launch"},
        {"id": "post_launch_support", "name": "Post-Launch Support"},
    ],
    "branding": [
        {"id": "discovery", "name": "Discovery"},
        {"id": "concept_development", "name": "Concept Development"},
        {"id": "design_drafts", "name": "Design Drafts"},
        {"id": "review_revisions", "name": "Review / Revisions"},
        {"id": "final_delivery", "name": "Final Delivery"},
    ],
    "automation": [
        {"id": "audit_current_process", "name": "Audit Current Process"},
        {"id": "system_design", "name": "System Design"},
        {"id": "setup_integration", "name": "Setup / Integration"},
        {"id": "testing", "name": "Testing"},
        {"id": "deployment", "name": "Deployment"},
    ],
    "campaign": [
        {"id": "discovery", "name": "Discovery"},
        {"id": "planning_strategy", "name": "Planning / Strategy"},
        {"id": "creative_buildout", "name": "Creative Buildout"},
        {"id": "launch", "name": "Launch"},
        {"id": "optimization_reporting", "name": "Optimization / Reporting"},
    ],
    "social": [
        {"id": "strategy_setup", "name": "Strategy Setup"},
        {"id": "content_planning", "name": "Content Planning"},
        {"id": "content_creation", "name": "Content Creation"},
        {"id": "review_revisions", "name": "Review / Revisions"},
        {"id": "publishing_reporting", "name": "Publishing / Reporting"},
    ],
    "custom": [
        {"id": "discovery", "name": "Discovery"},
        {"id": "planning_strategy", "name": "Planning / Strategy"},
        {"id": "delivery", "name": "Delivery"},
        {"id": "review_revisions", "name": "Review / Revisions"},
        {"id": "final_delivery", "name": "Final Delivery"},
    ],
}


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def slugify(value: str) -> str:
    value = re.sub(r"[^a-zA-Z0-9]+", "_", (value or "").strip().lower()).strip("_")
    return value or "stage"


async def ensure_project_stage_presets_seeded() -> None:
    for project_type, stages in PROJECT_STAGE_PRESET_DEFINITIONS.items():
        existing = await db.project_stage_presets.find_one({"project_type": project_type}, {"_id": 0, "project_type": 1})
        if existing:
            continue
        await db.project_stage_presets.insert_one(
            {
                "id": str(uuid.uuid4()),
                "project_type": project_type,
                "name": f"{project_type.title()} Workflow",
                "stages": stages,
                "created_at": now_iso(),
                "updated_at": now_iso(),
            }
        )


async def get_project_stage_presets() -> Dict[str, List[Dict[str, str]]]:
    await ensure_project_stage_presets_seeded()
    presets = await db.project_stage_presets.find({}, {"_id": 0, "project_type": 1, "stages": 1}).to_list(50)
    return {preset["project_type"]: preset.get("stages", []) for preset in presets}


async def get_preset_for_project_type(project_type: str) -> List[Dict[str, str]]:
    presets = await get_project_stage_presets()
    return presets.get(project_type, presets.get("custom", PROJECT_STAGE_PRESET_DEFINITIONS["custom"]))


async def infer_project_type(service_id: str = "", service_name: str = "", primary_service_tag: Optional[str] = None) -> str:
    tag = primary_service_tag
    if not tag and service_id:
        from routes.rate_card import get_normalized_rate_card

        rate_card = await get_normalized_rate_card()
        service = next((item for item in rate_card.get("services", []) if item.get("id") == service_id), None)
        if service:
            tag = service.get("service_tag")

    if tag and tag in PROJECT_TYPE_BY_SERVICE_TAG:
        return PROJECT_TYPE_BY_SERVICE_TAG[tag]

    combined = f"{service_id} {service_name}".lower()
    if "website" in combined or "landing" in combined:
        return "website"
    if "app" in combined or "mobile" in combined:
        return "app"
    if "brand" in combined or "logo" in combined:
        return "branding"
    if "automation" in combined or "system" in combined or "ops" in combined:
        return "automation"
    if "campaign" in combined or "ads" in combined:
        return "campaign"
    if "social" in combined or "content" in combined:
        return "social"
    return "custom"


def stage_label_map() -> Dict[str, str]:
    labels: Dict[str, str] = {}
    for stages in PROJECT_STAGE_PRESET_DEFINITIONS.values():
        for stage in stages:
            labels[stage["id"]] = stage["name"]
    return labels


def build_stage_entries(stage_defs: List[Dict[str, str]], active_index: int = 0) -> List[Dict[str, Any]]:
    now = now_iso()
    entries = []
    for index, stage in enumerate(stage_defs):
        entries.append(
            {
                "id": stage["id"],
                "name": stage["name"],
                "status": "active" if index == active_index else "pending",
                "target_date": None,
                "started_at": now if index == active_index else None,
                "completed_at": None,
            }
        )
    return entries


def normalize_stage_entries(raw_stages: Any, current_stage: Optional[str], updated_at: Optional[str], progress_value: Optional[int]) -> List[Dict[str, Any]]:
    if not raw_stages:
        return []

    if isinstance(raw_stages[0], dict):
        normalized = []
        for stage in raw_stages:
            stage_id = stage.get("id") or slugify(stage.get("name", ""))
            normalized.append(
                {
                    "id": stage_id,
                    "name": stage.get("name") or stage_label_map().get(stage_id, stage_id.replace("_", " ").title()),
                    "status": stage.get("status", "pending"),
                    "target_date": stage.get("target_date"),
                    "started_at": stage.get("started_at"),
                    "completed_at": stage.get("completed_at"),
                }
            )
        return normalized

    stages = []
    current_stage_id = current_stage or raw_stages[0]
    current_index = raw_stages.index(current_stage_id) if current_stage_id in raw_stages else 0
    approx_completed = int((progress_value or 0) / max(round(100 / max(len(raw_stages), 1)), 1))

    for index, stage_id in enumerate(raw_stages):
        status = "pending"
        if index < current_index or index < approx_completed:
            status = "completed"
        elif index == current_index:
            status = "active"
        stages.append(
            {
                "id": stage_id,
                "name": stage_label_map().get(stage_id, stage_id.replace("_", " ").title()),
                "status": status,
                "target_date": None,
                "started_at": updated_at if status in {"active", "completed"} else None,
                "completed_at": updated_at if status == "completed" else None,
            }
        )
    return stages


def calculate_progress_percentage(stages: List[Dict[str, Any]]) -> int:
    if not stages:
        return 0
    completed_count = len([stage for stage in stages if stage.get("status") == "completed"])
    if completed_count == len(stages):
        return 100
    return round((completed_count / len(stages)) * 100)


def current_stage_from_entries(stages: List[Dict[str, Any]]) -> Optional[Dict[str, Any]]:
    if not stages:
        return None
    return next((stage for stage in stages if stage.get("status") == "active"), stages[-1])


def normalize_project_document(project: Dict[str, Any]) -> Dict[str, Any]:
    if not project:
        return project
    raw_stages = project.get("stages") or []
    current_stage = project.get("current_stage") or project.get("stage")
    progress_value = project.get("progress_percentage")
    if progress_value is None:
        progress_value = project.get("progress", 0)
    stages = normalize_stage_entries(raw_stages, current_stage, project.get("updated_at"), progress_value)
    current_stage_entry = current_stage_from_entries(stages)
    progress_percentage = project.get("progress_percentage")
    if progress_percentage is None:
        progress_percentage = calculate_progress_percentage(stages) if stages else int(project.get("progress", 0) or 0)

    normalized = {
        **project,
        "workflow_version": project.get("workflow_version", 1),
        "workflow_ready": project.get("workflow_version", 1) >= 2,
        "project_type": project.get("project_type") or "custom",
        "stages": stages,
        "current_stage": current_stage_entry.get("id") if current_stage_entry else current_stage,
        "current_stage_name": current_stage_entry.get("name") if current_stage_entry else (current_stage or ""),
        "progress_percentage": progress_percentage,
        "project_updates": project.get("project_updates", []),
        "project_feedback": project.get("project_feedback", []),
        "last_update": project.get("last_update"),
        # legacy mirrors
        "stage": current_stage_entry.get("id") if current_stage_entry else current_stage,
        "progress": progress_percentage,
    }
    return normalized


def append_project_update(project: Dict[str, Any], message: str, created_by: str, visible_to_client: bool = True) -> Dict[str, Any]:
    update = {
        "id": str(uuid.uuid4()),
        "message": message,
        "created_by": created_by,
        "created_at": now_iso(),
        "visible_to_client": visible_to_client,
    }
    updates = list(project.get("project_updates", []))
    updates.insert(0, update)
    return {**project, "project_updates": updates, "last_update": update, "updated_at": update["created_at"]}


def set_stage_active(project: Dict[str, Any], target_index: int, mark_previous_complete: bool = False) -> Dict[str, Any]:
    stages = [dict(stage) for stage in project.get("stages", [])]
    if not stages:
        return project
    target_index = max(0, min(len(stages) - 1, target_index))
    now = now_iso()
    for index, stage in enumerate(stages):
        if index < target_index:
            if mark_previous_complete and stage.get("status") != "completed":
                stage["status"] = "completed"
                stage["completed_at"] = stage.get("completed_at") or now
            elif stage.get("status") not in {"completed", "active"}:
                stage["status"] = "pending"
        elif index == target_index:
            stage["status"] = "active"
            stage["started_at"] = stage.get("started_at") or now
            stage["completed_at"] = None
        else:
            if stage.get("status") == "completed" and not mark_previous_complete:
                stage["status"] = "pending"
                stage["completed_at"] = None
            elif stage.get("status") != "completed":
                stage["status"] = "pending"
                stage["completed_at"] = None

    current = stages[target_index]
    progress = calculate_progress_percentage(stages)
    status = "completed" if progress == 100 else ("in_progress" if target_index > 0 or any(s.get("status") == "completed" for s in stages) else "pending")
    return {
        **project,
        "stages": stages,
        "current_stage": current["id"],
        "stage": current["id"],
        "progress_percentage": progress,
        "progress": progress,
        "status": status,
        "updated_at": now,
    }


def complete_current_stage(project: Dict[str, Any]) -> Dict[str, Any]:
    stages = [dict(stage) for stage in project.get("stages", [])]
    if not stages:
        return project
    now = now_iso()
    current_index = next((index for index, stage in enumerate(stages) if stage.get("status") == "active"), len(stages) - 1)
    stages[current_index]["status"] = "completed"
    stages[current_index]["completed_at"] = now

    if current_index + 1 < len(stages):
        stages[current_index + 1]["status"] = "active"
        stages[current_index + 1]["started_at"] = stages[current_index + 1].get("started_at") or now
        current = stages[current_index + 1]
        status = "in_progress"
    else:
        current = stages[-1]
        status = "completed"

    progress = calculate_progress_percentage(stages)
    return {
        **project,
        "stages": stages,
        "current_stage": current["id"],
        "stage": current["id"],
        "progress_percentage": progress if status != "completed" else 100,
        "progress": progress if status != "completed" else 100,
        "status": status,
        "updated_at": now,
    }


def add_project_feedback(project: Dict[str, Any], feedback: Dict[str, Any]) -> Dict[str, Any]:
    items = list(project.get("project_feedback", []))
    items.insert(0, feedback)
    return {**project, "project_feedback": items, "updated_at": feedback["created_at"]}
