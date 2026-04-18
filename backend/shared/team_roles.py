"""
Team Member Roles & Permissions (SWAVE)

Defines the role catalog, permission matrix, and tier seat limits for
client-side team member access.

Only `growth` and `scale` tiers can invite additional team members.
  - growth: 2 additional seats (3 total incl. owner)
  - scale:  5 additional seats (6 total incl. owner)

All other tiers: 0 additional seats.
"""
from typing import Dict, List, Optional

# ----------------------------- Tier seat limits ------------------------------

TIER_TEAM_SEATS: Dict[str, int] = {
    "starter": 0,
    "pending": 0,
    "growth": 2,
    "scale": 5,
}

TEAM_ELIGIBLE_TIERS = {"growth", "scale"}


def max_team_seats_for_tier(tier: Optional[str]) -> int:
    if not tier:
        return 0
    return TIER_TEAM_SEATS.get(tier.lower(), 0)


# ----------------------------- Role definitions ------------------------------
# Permission keys are stable strings checked in backend and frontend.
# Keep them granular so routes/UI can check independently.

PERMISSION_KEYS: List[str] = [
    # Dashboard / navigation
    "view_dashboard",
    "view_growth_hub",
    # Content
    "view_content",
    "create_content",
    "approve_content",
    # Services / Projects
    "view_services",
    "manage_services",
    # Campaigns
    "view_campaigns",
    "manage_campaigns",
    # Analytics
    "view_analytics",
    # Billing
    "view_billing",
    "pay_invoices",
    # Profile / Settings
    "view_profile",
    "edit_profile",
    "manage_plan",        # upgrade/downgrade requests
    # Team
    "manage_team",
    # Support
    "contact_support",
]

# Full-access role used for the Owner (not assignable to team members).
_ALL_TRUE = {k: True for k in PERMISSION_KEYS}

ROLE_DEFINITIONS: Dict[str, Dict] = {
    "owner": {
        "label": "Owner",
        "description": "Full account access. Reserved for the account creator.",
        "assignable": False,
        "permissions": _ALL_TRUE,
    },
    "manager": {
        "label": "Manager",
        "description": "Full operational access. Cannot manage billing, plan, or team.",
        "assignable": True,
        "permissions": {
            **_ALL_TRUE,
            "view_billing": False,
            "pay_invoices": False,
            "edit_profile": False,
            "manage_plan": False,
            "manage_team": False,
        },
    },
    "marketing": {
        "label": "Marketing",
        "description": "Content Hub, calendar, campaigns, and analytics. No billing or services management.",
        "assignable": True,
        "permissions": {
            "view_dashboard": True,
            "view_growth_hub": True,
            "view_content": True,
            "create_content": True,
            "approve_content": True,
            "view_services": True,
            "manage_services": False,
            "view_campaigns": True,
            "manage_campaigns": True,
            "view_analytics": True,
            "view_billing": False,
            "pay_invoices": False,
            "view_profile": True,
            "edit_profile": False,
            "manage_plan": False,
            "manage_team": False,
            "contact_support": True,
        },
    },
    "accountant": {
        "label": "Accountant",
        "description": "Billing, invoices, and payments. Read-only elsewhere.",
        "assignable": True,
        "permissions": {
            "view_dashboard": True,
            "view_growth_hub": True,
            "view_content": False,
            "create_content": False,
            "approve_content": False,
            "view_services": False,
            "manage_services": False,
            "view_campaigns": False,
            "manage_campaigns": False,
            "view_analytics": True,
            "view_billing": True,
            "pay_invoices": True,
            "view_profile": True,
            "edit_profile": False,
            "manage_plan": False,
            "manage_team": False,
            "contact_support": True,
        },
    },
    "viewer": {
        "label": "Viewer",
        "description": "Read-only access across the dashboard.",
        "assignable": True,
        "permissions": {
            "view_dashboard": True,
            "view_growth_hub": True,
            "view_content": True,
            "create_content": False,
            "approve_content": False,
            "view_services": True,
            "manage_services": False,
            "view_campaigns": True,
            "manage_campaigns": False,
            "view_analytics": True,
            "view_billing": False,
            "pay_invoices": False,
            "view_profile": True,
            "edit_profile": False,
            "manage_plan": False,
            "manage_team": False,
            "contact_support": True,
        },
    },
}


def get_assignable_roles() -> List[Dict]:
    """Return roles that can be assigned to invited team members."""
    out = []
    for key, role in ROLE_DEFINITIONS.items():
        if role.get("assignable"):
            out.append({
                "key": key,
                "label": role["label"],
                "description": role["description"],
                "permissions": role["permissions"],
            })
    return out


def permissions_for_role(role_key: str) -> Dict[str, bool]:
    role = ROLE_DEFINITIONS.get((role_key or "").lower())
    if not role:
        # Unknown role → deny-by-default operational actions
        return {k: False for k in PERMISSION_KEYS}
    return dict(role["permissions"])


def is_valid_assignable_role(role_key: str) -> bool:
    role = ROLE_DEFINITIONS.get((role_key or "").lower())
    return bool(role and role.get("assignable"))


def role_label(role_key: str) -> str:
    role = ROLE_DEFINITIONS.get((role_key or "").lower())
    return role["label"] if role else (role_key or "").title()


def owner_permissions() -> Dict[str, bool]:
    return dict(_ALL_TRUE)
