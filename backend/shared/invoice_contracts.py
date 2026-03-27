from datetime import date, datetime, timedelta, timezone
from typing import Any, Dict, Optional

from dateutil.relativedelta import relativedelta

RECURRING_INVOICE_TYPES = {"monthly", "subscription", "recurring"}
PACKAGE_CONTRACT_DEFAULT_MONTHS = {
    "starter": 3,
    "growth": 6,
    "scale": 12,
}


def is_recurring_invoice_type(invoice_type: Optional[str]) -> bool:
    return (invoice_type or "").lower() in RECURRING_INVOICE_TYPES


def normalize_iso_date(value: Optional[str]) -> Optional[str]:
    if not value:
        return None
    value = str(value).strip()
    try:
        if "T" in value:
            return datetime.fromisoformat(value.replace("Z", "+00:00")).date().isoformat()
        return date.fromisoformat(value).isoformat()
    except ValueError:
        return None


def calculate_contract_end_date(start_date: str, duration_months: int) -> Optional[str]:
    normalized_start = normalize_iso_date(start_date)
    if not normalized_start or not duration_months or duration_months < 1:
        return None
    start_dt = date.fromisoformat(normalized_start)
    end_dt = start_dt + relativedelta(months=duration_months) - timedelta(days=1)
    return end_dt.isoformat()


def calculate_contract_duration_months(start_date: str, end_date: str) -> Optional[int]:
    normalized_start = normalize_iso_date(start_date)
    normalized_end = normalize_iso_date(end_date)
    if not normalized_start or not normalized_end:
        return None
    start_dt = date.fromisoformat(normalized_start)
    end_dt = date.fromisoformat(normalized_end)
    if end_dt < start_dt:
        return None
    delta = relativedelta(end_dt + timedelta(days=1), start_dt)
    months = (delta.years * 12) + delta.months
    if delta.days > 0:
        months += 1
    return max(months, 1)


def compute_contract_meta(start_date: Optional[str], end_date: Optional[str]) -> Dict[str, Any]:
    normalized_start = normalize_iso_date(start_date)
    normalized_end = normalize_iso_date(end_date)
    if not normalized_start or not normalized_end:
        return {
            "contract_status": None,
            "contract_warning": None,
            "contract_warning_variant": None,
            "contract_days_remaining": None,
            "contract_is_expired": False,
        }

    today = datetime.now(timezone.utc).date()
    start_dt = date.fromisoformat(normalized_start)
    end_dt = date.fromisoformat(normalized_end)

    if today < start_dt:
        return {
            "contract_status": "upcoming",
            "contract_warning": f"Contract starts on {start_dt.isoformat()}",
            "contract_warning_variant": "info",
            "contract_days_remaining": (end_dt - today).days,
            "contract_is_expired": False,
        }

    days_remaining = (end_dt - today).days
    if days_remaining < 0:
        return {
            "contract_status": "expired",
            "contract_warning": f"Contract expired on {end_dt.isoformat()} — recurring invoices are continuing past contract end.",
            "contract_warning_variant": "expired",
            "contract_days_remaining": days_remaining,
            "contract_is_expired": True,
        }

    if days_remaining <= 14:
        return {
            "contract_status": "expiring_soon",
            "contract_warning": f"Contract expires in {days_remaining} day{'s' if days_remaining != 1 else ''}.",
            "contract_warning_variant": "warning",
            "contract_days_remaining": days_remaining,
            "contract_is_expired": False,
        }

    return {
        "contract_status": "active",
        "contract_warning": None,
        "contract_warning_variant": None,
        "contract_days_remaining": days_remaining,
        "contract_is_expired": False,
    }


def build_contract_fields(
    invoice_type: Optional[str],
    client_tier: Optional[str],
    contract_start_date: Optional[str] = None,
    contract_duration_months: Optional[int] = None,
    contract_end_date: Optional[str] = None,
    existing_contract: Optional[dict] = None,
) -> Dict[str, Any]:
    existing_contract = existing_contract or {}
    recurring = is_recurring_invoice_type(invoice_type)
    package_default_months = PACKAGE_CONTRACT_DEFAULT_MONTHS.get(client_tier or "", 6)

    if not recurring:
        return {
            "is_recurring_contract": False,
            "contract_start_date": None,
            "contract_duration_months": None,
            "contract_end_date": None,
            "contract_default_months": package_default_months,
            "contract_default_source": None,
            **compute_contract_meta(None, None),
        }

    today_str = datetime.now(timezone.utc).date().isoformat()
    normalized_start = normalize_iso_date(contract_start_date or existing_contract.get("contract_start_date")) or today_str

    explicit_end = normalize_iso_date(contract_end_date)
    stored_end = normalize_iso_date(existing_contract.get("contract_end_date"))

    if explicit_end:
        resolved_end = explicit_end
        resolved_duration = calculate_contract_duration_months(normalized_start, explicit_end) or package_default_months
    elif contract_duration_months is not None:
        resolved_duration = max(int(contract_duration_months), 1)
        resolved_end = calculate_contract_end_date(normalized_start, resolved_duration)
    elif stored_end:
        resolved_end = stored_end
        resolved_duration = calculate_contract_duration_months(normalized_start, stored_end) or package_default_months
    else:
        resolved_duration = int(existing_contract.get("contract_duration_months") or package_default_months)
        resolved_end = calculate_contract_end_date(normalized_start, resolved_duration)

    default_source = existing_contract.get("contract_default_source") or "package_default"
    if contract_start_date or contract_end_date or contract_duration_months is not None:
        default_source = "admin_override"

    return {
        "is_recurring_contract": True,
        "contract_start_date": normalized_start,
        "contract_duration_months": resolved_duration,
        "contract_end_date": resolved_end,
        "contract_default_months": package_default_months,
        "contract_default_source": default_source,
        **compute_contract_meta(normalized_start, resolved_end),
    }


def decorate_invoice_contract(invoice: dict) -> dict:
    contract_fields = build_contract_fields(
        invoice.get("type"),
        invoice.get("client_tier"),
        contract_start_date=invoice.get("contract_start_date"),
        contract_duration_months=invoice.get("contract_duration_months"),
        contract_end_date=invoice.get("contract_end_date"),
        existing_contract=invoice,
    )
    return {
        **invoice,
        "items": invoice.get("items") or invoice.get("line_items") or [],
        "line_items": invoice.get("line_items") or invoice.get("items") or [],
        **contract_fields,
    }