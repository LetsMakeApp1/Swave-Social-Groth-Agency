# Client Intelligence Routes - Health Score & Analytics
from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from typing import Optional, List, Dict, Any
import os
from datetime import datetime, timezone, timedelta

from shared.database import db

# Auth dependency
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
import jwt

security = HTTPBearer()
JWT_SECRET = os.environ.get('JWT_SECRET', 'fallback-secret')
JWT_ALGORITHM = os.environ.get('JWT_ALGORITHM', 'HS256')

async def require_admin(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Require admin role"""
    try:
        token = credentials.credentials
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        if payload.get("role") != "admin":
            raise HTTPException(status_code=403, detail="Admin access required")
        user = await db.users.find_one({"id": payload["user_id"]}, {"_id": 0, "password_hash": 0})
        if not user:
            raise HTTPException(status_code=404, detail="User not found")
        return user
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

router = APIRouter(prefix="/intelligence", tags=["Client Intelligence"])

# ============== HEALTH SCORE CALCULATION ==============

# Weight factors for health score components
HEALTH_WEIGHTS = {
    "activity": 30,        # Content approvals, logins, engagement with platform
    "payment": 25,         # Payment history, on-time payments
    "engagement": 20,      # Social media engagement performance
    "communication": 15,   # Responsiveness to messages, feedback
    "growth": 10           # Month-over-month improvements
}

# Risk thresholds
RISK_THRESHOLDS = {
    "healthy": 70,      # 70+ = Healthy client
    "at_risk": 40,      # 40-69 = At risk, needs attention
    "critical": 0       # 0-39 = Critical, high churn risk
}


async def calculate_activity_score(client_id: str, days: int = 30) -> Dict[str, Any]:
    """Calculate activity score based on platform engagement"""
    cutoff = (datetime.now(timezone.utc) - timedelta(days=days)).isoformat()
    
    # Count content approvals
    approvals = await db.content_posts.count_documents({
        "client_id": client_id,
        "status": {"$in": ["approved", "published"]},
        "updated_at": {"$gte": cutoff}
    })
    
    # Count login sessions (from auth logs if available)
    logins = await db.auth_logs.count_documents({
        "user_id": client_id,
        "action": "login",
        "created_at": {"$gte": cutoff}
    })
    
    # Count support messages sent
    messages = await db.support_messages.count_documents({
        "user_id": client_id,
        "created_at": {"$gte": cutoff}
    })
    
    # Score calculation (0-100)
    # Expected: 4+ approvals, 8+ logins, 2+ messages per month
    approval_score = min(100, (approvals / 4) * 100)
    login_score = min(100, (logins / 8) * 100)
    message_score = min(100, (messages / 2) * 100)
    
    total_score = (approval_score * 0.5 + login_score * 0.3 + message_score * 0.2)
    
    return {
        "score": round(total_score),
        "details": {
            "approvals": approvals,
            "logins": logins,
            "messages": messages,
            "days_analyzed": days
        },
        "insights": []
    }


async def calculate_payment_score(client_id: str, months: int = 6) -> Dict[str, Any]:
    """Calculate payment health based on history"""
    cutoff = (datetime.now(timezone.utc) - timedelta(days=months * 30)).isoformat()
    
    payments = await db.payment_transactions.find({
        "user_id": client_id,
        "created_at": {"$gte": cutoff}
    }, {"_id": 0}).to_list(100)
    
    if not payments:
        return {"score": 50, "details": {"no_history": True}, "insights": ["No payment history"]}
    
    total_payments = len(payments)
    completed = len([p for p in payments if p.get("status") == "completed"])
    failed = len([p for p in payments if p.get("status") == "failed"])
    pending = len([p for p in payments if p.get("status") == "pending"])
    
    # Check for late payments (assuming due dates in invoices)
    invoices = await db.invoices.find({
        "client_id": client_id,
        "created_at": {"$gte": cutoff}
    }, {"_id": 0}).to_list(50)
    
    late_count = 0
    for inv in invoices:
        if inv.get("status") == "paid" and inv.get("paid_at") and inv.get("due_date"):
            try:
                paid = datetime.fromisoformat(inv["paid_at"].replace("Z", "+00:00"))
                due = datetime.fromisoformat(inv["due_date"].replace("Z", "+00:00"))
                if paid > due:
                    late_count += 1
            except:
                pass
    
    # Score calculation
    completion_rate = (completed / total_payments) * 100 if total_payments > 0 else 50
    late_penalty = min(30, late_count * 10)  # Max 30 point penalty for late payments
    fail_penalty = min(20, failed * 10)      # Max 20 point penalty for failed payments
    
    score = max(0, min(100, completion_rate - late_penalty - fail_penalty))
    
    insights = []
    if late_count > 0:
        insights.append(f"{late_count} late payment(s) in last {months} months")
    if failed > 0:
        insights.append(f"{failed} failed payment(s) need attention")
    if completion_rate >= 90:
        insights.append("Excellent payment history")
    
    return {
        "score": round(score),
        "details": {
            "total": total_payments,
            "completed": completed,
            "failed": failed,
            "pending": pending,
            "late": late_count
        },
        "insights": insights
    }


async def calculate_engagement_score(client_id: str, days: int = 30) -> Dict[str, Any]:
    """Calculate social media engagement performance"""
    cutoff = (datetime.now(timezone.utc) - timedelta(days=days)).isoformat()
    
    posts = await db.content_posts.find({
        "client_id": client_id,
        "status": "published",
        "created_at": {"$gte": cutoff}
    }, {"_id": 0}).to_list(100)
    
    if not posts:
        return {"score": 50, "details": {"no_posts": True}, "insights": ["No published posts to analyze"]}
    
    total_engagement = sum(p.get("engagement", 0) for p in posts)
    total_reach = sum(p.get("reach", 0) for p in posts)
    total_clicks = sum(p.get("clicks", 0) for p in posts)
    
    avg_engagement = total_engagement / len(posts)
    
    # Engagement rate = engagement / reach (if reach is tracked)
    engagement_rate = (total_engagement / total_reach * 100) if total_reach > 0 else 0
    
    # Score based on engagement rate (industry benchmark ~3-6%)
    if engagement_rate >= 6:
        score = 100
    elif engagement_rate >= 3:
        score = 70 + (engagement_rate - 3) * 10
    elif engagement_rate >= 1:
        score = 40 + (engagement_rate - 1) * 15
    else:
        score = max(20, engagement_rate * 40)
    
    # Bonus for consistent posting (if 4+ posts per month)
    if len(posts) >= 4:
        score = min(100, score + 10)
    
    insights = []
    if engagement_rate >= 5:
        insights.append("Excellent engagement rate!")
    elif engagement_rate < 2:
        insights.append("Engagement below average - consider content optimization")
    if len(posts) < 4:
        insights.append("Posting frequency could be increased")
    
    return {
        "score": round(score),
        "details": {
            "posts": len(posts),
            "total_engagement": total_engagement,
            "total_reach": total_reach,
            "total_clicks": total_clicks,
            "avg_engagement": round(avg_engagement, 1),
            "engagement_rate": round(engagement_rate, 2)
        },
        "insights": insights
    }


async def calculate_communication_score(client_id: str, days: int = 30) -> Dict[str, Any]:
    """Calculate responsiveness to communications"""
    cutoff = (datetime.now(timezone.utc) - timedelta(days=days)).isoformat()
    
    # Messages received from admin
    received = await db.support_messages.find({
        "user_id": client_id,
        "direction": "admin_to_client",
        "created_at": {"$gte": cutoff}
    }, {"_id": 0}).to_list(50)
    
    # Client responses
    responses = await db.support_messages.find({
        "user_id": client_id,
        "direction": "client_to_admin",
        "created_at": {"$gte": cutoff}
    }, {"_id": 0}).to_list(50)
    
    # Content revision requests vs responses
    revision_requests = await db.content_posts.count_documents({
        "client_id": client_id,
        "status": "revision_requested",
        "updated_at": {"$gte": cutoff}
    })
    
    if not received and not responses:
        return {"score": 70, "details": {"no_communication": True}, "insights": ["No recent communication"]}
    
    # Response rate calculation
    response_rate = (len(responses) / len(received) * 100) if received else 100
    
    # Score: high response rate = healthy communication
    score = min(100, response_rate)
    
    insights = []
    if response_rate >= 80:
        insights.append("Very responsive client")
    elif response_rate < 50:
        insights.append("Client may need more engagement")
    
    return {
        "score": round(score),
        "details": {
            "messages_received": len(received),
            "responses_sent": len(responses),
            "response_rate": round(response_rate, 1)
        },
        "insights": insights
    }


async def calculate_growth_score(client_id: str) -> Dict[str, Any]:
    """Calculate month-over-month growth indicators"""
    now = datetime.now(timezone.utc)
    current_month_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0).isoformat()
    last_month_end = (now.replace(day=1) - timedelta(days=1)).isoformat()
    last_month_start = (now.replace(day=1) - timedelta(days=30)).isoformat()
    
    # Current month metrics
    current_posts = await db.content_posts.count_documents({
        "client_id": client_id,
        "created_at": {"$gte": current_month_start}
    })
    
    current_engagement = 0
    current_posts_list = await db.content_posts.find({
        "client_id": client_id,
        "created_at": {"$gte": current_month_start}
    }, {"_id": 0, "engagement": 1}).to_list(100)
    current_engagement = sum(p.get("engagement", 0) for p in current_posts_list)
    
    # Last month metrics
    last_posts = await db.content_posts.count_documents({
        "client_id": client_id,
        "created_at": {"$gte": last_month_start, "$lte": last_month_end}
    })
    
    last_posts_list = await db.content_posts.find({
        "client_id": client_id,
        "created_at": {"$gte": last_month_start, "$lte": last_month_end}
    }, {"_id": 0, "engagement": 1}).to_list(100)
    last_engagement = sum(p.get("engagement", 0) for p in last_posts_list)
    
    # Calculate growth percentages
    post_growth = ((current_posts - last_posts) / last_posts * 100) if last_posts > 0 else 0
    engagement_growth = ((current_engagement - last_engagement) / last_engagement * 100) if last_engagement > 0 else 0
    
    # Score based on growth (positive growth = higher score)
    growth_avg = (post_growth + engagement_growth) / 2
    
    if growth_avg >= 20:
        score = 100
    elif growth_avg >= 0:
        score = 60 + growth_avg * 2
    else:
        score = max(20, 60 + growth_avg)  # Negative growth reduces score
    
    insights = []
    if growth_avg >= 10:
        insights.append("Strong growth trajectory!")
    elif growth_avg < -10:
        insights.append("Declining metrics - may need intervention")
    
    return {
        "score": round(score),
        "details": {
            "current_month_posts": current_posts,
            "last_month_posts": last_posts,
            "post_growth": round(post_growth, 1),
            "current_engagement": current_engagement,
            "last_engagement": last_engagement,
            "engagement_growth": round(engagement_growth, 1)
        },
        "insights": insights
    }


async def calculate_health_score(client_id: str) -> Dict[str, Any]:
    """Calculate comprehensive client health score"""
    
    # Calculate all component scores
    activity = await calculate_activity_score(client_id)
    payment = await calculate_payment_score(client_id)
    engagement = await calculate_engagement_score(client_id)
    communication = await calculate_communication_score(client_id)
    growth = await calculate_growth_score(client_id)
    
    # Weighted total
    total_score = (
        activity["score"] * HEALTH_WEIGHTS["activity"] / 100 +
        payment["score"] * HEALTH_WEIGHTS["payment"] / 100 +
        engagement["score"] * HEALTH_WEIGHTS["engagement"] / 100 +
        communication["score"] * HEALTH_WEIGHTS["communication"] / 100 +
        growth["score"] * HEALTH_WEIGHTS["growth"] / 100
    )
    
    # Determine risk level
    if total_score >= RISK_THRESHOLDS["healthy"]:
        risk_level = "healthy"
        risk_color = "green"
    elif total_score >= RISK_THRESHOLDS["at_risk"]:
        risk_level = "at_risk"
        risk_color = "yellow"
    else:
        risk_level = "critical"
        risk_color = "red"
    
    # Aggregate insights
    all_insights = (
        activity["insights"] + 
        payment["insights"] + 
        engagement["insights"] + 
        communication["insights"] + 
        growth["insights"]
    )
    
    # Priority recommendations
    recommendations = []
    if payment["score"] < 50:
        recommendations.append({"priority": "high", "action": "Review payment status and follow up"})
    if activity["score"] < 40:
        recommendations.append({"priority": "high", "action": "Client hasn't been active - schedule check-in"})
    if engagement["score"] < 50:
        recommendations.append({"priority": "medium", "action": "Content performance is low - review strategy"})
    if growth["score"] < 40:
        recommendations.append({"priority": "medium", "action": "Declining metrics - proactive intervention needed"})
    
    return {
        "overall_score": round(total_score),
        "risk_level": risk_level,
        "risk_color": risk_color,
        "components": {
            "activity": {"score": activity["score"], "weight": HEALTH_WEIGHTS["activity"], "details": activity["details"]},
            "payment": {"score": payment["score"], "weight": HEALTH_WEIGHTS["payment"], "details": payment["details"]},
            "engagement": {"score": engagement["score"], "weight": HEALTH_WEIGHTS["engagement"], "details": engagement["details"]},
            "communication": {"score": communication["score"], "weight": HEALTH_WEIGHTS["communication"], "details": communication["details"]},
            "growth": {"score": growth["score"], "weight": HEALTH_WEIGHTS["growth"], "details": growth["details"]}
        },
        "insights": all_insights,
        "recommendations": recommendations,
        "calculated_at": datetime.now(timezone.utc).isoformat()
    }


# ============== ROUTES ==============

@router.get("/health/{client_id}")
async def get_client_health(client_id: str, admin: dict = Depends(require_admin)):
    """Get comprehensive health score for a client"""
    
    client = await db.users.find_one({"id": client_id}, {"_id": 0, "password_hash": 0})
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")
    
    health = await calculate_health_score(client_id)
    
    return {
        "client_id": client_id,
        "client_name": client.get("business_name", client.get("email")),
        "tier": client.get("tier", "starter"),
        **health
    }


@router.get("/health-summary")
async def get_all_clients_health(admin: dict = Depends(require_admin)):
    """Get health summary for all clients (admin dashboard overview)"""
    
    clients = await db.users.find(
        {"role": {"$ne": "admin"}},
        {"_id": 0, "id": 1, "business_name": 1, "email": 1, "tier": 1}
    ).to_list(500)
    
    summaries = []
    health_counts = {"healthy": 0, "at_risk": 0, "critical": 0}
    
    for client in clients:
        try:
            health = await calculate_health_score(client["id"])
            summaries.append({
                "client_id": client["id"],
                "client_name": client.get("business_name", client.get("email")),
                "tier": client.get("tier", "starter"),
                "health_score": health["overall_score"],
                "risk_level": health["risk_level"],
                "risk_color": health["risk_color"],
                "top_recommendation": health["recommendations"][0]["action"] if health["recommendations"] else None
            })
            health_counts[health["risk_level"]] += 1
        except Exception as e:
            # Skip clients with calculation errors
            continue
    
    # Sort by health score (lowest first = needs attention)
    summaries.sort(key=lambda x: x["health_score"])
    
    return {
        "clients": summaries,
        "summary": {
            "total": len(summaries),
            "healthy": health_counts["healthy"],
            "at_risk": health_counts["at_risk"],
            "critical": health_counts["critical"]
        }
    }


@router.get("/at-risk-clients")
async def get_at_risk_clients(admin: dict = Depends(require_admin)):
    """Get list of clients that need attention (health score < 70)"""
    
    clients = await db.users.find(
        {"role": {"$ne": "admin"}},
        {"_id": 0, "id": 1, "business_name": 1, "email": 1, "tier": 1}
    ).to_list(500)
    
    at_risk = []
    
    for client in clients:
        try:
            health = await calculate_health_score(client["id"])
            if health["overall_score"] < RISK_THRESHOLDS["healthy"]:
                at_risk.append({
                    "client_id": client["id"],
                    "client_name": client.get("business_name", client.get("email")),
                    "tier": client.get("tier", "starter"),
                    "health_score": health["overall_score"],
                    "risk_level": health["risk_level"],
                    "recommendations": health["recommendations"][:2],  # Top 2 recommendations
                    "weak_areas": [
                        k for k, v in health["components"].items() 
                        if v["score"] < 50
                    ]
                })
        except:
            continue
    
    # Sort by health score (lowest first)
    at_risk.sort(key=lambda x: x["health_score"])
    
    return {"at_risk_clients": at_risk, "count": len(at_risk)}
