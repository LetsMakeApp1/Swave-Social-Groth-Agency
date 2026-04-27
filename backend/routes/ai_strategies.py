# AI Strategy Engine - Real-data grounded strategy generation
# Uses: assessment, content, platform insights, projects, services, client profile
from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from typing import Optional, List, Dict, Any
import os
import logging
from datetime import datetime, timezone, timedelta

import sys
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from shared.database import db
from routes.auth import get_current_user

logger = logging.getLogger(__name__)

router = APIRouter(tags=["AI Strategies"])

EMERGENT_LLM_KEY = os.environ.get("EMERGENT_LLM_KEY")

# ============== AUTH ==============

async def require_admin(current_user: dict = Depends(get_current_user)):
    if not current_user.get("is_admin") and current_user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    return current_user

async def require_authenticated(current_user: dict = Depends(get_current_user)):
    return current_user

# ============== DATA COMPOSITION ==============

async def compose_strategy_context(client_id: str) -> Dict[str, Any]:
    """
    Compose all available SWAVE data for a client into a structured context
    for AI strategy generation. Each section is marked with data availability.
    """
    context = {"client_id": client_id, "data_sources": [], "missing_data": []}

    # 1. Client profile
    client = await db.users.find_one({"id": client_id}, {"_id": 0, "password_hash": 0})
    if not client:
        return None
    context["profile"] = {
        "business_name": client.get("business_name", "Unknown"),
        "business_type": client.get("business_type"),
        "tier": client.get("tier", "starter"),
        "industry": client.get("industry"),
        "onboarding_complete": client.get("onboarding_complete", False),
        "subscription_status": client.get("subscription_status"),
        "created_at": client.get("created_at"),
    }
    context["data_sources"].append("client_profile")

    # 2. Assessment results
    assessment = await db.assessment_results.find_one(
        {"email": client.get("email")}, {"_id": 0}
    )
    if assessment:
        context["assessment"] = {
            "lane": assessment.get("lane"),
            "primary_service_tag": assessment.get("primary_service_tag"),
            "secondary_service_tags": assessment.get("secondary_service_tags", []),
            "scores": assessment.get("scores"),
            "requires_strategy_call": assessment.get("requires_strategy_call"),
            "recommended_tier": assessment.get("recommended_tier"),
            "answers": {k: v for k, v in (assessment.get("answers") or {}).items()
                       if k in ("business_type", "goals", "timeline", "budget", "challenges", "growth_phase", "platforms", "lane_focus")}
        }
        context["data_sources"].append("assessment")
    else:
        context["missing_data"].append("assessment_results")

    # 3. Connected platform account
    account = await db.connected_accounts.find_one(
        {"client_id": client_id, "platform": "instagram"},
        {"_id": 0, "access_token_encrypted": 0, "page_token_encrypted": 0}
    )
    if account and account.get("status") == "connected":
        context["platform"] = {
            "connected": True,
            "username": account.get("platform_username"),
            "account_type": account.get("account_type"),
            "followers_count": account.get("followers_count", 0),
            "media_count": account.get("media_count", 0),
            "publish_ready": account.get("publish_ready", False),
            "last_sync_at": account.get("last_sync_at"),
        }
        context["data_sources"].append("connected_account")
    else:
        context["platform"] = {"connected": False}
        context["missing_data"].append("connected_instagram_account")

    # 4. Platform insights (latest)
    latest_insight = await db.platform_insights.find_one(
        {"client_id": client_id, "platform": "instagram"},
        {"_id": 0},
        sort=[("snapshot_date", -1)]
    )
    if latest_insight and latest_insight.get("account_metrics"):
        context["platform_metrics"] = latest_insight["account_metrics"]
        context["platform_metrics"]["snapshot_date"] = latest_insight.get("snapshot_date")
        context["data_sources"].append("platform_insights")
    else:
        context["missing_data"].append("platform_insights")

    # 5. Content performance
    now = datetime.now(timezone.utc)
    month_ago = (now - timedelta(days=30)).isoformat()
    posts = await db.content_posts.find(
        {"client_id": client_id, "created_at": {"$gte": month_ago}},
        {"_id": 0, "title": 1, "status": 1, "content_type": 1, "platform": 1, "platforms": 1,
         "platform_publish_status": 1, "platform_metrics": 1, "scheduled_date": 1}
    ).to_list(50)

    if posts:
        published = [p for p in posts if p.get("status") == "published" or p.get("platform_publish_status") == "published"]
        scheduled = [p for p in posts if p.get("status") == "scheduled"]
        pending = [p for p in posts if p.get("status") == "pending_review"]
        types = {}
        for p in posts:
            ct = p.get("content_type", "image")
            types[ct] = types.get(ct, 0) + 1

        total_likes = sum((p.get("platform_metrics") or {}).get("likes", 0) for p in published)
        total_comments = sum((p.get("platform_metrics") or {}).get("comments", 0) for p in published)

        context["content"] = {
            "total_posts_30d": len(posts),
            "published_30d": len(published),
            "scheduled": len(scheduled),
            "pending_review": len(pending),
            "content_types": types,
            "total_likes": total_likes,
            "total_comments": total_comments,
            "has_real_metrics": total_likes > 0 or total_comments > 0,
        }
        context["data_sources"].append("content_performance")
    else:
        context["content"] = {"total_posts_30d": 0}
        context["missing_data"].append("content_posts")

    # 6. Projects & services
    projects = await db.projects.find(
        {"client_id": client_id, "archived": {"$ne": True}},
        {"_id": 0, "name": 1, "status": 1, "service_id": 1, "workflow_stage": 1}
    ).to_list(20)
    if projects:
        context["projects"] = [{
            "name": p.get("name"),
            "status": p.get("status"),
            "stage": p.get("workflow_stage"),
        } for p in projects[:5]]
        context["data_sources"].append("projects")
    else:
        context["missing_data"].append("active_projects")

    # 7. Rate card services
    rate_card = await db.rate_card.find_one({"type": "master"}, {"_id": 0, "services": 1})
    if rate_card and rate_card.get("services"):
        context["available_services"] = [
            {"id": s.get("id"), "name": s.get("service_name") or s.get("name")}
            for s in rate_card["services"][:10]
        ]
    
    return context


# ============== AI GENERATION ==============

def build_strategy_prompt(context: Dict[str, Any]) -> tuple:
    """Build the system and user prompts from composed context."""
    
    profile = context.get("profile", {})
    assessment = context.get("assessment")
    platform = context.get("platform", {})
    metrics = context.get("platform_metrics")
    content = context.get("content", {})
    projects = context.get("projects", [])
    available_services = context.get("available_services", [])

    system_prompt = """You are a strategic growth consultant for SWAVE, an online growth agency serving Caribbean and small-business clients.

Your role: Produce specific, grounded, and actionable strategies based ONLY on the data provided. 

RULES:
- ONLY reference data explicitly provided. Never invent metrics, audience behavior, or performance improvements.
- If data is missing, acknowledge it and recommend how to get it (e.g., "connect Instagram" or "publish more content").
- Separate observations (facts from data) from recommendations (your suggestions).
- Align all recommendations with SWAVE's actual service offerings.
- Be consultative and specific. Avoid generic marketing advice.
- Never claim certainty where the data doesn't support it. Use language like "based on available data" or "this suggests".
- Keep tone professional, direct, non-hype.

SWAVE services (for reference): social media management, content creation, reels/video, web development, app development, brand strategy, paid advertising, automation, analytics.

Output as JSON with this structure:
{
  "current_state": "2-3 sentence summary of what the data shows about this client right now",
  "primary_bottleneck": "The single most important issue or gap based on the data",
  "recommended_actions": [
    {"action": "...", "rationale": "...", "priority": "high|medium|low", "service_alignment": "which SWAVE service this relates to"}
  ],
  "monitoring_items": ["things to watch or measure next"],
  "confidence_notes": ["any caveats about missing data or assumptions"],
  "data_sources_used": ["list of what data was available for this analysis"]
}"""

    # Build the data summary for the user prompt
    data_lines = []
    data_lines.append(f"CLIENT: {profile.get('business_name')} | Type: {profile.get('business_type') or 'not specified'} | Tier: {profile.get('tier')} | Industry: {profile.get('industry') or 'not specified'}")
    
    if assessment:
        data_lines.append(f"\nASSESSMENT: Lane: {assessment.get('lane')} | Primary service: {assessment.get('primary_service_tag')} | Secondary: {', '.join(assessment.get('secondary_service_tags', [])[:3])}")
        answers = assessment.get("answers", {})
        if answers.get("goals"):
            data_lines.append(f"  Goals: {answers['goals']}")
        if answers.get("challenges"):
            data_lines.append(f"  Challenges: {answers['challenges']}")
        if answers.get("growth_phase"):
            data_lines.append(f"  Growth phase: {answers['growth_phase']}")
        if answers.get("timeline"):
            data_lines.append(f"  Timeline: {answers['timeline']}")

    if platform.get("connected"):
        data_lines.append(f"\nINSTAGRAM: @{platform.get('username')} | {platform.get('account_type')} | {platform.get('followers_count', 0):,} followers | {platform.get('media_count', 0)} posts | Publish-ready: {platform.get('publish_ready')}")
    else:
        data_lines.append("\nINSTAGRAM: Not connected")

    if metrics:
        data_lines.append(f"  Metrics (latest): Impressions={metrics.get('impressions', 'N/A')} | Reach={metrics.get('reach', 'N/A')} | Recent likes={metrics.get('total_recent_likes', 'N/A')} | Recent comments={metrics.get('total_recent_comments', 'N/A')}")

    data_lines.append(f"\nCONTENT (last 30 days): {content.get('total_posts_30d', 0)} posts | {content.get('published_30d', 0)} published | {content.get('scheduled', 0)} scheduled | {content.get('pending_review', 0)} pending review")
    if content.get("content_types"):
        data_lines.append(f"  Types: {content['content_types']}")
    if content.get("has_real_metrics"):
        data_lines.append(f"  Real performance: {content.get('total_likes', 0)} likes, {content.get('total_comments', 0)} comments across published posts")

    if projects:
        project_strs = [f"{p['name']} ({p.get('status', 'active')}, stage: {p.get('stage', 'N/A')})" for p in projects]
        data_lines.append(f"\nPROJECTS: {'; '.join(project_strs)}")

    missing = context.get("missing_data", [])
    if missing:
        data_lines.append(f"\nMISSING DATA: {', '.join(missing)}")

    if available_services:
        svc_names = [s["name"] for s in available_services if s.get("name")]
        data_lines.append(f"\nAVAILABLE SERVICES: {', '.join(svc_names[:8])}")

    user_prompt = f"""Based on the following SWAVE client data, generate a strategic growth recommendation.

{chr(10).join(data_lines)}

Generate grounded, specific strategy output. Only reference data that was provided. Respond with valid JSON only."""

    return system_prompt, user_prompt


async def generate_ai_strategy(context: Dict[str, Any]) -> Dict[str, Any]:
    """Generate strategy using LLM or fall back to rule-based."""
    
    if not EMERGENT_LLM_KEY:
        return generate_rule_based_strategy(context)

    system_prompt, user_prompt = build_strategy_prompt(context)

    try:
        from emergentintegrations.llm.chat import LlmChat, UserMessage
        
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"strategy-{context['client_id']}-{datetime.now().timestamp()}",
            system_message=system_prompt
        ).with_model("openai", "gpt-5.2")

        response = await chat.send_message(UserMessage(text=user_prompt))

        import json
        text = response.strip()
        if text.startswith("```"):
            text = text.split("\n", 1)[1] if "\n" in text else text[3:]
        if text.endswith("```"):
            text = text[:-3]
        
        result = json.loads(text.strip())
        result["generated_by"] = "ai"
        result["model"] = "gpt-5.2"
        return result

    except Exception as e:
        logger.warning(f"AI strategy generation failed, falling back to rule-based: {e}")
        return generate_rule_based_strategy(context)


def generate_rule_based_strategy(context: Dict[str, Any]) -> Dict[str, Any]:
    """
    Fallback: produce grounded strategy from rules when LLM is unavailable.
    Still uses real data — never invents metrics.
    """
    profile = context.get("profile", {})
    platform = context.get("platform", {})
    content = context.get("content", {})
    assessment = context.get("assessment")
    metrics = context.get("platform_metrics")
    missing = context.get("missing_data", [])

    actions = []
    monitoring = []
    bottleneck = None

    # Determine primary bottleneck
    if not platform.get("connected"):
        bottleneck = "Instagram account not connected — no real platform data or publishing available"
        actions.append({
            "action": "Connect Instagram Business account to SWAVE",
            "rationale": "Without a connected account, SWAVE cannot publish content or track real performance metrics",
            "priority": "high",
            "service_alignment": "social media management"
        })
    elif content.get("total_posts_30d", 0) == 0:
        bottleneck = "No content created in the last 30 days — growth is stalled without active posting"
        actions.append({
            "action": "Create and schedule at least 8-12 posts for the coming month",
            "rationale": "Consistent posting is the foundation of social growth. Zero posts means zero opportunity for engagement",
            "priority": "high",
            "service_alignment": "content creation"
        })
    elif content.get("pending_review", 0) > 3:
        bottleneck = f"{content['pending_review']} posts waiting for review — content backlog is blocking publishing"
        actions.append({
            "action": "Clear the content review queue",
            "rationale": f"{content['pending_review']} posts are stuck in review. Faster approval means more content reaching the audience",
            "priority": "high",
            "service_alignment": "content creation"
        })
    elif platform.get("connected") and not platform.get("publish_ready"):
        bottleneck = "Instagram connected but publishing permissions not yet active"
        actions.append({
            "action": "Complete Meta App Review to enable direct publishing",
            "rationale": "The account is connected but SWAVE cannot yet publish directly. App Review approval will unlock this",
            "priority": "high",
            "service_alignment": "social media management"
        })
    else:
        bottleneck = "Content is flowing but engagement data is needed to optimize"

    # Content type diversity
    types = content.get("content_types", {})
    if types and not types.get("video") and not types.get("reel"):
        actions.append({
            "action": "Add video/Reel content to the mix",
            "rationale": "Current content is all static imagery. Reels consistently outperform static posts in reach and engagement",
            "priority": "medium",
            "service_alignment": "reels/video"
        })

    # Assessment-based recommendation
    if assessment and assessment.get("primary_service_tag"):
        primary = assessment["primary_service_tag"].replace("_", " ").title()
        actions.append({
            "action": f"Focus delivery on the primary identified need: {primary}",
            "rationale": f"Assessment identified {primary} as the highest-impact area for this business",
            "priority": "medium",
            "service_alignment": primary.lower()
        })

    # Platform metrics
    if metrics and metrics.get("followers_count", 0) > 0 and metrics.get("total_recent_likes", 0) > 0:
        engagement_rate = (metrics.get("total_recent_likes", 0) + metrics.get("total_recent_comments", 0)) / max(metrics.get("followers_count", 1), 1) * 100
        if engagement_rate < 1.5:
            actions.append({
                "action": "Improve engagement rate through more interactive content (polls, questions, CTAs)",
                "rationale": f"Current estimated engagement rate is ~{engagement_rate:.1f}% which is below the 2-3% healthy benchmark",
                "priority": "medium",
                "service_alignment": "content creation"
            })
        monitoring.append(f"Engagement rate (currently ~{engagement_rate:.1f}%)")

    # Monitoring items
    if platform.get("connected"):
        monitoring.append("Follower growth trend (weekly)")
    if content.get("published_30d", 0) > 0:
        monitoring.append("Post-level performance (likes/comments per post)")
    monitoring.append("Content approval turnaround time")

    # Build current state description
    state_parts = []
    state_parts.append(f"{profile.get('business_name')} is on the {profile.get('tier', 'starter')} tier")
    if platform.get("connected"):
        state_parts.append(f"with @{platform.get('username')} connected ({platform.get('followers_count', 0):,} followers)")
    else:
        state_parts.append("with no Instagram account connected yet")
    state_parts.append(f"and {content.get('total_posts_30d', 0)} posts created in the last 30 days")
    current_state = ", ".join(state_parts) + "."

    confidence_notes = []
    if "platform_insights" in missing:
        confidence_notes.append("No platform insight snapshots available yet — engagement analysis is limited")
    if "assessment_results" in missing:
        confidence_notes.append("No assessment data — service recommendations are generic")
    if not content.get("has_real_metrics"):
        confidence_notes.append("No real post-level metrics available — performance analysis cannot be done")

    return {
        "current_state": current_state,
        "primary_bottleneck": bottleneck,
        "recommended_actions": actions[:5],
        "monitoring_items": monitoring[:5],
        "confidence_notes": confidence_notes,
        "data_sources_used": context.get("data_sources", []),
        "generated_by": "rule_based",
        "model": None
    }


# ============== ENDPOINTS ==============

@router.get("/ai-strategies/{client_id}")
async def get_client_strategy(client_id: str, user: dict = Depends(require_admin)):
    """Generate a real-data grounded AI strategy for a client."""
    context = await compose_strategy_context(client_id)
    if not context:
        raise HTTPException(status_code=404, detail="Client not found")

    strategy = await generate_ai_strategy(context)
    strategy["client_id"] = client_id
    strategy["client_name"] = context["profile"]["business_name"]
    strategy["generated_at"] = datetime.now(timezone.utc).isoformat()

    return strategy


@router.get("/ai-strategies/{client_id}/context")
async def get_strategy_context(client_id: str, user: dict = Depends(require_admin)):
    """Debug: view the composed data context used for strategy generation."""
    context = await compose_strategy_context(client_id)
    if not context:
        raise HTTPException(status_code=404, detail="Client not found")
    return context


@router.get("/client/my-strategy")
async def get_my_strategy(user: dict = Depends(require_authenticated)):
    """Client: get their own AI strategy (simplified view)."""
    cid = user.get("parent_user_id") or user["id"]
    context = await compose_strategy_context(cid)
    if not context:
        raise HTTPException(status_code=404, detail="Client data not found")

    strategy = await generate_ai_strategy(context)

    # Return a simplified client-facing version
    return {
        "current_state": strategy.get("current_state"),
        "primary_focus": strategy.get("primary_bottleneck"),
        "next_steps": [a["action"] for a in strategy.get("recommended_actions", [])[:3]],
        "what_to_watch": strategy.get("monitoring_items", [])[:3],
        "limitations": strategy.get("confidence_notes", []),
        "generated_at": datetime.now(timezone.utc).isoformat()
    }
