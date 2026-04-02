# Dashboard Routes - Powers the Admin Master Dashboard
# Provides KPIs, health metrics, delivery load, revenue, and upgrade opportunities

from fastapi import APIRouter, HTTPException, Depends
from datetime import datetime, timezone, timedelta
from typing import Optional, List, Dict, Any
import logging

from motor.motor_asyncio import AsyncIOMotorClient
from dotenv import load_dotenv
from pathlib import Path
import os

# Load environment variables
ROOT_DIR = Path(__file__).parent.parent
load_dotenv(ROOT_DIR / '.env')

logger = logging.getLogger(__name__)

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

router = APIRouter(tags=["Dashboard"])

# Import auth dependency
from routes.auth import get_current_user

async def require_admin(current_user: dict = Depends(get_current_user)):
    if not current_user.get("is_admin"):
        raise HTTPException(status_code=403, detail="Admin access required")
    return current_user


async def _get_tier_pricing() -> Dict[str, float]:
    """Get monthly tier costs from the live rate card."""
    try:
        from routes.rate_card import get_normalized_rate_card
        rc = await get_normalized_rate_card()
        tiers = rc.get("tiers", {})
        return {tid: t.get("monthly_cost", 0) for tid, t in tiers.items()}
    except Exception:
        return {"starter": 500, "growth": 800, "scale": 1200}


async def _get_tier_post_limits() -> Dict[str, int]:
    """Get post-per-month limits from the live rate card. -1 = unlimited."""
    try:
        from routes.rate_card import get_normalized_rate_card
        rc = await get_normalized_rate_card()
        tiers = rc.get("tiers", {})
        return {tid: t.get("limits", {}).get("posts_per_month", 12) for tid, t in tiers.items()}
    except Exception:
        return {"starter": 12, "growth": 30, "scale": -1}

# ============== MASTER DASHBOARD KPIs ==============

@router.get("/dashboard/kpis")
async def get_dashboard_kpis(admin: dict = Depends(require_admin)):
    """Get top-level KPIs for the master dashboard"""
    now = datetime.now(timezone.utc)
    seven_days_ago = now - timedelta(days=7)
    thirty_days_ago = now - timedelta(days=30)
    
    # Active clients
    active_clients = await db.users.count_documents({
        "role": "client",
        "status": {"$ne": "churned"}
    })
    
    # Calculate MRR from active subscriptions/clients using live rate card
    mrr_pipeline = [
        {"$match": {"role": "client", "tier": {"$exists": True}}},
        {"$group": {
            "_id": "$tier",
            "count": {"$sum": 1}
        }}
    ]
    tier_counts = await db.users.aggregate(mrr_pipeline).to_list(100)
    
    tier_pricing = await _get_tier_pricing()
    mrr = sum(tier_pricing.get(t["_id"], 0) * t["count"] for t in tier_counts)
    
    # New leads (exclude already-converted leads)
    leads_7d = await db.leads.count_documents({
        "created_at": {"$gte": seven_days_ago.isoformat()},
        "status": {"$ne": "converted"}
    })
    leads_30d = await db.leads.count_documents({
        "created_at": {"$gte": thirty_days_ago.isoformat()},
        "status": {"$ne": "converted"}
    })
    
    # Pending approvals
    pending_approvals = await db.content_posts.count_documents({
        "status": "pending_review"
    })
    
    # Churn risk count
    # Calculate based on: no login > 14 days, low engagement, overdue invoices
    fourteen_days_ago = now - timedelta(days=14)
    at_risk_clients = await db.users.count_documents({
        "role": "client",
        "$or": [
            {"last_login_at": {"$lt": fourteen_days_ago.isoformat()}},
            {"last_login_at": {"$exists": False}},
            {"churn_risk": {"$in": ["high", "critical"]}}
        ]
    })
    
    # Previous period comparison (30 days ago)
    prev_mrr_clients = await db.users.count_documents({
        "role": "client",
        "created_at": {"$lt": thirty_days_ago.isoformat()}
    })
    
    return {
        "active_clients": {
            "value": active_clients,
            "change": active_clients - prev_mrr_clients if prev_mrr_clients else 0,
            "change_percent": round(((active_clients - prev_mrr_clients) / max(prev_mrr_clients, 1)) * 100, 1)
        },
        "mrr": {
            "value": mrr,
            "currency": "XCD",
            "change_percent": 0  # Would calculate from historical data
        },
        "new_leads": {
            "value_7d": leads_7d,
            "value_30d": leads_30d
        },
        "pending_approvals": {
            "value": pending_approvals,
            "urgent": await db.content_posts.count_documents({
                "status": "pending_review",
                "scheduled_at": {"$lt": (now + timedelta(days=2)).isoformat()}
            })
        },
        "churn_risk": {
            "value": at_risk_clients,
            "high_risk": await db.users.count_documents({
                "role": "client",
                "churn_risk": "high"
            }),
            "critical": await db.users.count_documents({
                "role": "client", 
                "churn_risk": "critical"
            })
        }
    }

# ============== CLIENT HEALTH PANEL ==============

@router.get("/dashboard/client-health")
async def get_client_health(
    admin: dict = Depends(require_admin),
    limit: int = 20,
    risk_filter: Optional[str] = None,
    tier_filter: Optional[str] = None
):
    """Get client health metrics for the health panel"""
    now = datetime.now(timezone.utc)
    
    # Build query
    query = {"role": "client"}
    if risk_filter and risk_filter != "all":
        query["churn_risk"] = risk_filter
    if tier_filter and tier_filter != "all":
        query["tier"] = tier_filter
    
    clients = await db.users.find(
        query,
        {"_id": 0, "password_hash": 0}
    ).sort("priority_score", -1).limit(limit).to_list(limit)
    
    # Enrich with usage data
    tier_post_limits = await _get_tier_post_limits()
    enriched_clients = []
    for client in clients:
        client_id = client.get("id")
        
        # Get post count this month
        start_of_month = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
        posts_this_month = await db.content_posts.count_documents({
            "client_id": client_id,
            "created_at": {"$gte": start_of_month.isoformat()}
        })
        
        # Get pending approvals for this client
        pending = await db.content_posts.count_documents({
            "client_id": client_id,
            "status": "pending_review"
        })
        
        # Calculate days since last login
        last_login = client.get("last_login_at")
        if last_login:
            if isinstance(last_login, str):
                last_login = datetime.fromisoformat(last_login.replace('Z', '+00:00'))
            days_since_login = (now - last_login).days
        else:
            days_since_login = 999
        
        # Get post limit from live rate card
        post_limit = tier_post_limits.get(client.get("tier", "starter"), 12)
        
        # Calculate churn risk if not set
        churn_risk = client.get("churn_risk", "low")
        if days_since_login > 21:
            churn_risk = "high"
        elif days_since_login > 14:
            churn_risk = "medium"
        
        enriched_clients.append({
            "id": client_id,
            "business_name": client.get("business_name", "Unknown"),
            "email": client.get("email"),
            "tier": client.get("tier", "starter"),
            "posts_used": posts_this_month,
            "post_limit": post_limit,
            "post_usage_percent": round((posts_this_month / post_limit) * 100, 1) if post_limit > 0 else 0,
            "pending_approvals": pending,
            "days_since_login": days_since_login,
            "last_login": client.get("last_login_at"),
            "churn_risk": churn_risk,
            "priority_score": client.get("priority_score", 50),
            "health_score": client.get("health_score", 100),
            "stage": client.get("stage", "live")
        })
    
    # Sort by risk (critical first, then high, medium, low)
    risk_order = {"critical": 0, "high": 1, "medium": 2, "low": 3}
    enriched_clients.sort(key=lambda x: risk_order.get(x["churn_risk"], 4))
    
    return {
        "clients": enriched_clients,
        "summary": {
            "total": len(enriched_clients),
            "at_risk": sum(1 for c in enriched_clients if c["churn_risk"] in ["high", "critical"]),
            "healthy": sum(1 for c in enriched_clients if c["churn_risk"] == "low")
        }
    }

# ============== DELIVERY LOAD PANEL ==============

@router.get("/dashboard/delivery-load")
async def get_delivery_load(admin: dict = Depends(require_admin)):
    """Get delivery workload metrics"""
    now = datetime.now(timezone.utc)
    start_of_week = now - timedelta(days=now.weekday())
    end_of_week = start_of_week + timedelta(days=7)
    
    # Posts scheduled this week
    scheduled_this_week = await db.content_posts.count_documents({
        "status": "scheduled",
        "scheduled_at": {
            "$gte": start_of_week.isoformat(),
            "$lt": end_of_week.isoformat()
        }
    })
    
    # Posts pending approval
    pending_approval = await db.content_posts.count_documents({
        "status": "pending_review"
    })
    
    # Posts pending with urgent deadline (within 48 hours)
    urgent_deadline = now + timedelta(hours=48)
    urgent_approvals = await db.content_posts.count_documents({
        "status": "pending_review",
        "scheduled_at": {"$lt": urgent_deadline.isoformat()}
    })
    
    # Clients near post limits (80%+)
    clients_data = await db.users.find(
        {"role": "client"},
        {"id": 1, "tier": 1, "business_name": 1}
    ).to_list(1000)
    
    tier_limits = {"starter": 12, "growth": 30, "scale": 50}
    start_of_month = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    
    over_limit_clients = []
    for client in clients_data:
        limit = tier_limits.get(client.get("tier", "starter"), 12)
        posts = await db.content_posts.count_documents({
            "client_id": client.get("id"),
            "created_at": {"$gte": start_of_month.isoformat()}
        })
        usage_percent = (posts / limit) * 100 if limit > 0 else 0
        if usage_percent >= 80:
            over_limit_clients.append({
                "id": client.get("id"),
                "business_name": client.get("business_name"),
                "posts_used": posts,
                "post_limit": limit,
                "usage_percent": round(usage_percent, 1)
            })
    
    # Posts by day this week
    daily_posts = []
    for i in range(7):
        day_start = start_of_week + timedelta(days=i)
        day_end = day_start + timedelta(days=1)
        count = await db.content_posts.count_documents({
            "scheduled_at": {
                "$gte": day_start.isoformat(),
                "$lt": day_end.isoformat()
            }
        })
        daily_posts.append({
            "date": day_start.strftime("%Y-%m-%d"),
            "day": day_start.strftime("%a"),
            "count": count
        })
    
    return {
        "scheduled_this_week": scheduled_this_week,
        "pending_approval": pending_approval,
        "urgent_approvals": urgent_approvals,
        "clients_near_limit": len(over_limit_clients),
        "over_limit_clients": over_limit_clients[:5],  # Top 5
        "daily_breakdown": daily_posts,
        "team_load": {
            "posts_per_day_avg": round(scheduled_this_week / 7, 1),
            "approval_backlog_hours": pending_approval * 0.5  # Estimate 30 min per approval
        }
    }

# ============== REVENUE PANEL ==============

@router.get("/dashboard/revenue")
async def get_revenue_panel(admin: dict = Depends(require_admin)):
    """Get revenue metrics for the dashboard"""
    now = datetime.now(timezone.utc)
    start_of_month = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    
    # Revenue by tier — live rate card pricing
    tier_revenue = {}
    tier_pricing = await _get_tier_pricing()
    
    for tier, price in tier_pricing.items():
        count = await db.users.count_documents({
            "role": "client",
            "tier": tier,
            "status": {"$ne": "churned"}
        })
        tier_revenue[tier] = {
            "clients": count,
            "mrr": count * price
        }
    
    total_mrr = sum(t["mrr"] for t in tier_revenue.values())
    
    # Website builds in progress
    website_builds = await db.onboarding_progress.count_documents({
        "website_status": {"$in": ["in_progress", "building"]}
    })
    
    # App builds in progress (if tracked)
    app_builds = await db.onboarding_progress.count_documents({
        "app_status": {"$in": ["in_progress", "building"]}
    })
    
    # Overdue invoices
    overdue_invoices = await db.invoices.find({
        "status": "overdue"
    }, {"_id": 0}).to_list(100)
    
    overdue_amount = sum(inv.get("total", inv.get("amount", 0)) for inv in overdue_invoices)
    
    # Paid this month
    paid_this_month = await db.payment_transactions.aggregate([
        {
            "$match": {
                "status": "completed",
                "created_at": {"$gte": start_of_month.isoformat()}
            }
        },
        {
            "$group": {
                "_id": None,
                "total": {"$sum": "$amount"}
            }
        }
    ]).to_list(1)
    
    revenue_this_month = paid_this_month[0]["total"] if paid_this_month else 0
    
    # Upcoming renewals (next 7 days)
    next_week = now + timedelta(days=7)
    upcoming_renewals = await db.invoices.count_documents({
        "type": "monthly",
        "status": {"$in": ["draft", "sent"]},
        "due_date": {
            "$gte": now.isoformat(),
            "$lt": next_week.isoformat()
        }
    })
    
    return {
        "mrr": {
            "total": total_mrr,
            "currency": "XCD",
            "by_tier": tier_revenue
        },
        "revenue_this_month": revenue_this_month,
        "builds_in_progress": {
            "websites": website_builds,
            "apps": app_builds
        },
        "overdue": {
            "count": len(overdue_invoices),
            "amount": overdue_amount,
            "invoices": overdue_invoices[:5]
        },
        "upcoming_renewals": upcoming_renewals
    }

# ============== UPGRADE OPPORTUNITIES PANEL ==============

@router.get("/dashboard/upgrade-opportunities")
async def get_upgrade_opportunities(admin: dict = Depends(require_admin)):
    """Get clients ready for upgrades"""
    now = datetime.now(timezone.utc)
    start_of_month = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    
    opportunities = []
    tier_limits = await _get_tier_post_limits()
    tier_next = {"starter": "growth", "growth": "scale"}
    
    # Get all clients
    clients = await db.users.find(
        {"role": "client", "tier": {"$in": ["starter", "growth"]}},
        {"_id": 0, "password_hash": 0}
    ).to_list(1000)
    
    for client in clients:
        client_id = client.get("id")
        current_tier = client.get("tier", "starter")
        post_limit = tier_limits.get(current_tier, 12)
        
        # Get posts this month
        posts_this_month = await db.content_posts.count_documents({
            "client_id": client_id,
            "created_at": {"$gte": start_of_month.isoformat()}
        })
        
        usage_percent = (posts_this_month / post_limit) * 100 if post_limit > 0 else 0
        
        triggers = []
        
        # Trigger: Post usage >= 80%
        if usage_percent >= 80:
            triggers.append({
                "type": "post_usage",
                "message": f"Using {round(usage_percent)}% of post limit",
                "priority": "high" if usage_percent >= 90 else "medium"
            })
        
        # Trigger: Wants video (for starter)
        if current_tier == "starter" and client.get("wants_video"):
            triggers.append({
                "type": "feature_request",
                "message": "Requested video content",
                "priority": "medium"
            })
        
        # Trigger: Automation importance high
        if client.get("automation_importance") in ["high", "critical"]:
            triggers.append({
                "type": "automation",
                "message": f"Automation importance: {client.get('automation_importance')}",
                "priority": "high"
            })
        
        # Trigger: Multi-location
        if client.get("multi_location"):
            triggers.append({
                "type": "scale",
                "message": "Multi-location business",
                "priority": "medium"
            })
        
        if triggers:
            opportunities.append({
                "client_id": client_id,
                "business_name": client.get("business_name"),
                "email": client.get("email"),
                "current_tier": current_tier,
                "recommended_tier": tier_next.get(current_tier),
                "triggers": triggers,
                "post_usage": {
                    "used": posts_this_month,
                    "limit": post_limit,
                    "percent": round(usage_percent, 1)
                },
                "potential_mrr_increase": tier_limits.get(tier_next.get(current_tier, ""), 0) - tier_limits.get(current_tier, 0)
            })
    
    # Sort by highest potential
    opportunities.sort(key=lambda x: (-len(x["triggers"]), -x["post_usage"]["percent"]))
    
    return {
        "opportunities": opportunities[:10],
        "total_count": len(opportunities),
        "summary": {
            "starter_to_growth": sum(1 for o in opportunities if o["current_tier"] == "starter"),
            "growth_to_scale": sum(1 for o in opportunities if o["current_tier"] == "growth"),
            "total_potential_mrr": sum(o.get("potential_mrr_increase", 0) for o in opportunities)
        }
    }

# ============== FULL DASHBOARD DATA ==============

@router.get("/dashboard/full")
async def get_full_dashboard(admin: dict = Depends(require_admin)):
    """Get all dashboard data in one call for initial load"""
    kpis = await get_dashboard_kpis(admin)
    client_health = await get_client_health(admin, limit=10)
    delivery_load = await get_delivery_load(admin)
    revenue = await get_revenue_panel(admin)
    opportunities = await get_upgrade_opportunities(admin)
    
    return {
        "kpis": kpis,
        "client_health": client_health,
        "delivery_load": delivery_load,
        "revenue": revenue,
        "upgrade_opportunities": opportunities,
        "generated_at": datetime.now(timezone.utc).isoformat()
    }
