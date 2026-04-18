# Payments Routes - Stripe, PayPal, Pricing
from fastapi import APIRouter, HTTPException, Depends, Request
from pydantic import BaseModel
from typing import Optional
import uuid
import os
import logging
from datetime import datetime, timezone

import paypalrestsdk
from emergentintegrations.payments.stripe.checkout import (
    StripeCheckout, CheckoutSessionResponse, CheckoutStatusResponse, CheckoutSessionRequest
)

# Configure logging
logger = logging.getLogger(__name__)

# Shared imports
import sys
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from shared.database import db, STRIPE_API_KEY, PAYPAL_MODE, PAYPAL_CLIENT_ID, PAYPAL_SECRET, PRICING_TIERS

# Configure PayPal
paypalrestsdk.configure({
    "mode": PAYPAL_MODE,
    "client_id": PAYPAL_CLIENT_ID,
    "client_secret": PAYPAL_SECRET
})

# Auth dependency
from routes.auth import get_current_user

router = APIRouter(tags=["Payments"])

# Helper to get payment settings
async def get_payment_settings():
    """Get payment settings from admin_settings collection"""
    settings = await db.admin_settings.find_one({})
    if settings and "payment_settings" in settings:
        return settings["payment_settings"]
    # Return defaults
    return {
        "default_currency": "EC$",
        "ec_to_usd_rate": 2.7,
        "stripe_enabled": True,
        "paypal_enabled": False
    }

# ============== MODELS ==============

class OnboardingPaymentRequest(BaseModel):
    origin_url: str
    tier: str

class PayPalOrderCreate(BaseModel):
    invoice_id: str
    amount: float
    currency: str = "USD"
    description: str = ""
    return_url: str
    cancel_url: str

class InvoicePaymentRequest(BaseModel):
    invoice_id: str
    origin_url: str

# ============== STRIPE ROUTES ==============

@router.post("/payments/invoice-checkout")
async def create_invoice_checkout(request: Request, payment_data: InvoicePaymentRequest, current_user: dict = Depends(get_current_user)):
    """Create a Stripe checkout session for paying an invoice"""
    # Team member permission check: only roles with `pay_invoices` can initiate payments
    if current_user.get("is_client_team_member") and not (current_user.get("permissions") or {}).get("pay_invoices"):
        raise HTTPException(status_code=403, detail="Your role doesn't have access to pay invoices.")
    # Get the invoice
    invoice = await db.invoices.find_one({"id": payment_data.invoice_id})
    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice not found")
    
    if invoice.get("status") == "paid":
        raise HTTPException(status_code=400, detail="Invoice is already paid")
    
    # Get dynamic payment settings
    payment_settings = await get_payment_settings()
    ec_to_usd_rate = payment_settings.get("ec_to_usd_rate", 2.7)
    
    # Convert EC$ to USD for Stripe
    amount_ec = invoice.get("amount", 0)
    amount_usd = round(amount_ec / ec_to_usd_rate, 2)
    
    host_url = str(request.base_url).rstrip('/')
    webhook_url = f"{host_url}/api/webhook/stripe"
    
    stripe_checkout = StripeCheckout(api_key=STRIPE_API_KEY, webhook_url=webhook_url)
    
    success_url = f"{payment_data.origin_url}/dashboard?payment=success&invoice={payment_data.invoice_id}"
    cancel_url = f"{payment_data.origin_url}/dashboard?payment=cancelled"
    
    checkout_request = CheckoutSessionRequest(
        amount=float(amount_usd),
        currency="usd",
        success_url=success_url,
        cancel_url=cancel_url,
        metadata={
            "type": "invoice_payment",
            "invoice_id": payment_data.invoice_id,
            "invoice_number": invoice.get("invoice_number", ""),
            "client_id": invoice.get("client_id", "")
        },
        payment_methods=["card"]
    )
    
    session: CheckoutSessionResponse = await stripe_checkout.create_checkout_session(checkout_request)
    
    # Store transaction with invoice_id for webhook processing
    transaction_doc = {
        "id": str(uuid.uuid4()),
        "session_id": session.session_id,
        "invoice_id": payment_data.invoice_id,
        "amount": amount_usd,
        "amount_ec": amount_ec,
        "currency": "usd",
        "ec_to_usd_rate": ec_to_usd_rate,
        "type": "invoice_payment",
        "status": "initiated",
        "payment_status": "pending",
        "user_id": current_user.get("id"),
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.payment_transactions.insert_one(transaction_doc)
    
    return {
        "url": session.url,
        "session_id": session.session_id,
        "amount_ec": amount_ec,
        "amount_usd": amount_usd
    }

@router.post("/payments/checkout")
async def create_checkout(request: Request, payment_data: OnboardingPaymentRequest):
    if payment_data.tier not in PRICING_TIERS:
        raise HTTPException(status_code=400, detail="Invalid tier")
    
    # Get dynamic payment settings
    payment_settings = await get_payment_settings()
    ec_to_usd_rate = payment_settings.get("ec_to_usd_rate", 2.7)
    default_currency = payment_settings.get("default_currency", "EC$")
    
    tier_info = PRICING_TIERS[payment_data.tier]
    onboarding_fee_ec = tier_info.get("onboarding_min", 300)
    onboarding_fee_usd = round(onboarding_fee_ec / ec_to_usd_rate, 2)
    
    host_url = str(request.base_url).rstrip('/')
    webhook_url = f"{host_url}/api/webhook/stripe"
    
    stripe_checkout = StripeCheckout(api_key=STRIPE_API_KEY, webhook_url=webhook_url)
    
    success_url = f"{payment_data.origin_url}/onboarding/success?session_id={{CHECKOUT_SESSION_ID}}"
    cancel_url = f"{payment_data.origin_url}/onboarding?cancelled=true"
    
    # Stripe always uses USD, but we store both amounts
    checkout_request = CheckoutSessionRequest(
        amount=float(onboarding_fee_usd),
        currency="usd",
        success_url=success_url,
        cancel_url=cancel_url,
        metadata={"tier": payment_data.tier, "type": "onboarding_deposit", "display_currency": default_currency},
        payment_methods=["card"]
    )
    
    session: CheckoutSessionResponse = await stripe_checkout.create_checkout_session(checkout_request)
    
    transaction_doc = {
        "id": str(uuid.uuid4()),
        "session_id": session.session_id,
        "amount": onboarding_fee_usd,
        "amount_ec": onboarding_fee_ec,
        "currency": "usd",
        "display_currency": default_currency,
        "ec_to_usd_rate": ec_to_usd_rate,
        "tier": payment_data.tier,
        "type": "onboarding_deposit",
        "status": "initiated",
        "payment_status": "pending",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.payment_transactions.insert_one(transaction_doc)
    
    return {
        "url": session.url, 
        "session_id": session.session_id,
        "display_amount": onboarding_fee_ec if default_currency == "EC$" else onboarding_fee_usd,
        "display_currency": default_currency
    }

@router.get("/payments/settings")
async def get_public_payment_settings():
    """Get public payment settings for frontend display"""
    payment_settings = await get_payment_settings()
    return {
        "default_currency": payment_settings.get("default_currency", "EC$"),
        "ec_to_usd_rate": payment_settings.get("ec_to_usd_rate", 2.7),
        "display_currencies": payment_settings.get("display_currencies", ["EC$", "USD"]),
        "stripe_enabled": payment_settings.get("stripe_enabled", True),
        "paypal_enabled": payment_settings.get("paypal_enabled", False)
    }

@router.get("/payments/status/{session_id}")
async def get_payment_status(request: Request, session_id: str):
    host_url = str(request.base_url).rstrip('/')
    webhook_url = f"{host_url}/api/webhook/stripe"
    
    stripe_checkout = StripeCheckout(api_key=STRIPE_API_KEY, webhook_url=webhook_url)
    status: CheckoutStatusResponse = await stripe_checkout.get_checkout_status(session_id)
    
    await db.payment_transactions.update_one(
        {"session_id": session_id},
        {"$set": {
            "status": status.status,
            "payment_status": status.payment_status,
            "updated_at": datetime.now(timezone.utc).isoformat()
        }}
    )
    
    return {
        "status": status.status,
        "payment_status": status.payment_status,
        "amount_total": status.amount_total,
        "currency": status.currency
    }

@router.post("/webhook/stripe")
async def stripe_webhook(request: Request):
    import logging
    logger = logging.getLogger(__name__)
    
    body = await request.body()
    signature = request.headers.get("Stripe-Signature", "")
    
    host_url = str(request.base_url).rstrip('/')
    webhook_url = f"{host_url}/api/webhook/stripe"
    
    stripe_checkout = StripeCheckout(api_key=STRIPE_API_KEY, webhook_url=webhook_url)
    
    try:
        webhook_response = await stripe_checkout.handle_webhook(body, signature)
        
        # Update payment transaction
        await db.payment_transactions.update_one(
            {"session_id": webhook_response.session_id},
            {"$set": {
                "status": "completed" if webhook_response.payment_status == "paid" else webhook_response.payment_status,
                "payment_status": webhook_response.payment_status,
                "event_id": webhook_response.event_id,
                "updated_at": datetime.now(timezone.utc).isoformat()
            }}
        )
        
        # Auto-update invoice status if payment was successful
        if webhook_response.payment_status == "paid":
            # Find the transaction to get invoice info
            transaction = await db.payment_transactions.find_one({"session_id": webhook_response.session_id})
            if transaction:
                invoice_id = transaction.get("invoice_id") or transaction.get("metadata", {}).get("invoice_id")
                if invoice_id:
                    # Update the invoice to paid
                    await db.invoices.update_one(
                        {"id": invoice_id},
                        {"$set": {
                            "status": "paid",
                            "paid_at": datetime.now(timezone.utc).isoformat(),
                            "payment_method": "stripe",
                            "payment_session_id": webhook_response.session_id,
                            "updated_at": datetime.now(timezone.utc).isoformat()
                        }}
                    )
                    logger.info(f"Auto-updated invoice {invoice_id} to paid status")
        
        return {"status": "success"}
    except Exception as e:
        logger.error(f"Webhook error: {e}")
        return {"status": "error", "message": str(e)}

class VerifyPaymentRequest(BaseModel):
    invoice_id: str

@router.post("/payments/verify-payment")
async def verify_payment(request: Request, payment_data: VerifyPaymentRequest, current_user: dict = Depends(get_current_user)):
    """Verify payment status and update invoice if paid - called after Stripe redirect"""
    import logging
    logger = logging.getLogger(__name__)
    
    invoice_id = payment_data.invoice_id
    logger.info(f"Verifying payment for invoice: {invoice_id}, user: {current_user.get('id')}")
    
    try:
        # Find the transaction for this invoice
        transaction = await db.payment_transactions.find_one({
            "invoice_id": invoice_id,
            "type": "invoice_payment"
        }, sort=[("created_at", -1)])
        
        if not transaction:
            logger.warning(f"No transaction found for invoice {invoice_id}")
            return {"status": "not_found", "message": "No payment transaction found"}
        
        session_id = transaction.get("session_id")
        if not session_id:
            logger.warning(f"No session_id in transaction for invoice {invoice_id}")
            return {"status": "error", "message": "No session ID found"}
        
        logger.info(f"Found transaction with session_id: {session_id}")
        
        # Verify with Stripe using the correct method
        host_url = str(request.base_url).rstrip('/')
        webhook_url = f"{host_url}/api/webhook/stripe"
        stripe_checkout = StripeCheckout(api_key=STRIPE_API_KEY, webhook_url=webhook_url)
        
        # Get session status from Stripe - using get_checkout_status (correct method)
        session_status: CheckoutStatusResponse = await stripe_checkout.get_checkout_status(session_id)
        
        logger.info(f"Stripe session status: {session_status.status}, payment_status: {session_status.payment_status}")
        
        if session_status and session_status.payment_status == "paid":
            # Update the invoice
            result = await db.invoices.update_one(
                {"id": invoice_id},
                {"$set": {
                    "status": "paid",
                    "paid_at": datetime.now(timezone.utc).isoformat(),
                    "payment_method": "stripe",
                    "payment_session_id": session_id,
                    "updated_at": datetime.now(timezone.utc).isoformat()
                }}
            )
            logger.info(f"Invoice update result: matched={result.matched_count}, modified={result.modified_count}")
            
            # Update transaction
            await db.payment_transactions.update_one(
                {"session_id": session_id},
                {"$set": {
                    "status": "completed",
                    "payment_status": "paid",
                    "updated_at": datetime.now(timezone.utc).isoformat()
                }}
            )
            
            # Trigger performance insights email asynchronously
            try:
                import asyncio
                # Import from server.py
                import sys
                sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
                from server import send_performance_insights_email
                
                # Send performance email in background
                asyncio.create_task(send_performance_insights_email(current_user.get("id"), invoice_id))
                logger.info(f"Performance insights email queued for user {current_user.get('id')}")
            except Exception as email_err:
                logger.warning(f"Could not queue performance email: {email_err}")
            
            logger.info(f"Successfully verified and updated invoice {invoice_id} to paid status")
            return {"status": "paid", "invoice_id": invoice_id}
        else:
            status = session_status.payment_status if session_status else "unknown"
            logger.info(f"Payment not completed yet, status: {status}")
            return {"status": status}
            
    except Exception as e:
        logger.error(f"Payment verification error for invoice {invoice_id}: {str(e)}")
        import traceback
        logger.error(traceback.format_exc())
        return {"status": "error", "message": str(e)}

# ============== PRICING ROUTES ==============

@router.get("/pricing/tiers")
async def get_pricing_tiers():
    return PRICING_TIERS

# ============== PAYPAL ROUTES ==============

@router.post("/payments/paypal/create")
async def create_paypal_order(order_data: PayPalOrderCreate, current_user: dict = Depends(get_current_user)):
    """Create a PayPal payment order for an invoice"""
    try:
        amount = order_data.amount
        if order_data.currency == "EC$":
            amount = round(amount / 2.70, 2)
        
        payment = paypalrestsdk.Payment({
            "intent": "sale",
            "payer": {"payment_method": "paypal"},
            "redirect_urls": {
                "return_url": order_data.return_url,
                "cancel_url": order_data.cancel_url
            },
            "transactions": [{
                "item_list": {
                    "items": [{
                        "name": order_data.description or "SWAVE Invoice Payment",
                        "sku": order_data.invoice_id,
                        "price": str(amount),
                        "currency": "USD",
                        "quantity": 1
                    }]
                },
                "amount": {"total": str(amount), "currency": "USD"},
                "description": f"SWAVE Invoice Payment - {order_data.invoice_id}"
            }]
        })
        
        if payment.create():
            payment_doc = {
                "id": str(uuid.uuid4()),
                "paypal_payment_id": payment.id,
                "invoice_id": order_data.invoice_id,
                "user_id": current_user["id"],
                "amount": order_data.amount,
                "amount_usd": amount,
                "currency": order_data.currency,
                "status": "created",
                "created_at": datetime.now(timezone.utc).isoformat()
            }
            await db.paypal_payments.insert_one(payment_doc)
            
            approval_url = None
            for link in payment.links:
                if link.rel == "approval_url":
                    approval_url = link.href
                    break
            
            return {"payment_id": payment.id, "approval_url": approval_url, "status": "created"}
        else:
            raise HTTPException(status_code=400, detail=f"PayPal error: {payment.error}")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"PayPal payment creation failed: {str(e)}")

@router.post("/payments/paypal/execute")
async def execute_paypal_payment(payment_id: str, payer_id: str):
    """Execute/capture a PayPal payment after user approval"""
    try:
        payment = paypalrestsdk.Payment.find(payment_id)
        
        if payment.execute({"payer_id": payer_id}):
            await db.paypal_payments.update_one(
                {"paypal_payment_id": payment_id},
                {"$set": {
                    "status": "completed",
                    "payer_id": payer_id,
                    "executed_at": datetime.now(timezone.utc).isoformat()
                }}
            )
            
            payment_record = await db.paypal_payments.find_one({"paypal_payment_id": payment_id})
            if payment_record:
                await db.invoices.update_one(
                    {"id": payment_record["invoice_id"]},
                    {"$set": {
                        "status": "paid",
                        "paid_at": datetime.now(timezone.utc).isoformat(),
                        "payment_method": "paypal",
                        "paypal_payment_id": payment_id
                    }}
                )
            
            return {"status": "completed", "payment_id": payment_id, "message": "Payment successful"}
        else:
            await db.paypal_payments.update_one(
                {"paypal_payment_id": payment_id},
                {"$set": {"status": "failed", "error": payment.error}}
            )
            raise HTTPException(status_code=400, detail=f"PayPal execution failed: {payment.error}")
    except paypalrestsdk.ResourceNotFound:
        raise HTTPException(status_code=404, detail="Payment not found")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"PayPal execution failed: {str(e)}")

@router.get("/payments/paypal/status/{payment_id}")
async def get_paypal_payment_status(payment_id: str):
    """Get PayPal payment status"""
    try:
        payment = paypalrestsdk.Payment.find(payment_id)
        return {
            "payment_id": payment.id,
            "state": payment.state,
            "created_at": payment.create_time,
            "amount": payment.transactions[0].amount.total if payment.transactions else None,
            "currency": payment.transactions[0].amount.currency if payment.transactions else None
        }
    except paypalrestsdk.ResourceNotFound:
        raise HTTPException(status_code=404, detail="Payment not found")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/payments/config")
async def get_payment_config():
    """Get payment config for frontend"""
    return {
        "paypal_client_id": PAYPAL_CLIENT_ID,
        "stripe_enabled": True,
        "paypal_enabled": bool(PAYPAL_CLIENT_ID)
    }

class UpgradeRequest(BaseModel):
    tier: str
    notes: Optional[str] = None

class ServiceRequest(BaseModel):
    service_type: str  # smm, website, app, reels, carousels
    service_name: str
    notes: Optional[str] = None

@router.post("/payments/upgrade")
async def upgrade_plan(request: UpgradeRequest, current_user: dict = Depends(get_current_user)):
    """Request plan upgrade"""
    # Only the account owner can request plan changes
    if current_user.get("is_client_team_member"):
        raise HTTPException(status_code=403, detail="Only the account owner can request plan changes.")
    tier = request.tier
    valid_tiers = ["growth", "scale"]
    if tier not in valid_tiers:
        raise HTTPException(status_code=400, detail="Invalid tier")
    
    current_tier = current_user.get("tier", "starter")
    if tier == current_tier:
        raise HTTPException(status_code=400, detail="Already on this tier")
    
    upgrade_doc = {
        "id": str(uuid.uuid4()),
        "user_id": current_user["id"],
        "email": current_user["email"],
        "business_name": current_user.get("business_name", ""),
        "current_tier": current_tier,
        "requested_tier": tier,
        "notes": request.notes,
        "status": "pending",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.upgrade_requests.insert_one(upgrade_doc)
    
    # Notify client
    await db.client_notifications.insert_one({
        "id": str(uuid.uuid4()),
        "user_id": current_user["id"],
        "type": "upgrade",
        "message": f"Your upgrade request to {PRICING_TIERS[tier]['name']} has been submitted. We'll be in touch soon!",
        "read": False,
        "created_at": datetime.now(timezone.utc).isoformat()
    })
    
    # Create admin notification
    try:
        from routes.push_notifications import create_admin_notification
        await create_admin_notification(
            notification_type="upgrade_request",
            title="Upgrade Request",
            message=f"{current_user.get('business_name', current_user['email'])} requested upgrade from {current_tier.title()} to {tier.title()}",
            data={
                "upgrade_id": upgrade_doc["id"],
                "user_id": current_user["id"],
                "email": current_user["email"],
                "current_tier": current_tier,
                "requested_tier": tier
            },
            priority="high"
        )
    except Exception as e:
        logger.warning(f"Could not create admin notification: {e}")
    
    return {
        "status": "pending",
        "message": f"Upgrade request to {PRICING_TIERS[tier]['name']} submitted. Our team will contact you shortly.",
        "upgrade_id": upgrade_doc["id"]
    }

@router.post("/payments/service-request")
async def request_service(request: ServiceRequest, current_user: dict = Depends(get_current_user)):
    """Request to add a new service"""
    service_doc = {
        "id": str(uuid.uuid4()),
        "user_id": current_user["id"],
        "email": current_user["email"],
        "business_name": current_user.get("business_name", ""),
        "current_tier": current_user.get("tier", "starter"),
        "service_type": request.service_type,
        "service_name": request.service_name,
        "notes": request.notes,
        "status": "pending",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.service_requests.insert_one(service_doc)
    
    # Notify client
    await db.client_notifications.insert_one({
        "id": str(uuid.uuid4()),
        "user_id": current_user["id"],
        "type": "service_request",
        "message": f"Your request for {request.service_name} has been submitted. We'll be in touch soon!",
        "read": False,
        "created_at": datetime.now(timezone.utc).isoformat()
    })
    
    # Create admin notification
    try:
        from routes.push_notifications import create_admin_notification
        await create_admin_notification(
            notification_type="service_request",
            title="New Service Request",
            message=f"{current_user.get('business_name', current_user['email'])} requested: {request.service_name}",
            data={
                "request_id": service_doc["id"],
                "user_id": current_user["id"],
                "email": current_user["email"],
                "service_type": request.service_type,
                "service_name": request.service_name
            },
            priority="high"
        )
    except Exception as e:
        logger.warning(f"Could not create admin notification: {e}")
    
    return {
        "status": "pending",
        "message": f"Your request for {request.service_name} has been submitted. Our team will contact you shortly.",
        "request_id": service_doc["id"]
    }

@router.get("/admin/upgrade-requests")
async def get_upgrade_requests(current_user: dict = Depends(get_current_user)):
    """Get all upgrade requests (admin only)"""
    if not current_user.get("is_admin") and current_user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    
    requests = await db.upgrade_requests.find({}, {"_id": 0}).sort("created_at", -1).to_list(100)
    return {"requests": requests}

@router.get("/admin/service-requests")
async def get_service_requests(current_user: dict = Depends(get_current_user)):
    """Get all service requests (admin only)"""
    if not current_user.get("is_admin") and current_user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    
    requests = await db.service_requests.find({}, {"_id": 0}).sort("created_at", -1).to_list(100)
    return {"requests": requests}

@router.put("/admin/upgrade-requests/{request_id}/status")
async def update_upgrade_request_status(request_id: str, status: str, current_user: dict = Depends(get_current_user)):
    """Update upgrade request status (admin only)"""
    if not current_user.get("is_admin") and current_user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    
    result = await db.upgrade_requests.update_one(
        {"id": request_id},
        {"$set": {"status": status, "updated_at": datetime.now(timezone.utc).isoformat()}}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Request not found")
    
    return {"status": "updated"}

@router.put("/admin/service-requests/{request_id}/status")
async def update_service_request_status(request_id: str, status: str, current_user: dict = Depends(get_current_user)):
    """Update service request status (admin only)"""
    if not current_user.get("is_admin") and current_user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    
    result = await db.service_requests.update_one(
        {"id": request_id},
        {"$set": {"status": status, "updated_at": datetime.now(timezone.utc).isoformat()}}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Request not found")
    
    return {"status": "updated"}
