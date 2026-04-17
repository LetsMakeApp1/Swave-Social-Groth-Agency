# Leads Management — Admin lead qualification & conversion layer
# Reuses: leads collection, assessment_results, proposals, strategy_calls, users
# Lead scoring formula: budget(0-3) + timeline(0-3) + mindset(0-2) + services(0-2) = max 10

import logging
import os
import secrets
import string
import uuid
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, EmailStr, Field

from routes.auth import get_current_user, hash_password
from shared.database import db

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/admin/leads", tags=["Leads"])


async def require_admin(current_user: dict = Depends(get_current_user)):
    if not current_user.get("is_admin") and current_user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    return current_user


BUDGET_SCORES = {
    "under_500": 1,
    "500_1000": 2,
    "500_1500": 2,
    "1000_2000": 3,
    "1500_3000": 3,
    "2000_5000": 3,
    "5000_plus": 3,
    "over_3000": 3,
    "flexible": 3,
}
TIMELINE_SCORES = {
    "exploring": 0,
    "quarter": 1,
    "month": 2,
    "this_month": 2,
    "1_3_months": 2,
    "asap": 3,
}
MINDSET_SCORES = {
    "cheapest": 0,
    "just_looking": 0,
    "value": 1,
    "researching": 1,
    "comparing_options": 1,
    "results": 2,
    "premium": 2,
    "ready_to_invest": 2,
    "invest_now": 2,
}
VALID_STATUSES = ["new", "contacted", "qualified", "proposal_sent", "converted", "lost"]
LOST_REASONS = ["no_budget", "not_ready", "ghosted"]
LEAD_SCORE_FORMULA = "Budget (0-3) + Timeline (0-3) + Mindset (0-2) + Service Fit (0-2)"


def first_non_empty(*values):
    for value in values:
        if value is None:
            continue
        if isinstance(value, str) and value.strip() == "":
            continue
        if isinstance(value, list) and len(value) == 0:
            continue
        return value
    return None


def unique_list(*values) -> List[str]:
    seen: List[str] = []
    for value in values:
        if not value:
            continue
        items = value if isinstance(value, list) else [value]
        for item in items:
            if isinstance(item, str) and item and item not in seen:
                seen.append(item)
    return seen


def get_assessment_submission(assessment: Optional[dict]) -> dict:
    if not assessment:
        return {}
    return assessment.get("submission", {}) if isinstance(assessment.get("submission"), dict) else {}


def calculate_score_breakdown(lead: dict, assessment: Optional[dict] = None) -> Dict[str, int]:
    submission = get_assessment_submission(assessment)
    budget_range = first_non_empty(
        lead.get("budget_range"),
        assessment.get("budget_range") if assessment else None,
        submission.get("budget_range"),
    ) or ""
    timeline = first_non_empty(
        lead.get("timeline"),
        assessment.get("timeline") if assessment else None,
        submission.get("timeline"),
    ) or ""
    mindset = first_non_empty(
        lead.get("investment_mindset"),
        assessment.get("investment_mindset") if assessment else None,
        submission.get("investment_mindset"),
    ) or ""

    service_signals = unique_list(
        lead.get("service_tags"),
        assessment.get("service_tags") if assessment else None,
        submission.get("service_tags"),
        lead.get("additional_interests"),
        assessment.get("additional_interests") if assessment else None,
        submission.get("additional_interests"),
    )

    service_score = 0
    if len(service_signals) >= 3:
        service_score = 2
    elif len(service_signals) >= 1:
        service_score = 1

    return {
        "budget": BUDGET_SCORES.get(budget_range, 0),
        "timeline": TIMELINE_SCORES.get(timeline, 0),
        "mindset": MINDSET_SCORES.get(mindset, 0),
        "services": service_score,
    }


def calculate_lead_score(lead: dict, assessment: Optional[dict] = None) -> int:
    breakdown = calculate_score_breakdown(lead, assessment)
    return min(sum(breakdown.values()), 10)


def score_label(score: int) -> str:
    if score >= 7:
        return "high"
    if score >= 4:
        return "medium"
    return "low"


def normalize_status(status: Optional[str]) -> str:
    return status if status in VALID_STATUSES else "new"


def build_status_metadata(status: str, now: str) -> Dict[str, Any]:
    if status == "contacted":
        return {"contacted_at": now}
    if status == "qualified":
        return {"qualified_at": now}
    if status == "proposal_sent":
        return {"proposal_sent_at": now}
    if status == "converted":
        return {"converted_at": now}
    return {}


def enrich_lead(lead: dict, assessment: Optional[dict] = None) -> dict:
    assessment = assessment or {}
    submission = get_assessment_submission(assessment)
    service_tags = unique_list(
        lead.get("service_tags"),
        assessment.get("service_tags"),
        submission.get("service_tags"),
    )
    additional_interests = unique_list(
        lead.get("additional_interests"),
        assessment.get("additional_interests"),
        submission.get("additional_interests"),
    )
    secondary_service_tags = unique_list(
        lead.get("secondary_service_tags"),
        assessment.get("secondary_service_tags"),
        submission.get("secondary_service_tags"),
    )
    breakdown = calculate_score_breakdown(lead, assessment)
    score = min(sum(breakdown.values()), 10)

    return {
        **lead,
        "status": normalize_status(lead.get("status")),
        "lost_reason": lead.get("lost_reason"),
        "contact_name": first_non_empty(lead.get("contact_name"), assessment.get("contact_name"), submission.get("contact_name")) or "",
        "business_name": first_non_empty(lead.get("business_name"), assessment.get("business_name"), submission.get("business_name")) or "",
        "phone": first_non_empty(lead.get("phone"), assessment.get("phone"), submission.get("phone")) or "",
        "lane": first_non_empty(lead.get("lane"), assessment.get("lane"), submission.get("lane")) or "",
        "budget_range": first_non_empty(lead.get("budget_range"), assessment.get("budget_range"), submission.get("budget_range")) or "",
        "timeline": first_non_empty(lead.get("timeline"), assessment.get("timeline"), submission.get("timeline")) or "",
        "investment_mindset": first_non_empty(lead.get("investment_mindset"), assessment.get("investment_mindset"), submission.get("investment_mindset")) or "",
        "service_tags": service_tags,
        "additional_interests": additional_interests,
        "primary_intent": first_non_empty(lead.get("primary_intent"), assessment.get("primary_intent"), submission.get("primary_goal")) or "",
        "primary_service_tag": first_non_empty(lead.get("primary_service_tag"), assessment.get("primary_service_tag")) or (service_tags[0] if service_tags else ""),
        "secondary_service_tags": secondary_service_tags,
        "requires_strategy_call": first_non_empty(lead.get("requires_strategy_call"), assessment.get("requires_strategy_call"), True),
        "business_stage": first_non_empty(lead.get("business_stage"), assessment.get("business_stage"), submission.get("business_stage")) or "",
        "primary_goal": first_non_empty(lead.get("primary_goal"), assessment.get("primary_goal"), submission.get("primary_goal")) or "",
        "recommended_tier": first_non_empty(lead.get("recommended_tier"), lead.get("tier"), assessment.get("recommended_tier"), submission.get("recommended_tier")) or "",
        "readiness_score": first_non_empty(lead.get("readiness_score"), assessment.get("readiness_score")) or 0,
        "lead_score": score,
        "lead_score_label": score_label(score),
        "lead_score_breakdown": breakdown,
        "lead_score_formula": LEAD_SCORE_FORMULA,
    }


async def get_assessment_map(leads: List[dict]) -> Dict[str, dict]:
    assessment_ids = list(
        {
            lead.get("assessment_result_id") or lead.get("quiz_result_id")
            for lead in leads
            if lead.get("assessment_result_id") or lead.get("quiz_result_id")
        }
    )
    if not assessment_ids:
        return {}

    assessments = await db.assessment_results.find({"id": {"$in": assessment_ids}}, {"_id": 0}).to_list(1000)
    return {assessment["id"]: assessment for assessment in assessments}


class LeadUpdate(BaseModel):
    status: Optional[str] = None
    source: Optional[str] = None
    notes: Optional[str] = None
    phone: Optional[str] = None
    lost_reason: Optional[str] = None


class ManualLeadCreate(BaseModel):
    contact_name: str = Field(min_length=1)
    email: EmailStr
    business_name: Optional[str] = None
    phone: Optional[str] = None
    source: str = "manual"
    notes: Optional[str] = None


class ConvertLeadRequest(BaseModel):
    tier: str = "starter"
    assigned_services: List[str] = Field(default_factory=list)
    skip_onboarding: bool = False
    notes: Optional[str] = None


@router.get("/stats")
async def get_lead_stats(admin: dict = Depends(require_admin)):
    leads_raw = await db.leads.find({}, {"_id": 0}).sort("created_at", -1).to_list(1000)
    assessment_map = await get_assessment_map(leads_raw)
    enriched = [
        enrich_lead(lead, assessment_map.get(lead.get("assessment_result_id") or lead.get("quiz_result_id")))
        for lead in leads_raw
    ]

    week_ago = datetime.now(timezone.utc) - timedelta(days=7)
    new_7d = 0
    for lead in enriched:
        created_at = lead.get("created_at")
        if not created_at:
            continue
        try:
            created_dt = datetime.fromisoformat(created_at.replace("Z", "+00:00"))
        except ValueError:
            continue
        if created_dt >= week_ago:
            new_7d += 1

    total = len(enriched)
    converted = len([lead for lead in enriched if lead.get("status") == "converted"])
    hot = len([
        lead for lead in enriched
        if lead.get("lead_score", 0) >= 7 and lead.get("status") not in ["converted", "lost"]
    ])
    unassigned = len([lead for lead in enriched if lead.get("status", "new") == "new"])
    stage_counts = {status: 0 for status in VALID_STATUSES}
    for lead in enriched:
        stage_counts[lead.get("status", "new")] += 1

    return {
        "new_7d": new_7d,
        "hot": hot,
        "unassigned": unassigned,
        "conversion_rate": round((converted / total) * 100, 1) if total else 0,
        "total": total,
        "stage_counts": stage_counts,
        "score_formula": LEAD_SCORE_FORMULA,
    }


@router.get("")
async def get_all_leads(
    status: Optional[str] = None,
    source: Optional[str] = None,
    score_level: Optional[str] = None,
    admin: dict = Depends(require_admin),
):
    query: Dict[str, Any] = {}
    if status:
        query["status"] = status
    if source:
        query["source"] = source

    leads_raw = await db.leads.find(query, {"_id": 0}).sort("created_at", -1).to_list(1000)
    assessment_map = await get_assessment_map(leads_raw)

    enriched: List[dict] = []
    for lead in leads_raw:
        assessment = assessment_map.get(lead.get("assessment_result_id") or lead.get("quiz_result_id"))
        enriched_lead = enrich_lead(lead, assessment)
        if score_level and enriched_lead["lead_score_label"] != score_level:
            continue
        enriched.append(enriched_lead)

    return {"leads": enriched, "score_formula": LEAD_SCORE_FORMULA}


@router.get("/{lead_id}")
async def get_lead_detail(lead_id: str, admin: dict = Depends(require_admin)):
    lead = await db.leads.find_one({"id": lead_id}, {"_id": 0})
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")

    assessment_id = lead.get("assessment_result_id") or lead.get("quiz_result_id")
    assessment = {}
    if assessment_id:
        assessment = await db.assessment_results.find_one({"id": assessment_id}, {"_id": 0}) or {}

    proposals = await db.proposals.find(
        {"$or": [{"email": lead.get("email")}, {"client_email": lead.get("email")}]},
        {"_id": 0},
    ).sort("created_at", -1).to_list(10)

    strategy_calls = await db.strategy_calls.find(
        {
            "$or": [
                {"email": lead.get("email")},
                {"assessment_id": assessment_id},
            ]
        },
        {"_id": 0},
    ).sort("created_at", -1).to_list(10)

    existing_user = await db.users.find_one({"email": lead.get("email")}, {"_id": 0, "password_hash": 0})
    enriched = enrich_lead(lead, assessment)

    return {
        **enriched,
        "assessment": assessment,
        "proposals": proposals,
        "strategy_calls": strategy_calls,
        "existing_user": existing_user,
        "is_already_client": existing_user is not None,
    }


@router.put("/{lead_id}")
async def update_lead(lead_id: str, update: LeadUpdate, admin: dict = Depends(require_admin)):
    lead = await db.leads.find_one({"id": lead_id}, {"_id": 0})
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")

    now = datetime.now(timezone.utc).isoformat()
    current_status = normalize_status(lead.get("status"))
    requested_status = update.status
    update_doc = {"updated_at": now}
    auto_transitioned = False

    if update.status is not None:
        if update.status not in VALID_STATUSES:
            raise HTTPException(status_code=400, detail=f"Status must be one of: {VALID_STATUSES}")
    if update.source is not None:
        update_doc["source"] = update.source
    if update.notes is not None:
        update_doc["notes"] = update.notes
    if update.phone is not None:
        update_doc["phone"] = update.phone

    target_status = requested_status
    if target_status is None and update.notes is not None and update.notes.strip() and current_status in ["new", "contacted"]:
        target_status = "qualified"
        auto_transitioned = True
        update_doc["qualification_mode"] = "auto_notes"

    if target_status == "lost":
        reason = update.lost_reason or lead.get("lost_reason")
        if reason not in LOST_REASONS:
            raise HTTPException(status_code=400, detail=f"Lost reason must be one of: {LOST_REASONS}")
        update_doc["lost_reason"] = reason
    elif update.lost_reason is not None:
        if update.lost_reason and update.lost_reason not in LOST_REASONS:
            raise HTTPException(status_code=400, detail=f"Lost reason must be one of: {LOST_REASONS}")
        update_doc["lost_reason"] = update.lost_reason or None

    if target_status and target_status != "lost":
        update_doc["lost_reason"] = None

    history_entry = None
    if target_status is not None:
        update_doc["status"] = target_status
        update_doc.update(build_status_metadata(target_status, now))
        if target_status != current_status or (target_status == "lost" and update_doc.get("lost_reason") != lead.get("lost_reason")):
            history_entry = {
                "from": current_status,
                "to": target_status,
                "at": now,
                "by": admin.get("id"),
                "mode": "auto" if auto_transitioned else "manual",
            }
            if update_doc.get("lost_reason"):
                history_entry["lost_reason"] = update_doc.get("lost_reason")

    update_ops: Dict[str, Any] = {"$set": update_doc}
    if history_entry:
        update_ops["$push"] = {"status_history": history_entry}

    await db.leads.update_one({"id": lead_id}, update_ops)
    return {
        "status": "updated",
        "lead_id": lead_id,
        "updated_status": update_doc.get("status", current_status),
        "lost_reason": update_doc.get("lost_reason"),
        "auto_transitioned": auto_transitioned,
    }


@router.post("")
async def create_manual_lead(data: ManualLeadCreate, admin: dict = Depends(require_admin)):
    existing_user = await db.users.find_one({"email": data.email}, {"_id": 0, "id": 1})
    if existing_user:
        raise HTTPException(status_code=400, detail="This email is already registered as a client")

    existing_lead = await db.leads.find_one({"email": data.email}, {"_id": 0, "id": 1})
    if existing_lead:
        raise HTTPException(status_code=400, detail="A lead with this email already exists")

    lead_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    lead_doc = {
        "id": lead_id,
        "email": str(data.email),
        "contact_name": data.contact_name.strip(),
        "business_name": (data.business_name or "").strip(),
        "phone": (data.phone or "").strip(),
        "source": data.source,
        "primary_intent": "",
        "primary_service_tag": "",
        "secondary_service_tags": [],
        "requires_strategy_call": False,
        "status": "new",
        "status_history": [{"from": None, "to": "new", "at": now, "by": admin.get("id"), "mode": "manual"}],
        "notes": (data.notes or "").strip(),
        "created_at": now,
        "updated_at": now,
        "created_by_admin": True,
        "created_by": admin.get("id"),
    }
    await db.leads.insert_one(lead_doc)
    return {"status": "created", "lead_id": lead_id}


@router.post("/{lead_id}/convert")
async def convert_lead_to_client(lead_id: str, data: ConvertLeadRequest, admin: dict = Depends(require_admin)):
    lead = await db.leads.find_one({"id": lead_id}, {"_id": 0})
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")

    existing_user = await db.users.find_one({"email": lead["email"]}, {"_id": 0, "id": 1})
    if existing_user:
        current_status = normalize_status(lead.get("status"))
        await db.leads.update_one(
            {"id": lead_id},
            {
                "$set": {
                    "status": "converted",
                    "converted_at": datetime.now(timezone.utc).isoformat(),
                    "converted_to_user_id": existing_user["id"],
                    "lost_reason": None,
                },
                "$push": {"status_history": {"from": current_status, "to": "converted", "at": datetime.now(timezone.utc).isoformat(), "by": admin.get("id"), "mode": "manual"}},
            },
        )
        return {
            "status": "already_client",
            "client_id": existing_user["id"],
            "message": "This email is already a registered client. Lead marked as converted.",
        }

    assessment_id = lead.get("assessment_result_id") or lead.get("quiz_result_id")
    assessment = await db.assessment_results.find_one({"id": assessment_id}, {"_id": 0}) if assessment_id else {}
    assessment = assessment or {}
    submission = get_assessment_submission(assessment)

    assigned_services = data.assigned_services or []
    service_totals = {"total_setup": 0, "total_monthly": 0}
    if assigned_services:
        try:
            from routes.rate_card import calculate_total_for_services

            service_totals = await calculate_total_for_services(assigned_services)
        except Exception as exc:
            logger.warning(f"Could not calculate service totals for lead conversion: {exc}")

    temp_password = "".join(secrets.choice(string.ascii_letters + string.digits) for _ in range(12))
    user_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    business_type = submission.get("business_type", [])
    primary_business_type = business_type[0] if isinstance(business_type, list) and business_type else (business_type or "other")
    onboarding_status = "skipped" if data.skip_onboarding else "pending"

    user_doc = {
        "id": user_id,
        "email": lead["email"].strip().lower(),
        "password_hash": hash_password(temp_password),
        "business_name": first_non_empty(lead.get("business_name"), assessment.get("business_name"), submission.get("business_name")) or "",
        "business_type": primary_business_type,
        "contact_name": first_non_empty(lead.get("contact_name"), assessment.get("contact_name"), submission.get("contact_name")) or "",
        "phone": first_non_empty(lead.get("phone"), assessment.get("phone"), submission.get("phone")) or "",
        "tier": data.tier,
        "role": "client",
        "is_admin": False,
        "created_at": now,
        "created_by_admin": True,
        "created_by": admin.get("id"),
        "admin_notes": (data.notes or lead.get("notes") or "").strip(),
        "converted_from_lead": lead_id,
        "lead_source": lead.get("source", ""),
        "assessment_id": assessment_id,
        "recommended_tier": first_non_empty(lead.get("recommended_tier"), assessment.get("recommended_tier")) or data.tier,
        "assigned_services": assigned_services,
        "service_setup_total": service_totals.get("total_setup", 0),
        "service_monthly_total": service_totals.get("total_monthly", 0),
        "subscription_status": "pending",
        "organization_status": "active" if data.skip_onboarding else "onboarding",
        "onboarding_complete": data.skip_onboarding,
        "onboarding_skipped": data.skip_onboarding,
        "onboarding_status": onboarding_status,
        "onboarding_checklist": {
            "business_info": data.skip_onboarding,
            "brand_assets": False,
            "social_accounts": False,
            "posting_preferences": False,
            "plan_approved": data.skip_onboarding,
        },
        "requires_strategy_call": bool(lead.get("requires_strategy_call")) and not data.skip_onboarding,
        "strategy_call_completed": data.skip_onboarding or not bool(lead.get("requires_strategy_call")),
        "service_activation_approved": data.skip_onboarding,
    }
    await db.users.insert_one(user_doc)

    if assigned_services:
        try:
            from routes.projects import create_project_for_service
            from routes.rate_card import get_rate_card

            rate_card = await get_rate_card()
            services_by_id = {service["id"]: service for service in rate_card.get("services", [])}
            for service_id in assigned_services:
                service = services_by_id.get(service_id, {})
                service_name = service.get("service_name") or service.get("name") or service_id.replace("_", " ").title()
                lead_label = lead.get("business_name") or lead.get("name") or lead.get("email") or lead_id
                await create_project_for_service(user_id, service_id, service_name, notes=f"Created from lead: {lead_label}")
        except Exception as exc:
            logger.warning(f"Could not create projects for converted lead {lead_id}: {exc}")

    await db.leads.update_one(
        {"id": lead_id},
        {
            "$set": {
                "status": "converted",
                "converted_at": now,
                "converted_to_user_id": user_id,
                "updated_at": now,
                "lost_reason": None,
            },
            "$push": {"status_history": {"from": normalize_status(lead.get("status")), "to": "converted", "at": now, "by": admin.get("id"), "mode": "manual"}},
        },
    )

    try:
        import resend

        resend_api_key = os.environ.get("RESEND_API_KEY")
        sender_email = os.environ.get("SENDER_EMAIL", "hello@swaveservices.com")
        if resend_api_key:
            resend.api_key = resend_api_key
            resend.Emails.send(
                {
                    "from": sender_email,
                    "to": lead["email"],
                    "subject": "Welcome to SWAVE!",
                    "html": f"""
                    <div style=\"font-family:sans-serif;background:#1a1a2e;color:#fff;padding:40px;\">
                      <div style=\"max-width:500px;margin:0 auto;background:#252540;border-radius:16px;padding:30px;\">
                        <h1 style=\"color:#00d4aa;\">Welcome to SWAVE!</h1>
                        <p style=\"color:#a0a0b0;\">Hi {lead.get('contact_name') or 'there'},</p>
                        <p style=\"color:#a0a0b0;\">Your account is ready. Here are your login details:</p>
                        <div style=\"background:#1a1a2e;border-radius:10px;padding:20px;margin:20px 0;\">
                          <p style=\"margin:0;\"><strong>Email:</strong> {lead['email']}</p>
                          <p style=\"margin:10px 0 0;\"><strong>Temp Password:</strong> {temp_password}</p>
                        </div>
                        <p style=\"color:#a0a0b0;\">Please change your password after your first login.</p>
                      </div>
                    </div>
                    """,
                }
            )
    except Exception as exc:
        logger.warning(f"Welcome email failed for converted lead {lead_id}: {exc}")

    return {
        "status": "converted",
        "client_id": user_id,
        "temp_password": temp_password,
        "message": f"Lead converted to client. Temp password: {temp_password}",
    }


@router.delete("/{lead_id}")
async def delete_lead(lead_id: str, admin: dict = Depends(require_admin)):
    result = await db.leads.delete_one({"id": lead_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Lead not found")
    return {"status": "deleted", "lead_id": lead_id}


async def move_related_lead_to_proposal_sent(email: str, admin_user_id: Optional[str] = None, invoice_id: Optional[str] = None) -> Optional[str]:
    """Light automation: invoice creation moves the latest open lead to Proposal Sent."""
    matches = await db.leads.find(
        {
            "email": email,
            "$or": [
                {"status": {"$exists": False}},
                {"status": {"$nin": ["proposal_sent", "converted", "lost"]}},
            ],
        },
        {"_id": 0, "id": 1, "status": 1},
    ).sort("created_at", -1).to_list(1)
    if not matches:
        return None

    latest = matches[0]
    current_status = normalize_status(latest.get("status"))

    now = datetime.now(timezone.utc).isoformat()
    update_doc = {
        "status": "proposal_sent",
        "proposal_sent_at": now,
        "updated_at": now,
        "lost_reason": None,
    }
    if invoice_id:
        update_doc["latest_invoice_id"] = invoice_id

    await db.leads.update_one(
        {"id": latest["id"]},
        {
            "$set": update_doc,
            "$push": {
                "status_history": {
                    "from": current_status,
                    "to": "proposal_sent",
                    "at": now,
                    "by": admin_user_id,
                    "mode": "auto_invoice",
                    "invoice_id": invoice_id,
                }
            },
        },
    )
    return latest["id"]
