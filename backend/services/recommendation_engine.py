# SWAVE Recommendation Engine
# Core logic for tier assignment, website/app recommendations, and pricing

from typing import Dict, List, Optional, Any
from datetime import datetime, timezone
import os

# Shared imports
import sys
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from shared.database import db

# ============== DEFAULT PRICING CONFIGURATION ==============
# These are defaults - actual values come from admin settings

DEFAULT_PRICING = {
    "tiers": {
        "starter": {"min": 500, "max": 800, "name": "Rapid Launch"},
        "growth": {"min": 800, "max": 2000, "name": "Growth Business"},
        "scale": {"min": 1200, "max": 3500, "name": "Premium Brand"}
    },
    "website_build": {
        "rapid_launch": {"min": 1000, "max": 1500, "name": "Rapid Launch Website"},
        "growth": {"min": 2000, "max": 3000, "name": "Growth Website"},
        "premium": {"min": 3000, "max": 5000, "name": "Premium Website"}
    },
    "website_care": {
        "basic": 150,
        "advanced": 250
    },
    "app_build": {
        "lite": {"min": 1500, "max": 2500, "name": "App Lite"},
        "growth": {"min": 3000, "max": 4500, "name": "Growth App"},
        "premium": {"min": 5000, "max": 8000, "name": "Premium App"}
    },
    "app_care": {
        "lite": 200,
        "growth": 300,
        "premium": 400
    },
    "currency": "EC$"
}

# ============== RECOMMENDATION ENGINE ==============

class RecommendationEngine:
    def __init__(self, pricing_config: Dict = None):
        self.pricing = pricing_config or DEFAULT_PRICING
    
    async def load_pricing_from_db(self):
        """Load pricing configuration from the normalized rate card."""
        try:
            from routes.rate_card import get_normalized_rate_card

            rate_card = await get_normalized_rate_card()
            services = {service.get("id"): service for service in rate_card.get("services", [])}
            tiers = rate_card.get("tiers", {})

            def package_bounds(service_id: str, fallback_name: str) -> Dict[str, Any]:
                service = services.get(service_id, {})
                price_range = service.get("price_range_ec", {}) or {}
                minimum = float(price_range.get("min") or service.get("setup_cost") or 0)
                maximum = float(price_range.get("max") or service.get("setup_cost") or minimum)
                return {
                    "min": minimum,
                    "max": maximum,
                    "name": service.get("service_name") or service.get("name") or fallback_name,
                }

            def monthly_cost(service_id: str) -> float:
                return float((services.get(service_id, {}) or {}).get("monthly_cost") or 0)

            self.pricing = {
                "tiers": {
                    tier_id: {
                        "min": float(tier.get("monthly_cost") or 0),
                        "max": float(tier.get("monthly_cost") or 0),
                        "name": tier.get("name") or tier_id.title(),
                    }
                    for tier_id, tier in tiers.items()
                },
                "website_build": {
                    "rapid_launch": package_bounds("website_rapid", "Rapid Launch Website"),
                    "growth": package_bounds("website_growth", "Growth Website"),
                    "premium": package_bounds("website_premium", "Premium Website"),
                },
                "website_care": {
                    "basic": monthly_cost("website_rapid"),
                    "advanced": max(monthly_cost("website_growth"), monthly_cost("website_premium")),
                },
                "app_build": {
                    "lite": package_bounds("app_lite", "App Lite"),
                    "growth": package_bounds("app_growth", "App Growth"),
                    "premium": package_bounds("app_premium", "App Premium"),
                },
                "app_care": {
                    "lite": monthly_cost("app_lite"),
                    "growth": monthly_cost("app_growth"),
                    "premium": monthly_cost("app_premium"),
                },
                "currency": rate_card.get("currency", "EC$"),
            }
        except Exception:
            self.pricing = DEFAULT_PRICING
        return self.pricing
    
    def calculate_tier(self, answers: Dict) -> Dict:
        """
        Calculate recommended tier based on onboarding answers.
        Returns tier name, confidence score, and reasoning.
        """
        scores = {"starter": 0, "growth": 0, "scale": 0}
        reasons = {"starter": [], "growth": [], "scale": []}
        
        # Business Stage Analysis
        stage = answers.get("business_stage", "")
        if stage in ["just_starting", "growing_inconsistent"]:
            scores["starter"] += 25
            reasons["starter"].append("Early business stage")
        elif stage == "established":
            scores["growth"] += 20
            scores["scale"] += 15
            reasons["growth"].append("Established business ready for growth")
        elif stage == "multi_location":
            scores["scale"] += 35
            reasons["scale"].append("Multi-location requires scale systems")
        
        # Posting Frequency
        posting = answers.get("posting_frequency", "")
        if posting == "2_3_weekly":
            scores["starter"] += 20
            reasons["starter"].append("Light posting volume")
        elif posting == "daily":
            scores["growth"] += 25
            reasons["growth"].append("Daily posting needs Growth capacity")
        elif posting in ["multiple_daily", "30_plus"]:
            scores["scale"] += 30
            reasons["scale"].append("High volume posting")
        
        # Content Types
        content_types = answers.get("content_types", [])
        if "reels" in content_types or "video" in content_types:
            scores["growth"] += 20
            scores["scale"] += 10
            reasons["growth"].append("Video content selected")
        if "campaigns" in content_types or "ads" in content_types:
            scores["growth"] += 15
            scores["scale"] += 20
            reasons["scale"].append("Campaign/ad management needed")
        
        # Goals
        goals = answers.get("goals", [])
        if "visibility" in goals or "brand_image" in goals:
            scores["starter"] += 15
        if "enquiries" in goals or "bookings" in goals or "sales" in goals:
            scores["growth"] += 25
            reasons["growth"].append("Lead generation goal")
        if "automation" in goals:
            scores["growth"] += 15
            scores["scale"] += 25
            reasons["scale"].append("Automation is a priority")
        
        # Automation Importance
        automation = answers.get("automation_importance", "")
        if automation == "not_important":
            scores["starter"] += 15
        elif automation == "helpful":
            scores["starter"] += 10
            scores["growth"] += 10
        elif automation == "very_important":
            scores["growth"] += 25
            reasons["growth"].append("Automation very important")
        elif automation == "critical":
            scores["scale"] += 35
            reasons["scale"].append("Automation critical for scaling")
        
        # Budget
        budget = answers.get("budget_range", "")
        if budget == "300_600":
            scores["starter"] += 25
            reasons["starter"].append("Budget fits Starter tier")
        elif budget == "600_1200":
            scores["growth"] += 25
            reasons["growth"].append("Budget supports Growth tier")
        elif budget in ["1200_3000", "flexible"]:
            scores["growth"] += 15
            scores["scale"] += 25
            reasons["scale"].append("Budget supports Scale tier")
        
        # Platforms
        platforms = answers.get("platforms", [])
        if len(platforms) >= 3:
            scores["growth"] += 15
            scores["scale"] += 10
            reasons["growth"].append("Multi-platform presence")
        
        # Determine winner
        max_score = max(scores.values())
        if scores["scale"] == max_score and scores["scale"] >= 50:
            recommended = "scale"
        elif scores["growth"] == max_score and scores["growth"] >= 40:
            recommended = "growth"
        else:
            recommended = "starter"
        
        # Default to growth if scores are close (70% should land in growth)
        if abs(scores["growth"] - scores["starter"]) < 15 and scores["scale"] < 50:
            recommended = "growth"
            reasons["growth"].append("Recommended for optimal growth potential")
        
        confidence = min(100, int((scores[recommended] / max(sum(scores.values()), 1)) * 100 + 30))
        
        return {
            "tier": recommended,
            "tier_name": self.pricing["tiers"][recommended]["name"],
            "confidence": confidence,
            "scores": scores,
            "reasons": reasons[recommended][:4],
            "pricing": self.pricing["tiers"][recommended]
        }
    
    def calculate_website_need(self, answers: Dict) -> Optional[Dict]:
        """
        Determine if client needs a website and which tier.
        """
        triggers = []
        
        # Check website triggers
        current_website = answers.get("current_website", "")
        if current_website in ["none", "outdated", "basic"]:
            triggers.append("No professional website currently")
        
        goals = answers.get("goals", [])
        if "bookings" in goals or "leads" in goals or "enquiries" in goals:
            triggers.append("Lead/booking generation goal")
        
        if answers.get("automation_importance") in ["very_important", "critical"]:
            triggers.append("Automation needs web presence")
        
        challenges = answers.get("challenges", [])
        if "poor_online_presence" in challenges:
            triggers.append("Poor online presence identified")
        
        # If no triggers, no website needed
        if not triggers:
            return None
        
        # Determine website tier
        website_features = answers.get("website_features", [])
        website_functions = answers.get("website_functions", [])
        
        # Premium Website
        if any(f in website_features for f in ["client_portal", "automation", "analytics_dashboard"]):
            return {
                "tier": "premium",
                "name": self.pricing["website_build"]["premium"]["name"],
                "build_price": self.pricing["website_build"]["premium"],
                "care_price": self.pricing["website_care"]["advanced"],
                "triggers": triggers,
                "features": ["Funnels", "Client Portal", "Advanced Analytics", "Automation Ready"]
            }
        
        # Growth Website
        if len(website_functions) >= 3 or any(f in website_features for f in ["payments", "booking"]):
            return {
                "tier": "growth",
                "name": self.pricing["website_build"]["growth"]["name"],
                "build_price": self.pricing["website_build"]["growth"],
                "care_price": self.pricing["website_care"]["advanced"],
                "triggers": triggers,
                "features": ["Booking System", "Lead Capture", "SEO Optimized", "Payment Integration"]
            }
        
        # Rapid Launch Website
        return {
            "tier": "rapid_launch",
            "name": self.pricing["website_build"]["rapid_launch"]["name"],
            "build_price": self.pricing["website_build"]["rapid_launch"],
            "care_price": self.pricing["website_care"]["basic"],
            "triggers": triggers,
            "features": ["Professional Design", "Contact Forms", "Mobile Responsive", "Basic SEO"]
        }
    
    def calculate_app_need(self, answers: Dict) -> Optional[Dict]:
        """
        Determine if client needs an app and which tier.
        """
        triggers = []
        
        # Check app triggers
        automation = answers.get("automation_importance", "")
        if automation in ["very_important", "critical"]:
            triggers.append("Automation is a priority")
        
        app_features = answers.get("app_features", [])
        if "client_portal" in app_features:
            triggers.append("Client portal requested")
        
        challenges = answers.get("challenges", [])
        if "too_many_tools" in challenges:
            triggers.append("Tool consolidation needed")
        
        if answers.get("business_stage") == "multi_location":
            triggers.append("Multi-location management")
        
        if "analytics_dashboard" in app_features:
            triggers.append("Analytics dashboard requested")
        
        if "staff_management" in app_features:
            triggers.append("Staff management needed")
        
        # If not enough triggers, no app needed
        if len(triggers) < 1:
            return None
        
        # Premium App
        if len(triggers) >= 3 or "staff_management" in app_features or automation == "critical":
            return {
                "tier": "premium",
                "name": self.pricing["app_build"]["premium"]["name"],
                "build_price": self.pricing["app_build"]["premium"],
                "care_price": self.pricing["app_care"]["premium"],
                "triggers": triggers,
                "features": ["Staff Roles & Permissions", "Multi-Dashboard", "Automation Engine", "Revenue Tracking", "Advanced Analytics"]
            }
        
        # Growth App
        if "client_portal" in app_features or automation == "very_important":
            return {
                "tier": "growth",
                "name": self.pricing["app_build"]["growth"]["name"],
                "build_price": self.pricing["app_build"]["growth"],
                "care_price": self.pricing["app_care"]["growth"],
                "triggers": triggers,
                "features": ["Client Accounts", "Content Visibility", "Payments", "Reports", "Automation Rules"]
            }
        
        # App Lite
        return {
            "tier": "lite",
            "name": self.pricing["app_build"]["lite"]["name"],
            "build_price": self.pricing["app_build"]["lite"],
            "care_price": self.pricing["app_care"]["lite"],
            "triggers": triggers,
            "features": ["Booking System", "Reminders", "Payments", "Basic Analytics"]
        }
    
    def calculate_priority_score(self, answers: Dict) -> Dict:
        """
        Calculate sales priority score (0-100).
        """
        score = 0
        factors = []
        
        # Budget
        budget = answers.get("budget_range", "")
        if budget in ["1200_3000", "flexible"]:
            score += 20
            factors.append("High budget range (+20)")
        elif budget == "600_1200":
            score += 10
            factors.append("Medium budget range (+10)")
        
        # Automation importance
        automation = answers.get("automation_importance", "")
        if automation == "critical":
            score += 20
            factors.append("Automation critical (+20)")
        elif automation == "very_important":
            score += 15
            factors.append("Automation very important (+15)")
        
        # Stage
        if answers.get("business_stage") in ["established", "multi_location"]:
            score += 15
            factors.append("Established/Scale stage (+15)")
        
        # Wants app
        app_features = answers.get("app_features", [])
        if len(app_features) >= 2:
            score += 15
            factors.append("App features requested (+15)")
        
        # Wants website
        if answers.get("current_website") in ["none", "outdated"]:
            score += 10
            factors.append("Website needed (+10)")
        
        # Wants campaigns
        if "campaigns" in answers.get("content_types", []):
            score += 10
            factors.append("Campaign management (+10)")
        
        # Timeline
        if answers.get("timeline") == "immediately":
            score += 10
            factors.append("Immediate start (+10)")
        elif answers.get("timeline") == "this_month":
            score += 5
            factors.append("Starting this month (+5)")
        
        # Determine level
        if score >= 80:
            level = "hot"
            action = "Immediate call - senior closer"
        elif score >= 50:
            level = "warm"
            action = "Standard call - normal onboarding"
        else:
            level = "nurture"
            action = "Email drip - light follow-up"
        
        return {
            "score": min(100, score),
            "level": level,
            "action": action,
            "factors": factors
        }
    
    def calculate_full_estimate(self, tier_result: Dict, website_result: Optional[Dict], app_result: Optional[Dict]) -> Dict:
        """
        Calculate total monthly and build estimates.
        """
        currency = self.pricing.get("currency", "EC$")
        
        # Monthly estimates
        monthly_low = tier_result["pricing"]["min"]
        monthly_high = tier_result["pricing"]["max"]
        
        if website_result:
            monthly_low += website_result["care_price"]
            monthly_high += website_result["care_price"]
        
        if app_result:
            monthly_low += app_result["care_price"]
            monthly_high += app_result["care_price"]
        
        # Build estimates
        build_low = 0
        build_high = 0
        
        if website_result:
            build_low += website_result["build_price"]["min"]
            build_high += website_result["build_price"]["max"]
        
        if app_result:
            build_low += app_result["build_price"]["min"]
            build_high += app_result["build_price"]["max"]
        
        return {
            "currency": currency,
            "monthly": {
                "low": monthly_low,
                "high": monthly_high,
                "display": f"{currency}{monthly_low:,} – {currency}{monthly_high:,}/month"
            },
            "build": {
                "low": build_low,
                "high": build_high,
                "display": f"{currency}{build_low:,} – {currency}{build_high:,}" if build_low > 0 else "No build required"
            },
            "total_first_month": {
                "low": monthly_low + build_low,
                "high": monthly_high + build_high
            }
        }
    
    def generate_recommendation(self, answers: Dict) -> Dict:
        """
        Generate complete recommendation from onboarding answers.
        """
        tier = self.calculate_tier(answers)
        website = self.calculate_website_need(answers)
        app = self.calculate_app_need(answers)
        priority = self.calculate_priority_score(answers)
        estimate = self.calculate_full_estimate(tier, website, app)
        
        return {
            "tier": tier,
            "website": website,
            "app": app,
            "priority": priority,
            "estimate": estimate,
            "generated_at": datetime.now(timezone.utc).isoformat()
        }


# Singleton instance
recommendation_engine = RecommendationEngine()

async def get_recommendation_engine() -> RecommendationEngine:
    """Get recommendation engine with latest pricing from DB"""
    await recommendation_engine.load_pricing_from_db()
    return recommendation_engine
