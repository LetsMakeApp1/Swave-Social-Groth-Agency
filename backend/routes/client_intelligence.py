# Client Intelligence Routes - Health Score & Analytics
from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from typing import Optional, List, Dict, Any
import os
import logging
import resend
import uuid
from datetime import datetime, timezone, timedelta

from shared.database import db
from shared.invoice_contracts import build_contract_fields, decorate_invoice_contract

# Auth dependency
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
import jwt

security = HTTPBearer()
JWT_SECRET = os.environ.get('JWT_SECRET', 'fallback-secret')
JWT_ALGORITHM = os.environ.get('JWT_ALGORITHM', 'HS256')

# Email config
RESEND_API_KEY = os.environ.get('RESEND_API_KEY')
SENDER_EMAIL = os.environ.get('SENDER_EMAIL', 'onboarding@resend.dev')
FRONTEND_URL = os.environ.get('FRONTEND_URL', 'http://localhost:3000')
if RESEND_API_KEY:
    resend.api_key = RESEND_API_KEY

logger = logging.getLogger(__name__)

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


# ============== EMAIL HELPERS ==============

async def send_invoice_email(client_email: str, client_name: str, invoice_data: dict):
    """Send invoice notification email to client"""
    if not RESEND_API_KEY:
        logger.warning("RESEND_API_KEY not configured, skipping invoice email")
        return False
    
    try:
        invoice_number = invoice_data.get("invoice_number", "")
        amount = invoice_data.get("amount", 0)
        due_date = invoice_data.get("due_date", "")
        description = invoice_data.get("description", "Monthly Plan")
        
        # Format due date
        try:
            due_dt = datetime.fromisoformat(due_date.replace("Z", "+00:00"))
            formatted_due = due_dt.strftime("%B %d, %Y")
        except:
            formatted_due = "14 days from invoice date"
        
        # Build line items HTML
        line_items_html = ""
        for item in invoice_data.get("line_items", []):
            line_items_html += f"""
            <tr>
                <td style="padding: 10px; border-bottom: 1px solid #eee;">{item.get('description', '')}</td>
                <td style="padding: 10px; border-bottom: 1px solid #eee; text-align: right;">EC${item.get('amount', 0)}</td>
            </tr>
            """
        
        html_content = f"""
        <html>
        <body style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f5f5f5;">
            <div style="background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%); padding: 30px; border-radius: 16px 16px 0 0;">
                <h1 style="color: #00d4aa; margin: 0; font-size: 28px;">SWAVE</h1>
                <p style="color: #ffffff; opacity: 0.9; margin: 10px 0 0 0;">Invoice Ready</p>
            </div>
            
            <div style="background: white; padding: 30px; border-radius: 0 0 16px 16px; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
                <p style="color: #333; font-size: 16px;">Hi {client_name},</p>
                
                <p style="color: #666;">Your invoice for this month is ready for review and payment.</p>
                
                <div style="background: #f8f9fa; border-radius: 12px; padding: 20px; margin: 20px 0;">
                    <table style="width: 100%; border-collapse: collapse;">
                        <tr>
                            <td style="color: #666; padding: 5px 0;">Invoice Number:</td>
                            <td style="text-align: right; font-weight: bold; color: #333;">{invoice_number}</td>
                        </tr>
                        <tr>
                            <td style="color: #666; padding: 5px 0;">Due Date:</td>
                            <td style="text-align: right; font-weight: bold; color: #333;">{formatted_due}</td>
                        </tr>
                    </table>
                </div>
                
                <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
                    <thead>
                        <tr style="background: #f0f0f0;">
                            <th style="padding: 12px; text-align: left; color: #333;">Description</th>
                            <th style="padding: 12px; text-align: right; color: #333;">Amount</th>
                        </tr>
                    </thead>
                    <tbody>
                        {line_items_html}
                    </tbody>
                    <tfoot>
                        <tr style="background: linear-gradient(135deg, #00d4aa 0%, #00b894 100%);">
                            <td style="padding: 15px; font-weight: bold; color: white; font-size: 18px;">Total Due</td>
                            <td style="padding: 15px; text-align: right; font-weight: bold; color: white; font-size: 18px;">EC${amount}</td>
                        </tr>
                    </tfoot>
                </table>
                
                <div style="text-align: center; margin: 30px 0;">
                    <a href="{FRONTEND_URL}/dashboard" 
                       style="display: inline-block; background: linear-gradient(135deg, #00d4aa 0%, #00b894 100%); 
                              color: white; padding: 15px 40px; text-decoration: none; border-radius: 8px; 
                              font-weight: bold; font-size: 16px;">
                        View Invoice & Pay
                    </a>
                </div>
                
                <p style="color: #999; font-size: 12px; text-align: center; margin-top: 30px;">
                    Questions about this invoice? Reply to this email or contact us at support@swaveservices.com
                </p>
            </div>
        </body>
        </html>
        """
        
        resend.emails.send({
            "from": SENDER_EMAIL,
            "to": client_email,
            "subject": f"Invoice {invoice_number} - EC${amount} Due {formatted_due}",
            "html": html_content
        })
        
        logger.info(f"Invoice email sent to {client_email} for {invoice_number}")
        return True
        
    except Exception as e:
        logger.error(f"Failed to send invoice email to {client_email}: {e}")
        return False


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
            except Exception:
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
        except Exception:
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
        except Exception:
            continue
    
    # Sort by health score (lowest first)
    at_risk.sort(key=lambda x: x["health_score"])
    
    return {"at_risk_clients": at_risk, "count": len(at_risk)}



# ============== SMART UPSELL ENGINE ==============

# Tier progression
TIER_ORDER = ["starter", "growth", "scale"]
TIER_MONTHLY_COSTS = {"starter": 500, "growth": 800, "scale": 1200}

async def get_tier_limits() -> Dict[str, Any]:
    """Get tier limits from the rate card."""
    try:
        from routes.rate_card import get_normalized_rate_card

        rate_card = await get_normalized_rate_card()
        tiers = rate_card.get("tiers", {})
        if tiers:
            return {
                tier: {
                    "posts_per_month": tiers.get(tier, {}).get("limits", {}).get("posts_per_month", 12),
                    "reels_enabled": tiers.get(tier, {}).get("limits", {}).get("reels_enabled", False),
                    "carousels_enabled": tiers.get(tier, {}).get("limits", {}).get("carousels_enabled", False),
                    "monthly_cost": tiers.get(tier, {}).get("monthly_cost", TIER_MONTHLY_COSTS.get(tier, 150))
                }
                for tier in ["starter", "growth", "scale"]
            }
    except Exception as exc:
        logger.warning(f"Falling back to default tier limits because rate card lookup failed: {exc}")
    
    return {
        "starter": {"posts_per_month": 12, "reels_enabled": False, "carousels_enabled": False, "monthly_cost": 500},
        "growth": {"posts_per_month": 30, "reels_enabled": True, "carousels_enabled": True, "monthly_cost": 800},
        "scale": {"posts_per_month": -1, "reels_enabled": True, "carousels_enabled": True, "monthly_cost": 1200}
    }


async def analyze_upsell_opportunity(client_id: str) -> Dict[str, Any]:
    """Analyze if a client is ready for an upsell"""
    
    client = await db.users.find_one({"id": client_id}, {"_id": 0, "password_hash": 0})
    if not client:
        return None
    
    current_tier = client.get("tier", "starter")
    tier_index = TIER_ORDER.index(current_tier) if current_tier in TIER_ORDER else 0
    
    # Already at max tier
    if tier_index >= len(TIER_ORDER) - 1:
        return {
            "ready_for_upsell": False,
            "reason": "Already at highest tier",
            "current_tier": current_tier,
            "suggested_tier": None,
            "signals": [],
            "score": 0
        }
    
    tier_limits = await get_tier_limits()
    current_limits = tier_limits.get(current_tier, {})
    next_tier = TIER_ORDER[tier_index + 1]
    next_limits = tier_limits.get(next_tier, {})
    
    # Calculate upsell signals
    signals = []
    upsell_score = 0
    
    # Get current month's usage
    now = datetime.now(timezone.utc)
    month_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0).isoformat()
    
    # 1. Check if hitting post limits
    posts_this_month = await db.content_posts.count_documents({
        "client_id": client_id,
        "created_at": {"$gte": month_start}
    })
    
    post_limit = current_limits.get("posts_per_month", 12)
    if post_limit > 0:  # Not unlimited
        usage_percent = (posts_this_month / post_limit) * 100
        if usage_percent >= 90:
            signals.append({
                "type": "limit_reached",
                "message": f"Using {posts_this_month}/{post_limit} posts ({usage_percent:.0f}% of limit)",
                "weight": 30
            })
            upsell_score += 30
        elif usage_percent >= 70:
            signals.append({
                "type": "approaching_limit",
                "message": f"Using {posts_this_month}/{post_limit} posts ({usage_percent:.0f}% of limit)",
                "weight": 15
            })
            upsell_score += 15
    
    # 2. Check if requesting features not in current tier
    if not current_limits.get("reels_enabled") and next_limits.get("reels_enabled"):
        # Check if client has tried to post reels
        reel_attempts = await db.content_posts.count_documents({
            "client_id": client_id,
            "content_type": "reel",
            "created_at": {"$gte": month_start}
        })
        if reel_attempts > 0:
            signals.append({
                "type": "feature_request",
                "message": f"Attempted {reel_attempts} reel posts (not available in {current_tier})",
                "weight": 25
            })
            upsell_score += 25
    
    if not current_limits.get("carousels_enabled") and next_limits.get("carousels_enabled"):
        carousel_attempts = await db.content_posts.count_documents({
            "client_id": client_id,
            "content_type": "carousel",
            "created_at": {"$gte": month_start}
        })
        if carousel_attempts > 0:
            signals.append({
                "type": "feature_request",
                "message": f"Attempted {carousel_attempts} carousel posts (not available in {current_tier})",
                "weight": 20
            })
            upsell_score += 20
    
    # 3. Check engagement growth
    last_month_start = (now.replace(day=1) - timedelta(days=30)).isoformat()
    last_month_end = (now.replace(day=1) - timedelta(days=1)).isoformat()
    
    current_engagement = 0
    current_posts = await db.content_posts.find({
        "client_id": client_id,
        "created_at": {"$gte": month_start}
    }, {"_id": 0, "engagement": 1}).to_list(100)
    current_engagement = sum(p.get("engagement", 0) for p in current_posts)
    
    last_posts = await db.content_posts.find({
        "client_id": client_id,
        "created_at": {"$gte": last_month_start, "$lte": last_month_end}
    }, {"_id": 0, "engagement": 1}).to_list(100)
    last_engagement = sum(p.get("engagement", 0) for p in last_posts)
    
    if last_engagement > 0:
        engagement_growth = ((current_engagement - last_engagement) / last_engagement) * 100
        if engagement_growth >= 20:
            signals.append({
                "type": "growth",
                "message": f"Engagement up {engagement_growth:.0f}% month-over-month",
                "weight": 20
            })
            upsell_score += 20
    
    # 4. Check payment reliability
    payments = await db.payment_transactions.find({
        "user_id": client_id,
        "status": "completed"
    }, {"_id": 0}).to_list(20)
    
    if len(payments) >= 3:
        signals.append({
            "type": "payment_history",
            "message": f"Strong payment history ({len(payments)} completed payments)",
            "weight": 15
        })
        upsell_score += 15
    
    # 5. Check health score
    try:
        health = await calculate_health_score(client_id)
        if health["overall_score"] >= 70:
            signals.append({
                "type": "health",
                "message": f"Healthy client score ({health['overall_score']}/100)",
                "weight": 10
            })
            upsell_score += 10
    except Exception:
        pass
    
    # Calculate price difference
    current_cost = current_limits.get("monthly_cost", 150)
    next_cost = next_limits.get("monthly_cost", 350)
    price_increase = next_cost - current_cost
    
    # Determine if ready for upsell (score > 50)
    ready = upsell_score >= 50
    
    return {
        "ready_for_upsell": ready,
        "upsell_score": upsell_score,
        "current_tier": current_tier,
        "suggested_tier": next_tier if ready else None,
        "current_cost": current_cost,
        "suggested_cost": next_cost if ready else None,
        "price_increase": price_increase if ready else None,
        "signals": signals,
        "reason": "Multiple growth indicators suggest upgrade readiness" if ready else "Not enough signals for upsell recommendation"
    }


@router.get("/upsell/{client_id}")
async def get_upsell_analysis(client_id: str, admin: dict = Depends(require_admin)):
    """Analyze upsell opportunity for a specific client"""
    
    analysis = await analyze_upsell_opportunity(client_id)
    if not analysis:
        raise HTTPException(status_code=404, detail="Client not found")
    
    client = await db.users.find_one({"id": client_id}, {"_id": 0, "password_hash": 0})
    
    return {
        "client_id": client_id,
        "client_name": client.get("business_name", client.get("email")),
        **analysis
    }


@router.get("/upsell-opportunities")
async def get_all_upsell_opportunities(admin: dict = Depends(require_admin)):
    """Get all clients ready for upsell"""
    
    clients = await db.users.find(
        {"role": {"$ne": "admin"}, "tier": {"$in": ["starter", "growth"]}},
        {"_id": 0, "id": 1, "business_name": 1, "email": 1, "tier": 1}
    ).to_list(500)
    
    opportunities = []
    
    for client in clients:
        try:
            analysis = await analyze_upsell_opportunity(client["id"])
            if analysis and analysis.get("ready_for_upsell"):
                opportunities.append({
                    "client_id": client["id"],
                    "client_name": client.get("business_name", client.get("email")),
                    "current_tier": analysis["current_tier"],
                    "suggested_tier": analysis["suggested_tier"],
                    "upsell_score": analysis["upsell_score"],
                    "price_increase": analysis["price_increase"],
                    "top_signals": [s["message"] for s in analysis["signals"][:3]]
                })
        except Exception:
            continue
    
    # Sort by upsell score (highest first)
    opportunities.sort(key=lambda x: x["upsell_score"], reverse=True)
    
    # Calculate potential revenue increase
    total_potential = sum(o.get("price_increase", 0) for o in opportunities)
    
    return {
        "opportunities": opportunities,
        "count": len(opportunities),
        "total_potential_monthly_increase": total_potential
    }


# ============== REVENUE INTELLIGENCE ==============

@router.get("/revenue/summary")
async def get_revenue_summary(admin: dict = Depends(require_admin)):
    """Get comprehensive revenue intelligence dashboard data"""
    
    now = datetime.now(timezone.utc)
    
    # Define time periods
    current_month_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    last_month_start = (current_month_start - timedelta(days=1)).replace(day=1)
    last_month_end = current_month_start - timedelta(days=1)
    
    # Get all completed payments
    all_payments = await db.payment_transactions.find(
        {"status": "completed"},
        {"_id": 0}
    ).to_list(1000)
    
    # Current month revenue
    current_month_revenue = sum(
        p.get("amount", 0) for p in all_payments
        if p.get("created_at", "") >= current_month_start.isoformat()
    )
    
    # Last month revenue
    last_month_revenue = sum(
        p.get("amount", 0) for p in all_payments
        if last_month_start.isoformat() <= p.get("created_at", "") <= last_month_end.isoformat()
    )
    
    # Revenue growth
    revenue_growth = 0
    if last_month_revenue > 0:
        revenue_growth = ((current_month_revenue - last_month_revenue) / last_month_revenue) * 100
    
    # Get client counts by tier
    tier_counts = {}
    tier_limits = await get_tier_limits()
    
    for tier in TIER_ORDER:
        count = await db.users.count_documents({"role": {"$ne": "admin"}, "tier": tier})
        tier_counts[tier] = {
            "count": count,
            "monthly_rate": tier_limits.get(tier, {}).get("monthly_cost", 150),
            "monthly_revenue": count * tier_limits.get(tier, {}).get("monthly_cost", 150)
        }
    
    total_clients = sum(t["count"] for t in tier_counts.values())
    
    # Calculate MRR (Monthly Recurring Revenue)
    mrr = sum(t["monthly_revenue"] for t in tier_counts.values())
    
    # Calculate ARR (Annual Recurring Revenue)
    arr = mrr * 12
    
    # Average revenue per client
    arpc = mrr / total_clients if total_clients > 0 else 0
    
    # Get pending invoices
    pending_invoices = await db.invoices.find(
        {"status": {"$in": ["pending", "overdue"]}},
        {"_id": 0}
    ).to_list(100)
    
    pending_amount = sum(inv.get("amount", 0) for inv in pending_invoices)
    overdue_amount = sum(inv.get("amount", 0) for inv in pending_invoices if inv.get("status") == "overdue")
    
    # Revenue by month (last 6 months)
    monthly_revenue = []
    for i in range(6):
        month_start = (current_month_start - timedelta(days=30 * i)).replace(day=1)
        month_end = (month_start + timedelta(days=32)).replace(day=1) - timedelta(days=1)
        
        month_total = sum(
            p.get("amount", 0) for p in all_payments
            if month_start.isoformat() <= p.get("created_at", "") <= month_end.isoformat()
        )
        
        monthly_revenue.append({
            "month": month_start.strftime("%B %Y"),
            "month_short": month_start.strftime("%b"),
            "revenue": month_total
        })
    
    monthly_revenue.reverse()  # Oldest first
    
    # Churn risk impact
    at_risk_clients = await db.users.find(
        {"role": {"$ne": "admin"}},
        {"_id": 0, "id": 1, "tier": 1}
    ).to_list(500)
    
    at_risk_revenue = 0
    for client in at_risk_clients:
        try:
            health = await calculate_health_score(client["id"])
            if health["overall_score"] < RISK_THRESHOLDS["healthy"]:
                client_tier = client.get("tier", "starter")
                at_risk_revenue += tier_limits.get(client_tier, {}).get("monthly_cost", 150)
        except Exception:
            continue
    
    # Upsell opportunities summary
    upsell_data = await get_all_upsell_opportunities(admin)
    
    return {
        "current_period": {
            "revenue": current_month_revenue,
            "growth_percent": round(revenue_growth, 1),
            "vs_last_month": current_month_revenue - last_month_revenue
        },
        "recurring_revenue": {
            "mrr": mrr,
            "arr": arr,
            "arpc": round(arpc, 2)
        },
        "clients_by_tier": tier_counts,
        "total_clients": total_clients,
        "outstanding": {
            "pending": pending_amount,
            "overdue": overdue_amount,
            "total": pending_amount
        },
        "monthly_trend": monthly_revenue,
        "risk_analysis": {
            "at_risk_mrr": at_risk_revenue,
            "at_risk_percent": round((at_risk_revenue / mrr * 100) if mrr > 0 else 0, 1)
        },
        "growth_opportunities": {
            "upsell_count": upsell_data["count"],
            "potential_mrr_increase": upsell_data["total_potential_monthly_increase"]
        },
        "forecasts": {
            "next_month_projected": mrr + (upsell_data["total_potential_monthly_increase"] * 0.3),  # 30% conversion assumption
            "next_quarter_projected": (mrr * 3) + (upsell_data["total_potential_monthly_increase"] * 0.5 * 3)
        },
        "generated_at": now.isoformat()
    }


@router.get("/revenue/by-client")
async def get_revenue_by_client(admin: dict = Depends(require_admin)):
    """Get revenue breakdown by client"""
    
    clients = await db.users.find(
        {"role": {"$ne": "admin"}},
        {"_id": 0, "id": 1, "business_name": 1, "email": 1, "tier": 1, "created_at": 1}
    ).to_list(500)
    
    client_revenue = []
    tier_limits = await get_tier_limits()
    
    for client in clients:
        # Get total payments from this client
        payments = await db.payment_transactions.find(
            {"user_id": client["id"], "status": "completed"},
            {"_id": 0, "amount": 1}
        ).to_list(100)
        
        total_paid = sum(p.get("amount", 0) for p in payments)
        client_tier = client.get("tier", "starter")
        monthly_value = tier_limits.get(client_tier, {}).get("monthly_cost", 150)
        
        # Calculate lifetime (months since signup)
        try:
            signup_date = datetime.fromisoformat(client.get("created_at", "").replace("Z", "+00:00"))
            months_active = max(1, (datetime.now(timezone.utc) - signup_date).days // 30)
        except Exception:
            months_active = 1
        
        client_revenue.append({
            "client_id": client["id"],
            "client_name": client.get("business_name", client.get("email")),
            "tier": client_tier,
            "monthly_value": monthly_value,
            "total_paid": total_paid,
            "months_active": months_active,
            "lifetime_value": total_paid,
            "avg_monthly": round(total_paid / months_active, 2) if months_active > 0 else 0
        })
    
    # Sort by lifetime value
    client_revenue.sort(key=lambda x: x["lifetime_value"], reverse=True)
    
    return {
        "clients": client_revenue,
        "total_lifetime_revenue": sum(c["lifetime_value"] for c in client_revenue),
        "average_ltv": round(sum(c["lifetime_value"] for c in client_revenue) / len(client_revenue), 2) if client_revenue else 0
    }



# ============== AUTO-INVOICING & BILLING INTELLIGENCE ==============

async def get_client_contract_template(client_id: str, client_email: str) -> Optional[dict]:
    matches = await db.invoices.find(
        {
            "$or": [{"client_id": client_id}, {"client_email": client_email}],
            "type": {"$in": ["monthly", "subscription", "recurring"]},
            "is_recurring_contract": True,
        },
        {"_id": 0},
    ).sort("created_at", -1).to_list(1)
    return matches[0] if matches else None

@router.get("/billing/reconciliation")
async def get_billing_reconciliation(admin: dict = Depends(require_admin)):
    """
    Reconciliation report comparing expected vs actual billing.
    Identifies under-billed and over-billed clients.
    """
    tier_limits = await get_tier_limits()
    now = datetime.now(timezone.utc)
    current_month_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    
    # Get all active clients
    clients = await db.users.find(
        {"role": {"$ne": "admin"}, "status": {"$in": ["active", None]}},
        {"_id": 0, "id": 1, "business_name": 1, "email": 1, "tier": 1, "created_at": 1}
    ).to_list(500)
    
    reconciliation_items = []
    total_expected = 0
    total_invoiced = 0
    total_paid = 0
    under_billed_count = 0
    over_billed_count = 0
    
    for client in clients:
        client_id = client["id"]
        client_tier = client.get("tier", "starter")
        expected_monthly = tier_limits.get(client_tier, {}).get("monthly_cost", 150)
        total_expected += expected_monthly
        
        # Get invoices for this month
        month_invoices = await db.invoices.find({
            "client_id": client_id,
            "created_at": {"$gte": current_month_start.isoformat()}
        }, {"_id": 0}).to_list(50)
        
        invoiced_amount = sum(inv.get("amount", 0) for inv in month_invoices)
        paid_amount = sum(inv.get("amount", 0) for inv in month_invoices if inv.get("status") == "paid")
        total_invoiced += invoiced_amount
        total_paid += paid_amount
        
        # Get additional services (extra content, special requests, etc.)
        extra_services = await db.extra_services.find({
            "client_id": client_id,
            "month": current_month_start.strftime("%Y-%m"),
            "billed": False
        }, {"_id": 0}).to_list(20)
        
        unbilled_extras = sum(svc.get("amount", 0) for svc in extra_services)
        
        # Calculate discrepancy
        total_owed = expected_monthly + unbilled_extras
        discrepancy = invoiced_amount - total_owed
        
        status = "balanced"
        if discrepancy < -10:  # Under-billed by more than $10
            status = "under_billed"
            under_billed_count += 1
        elif discrepancy > 10:  # Over-billed by more than $10
            status = "over_billed"
            over_billed_count += 1
        
        reconciliation_items.append({
            "client_id": client_id,
            "client_name": client.get("business_name", client.get("email")),
            "tier": client_tier,
            "expected_monthly": expected_monthly,
            "unbilled_extras": unbilled_extras,
            "total_owed": total_owed,
            "invoiced_amount": invoiced_amount,
            "paid_amount": paid_amount,
            "discrepancy": discrepancy,
            "status": status,
            "invoice_count": len(month_invoices),
            "extra_services": extra_services
        })
    
    # Sort by discrepancy (most under-billed first)
    reconciliation_items.sort(key=lambda x: x["discrepancy"])
    
    return {
        "summary": {
            "total_expected": total_expected,
            "total_invoiced": total_invoiced,
            "total_paid": total_paid,
            "total_outstanding": total_invoiced - total_paid,
            "net_discrepancy": total_invoiced - total_expected,
            "under_billed_clients": under_billed_count,
            "over_billed_clients": over_billed_count,
            "collection_rate": round((total_paid / total_invoiced * 100) if total_invoiced > 0 else 0, 1)
        },
        "items": reconciliation_items,
        "period": {
            "month": current_month_start.strftime("%B %Y"),
            "start": current_month_start.isoformat(),
            "generated_at": now.isoformat()
        }
    }


@router.get("/billing/under-billed")
async def get_under_billed_services(admin: dict = Depends(require_admin)):
    """
    Identify clients who have received services but haven't been fully billed.
    Flags:
    - Clients with no invoice this month
    - Clients billed less than their tier price
    - Unbilled extra services (rush content, additional platforms, etc.)
    """
    tier_limits = await get_tier_limits()
    now = datetime.now(timezone.utc)
    current_month_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    
    # Get active clients
    clients = await db.users.find(
        {"role": {"$ne": "admin"}, "status": {"$in": ["active", None]}},
        {"_id": 0, "id": 1, "business_name": 1, "email": 1, "tier": 1}
    ).to_list(500)
    
    under_billed = []
    total_under_billed_amount = 0
    
    for client in clients:
        client_id = client["id"]
        client_tier = client.get("tier", "starter")
        expected_monthly = tier_limits.get(client_tier, {}).get("monthly_cost", 150)
        issues = []
        under_billed_amount = 0
        
        # Check for monthly invoice
        month_invoices = await db.invoices.find({
            "client_id": client_id,
            "created_at": {"$gte": current_month_start.isoformat()},
            "type": {"$in": ["monthly", "subscription", "recurring"]}
        }, {"_id": 0}).to_list(10)
        
        monthly_invoiced = sum(inv.get("amount", 0) for inv in month_invoices)
        
        if not month_invoices:
            issues.append({
                "type": "no_monthly_invoice",
                "description": f"No monthly invoice created for {current_month_start.strftime('%B %Y')}",
                "amount": expected_monthly
            })
            under_billed_amount += expected_monthly
        elif monthly_invoiced < expected_monthly:
            diff = expected_monthly - monthly_invoiced
            issues.append({
                "type": "partial_billing",
                "description": f"Invoiced EC${monthly_invoiced} but tier ({client_tier}) costs EC${expected_monthly}",
                "amount": diff
            })
            under_billed_amount += diff
        
        # Check for unbilled content above tier limit
        tier_limit = tier_limits.get(client_tier, {}).get("limits", {}).get("posts_per_month", 12)
        if tier_limit != -1:  # Not unlimited
            month_posts = await db.content_posts.count_documents({
                "client_id": client_id,
                "created_at": {"$gte": current_month_start.isoformat()}
            })
            
            if month_posts > tier_limit:
                extra_posts = month_posts - tier_limit
                extra_post_cost = extra_posts * 15  # EC$15 per extra post
                
                # Check if extra posts were billed
                extra_invoices = await db.invoices.find({
                    "client_id": client_id,
                    "created_at": {"$gte": current_month_start.isoformat()},
                    "type": "extra_content"
                }, {"_id": 0}).to_list(10)
                
                extra_invoiced = sum(inv.get("amount", 0) for inv in extra_invoices)
                
                if extra_invoiced < extra_post_cost:
                    diff = extra_post_cost - extra_invoiced
                    issues.append({
                        "type": "unbilled_extra_content",
                        "description": f"{extra_posts} extra posts created (above {tier_limit} limit), EC${diff} unbilled",
                        "amount": diff
                    })
                    under_billed_amount += diff
        
        # Check for unbilled extra services
        extra_services = await db.extra_services.find({
            "client_id": client_id,
            "billed": False
        }, {"_id": 0}).to_list(20)
        
        for svc in extra_services:
            issues.append({
                "type": "unbilled_service",
                "description": svc.get("description", "Extra service"),
                "amount": svc.get("amount", 0),
                "service_id": svc.get("id")
            })
            under_billed_amount += svc.get("amount", 0)
        
        if issues:
            under_billed.append({
                "client_id": client_id,
                "client_name": client.get("business_name", client.get("email")),
                "tier": client_tier,
                "expected_monthly": expected_monthly,
                "under_billed_amount": under_billed_amount,
                "issues": issues
            })
            total_under_billed_amount += under_billed_amount
    
    # Sort by under-billed amount (highest first)
    under_billed.sort(key=lambda x: x["under_billed_amount"], reverse=True)
    
    return {
        "summary": {
            "total_under_billed": total_under_billed_amount,
            "clients_affected": len(under_billed),
            "average_per_client": round(total_under_billed_amount / len(under_billed), 2) if under_billed else 0
        },
        "clients": under_billed,
        "generated_at": now.isoformat()
    }


@router.post("/billing/auto-invoice")
async def generate_auto_invoices(admin: dict = Depends(require_admin)):
    """
    Automatically generate monthly invoices for all active clients
    who haven't been invoiced this month.
    """
    from routes.websocket import notify_invoice_created
    import uuid
    
    tier_limits = await get_tier_limits()
    now = datetime.now(timezone.utc)
    current_month_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    
    # Get active clients
    clients = await db.users.find(
        {"role": {"$ne": "admin"}, "status": {"$in": ["active", None]}},
        {"_id": 0, "id": 1, "business_name": 1, "email": 1, "tier": 1}
    ).to_list(500)
    
    generated_invoices = []
    skipped_clients = []
    errors = []
    
    for client in clients:
        client_id = client["id"]
        client_tier = client.get("tier", "starter")
        tier_config = tier_limits.get(client_tier, {})
        monthly_cost = tier_config.get("monthly_cost", 150)
        
        try:
            # Check if already invoiced this month
            existing = await db.invoices.find_one({
                "client_id": client_id,
                "created_at": {"$gte": current_month_start.isoformat()},
                "type": {"$in": ["monthly", "subscription", "recurring"]}
            })
            
            if existing:
                skipped_clients.append({
                    "client_id": client_id,
                    "client_name": client.get("business_name"),
                    "reason": "Already invoiced this month"
                })
                continue
            
            # Generate invoice
            invoice_number = f"SWAVE-{now.strftime('%Y%m')}-{str(uuid.uuid4())[:6].upper()}"
            due_date = (now + timedelta(days=14)).isoformat()
            contract_template = await get_client_contract_template(client_id, client.get("email"))
            contract_fields = build_contract_fields(
                "monthly",
                client_tier,
                existing_contract=contract_template,
            )
            
            invoice_doc = {
                "id": str(uuid.uuid4()),
                "invoice_number": invoice_number,
                "client_id": client_id,
                "client_name": client.get("business_name"),
                "client_email": client.get("email"),
                "client_tier": client_tier,
                "amount": monthly_cost,
                "currency": "XCD",
                "description": f"{client_tier.capitalize()} Plan - {now.strftime('%B %Y')}",
                "type": "monthly",
                "status": "pending",
                "due_date": due_date,
                "line_items": [
                    {
                        "description": f"{client_tier.capitalize()} Monthly Subscription",
                        "quantity": 1,
                        "unit_price": monthly_cost,
                        "amount": monthly_cost
                    }
                ],
                "created_at": now.isoformat(),
                "auto_generated": True,
                **contract_fields,
            }
            
            # Check for extra posts beyond limit
            posts_limit = tier_config.get("limits", {}).get("posts_per_month", 12)
            if posts_limit != -1:
                month_posts = await db.content_posts.count_documents({
                    "client_id": client_id,
                    "created_at": {"$gte": current_month_start.isoformat()}
                })
                
                if month_posts > posts_limit:
                    extra_posts = month_posts - posts_limit
                    extra_cost = extra_posts * 15
                    invoice_doc["line_items"].append({
                        "description": f"Extra Content ({extra_posts} posts above {posts_limit} limit)",
                        "quantity": extra_posts,
                        "unit_price": 15,
                        "amount": extra_cost
                    })
                    invoice_doc["amount"] += extra_cost
            
            # Check for unbilled extra services
            extra_services = await db.extra_services.find({
                "client_id": client_id,
                "billed": False
            }, {"_id": 0}).to_list(20)
            
            for svc in extra_services:
                invoice_doc["line_items"].append({
                    "description": svc.get("description", "Additional Service"),
                    "quantity": 1,
                    "unit_price": svc.get("amount", 0),
                    "amount": svc.get("amount", 0)
                })
                invoice_doc["amount"] += svc.get("amount", 0)
                
                # Mark service as billed
                await db.extra_services.update_one(
                    {"id": svc.get("id")},
                    {"$set": {"billed": True, "invoice_id": invoice_doc["id"]}}
                )
            
            # Insert invoice
            await db.invoices.insert_one(invoice_doc)
            invoice_doc.pop("_id", None)
            
            generated_invoices.append(decorate_invoice_contract(invoice_doc))
            
            # Send real-time notification to client
            try:
                await notify_invoice_created(client_id, {
                    "amount": invoice_doc["amount"],
                    "invoice_number": invoice_number
                })
            except Exception:
                pass  # Don't fail if notification fails
            
            # Send email notification
            try:
                await send_invoice_email(
                    client.get("email"),
                    client.get("business_name", "Valued Client"),
                    invoice_doc
                )
            except Exception as e:
                logger.warning(f"Failed to send invoice email: {e}")
                
        except Exception as e:
            errors.append({
                "client_id": client_id,
                "client_name": client.get("business_name"),
                "error": str(e)
            })
    
    return {
        "success": True,
        "summary": {
            "invoices_generated": len(generated_invoices),
            "clients_skipped": len(skipped_clients),
            "errors": len(errors),
            "total_amount": sum(inv["amount"] for inv in generated_invoices)
        },
        "generated": generated_invoices,
        "skipped": skipped_clients,
        "errors": errors,
        "generated_at": now.isoformat()
    }


@router.post("/billing/invoice-client/{client_id}")
async def generate_client_invoice(client_id: str, admin: dict = Depends(require_admin)):
    """Generate invoice for a specific client"""
    from routes.websocket import notify_invoice_created
    import uuid
    
    # Get client
    client = await db.users.find_one(
        {"id": client_id},
        {"_id": 0, "id": 1, "business_name": 1, "email": 1, "tier": 1}
    )
    
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")
    
    tier_limits = await get_tier_limits()
    client_tier = client.get("tier", "starter")
    tier_config = tier_limits.get(client_tier, {})
    monthly_cost = tier_config.get("monthly_cost", 150)
    
    now = datetime.now(timezone.utc)
    current_month_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    
    # Generate invoice
    invoice_number = f"SWAVE-{now.strftime('%Y%m%d')}-{str(uuid.uuid4())[:6].upper()}"
    due_date = (now + timedelta(days=14)).isoformat()
    contract_template = await get_client_contract_template(client_id, client.get("email"))
    contract_fields = build_contract_fields(
        "monthly",
        client_tier,
        existing_contract=contract_template,
    )
    
    invoice_doc = {
        "id": str(uuid.uuid4()),
        "invoice_number": invoice_number,
        "client_id": client_id,
        "client_name": client.get("business_name"),
        "client_email": client.get("email"),
        "client_tier": client_tier,
        "amount": monthly_cost,
        "currency": "XCD",
        "description": f"{client_tier.capitalize()} Plan - {now.strftime('%B %Y')}",
        "type": "monthly",
        "status": "pending",
        "due_date": due_date,
        "line_items": [
            {
                "description": f"{client_tier.capitalize()} Monthly Subscription",
                "quantity": 1,
                "unit_price": monthly_cost,
                "amount": monthly_cost
            }
        ],
        "created_at": now.isoformat(),
        "auto_generated": False,
        **contract_fields,
    }
    
    # Check for extra posts
    posts_limit = tier_config.get("limits", {}).get("posts_per_month", 12)
    if posts_limit != -1:
        month_posts = await db.content_posts.count_documents({
            "client_id": client_id,
            "created_at": {"$gte": current_month_start.isoformat()}
        })
        
        if month_posts > posts_limit:
            extra_posts = month_posts - posts_limit
            extra_cost = extra_posts * 15
            invoice_doc["line_items"].append({
                "description": f"Extra Content ({extra_posts} posts above {posts_limit} limit)",
                "quantity": extra_posts,
                "unit_price": 15,
                "amount": extra_cost
            })
            invoice_doc["amount"] += extra_cost
    
    # Check for unbilled extra services
    extra_services = await db.extra_services.find({
        "client_id": client_id,
        "billed": False
    }, {"_id": 0}).to_list(20)
    
    for svc in extra_services:
        invoice_doc["line_items"].append({
            "description": svc.get("description", "Additional Service"),
            "quantity": 1,
            "unit_price": svc.get("amount", 0),
            "amount": svc.get("amount", 0)
        })
        invoice_doc["amount"] += svc.get("amount", 0)
        
        # Mark as billed
        await db.extra_services.update_one(
            {"id": svc.get("id")},
            {"$set": {"billed": True, "invoice_id": invoice_doc["id"]}}
        )
    
    await db.invoices.insert_one(invoice_doc)
    invoice_doc.pop("_id", None)
    
    # Send WebSocket notification
    try:
        await notify_invoice_created(client_id, {
            "amount": invoice_doc["amount"],
            "invoice_number": invoice_number
        })
    except Exception:
        pass
    
    # Send email notification
    try:
        await send_invoice_email(
            client.get("email"),
            client.get("business_name", "Valued Client"),
            invoice_doc
        )
    except Exception as e:
        logger.warning(f"Failed to send invoice email: {e}")
    
    return decorate_invoice_contract(invoice_doc)


@router.get("/billing/overdue")
async def get_overdue_invoices(admin: dict = Depends(require_admin)):
    """Get all overdue invoices with aging analysis"""
    now = datetime.now(timezone.utc)
    
    # Get all pending/overdue invoices
    invoices = await db.invoices.find({
        "status": {"$in": ["pending", "overdue"]}
    }, {"_id": 0}).to_list(500)
    
    overdue_items = []
    aging_buckets = {
        "current": {"count": 0, "amount": 0},      # Not yet due
        "1_30": {"count": 0, "amount": 0},         # 1-30 days overdue
        "31_60": {"count": 0, "amount": 0},        # 31-60 days overdue
        "61_90": {"count": 0, "amount": 0},        # 61-90 days overdue
        "90_plus": {"count": 0, "amount": 0}       # 90+ days overdue
    }
    
    for inv in invoices:
        try:
            due_date = datetime.fromisoformat(inv.get("due_date", "").replace("Z", "+00:00"))
            days_overdue = (now - due_date).days
            amount = inv.get("amount", 0)
            
            # Categorize by aging
            if days_overdue <= 0:
                bucket = "current"
            elif days_overdue <= 30:
                bucket = "1_30"
            elif days_overdue <= 60:
                bucket = "31_60"
            elif days_overdue <= 90:
                bucket = "61_90"
            else:
                bucket = "90_plus"
            
            aging_buckets[bucket]["count"] += 1
            aging_buckets[bucket]["amount"] += amount
            
            if days_overdue > 0:
                overdue_items.append({
                    "invoice_id": inv.get("id"),
                    "invoice_number": inv.get("invoice_number"),
                    "client_id": inv.get("client_id"),
                    "client_name": inv.get("client_name"),
                    "amount": amount,
                    "due_date": inv.get("due_date"),
                    "days_overdue": days_overdue,
                    "aging_bucket": bucket,
                    "status": inv.get("status")
                })
        except Exception:
            continue
    
    # Sort by days overdue (most overdue first)
    overdue_items.sort(key=lambda x: x["days_overdue"], reverse=True)
    
    total_overdue = sum(item["amount"] for item in overdue_items)
    
    return {
        "summary": {
            "total_overdue_amount": total_overdue,
            "overdue_invoice_count": len(overdue_items),
            "average_days_overdue": round(sum(i["days_overdue"] for i in overdue_items) / len(overdue_items), 1) if overdue_items else 0
        },
        "aging_analysis": aging_buckets,
        "overdue_invoices": overdue_items,
        "generated_at": now.isoformat()
    }


# ============== AUTO-RECYCLE WINNING CONTENT ==============

@router.get("/content/top-performers/{client_id}")
async def get_top_performing_content(client_id: str, admin: dict = Depends(require_admin)):
    """
    Identify top-performing content that can be recycled.
    Analyzes engagement metrics to find winners.
    """
    # Get all published content for client
    content = await db.content_posts.find({
        "client_id": client_id,
        "status": {"$in": ["published", "approved"]}
    }, {"_id": 0}).to_list(500)
    
    if not content:
        return {
            "client_id": client_id,
            "top_performers": [],
            "recycle_suggestions": [],
            "message": "No published content found"
        }
    
    # Calculate performance scores
    scored_content = []
    for post in content:
        # Get engagement data (simulated if not available from social APIs)
        engagement = post.get("engagement", {})
        likes = engagement.get("likes", 0)
        comments = engagement.get("comments", 0)
        shares = engagement.get("shares", 0)
        reach = engagement.get("reach", 100)  # Default reach
        
        # Calculate engagement rate
        engagement_total = likes + (comments * 2) + (shares * 3)  # Weight comments/shares higher
        engagement_rate = (engagement_total / max(reach, 1)) * 100
        
        # Calculate recency penalty (older content is better candidate for recycling)
        try:
            created = datetime.fromisoformat(post.get("created_at", "").replace("Z", "+00:00"))
            days_old = (datetime.now(timezone.utc) - created).days
        except:
            days_old = 30
        
        # Performance score: high engagement + older = good recycle candidate
        recycle_score = engagement_rate * (1 + (days_old / 90))  # Boost score for older content
        
        scored_content.append({
            "id": post.get("id"),
            "content": post.get("content", "")[:200],
            "platform": post.get("platform"),
            "media_urls": post.get("media_urls", []),
            "post_type": post.get("post_type", "image"),
            "hashtags": post.get("hashtags"),
            "created_at": post.get("created_at"),
            "days_old": days_old,
            "engagement": {
                "likes": likes,
                "comments": comments,
                "shares": shares,
                "reach": reach,
                "rate": round(engagement_rate, 2)
            },
            "performance_score": round(engagement_rate, 2),
            "recycle_score": round(recycle_score, 2)
        })
    
    # Sort by performance score
    top_performers = sorted(scored_content, key=lambda x: x["performance_score"], reverse=True)[:10]
    
    # Filter for recycle suggestions (high engagement + at least 30 days old)
    recycle_candidates = [p for p in scored_content if p["days_old"] >= 30 and p["performance_score"] > 2]
    recycle_suggestions = sorted(recycle_candidates, key=lambda x: x["recycle_score"], reverse=True)[:5]
    
    return {
        "client_id": client_id,
        "total_posts_analyzed": len(content),
        "top_performers": top_performers,
        "recycle_suggestions": recycle_suggestions,
        "insights": {
            "avg_engagement_rate": round(sum(p["engagement"]["rate"] for p in scored_content) / len(scored_content), 2) if scored_content else 0,
            "best_platform": max(set(p["platform"] for p in top_performers), key=lambda x: sum(1 for p in top_performers if p["platform"] == x)) if top_performers else None,
            "best_post_type": max(set(p["post_type"] for p in top_performers), key=lambda x: sum(1 for p in top_performers if p["post_type"] == x)) if top_performers else None
        }
    }


@router.post("/content/recycle/{post_id}")
async def recycle_content(post_id: str, new_platforms: List[str] = None, admin: dict = Depends(require_admin)):
    """
    Create a recycled version of a top-performing post.
    Can be posted to different platforms with fresh scheduling.
    """
    import uuid as uuid_module
    
    # Get original post
    original = await db.content_posts.find_one({"id": post_id}, {"_id": 0})
    if not original:
        raise HTTPException(status_code=404, detail="Post not found")
    
    now = datetime.now(timezone.utc)
    platforms = new_platforms or [original.get("platform")]
    
    recycled_posts = []
    for platform in platforms:
        recycled_doc = {
            "id": str(uuid_module.uuid4()),
            "client_id": original.get("client_id"),
            "content": original.get("content"),
            "platform": platform,
            "media_urls": original.get("media_urls"),
            "hashtags": original.get("hashtags"),
            "post_type": original.get("post_type", "image"),
            "status": "draft",
            "recycled_from": post_id,
            "created_at": now.isoformat(),
            "is_recycled": True
        }
        
        await db.content_posts.insert_one(recycled_doc)
        recycled_doc.pop("_id", None)
        recycled_posts.append(recycled_doc)
    
    return {
        "success": True,
        "message": f"Created {len(recycled_posts)} recycled post(s)",
        "recycled_posts": recycled_posts,
        "original_post_id": post_id
    }


@router.get("/content/recycle-opportunities")
async def get_all_recycle_opportunities(admin: dict = Depends(require_admin)):
    """
    Get recycle opportunities across all clients.
    Shows content that performed well and is ready for recycling.
    """
    # Get all clients
    clients = await db.users.find(
        {"role": {"$ne": "admin"}},
        {"_id": 0, "id": 1, "business_name": 1}
    ).to_list(100)
    
    all_opportunities = []
    now = datetime.now(timezone.utc)
    
    for client in clients:
        content = await db.content_posts.find({
            "client_id": client["id"],
            "status": {"$in": ["published", "approved"]},
            "is_recycled": {"$ne": True}  # Don't suggest already recycled content
        }, {"_id": 0}).to_list(100)
        
        for post in content:
            engagement = post.get("engagement", {})
            likes = engagement.get("likes", 0)
            comments = engagement.get("comments", 0)
            shares = engagement.get("shares", 0)
            reach = engagement.get("reach", 100)
            
            engagement_rate = ((likes + comments * 2 + shares * 3) / max(reach, 1)) * 100
            
            try:
                created = datetime.fromisoformat(post.get("created_at", "").replace("Z", "+00:00"))
                days_old = (now - created).days
            except:
                days_old = 30
            
            # Only suggest posts older than 30 days with decent engagement
            if days_old >= 30 and engagement_rate > 2:
                all_opportunities.append({
                    "post_id": post.get("id"),
                    "client_id": client["id"],
                    "client_name": client.get("business_name"),
                    "content_preview": post.get("content", "")[:100] + "...",
                    "platform": post.get("platform"),
                    "media_url": post.get("media_urls", [None])[0] if post.get("media_urls") else None,
                    "days_old": days_old,
                    "engagement_rate": round(engagement_rate, 2),
                    "recycle_score": round(engagement_rate * (1 + days_old / 90), 2)
                })
    
    # Sort by recycle score
    all_opportunities.sort(key=lambda x: x["recycle_score"], reverse=True)
    
    return {
        "total_opportunities": len(all_opportunities),
        "opportunities": all_opportunities[:20],  # Top 20
        "generated_at": now.isoformat()
    }


# ============== AI GROWTH STRATEGIST ==============

@router.post("/growth-plan/generate/{client_id}")
async def generate_growth_plan(client_id: str, admin: dict = Depends(require_admin)):
    """
    Generate an AI-powered monthly Growth Plan for a client.
    Uses GPT-5.2 to analyze performance and recommend strategies.
    """
    from emergentintegrations.llm.chat import LlmChat, UserMessage
    
    # Get client info
    client = await db.users.find_one({"id": client_id}, {"_id": 0})
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")
    
    now = datetime.now(timezone.utc)
    current_month = now.strftime("%B %Y")
    
    # Gather client data for AI analysis
    # 1. Recent content performance
    content = await db.content_posts.find({
        "client_id": client_id,
        "status": {"$in": ["published", "approved"]}
    }, {"_id": 0}).sort("created_at", -1).limit(20).to_list(20)
    
    # 2. Health score
    health_data = await calculate_health_score(client_id)
    
    # 3. Recent activity
    thirty_days_ago = (now - timedelta(days=30)).isoformat()
    recent_posts = await db.content_posts.count_documents({
        "client_id": client_id,
        "created_at": {"$gte": thirty_days_ago}
    })
    
    # 4. Platform distribution
    platform_counts = {}
    for post in content:
        platform = post.get("platform", "unknown")
        platform_counts[platform] = platform_counts.get(platform, 0) + 1
    
    # 5. Engagement summary
    total_likes = sum(p.get("engagement", {}).get("likes", 0) for p in content)
    total_comments = sum(p.get("engagement", {}).get("comments", 0) for p in content)
    avg_engagement = round((total_likes + total_comments) / max(len(content), 1), 1)
    
    # Build context for AI
    context = f"""
    Client: {client.get('business_name', 'Business')}
    Industry: {client.get('industry', 'General')}
    Current Tier: {client.get('tier', 'starter').capitalize()}
    Health Score: {health_data.get('overall_score', 0)}/100
    
    Last 30 Days Activity:
    - Posts Published: {recent_posts}
    - Total Content Pieces: {len(content)}
    - Average Engagement: {avg_engagement} interactions/post
    
    Platform Distribution:
    {chr(10).join(f'- {k}: {v} posts' for k, v in platform_counts.items())}
    
    Health Score Breakdown:
    - Activity Score: {health_data.get('components', {}).get('activity_score', 0)}
    - Engagement Score: {health_data.get('components', {}).get('engagement_score', 0)}
    - Communication Score: {health_data.get('components', {}).get('communication_score', 0)}
    
    Top Performing Content Types: {', '.join(set(p.get('post_type', 'image') for p in content[:5]))}
    """
    
    prompt = f"""You are a social media growth strategist for SWAVE, a Caribbean digital marketing agency.
    
    Analyze this client's data and create a personalized Growth Plan for {current_month}.
    
    {context}
    
    Create a Growth Plan with:
    1. **Executive Summary** (2-3 sentences on current state and main opportunity)
    2. **Key Metrics to Track** (3 specific KPIs with target numbers)
    3. **Content Strategy** (Platform focus, content types, posting frequency recommendations)
    4. **Growth Tactics** (3 specific actionable tactics with expected impact)
    5. **Risk Mitigation** (1-2 potential challenges and how to address them)
    6. **Monthly Goals** (3 SMART goals for the month)
    
    Be specific, actionable, and realistic for a Caribbean market. Use EC$ for any monetary references.
    Format as clean sections with headers. Keep it concise but impactful."""
    
    try:
        EMERGENT_API_KEY = os.environ.get('EMERGENT_API_KEY')
        if not EMERGENT_API_KEY:
            raise HTTPException(status_code=500, detail="AI service not configured")
        
        llm = LlmChat(
            api_key=EMERGENT_API_KEY,
            session_id=f"growth-plan-{client_id}-{now.timestamp()}",
            system_message="You are a social media growth strategist for SWAVE, a Caribbean digital marketing agency."
        ).with_model("openai", "gpt-5.2")
        
        response = await llm.send_message(UserMessage(text=prompt))
        
        growth_plan_content = response if isinstance(response, str) else str(response)
        
        # Store the growth plan
        growth_plan_doc = {
            "id": str(uuid.uuid4()),
            "client_id": client_id,
            "client_name": client.get("business_name"),
            "month": current_month,
            "content": growth_plan_content,
            "context_data": {
                "health_score": health_data.get("overall_score"),
                "recent_posts": recent_posts,
                "avg_engagement": avg_engagement,
                "platforms": platform_counts
            },
            "created_at": now.isoformat(),
            "created_by": admin["id"]
        }
        
        await db.growth_plans.insert_one(growth_plan_doc)
        growth_plan_doc.pop("_id", None)
        
        return {
            "success": True,
            "growth_plan": growth_plan_doc
        }
        
    except Exception as e:
        logger.error(f"Growth plan generation error: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to generate growth plan: {str(e)}")


# ============== COMPETITIVE ANALYSIS ==============

class CompetitorAccount(BaseModel):
    platform: str
    username: str
    display_name: Optional[str] = None
    profile_url: Optional[str] = None


@router.post("/competitors/add/{client_id}")
async def add_competitor(client_id: str, competitor: CompetitorAccount, admin: dict = Depends(require_admin)):
    """Add a competitor to track for a client"""
    competitor_doc = {
        "id": str(uuid.uuid4()),
        "client_id": client_id,
        "platform": competitor.platform,
        "username": competitor.username,
        "display_name": competitor.display_name or competitor.username,
        "profile_url": competitor.profile_url or f"https://{competitor.platform}.com/{competitor.username}",
        "created_at": datetime.now(timezone.utc).isoformat(),
        # Simulated metrics (would be real with API integration)
        "metrics": {
            "followers": 0,
            "posts": 0,
            "engagement_rate": 0,
            "last_updated": None
        }
    }
    
    await db.competitors.insert_one(competitor_doc)
    competitor_doc.pop("_id", None)
    return competitor_doc


@router.get("/competitors/{client_id}")
async def get_competitors(client_id: str, admin: dict = Depends(require_admin)):
    """Get all tracked competitors for a client"""
    competitors = await db.competitors.find(
        {"client_id": client_id},
        {"_id": 0}
    ).to_list(50)
    
    return {"competitors": competitors, "total": len(competitors)}


@router.delete("/competitors/{competitor_id}")
async def remove_competitor(competitor_id: str, admin: dict = Depends(require_admin)):
    """Remove a tracked competitor"""
    result = await db.competitors.delete_one({"id": competitor_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Competitor not found")
    return {"status": "removed"}


@router.get("/competitors/analysis/{client_id}")
async def get_competitive_analysis(client_id: str, admin: dict = Depends(require_admin)):
    """Get competitive analysis comparing client to competitors"""
    # Get client data
    client = await db.users.find_one({"id": client_id}, {"_id": 0})
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")
    
    # Get client content metrics
    now = datetime.now(timezone.utc)
    thirty_days_ago = (now - timedelta(days=30)).isoformat()
    
    client_posts = await db.content_posts.find({
        "client_id": client_id,
        "status": "published",
        "created_at": {"$gte": thirty_days_ago}
    }, {"_id": 0}).to_list(100)
    
    client_engagement = sum(p.get("engagement", {}).get("likes", 0) + p.get("engagement", {}).get("comments", 0) for p in client_posts)
    client_avg_engagement = round(client_engagement / max(len(client_posts), 1), 1)
    
    # Get competitors
    competitors = await db.competitors.find({"client_id": client_id}, {"_id": 0}).to_list(20)
    
    # Generate analysis
    analysis = {
        "client": {
            "name": client.get("business_name"),
            "posts_30_days": len(client_posts),
            "total_engagement": client_engagement,
            "avg_engagement": client_avg_engagement,
            "platforms": list(set(p.get("platform") for p in client_posts))
        },
        "competitors": [],
        "insights": [],
        "content_gaps": [],
        "opportunities": []
    }
    
    for comp in competitors:
        # Simulated competitor data (would be real with API)
        comp_data = {
            "name": comp.get("display_name"),
            "platform": comp.get("platform"),
            "posts_30_days": 15,  # Simulated
            "avg_engagement": 45,  # Simulated
            "top_content_types": ["Reels", "Carousels"],  # Simulated
            "posting_frequency": "5x per week"  # Simulated
        }
        analysis["competitors"].append(comp_data)
    
    # Generate insights
    if len(client_posts) < 12:
        analysis["insights"].append({
            "type": "posting_frequency",
            "message": "Consider increasing posting frequency to at least 3x per week",
            "priority": "high"
        })
    
    if client_avg_engagement < 20:
        analysis["insights"].append({
            "type": "engagement",
            "message": "Focus on engagement-driving content like questions and polls",
            "priority": "medium"
        })
    
    # Content gaps
    client_types = set(p.get("post_type", "image") for p in client_posts)
    if "reel" not in client_types and "video" not in client_types:
        analysis["content_gaps"].append({
            "type": "video_content",
            "message": "Competitors are using video/Reels. Consider adding video content.",
            "potential_impact": "30-50% more reach"
        })
    
    if "carousel" not in client_types:
        analysis["content_gaps"].append({
            "type": "carousels",
            "message": "Carousel posts drive higher engagement. Try educational carousels.",
            "potential_impact": "2x engagement rate"
        })
    
    # Opportunities
    analysis["opportunities"] = [
        {"title": "Trending Audio", "description": "Use trending sounds in Reels for organic reach"},
        {"title": "User-Generated Content", "description": "Encourage customers to share their experiences"},
        {"title": "Behind the Scenes", "description": "Humanize your brand with BTS content"}
    ]
    
    return analysis


# ============== ADVANCED ANALYTICS ==============

@router.get("/analytics/roi/{client_id}")
async def get_roi_analytics(client_id: str, admin: dict = Depends(require_admin)):
    """Calculate ROI metrics for a client"""
    now = datetime.now(timezone.utc)
    
    # Get client tier for cost calculation
    client = await db.users.find_one({"id": client_id}, {"_id": 0})
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")
    
    tier_limits = await get_tier_limits()
    monthly_cost = tier_limits.get(client.get("tier", "starter"), {}).get("monthly_cost", 150)
    
    # Get content metrics
    ninety_days_ago = (now - timedelta(days=90)).isoformat()
    content = await db.content_posts.find({
        "client_id": client_id,
        "status": "published",
        "created_at": {"$gte": ninety_days_ago}
    }, {"_id": 0}).to_list(500)
    
    total_reach = sum(p.get("engagement", {}).get("reach", 100) for p in content)
    total_engagement = sum(
        p.get("engagement", {}).get("likes", 0) + 
        p.get("engagement", {}).get("comments", 0) * 2 +
        p.get("engagement", {}).get("shares", 0) * 3 
        for p in content
    )
    
    # Calculate metrics
    cost_per_post = round(monthly_cost * 3 / max(len(content), 1), 2)  # 3 months
    cost_per_engagement = round(monthly_cost * 3 / max(total_engagement, 1), 2)
    cost_per_reach = round((monthly_cost * 3 / max(total_reach, 1)) * 1000, 2)  # CPM
    
    # Estimate value (industry benchmarks)
    estimated_value_per_engagement = 0.50  # EC$0.50 per engagement
    estimated_total_value = total_engagement * estimated_value_per_engagement
    roi_percentage = round(((estimated_total_value - monthly_cost * 3) / (monthly_cost * 3)) * 100, 1)
    
    return {
        "client_id": client_id,
        "period": "90 days",
        "investment": {
            "monthly_cost": monthly_cost,
            "total_cost": monthly_cost * 3,
            "currency": "XCD"
        },
        "performance": {
            "total_posts": len(content),
            "total_reach": total_reach,
            "total_engagement": total_engagement,
            "avg_engagement_per_post": round(total_engagement / max(len(content), 1), 1)
        },
        "efficiency": {
            "cost_per_post": cost_per_post,
            "cost_per_engagement": cost_per_engagement,
            "cpm": cost_per_reach  # Cost per 1000 impressions
        },
        "roi": {
            "estimated_value": round(estimated_total_value, 2),
            "roi_percentage": roi_percentage,
            "assessment": "Positive" if roi_percentage > 0 else "Needs Improvement"
        }
    }


@router.get("/analytics/attribution/{client_id}")
async def get_attribution_analytics(client_id: str, admin: dict = Depends(require_admin)):
    """Get content attribution and conversion funnel analytics"""
    now = datetime.now(timezone.utc)
    ninety_days_ago = (now - timedelta(days=90)).isoformat()
    
    # Get content by platform
    content = await db.content_posts.find({
        "client_id": client_id,
        "status": "published",
        "created_at": {"$gte": ninety_days_ago}
    }, {"_id": 0}).to_list(500)
    
    # Platform breakdown
    platform_stats = {}
    for post in content:
        platform = post.get("platform", "other")
        if platform not in platform_stats:
            platform_stats[platform] = {
                "posts": 0,
                "engagement": 0,
                "reach": 0
            }
        platform_stats[platform]["posts"] += 1
        platform_stats[platform]["engagement"] += (
            post.get("engagement", {}).get("likes", 0) +
            post.get("engagement", {}).get("comments", 0)
        )
        platform_stats[platform]["reach"] += post.get("engagement", {}).get("reach", 100)
    
    # Calculate attribution percentages
    total_engagement = sum(p["engagement"] for p in platform_stats.values())
    for platform in platform_stats:
        platform_stats[platform]["attribution"] = round(
            (platform_stats[platform]["engagement"] / max(total_engagement, 1)) * 100, 1
        )
        platform_stats[platform]["engagement_rate"] = round(
            (platform_stats[platform]["engagement"] / max(platform_stats[platform]["reach"], 1)) * 100, 2
        )
    
    # Content type breakdown
    content_types = {}
    for post in content:
        ctype = post.get("post_type", "image")
        if ctype not in content_types:
            content_types[ctype] = {"count": 0, "engagement": 0}
        content_types[ctype]["count"] += 1
        content_types[ctype]["engagement"] += (
            post.get("engagement", {}).get("likes", 0) +
            post.get("engagement", {}).get("comments", 0)
        )
    
    # Best performing
    best_platform = max(platform_stats.items(), key=lambda x: x[1]["engagement"])[0] if platform_stats else None
    best_content_type = max(content_types.items(), key=lambda x: x[1]["engagement"])[0] if content_types else None
    
    return {
        "client_id": client_id,
        "period": "90 days",
        "platform_attribution": platform_stats,
        "content_type_breakdown": content_types,
        "top_performers": {
            "best_platform": best_platform,
            "best_content_type": best_content_type
        },
        "funnel": {
            "awareness": sum(p["reach"] for p in platform_stats.values()),
            "engagement": total_engagement,
            "conversion_estimate": round(total_engagement * 0.02, 0)  # 2% estimate
        },
        "recommendations": [
            f"Focus more content on {best_platform}" if best_platform else "Start posting consistently",
            f"Create more {best_content_type} content" if best_content_type else "Diversify content types"
        ]
    }


@router.get("/analytics/dashboard-summary")
async def get_analytics_dashboard_summary(admin: dict = Depends(require_admin)):
    """Get summary analytics for all clients - admin dashboard"""
    now = datetime.now(timezone.utc)
    thirty_days_ago = (now - timedelta(days=30)).isoformat()
    
    # Get all clients
    clients = await db.users.find(
        {"role": {"$ne": "admin"}},
        {"_id": 0, "id": 1, "business_name": 1, "tier": 1}
    ).to_list(500)
    
    # Aggregate metrics
    total_posts = await db.content_posts.count_documents({
        "created_at": {"$gte": thirty_days_ago}
    })
    
    published_posts = await db.content_posts.count_documents({
        "status": "published",
        "created_at": {"$gte": thirty_days_ago}
    })
    
    pending_approvals = await db.content_posts.count_documents({
        "status": "pending_review"
    })
    
    # Platform distribution
    pipeline = [
        {"$match": {"created_at": {"$gte": thirty_days_ago}}},
        {"$group": {"_id": "$platform", "count": {"$sum": 1}}}
    ]
    platform_dist = await db.content_posts.aggregate(pipeline).to_list(20)
    
    # Top clients by activity
    client_activity = []
    for client in clients[:20]:
        posts = await db.content_posts.count_documents({
            "client_id": client["id"],
            "created_at": {"$gte": thirty_days_ago}
        })
        client_activity.append({
            "client_id": client["id"],
            "name": client.get("business_name", "Unknown"),
            "tier": client.get("tier", "starter"),
            "posts_30_days": posts
        })
    
    client_activity.sort(key=lambda x: x["posts_30_days"], reverse=True)
    
    return {
        "period": "30 days",
        "summary": {
            "total_clients": len(clients),
            "total_posts": total_posts,
            "published_posts": published_posts,
            "pending_approvals": pending_approvals,
            "avg_posts_per_client": round(total_posts / max(len(clients), 1), 1)
        },
        "platform_distribution": {p["_id"]: p["count"] for p in platform_dist},
        "top_clients": client_activity[:10],
        "generated_at": now.isoformat()
    }


@router.get("/growth-plan/{client_id}")
async def get_growth_plans(client_id: str, admin: dict = Depends(require_admin)):
    """Get all growth plans for a client"""
    plans = await db.growth_plans.find(
        {"client_id": client_id},
        {"_id": 0}
    ).sort("created_at", -1).to_list(20)
    
    return {
        "client_id": client_id,
        "plans": plans,
        "total": len(plans)
    }


@router.get("/growth-plans/all")
async def get_all_growth_plans(admin: dict = Depends(require_admin)):
    """Get recent growth plans across all clients"""
    plans = await db.growth_plans.find(
        {},
        {"_id": 0}
    ).sort("created_at", -1).limit(50).to_list(50)
    
    return {
        "plans": plans,
        "total": len(plans)
    }
    
    return {
        "summary": {
            "total_overdue_amount": total_overdue,
            "overdue_invoice_count": len(overdue_items),
            "average_days_overdue": round(sum(i["days_overdue"] for i in overdue_items) / len(overdue_items), 1) if overdue_items else 0
        },
        "aging_analysis": aging_buckets,
        "overdue_invoices": overdue_items,
        "generated_at": now.isoformat()
    }



# ============== SCHEDULED AUTO-INVOICING ==============

@router.get("/billing/schedule/status")
async def get_auto_invoice_schedule_status(admin: dict = Depends(require_admin)):
    """Get the status of scheduled auto-invoicing"""
    settings = await db.admin_settings.find_one({})
    billing_settings = settings.get("billing", {}) if settings else {}
    
    # Get recent task runs
    recent_runs = await db.scheduled_tasks.find(
        {"task": "auto_invoice"},
        {"_id": 0}
    ).sort("run_date", -1).limit(10).to_list(10)
    
    # Get next scheduled run
    now = datetime.now(timezone.utc)
    invoice_day = billing_settings.get("invoice_day", 1)
    
    # Calculate next run date
    if now.day >= invoice_day:
        # Next month
        if now.month == 12:
            next_run = now.replace(year=now.year + 1, month=1, day=invoice_day, hour=0, minute=0, second=0)
        else:
            next_run = now.replace(month=now.month + 1, day=invoice_day, hour=0, minute=0, second=0)
    else:
        next_run = now.replace(day=invoice_day, hour=0, minute=0, second=0)
    
    return {
        "enabled": billing_settings.get("auto_invoice_enabled", False),
        "invoice_day": invoice_day,
        "next_scheduled_run": next_run.isoformat(),
        "recent_runs": recent_runs,
        "last_run": recent_runs[0] if recent_runs else None
    }


@router.post("/billing/schedule/configure")
async def configure_auto_invoice_schedule(
    enabled: bool = True,
    invoice_day: int = 1,
    admin: dict = Depends(require_admin)
):
    """Configure scheduled auto-invoicing settings"""
    if invoice_day < 1 or invoice_day > 28:
        raise HTTPException(status_code=400, detail="Invoice day must be between 1 and 28")
    
    # Update or create billing settings
    await db.admin_settings.update_one(
        {},
        {
            "$set": {
                "billing.auto_invoice_enabled": enabled,
                "billing.invoice_day": invoice_day,
                "billing.updated_at": datetime.now(timezone.utc).isoformat(),
                "billing.updated_by": admin["id"]
            }
        },
        upsert=True
    )
    
    return {
        "success": True,
        "message": f"Auto-invoicing {'enabled' if enabled else 'disabled'} for day {invoice_day} of each month",
        "settings": {
            "enabled": enabled,
            "invoice_day": invoice_day
        }
    }


@router.post("/billing/schedule/run-now")
async def run_auto_invoice_now(admin: dict = Depends(require_admin)):
    """Manually trigger the auto-invoice task (for testing or catch-up)"""
    from routes.websocket import notify_invoice_created
    import uuid as uuid_module
    
    tier_limits = await get_tier_limits()
    now = datetime.now(timezone.utc)
    current_month_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    
    # Get active clients
    clients = await db.users.find(
        {"role": {"$ne": "admin"}, "status": {"$in": ["active", None]}},
        {"_id": 0, "id": 1, "business_name": 1, "email": 1, "tier": 1}
    ).to_list(500)
    
    generated_invoices = []
    skipped_clients = []
    errors = []
    
    for client in clients:
        client_id = client["id"]
        client_tier = client.get("tier", "starter")
        tier_config = tier_limits.get(client_tier, {})
        monthly_cost = tier_config.get("monthly_cost", 150)
        
        try:
            # Check if already invoiced this month
            existing = await db.invoices.find_one({
                "client_id": client_id,
                "created_at": {"$gte": current_month_start.isoformat()},
                "type": {"$in": ["monthly", "subscription", "recurring"]}
            })
            
            if existing:
                skipped_clients.append({
                    "client_id": client_id,
                    "client_name": client.get("business_name"),
                    "reason": "Already invoiced this month"
                })
                continue
            
            # Generate invoice
            invoice_number = f"SWAVE-{now.strftime('%Y%m')}-{str(uuid_module.uuid4())[:6].upper()}"
            due_date = (now + timedelta(days=14)).isoformat()
            
            invoice_doc = {
                "id": str(uuid_module.uuid4()),
                "invoice_number": invoice_number,
                "client_id": client_id,
                "client_name": client.get("business_name"),
                "client_email": client.get("email"),
                "amount": monthly_cost,
                "currency": "XCD",
                "description": f"{client_tier.capitalize()} Plan - {now.strftime('%B %Y')}",
                "type": "monthly",
                "status": "pending",
                "due_date": due_date,
                "line_items": [
                    {
                        "description": f"{client_tier.capitalize()} Monthly Subscription",
                        "quantity": 1,
                        "unit_price": monthly_cost,
                        "amount": monthly_cost
                    }
                ],
                "created_at": now.isoformat(),
                "auto_generated": True,
                "manual_trigger": True
            }
            
            # Check for extra posts
            posts_limit = tier_config.get("limits", {}).get("posts_per_month", 12)
            if posts_limit != -1:
                month_posts = await db.content_posts.count_documents({
                    "client_id": client_id,
                    "created_at": {"$gte": current_month_start.isoformat()}
                })
                
                if month_posts > posts_limit:
                    extra_posts = month_posts - posts_limit
                    extra_cost = extra_posts * 15
                    invoice_doc["line_items"].append({
                        "description": f"Extra Content ({extra_posts} posts)",
                        "quantity": extra_posts,
                        "unit_price": 15,
                        "amount": extra_cost
                    })
                    invoice_doc["amount"] += extra_cost
            
            await db.invoices.insert_one(invoice_doc)
            invoice_doc.pop("_id", None)
            generated_invoices.append(invoice_doc)
            
            # Send notification
            try:
                await notify_invoice_created(client_id, {
                    "amount": invoice_doc["amount"],
                    "invoice_number": invoice_number
                })
            except Exception:
                pass
                
        except Exception as e:
            errors.append({
                "client_id": client_id,
                "client_name": client.get("business_name"),
                "error": str(e)
            })
    
    # Log the manual run
    await db.scheduled_tasks.insert_one({
        "task": "auto_invoice",
        "run_date": now.isoformat(),
        "invoices_generated": len(generated_invoices),
        "total_amount": sum(inv["amount"] for inv in generated_invoices),
        "errors": len(errors),
        "status": "completed",
        "manual_trigger": True,
        "triggered_by": admin["id"]
    })
    
    return {
        "success": True,
        "summary": {
            "invoices_generated": len(generated_invoices),
            "clients_skipped": len(skipped_clients),
            "errors": len(errors),
            "total_amount": sum(inv["amount"] for inv in generated_invoices)
        },
        "generated": generated_invoices,
        "skipped": skipped_clients,
        "errors": errors,
        "generated_at": now.isoformat()
    }


# ============== EMAIL DRIP CAMPAIGNS ==============

# Drip campaign email templates
DRIP_CAMPAIGN_EMAILS = [
    {
        "day": 1,
        "subject": "🎯 Quick Tip: Review Your Content in Seconds",
        "template": "drip_content_hub"
    },
    {
        "day": 2,
        "subject": "📊 Did You Know? Track Your Growth in Real-Time",
        "template": "drip_performance"
    },
    {
        "day": 3,
        "subject": "🤖 Your AI Growth Strategist is Ready",
        "template": "drip_ai_growth"
    },
    {
        "day": 4,
        "subject": "💳 Billing Made Simple - Here's How",
        "template": "drip_billing"
    },
    {
        "day": 5,
        "subject": "🎨 Personalize Your Dashboard Experience",
        "template": "drip_customization"
    },
    {
        "day": 6,
        "subject": "💬 We're Here to Help - Meet Your Support Team",
        "template": "drip_support"
    },
    {
        "day": 7,
        "subject": "🚀 Ready to Maximize Your Growth?",
        "template": "drip_final"
    }
]


def get_drip_email_content(template: str, client_name: str, frontend_url: str) -> str:
    """Generate HTML content for drip campaign emails"""
    
    base_style = """
    <style>
        body { font-family: 'Segoe UI', Arial, sans-serif; margin: 0; padding: 0; background-color: #0a0a0f; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%); padding: 30px; border-radius: 16px 16px 0 0; text-align: center; }
        .logo { color: #00d4aa; font-size: 28px; font-weight: bold; margin: 0; }
        .content { background: #1a1a2e; padding: 30px; border-radius: 0 0 16px 16px; color: #ffffff; }
        .feature-box { background: #0a0a0f; border: 1px solid #2d2d3d; border-radius: 12px; padding: 20px; margin: 20px 0; }
        .cta-button { display: inline-block; background: #00d4aa; color: #000000; padding: 12px 30px; border-radius: 8px; text-decoration: none; font-weight: bold; margin: 20px 0; }
        .tip { background: #00d4aa20; border-left: 4px solid #00d4aa; padding: 15px; margin: 20px 0; border-radius: 0 8px 8px 0; }
        .footer { text-align: center; padding: 20px; color: #666; font-size: 12px; }
        h2 { color: #ffffff; margin-top: 0; }
        p { color: #b0b0b0; line-height: 1.6; }
        .highlight { color: #00d4aa; }
    </style>
    """
    
    templates = {
        "drip_content_hub": f"""
            {base_style}
            <div class="container">
                <div class="header">
                    <h1 class="logo">SWAVE</h1>
                    <p style="color: #ffffff; opacity: 0.9;">Day 1 of Your Growth Journey</p>
                </div>
                <div class="content">
                    <h2>Hi {client_name}! 👋</h2>
                    <p>Welcome to SWAVE! Let's start with the most important feature - your <span class="highlight">Content Hub</span>.</p>
                    
                    <div class="feature-box">
                        <h3 style="color: #ec4899; margin-top: 0;">📱 Your Content Hub</h3>
                        <p>This is where all your social media content lives. Every post your SWAVE team creates appears here in a beautiful feed - just like scrolling through Instagram!</p>
                        <ul style="color: #b0b0b0;">
                            <li>👍 <strong>One-click approve</strong> - Love it? Approve instantly</li>
                            <li>💬 <strong>Request changes</strong> - Need tweaks? Leave feedback</li>
                            <li>🔔 <strong>Real-time alerts</strong> - Get notified when new content is ready</li>
                        </ul>
                    </div>
                    
                    <div class="tip">
                        <strong>💡 Pro Tip:</strong> Check your Content Hub daily to keep your content calendar flowing smoothly!
                    </div>
                    
                    <center>
                        <a href="{frontend_url}/dashboard" class="cta-button">View Your Content Hub →</a>
                    </center>
                </div>
                <div class="footer">
                    <p>Powered by SWAVE • Your Growth Operating System</p>
                </div>
            </div>
        """,
        
        "drip_performance": f"""
            {base_style}
            <div class="container">
                <div class="header">
                    <h1 class="logo">SWAVE</h1>
                    <p style="color: #ffffff; opacity: 0.9;">Day 2 of Your Growth Journey</p>
                </div>
                <div class="content">
                    <h2>Track Your Success 📊</h2>
                    <p>Hey {client_name}! Today, let's explore how to measure your social media growth.</p>
                    
                    <div class="feature-box">
                        <h3 style="color: #22c55e; margin-top: 0;">📈 Performance Dashboard</h3>
                        <p>Your Performance tab shows real-time metrics across all your platforms:</p>
                        <ul style="color: #b0b0b0;">
                            <li>📊 <strong>Engagement rates</strong> - See what content resonates</li>
                            <li>👥 <strong>Follower growth</strong> - Track your audience expansion</li>
                            <li>🎯 <strong>Reach & impressions</strong> - Know your content's impact</li>
                        </ul>
                    </div>
                    
                    <div class="tip">
                        <strong>💡 Pro Tip:</strong> Check your metrics weekly to spot trends and celebrate wins!
                    </div>
                    
                    <center>
                        <a href="{frontend_url}/dashboard" class="cta-button">Check Your Performance →</a>
                    </center>
                </div>
                <div class="footer">
                    <p>Powered by SWAVE • Your Growth Operating System</p>
                </div>
            </div>
        """,
        
        "drip_ai_growth": f"""
            {base_style}
            <div class="container">
                <div class="header">
                    <h1 class="logo">SWAVE</h1>
                    <p style="color: #ffffff; opacity: 0.9;">Day 3 of Your Growth Journey</p>
                </div>
                <div class="content">
                    <h2>Meet Your AI Strategist 🤖</h2>
                    <p>Hey {client_name}! This is exciting - you have access to AI-powered growth strategies!</p>
                    
                    <div class="feature-box">
                        <h3 style="color: #9b59b6; margin-top: 0;">✨ AI Growth Plans</h3>
                        <p>Every month, our AI analyzes your performance and creates a personalized growth plan just for you:</p>
                        <ul style="color: #b0b0b0;">
                            <li>🎯 <strong>Custom strategies</strong> - Tailored to YOUR business</li>
                            <li>📅 <strong>Content themes</strong> - Ideas for the month ahead</li>
                            <li>💡 <strong>Actionable tips</strong> - Clear next steps to grow</li>
                        </ul>
                    </div>
                    
                    <div class="tip">
                        <strong>💡 Pro Tip:</strong> Check the Performance tab for your latest AI Growth Plan!
                    </div>
                    
                    <center>
                        <a href="{frontend_url}/dashboard" class="cta-button">View Your Growth Plan →</a>
                    </center>
                </div>
                <div class="footer">
                    <p>Powered by SWAVE • Your Growth Operating System</p>
                </div>
            </div>
        """,
        
        "drip_billing": f"""
            {base_style}
            <div class="container">
                <div class="header">
                    <h1 class="logo">SWAVE</h1>
                    <p style="color: #ffffff; opacity: 0.9;">Day 4 of Your Growth Journey</p>
                </div>
                <div class="content">
                    <h2>Billing Made Easy 💳</h2>
                    <p>Hi {client_name}! Let's make sure you know how simple billing is with SWAVE.</p>
                    
                    <div class="feature-box">
                        <h3 style="color: #06b6d4; margin-top: 0;">💰 Your Billing Hub</h3>
                        <p>Everything you need in one place:</p>
                        <ul style="color: #b0b0b0;">
                            <li>📄 <strong>View invoices</strong> - All your billing history</li>
                            <li>💳 <strong>Pay securely</strong> - Stripe or PayPal, your choice</li>
                            <li>📊 <strong>Track spending</strong> - See your investment at a glance</li>
                        </ul>
                    </div>
                    
                    <div class="tip">
                        <strong>💡 Pro Tip:</strong> Invoices are auto-generated monthly - you'll get email reminders!
                    </div>
                    
                    <center>
                        <a href="{frontend_url}/dashboard" class="cta-button">View Billing →</a>
                    </center>
                </div>
                <div class="footer">
                    <p>Powered by SWAVE • Your Growth Operating System</p>
                </div>
            </div>
        """,
        
        "drip_customization": f"""
            {base_style}
            <div class="container">
                <div class="header">
                    <h1 class="logo">SWAVE</h1>
                    <p style="color: #ffffff; opacity: 0.9;">Day 5 of Your Growth Journey</p>
                </div>
                <div class="content">
                    <h2>Make It Yours 🎨</h2>
                    <p>Hey {client_name}! Did you know your Growth Cockpit adapts to you?</p>
                    
                    <div class="feature-box">
                        <h3 style="color: #f59e0b; margin-top: 0;">✨ Personalization Tips</h3>
                        <ul style="color: #b0b0b0;">
                            <li>🔔 <strong>Notifications</strong> - Control what alerts you receive</li>
                            <li>📱 <strong>Mobile-ready</strong> - Access from any device</li>
                            <li>⚡ <strong>Quick actions</strong> - Approve content in seconds</li>
                        </ul>
                    </div>
                    
                    <div class="tip">
                        <strong>💡 Pro Tip:</strong> Enable browser notifications to never miss new content!
                    </div>
                    
                    <center>
                        <a href="{frontend_url}/dashboard" class="cta-button">Explore Your Dashboard →</a>
                    </center>
                </div>
                <div class="footer">
                    <p>Powered by SWAVE • Your Growth Operating System</p>
                </div>
            </div>
        """,
        
        "drip_support": f"""
            {base_style}
            <div class="container">
                <div class="header">
                    <h1 class="logo">SWAVE</h1>
                    <p style="color: #ffffff; opacity: 0.9;">Day 6 of Your Growth Journey</p>
                </div>
                <div class="content">
                    <h2>We're Here For You 💬</h2>
                    <p>Hi {client_name}! Just a reminder - you're never alone on your growth journey.</p>
                    
                    <div class="feature-box">
                        <h3 style="color: #a855f7; margin-top: 0;">🤝 Your Support Team</h3>
                        <ul style="color: #b0b0b0;">
                            <li>⏰ <strong>Quick response</strong> - We reply within 24 hours</li>
                            <li>👥 <strong>Dedicated team</strong> - Real humans who care</li>
                            <li>🚀 <strong>Priority help</strong> - Urgent issues? We've got you</li>
                        </ul>
                    </div>
                    
                    <div class="tip">
                        <strong>💡 Pro Tip:</strong> Use the Support tab in your dashboard to reach us anytime!
                    </div>
                    
                    <center>
                        <a href="{frontend_url}/dashboard" class="cta-button">Contact Support →</a>
                    </center>
                </div>
                <div class="footer">
                    <p>Powered by SWAVE • Your Growth Operating System</p>
                </div>
            </div>
        """,
        
        "drip_final": f"""
            {base_style}
            <div class="container">
                <div class="header">
                    <h1 class="logo">SWAVE</h1>
                    <p style="color: #ffffff; opacity: 0.9;">Day 7 - You're Ready! 🎉</p>
                </div>
                <div class="content">
                    <h2>Time to Grow! 🚀</h2>
                    <p>Hey {client_name}! You've completed your SWAVE orientation - congratulations!</p>
                    
                    <div class="feature-box" style="background: linear-gradient(135deg, #00d4aa20, #9b59b620); border-color: #00d4aa;">
                        <h3 style="color: #00d4aa; margin-top: 0;">🎯 Quick Recap</h3>
                        <ul style="color: #b0b0b0;">
                            <li>📱 <strong>Content Hub</strong> - Review & approve posts</li>
                            <li>📊 <strong>Performance</strong> - Track your growth</li>
                            <li>🤖 <strong>AI Plans</strong> - Monthly strategies</li>
                            <li>💳 <strong>Billing</strong> - Simple payments</li>
                            <li>💬 <strong>Support</strong> - We're here to help</li>
                        </ul>
                    </div>
                    
                    <div class="tip">
                        <strong>🌟 You're all set!</strong> Your Growth Cockpit is ready. Let's make this your best growth year yet!
                    </div>
                    
                    <center>
                        <a href="{frontend_url}/dashboard" class="cta-button">Launch Your Growth Cockpit →</a>
                    </center>
                </div>
                <div class="footer">
                    <p>Powered by SWAVE • Your Growth Operating System</p>
                </div>
            </div>
        """
    }
    
    return templates.get(template, templates["drip_content_hub"])


async def send_drip_email(client_email: str, client_name: str, day: int, template: str, subject: str):
    """Send a drip campaign email"""
    if not RESEND_API_KEY:
        logger.warning("RESEND_API_KEY not configured, skipping drip email")
        return False
    
    try:
        html_content = get_drip_email_content(template, client_name, FRONTEND_URL)
        
        resend.emails.send({
            "from": f"SWAVE Growth <{SENDER_EMAIL}>",
            "to": [client_email],
            "subject": subject,
            "html": html_content
        })
        
        logger.info(f"Sent drip email day {day} to {client_email}")
        return True
    except Exception as e:
        logger.error(f"Failed to send drip email: {e}")
        return False


@router.post("/drip-campaign/start/{client_id}")
async def start_drip_campaign(client_id: str):
    """Start a drip campaign for a client who skipped onboarding"""
    # Get client info
    client = await db.users.find_one({"id": client_id}, {"_id": 0, "password_hash": 0})
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")
    
    # Check if campaign already exists
    existing = await db.drip_campaigns.find_one({"client_id": client_id, "status": {"$in": ["active", "completed"]}})
    if existing:
        return {"status": "exists", "message": "Drip campaign already exists for this client"}
    
    # Create campaign
    now = datetime.now(timezone.utc)
    campaign = {
        "id": str(uuid.uuid4()),
        "client_id": client_id,
        "client_email": client.get("email"),
        "client_name": client.get("business_name", "there"),
        "status": "active",
        "current_day": 0,
        "emails_sent": [],
        "started_at": now.isoformat(),
        "next_email_at": (now + timedelta(hours=2)).isoformat(),  # First email in 2 hours
        "created_at": now.isoformat()
    }
    
    await db.drip_campaigns.insert_one(campaign)
    campaign.pop("_id", None)
    
    logger.info(f"Started drip campaign for client {client_id}")
    return {"status": "started", "campaign": campaign}


@router.post("/drip-campaign/stop/{client_id}")
async def stop_drip_campaign(client_id: str):
    """Stop a drip campaign for a client (e.g., they completed onboarding)"""
    result = await db.drip_campaigns.update_one(
        {"client_id": client_id, "status": "active"},
        {"$set": {"status": "stopped", "stopped_at": datetime.now(timezone.utc).isoformat()}}
    )
    
    if result.modified_count > 0:
        return {"status": "stopped"}
    return {"status": "not_found", "message": "No active campaign found"}


@router.get("/drip-campaign/status/{client_id}")
async def get_drip_campaign_status(client_id: str):
    """Get drip campaign status for a client"""
    campaign = await db.drip_campaigns.find_one({"client_id": client_id}, {"_id": 0})
    if not campaign:
        return {"status": "none", "message": "No campaign found"}
    return campaign


@router.get("/drip-campaigns")
async def list_drip_campaigns(admin: dict = Depends(require_admin)):
    """List all drip campaigns (admin only)"""
    campaigns = await db.drip_campaigns.find({}, {"_id": 0}).sort("created_at", -1).to_list(100)
    
    # Get stats
    active = sum(1 for c in campaigns if c.get("status") == "active")
    completed = sum(1 for c in campaigns if c.get("status") == "completed")
    stopped = sum(1 for c in campaigns if c.get("status") == "stopped")
    
    return {
        "campaigns": campaigns,
        "stats": {
            "total": len(campaigns),
            "active": active,
            "completed": completed,
            "stopped": stopped
        }
    }


async def process_drip_campaigns():
    """Process pending drip campaign emails - called by scheduler"""
    now = datetime.now(timezone.utc)
    
    # Find campaigns that need to send emails
    campaigns = await db.drip_campaigns.find({
        "status": "active",
        "next_email_at": {"$lte": now.isoformat()}
    }).to_list(100)
    
    emails_sent = 0
    max_emails_per_run = 30  # Rate limiting
    
    for campaign in campaigns:
        # Rate limiting: max 30 emails per run
        if emails_sent >= max_emails_per_run:
            logger.info(f"Drip campaign rate limit reached: {emails_sent} emails sent")
            break
        
        client_id = campaign["client_id"]
        current_day = campaign.get("current_day", 0)
        next_day = current_day + 1
        
        if next_day > 7:
            # Campaign complete
            await db.drip_campaigns.update_one(
                {"id": campaign["id"]},
                {"$set": {"status": "completed", "completed_at": now.isoformat()}}
            )
            logger.info(f"Completed drip campaign for {client_id}")
            continue
        
        # Rate limiting: wait 1 second between emails
        if emails_sent > 0:
            await asyncio.sleep(1)
        
        # Get email template for this day
        email_config = DRIP_CAMPAIGN_EMAILS[next_day - 1]
        
        # Send email
        success = await send_drip_email(
            campaign["client_email"],
            campaign["client_name"],
            next_day,
            email_config["template"],
            email_config["subject"]
        )
        
        if success:
            emails_sent += 1
            # Update campaign
            next_email_time = now + timedelta(days=1)
            await db.drip_campaigns.update_one(
                {"id": campaign["id"]},
                {
                    "$set": {
                        "current_day": next_day,
                        "next_email_at": next_email_time.isoformat(),
                        "last_email_at": now.isoformat()
                    },
                    "$push": {
                        "emails_sent": {
                            "day": next_day,
                            "template": email_config["template"],
                            "sent_at": now.isoformat()
                        }
                    }
                }
            )
    
    if emails_sent > 0:
        logger.info(f"Drip campaign run complete: {emails_sent} emails sent")

