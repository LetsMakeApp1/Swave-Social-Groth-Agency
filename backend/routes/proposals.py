# Proposals Routes - Lightweight Custom Proposal Request System
# Simple intake + manual admin workflow - NO quote engine

from fastapi import APIRouter, HTTPException, Depends, UploadFile, File, Form
from pydantic import BaseModel, EmailStr
from typing import Optional, List, Literal
from datetime import datetime, timezone
import uuid
import os
import logging
import base64

from shared.database import db

router = APIRouter(prefix="/proposals", tags=["Proposals"])
logger = logging.getLogger(__name__)


# ============== MODELS ==============

class ProposalRequest(BaseModel):
    name: str
    email: EmailStr
    business_name: str
    description: str
    user_id: Optional[str] = None
    assessment_id: Optional[str] = None


class ProposalStatusUpdate(BaseModel):
    status: Literal["new", "reviewing", "converted", "closed"]
    admin_notes: Optional[str] = None


# ============== HELPER FUNCTIONS ==============

async def send_email(to: str, subject: str, html: str) -> bool:
    """Send an email via Resend"""
    try:
        import resend
        RESEND_API_KEY = os.environ.get('RESEND_API_KEY')
        SENDER_EMAIL = os.environ.get('SENDER_EMAIL', 'hello@swaveservices.com')
        
        if not RESEND_API_KEY:
            logger.warning("No RESEND_API_KEY configured")
            return False
        
        resend.api_key = RESEND_API_KEY
        resend.Emails.send({
            "from": SENDER_EMAIL,
            "to": to,
            "subject": subject,
            "html": html
        })
        return True
    except Exception as e:
        logger.error(f"Failed to send email: {e}")
        return False


async def notify_admin(proposal: dict):
    """Send admin notification about new proposal"""
    try:
        from routes.push_notifications import create_admin_notification
        await create_admin_notification(
            notification_type="new_proposal",
            title="New Custom Proposal Request",
            message=f"{proposal.get('business_name')} submitted a proposal request",
            data={
                "proposal_id": proposal.get("id"),
                "email": proposal.get("email"),
                "business_name": proposal.get("business_name")
            },
            priority="high"
        )
    except Exception as e:
        logger.warning(f"Could not create admin notification: {e}")


# ============== ENDPOINTS ==============

@router.post("/request")
async def create_proposal_request(
    name: str = Form(...),
    email: str = Form(...),
    business_name: str = Form(...),
    description: str = Form(...),
    user_id: Optional[str] = Form(None),
    assessment_id: Optional[str] = Form(None),
    attachments: List[UploadFile] = File(default=[])
):
    """
    Submit a custom proposal request.
    Simple intake - no pricing logic, no quote generation.
    """
    now = datetime.now(timezone.utc)
    proposal_id = str(uuid.uuid4())
    
    # Process attachments via object storage
    attachment_data = []
    for file in attachments:
        if file.filename:
            try:
                content = await file.read()
                if len(content) > 10 * 1024 * 1024:  # 10MB limit
                    logger.warning(f"Attachment {file.filename} too large, skipping")
                    continue
                from utils.storage import upload_file
                file_info = upload_file(
                    data=content,
                    filename=file.filename,
                    content_type=file.content_type or "application/octet-stream",
                    subfolder=f"proposals/{proposal_id}"
                )
                attachment_data.append({
                    "file_id": file_info["file_id"],
                    "filename": file_info["original_filename"],
                    "content_type": file_info["content_type"],
                    "size": file_info["size"],
                    "storage_path": file_info["storage_path"]
                })
            except Exception as e:
                logger.error(f"Failed to upload attachment {file.filename}: {e}")
    
    # Create proposal document
    proposal_doc = {
        "id": proposal_id,
        "name": name,
        "email": email,
        "business_name": business_name,
        "description": description,
        "attachments": attachment_data,
        "status": "new",
        "created_at": now.isoformat(),
        "updated_at": now.isoformat(),
        "user_id": user_id,
        "linked_assessment_id": assessment_id,
        # Admin tracking
        "admin_notes": None,
        "reviewed_by": None,
        "reviewed_at": None,
        "converted_invoice_id": None
    }
    
    await db.proposals.insert_one(proposal_doc)
    
    # Send confirmation email to client
    client_email_html = f"""
    <html>
    <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #0f0f1a; color: #fff; padding: 40px; margin: 0;">
        <div style="max-width: 560px; margin: 0 auto; background: linear-gradient(135deg, #1a1a2e 0%, #16162b 100%); border-radius: 20px; padding: 40px; border: 1px solid rgba(123, 97, 255, 0.2);">
            <div style="text-align: center; margin-bottom: 30px;">
                <h1 style="color: #7B61FF; margin: 0; font-size: 28px;">Proposal Request Received</h1>
            </div>
            
            <p style="color: #a0a0b8; font-size: 16px; line-height: 1.6;">Hi {name},</p>
            
            <p style="color: #a0a0b8; font-size: 16px; line-height: 1.6;">
                Thanks for reaching out! We've received your custom proposal request for <strong style="color: #fff;">{business_name}</strong>.
            </p>
            
            <div style="background: rgba(123, 97, 255, 0.1); border: 1px solid rgba(123, 97, 255, 0.3); border-radius: 12px; padding: 20px; margin: 24px 0;">
                <p style="color: #7B61FF; font-weight: 600; margin: 0 0 8px 0;">What happens next?</p>
                <p style="color: #a0a0b8; margin: 0; font-size: 14px;">
                    Our team will review your requirements and get back to you within 24-48 hours with a custom proposal tailored to your needs.
                </p>
            </div>
            
            <p style="color: #a0a0b8; font-size: 14px; line-height: 1.6;">
                <strong style="color: #fff;">Your Request Summary:</strong><br>
                <em style="color: #666;">{description[:200]}{'...' if len(description) > 200 else ''}</em>
            </p>
            
            <p style="color: #666; font-size: 13px; text-align: center; margin-top: 30px;">
                Questions? Simply reply to this email.
            </p>
        </div>
    </body>
    </html>
    """
    
    await send_email(
        to=email,
        subject="We've received your proposal request - SWAVE",
        html=client_email_html
    )
    
    # Notify admin
    await notify_admin(proposal_doc)
    
    # Also send email notification to admin
    admin_email = os.environ.get('ADMIN_EMAIL', 'admin@swaveservices.com')
    admin_email_html = f"""
    <html>
    <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #0f0f1a; color: #fff; padding: 40px; margin: 0;">
        <div style="max-width: 560px; margin: 0 auto; background: linear-gradient(135deg, #1a1a2e 0%, #16162b 100%); border-radius: 20px; padding: 40px; border: 1px solid rgba(255, 184, 0, 0.3);">
            <div style="text-align: center; margin-bottom: 30px;">
                <h1 style="color: #FFB800; margin: 0; font-size: 28px;">New Proposal Request</h1>
            </div>
            
            <div style="background: rgba(255, 184, 0, 0.1); border-radius: 12px; padding: 20px; margin-bottom: 20px;">
                <p style="margin: 0 0 8px 0;"><strong style="color: #fff;">Business:</strong> <span style="color: #a0a0b8;">{business_name}</span></p>
                <p style="margin: 0 0 8px 0;"><strong style="color: #fff;">Contact:</strong> <span style="color: #a0a0b8;">{name}</span></p>
                <p style="margin: 0;"><strong style="color: #fff;">Email:</strong> <span style="color: #a0a0b8;">{email}</span></p>
            </div>
            
            <p style="color: #a0a0b8; font-size: 14px; line-height: 1.6;">
                <strong style="color: #fff;">Request Description:</strong><br>
                {description}
            </p>
            
            {f'<p style="color: #7B61FF; font-size: 13px;">📎 {len(attachment_data)} attachment(s) included</p>' if attachment_data else ''}
            
            <div style="text-align: center; margin-top: 24px;">
                <a href="{os.environ.get('FRONTEND_URL', 'https://meta-integration-6.preview.emergentagent.com')}/admin?section=proposals" 
                   style="display: inline-block; background: linear-gradient(135deg, #FFB800 0%, #FF8C00 100%); color: #000; padding: 12px 24px; border-radius: 30px; text-decoration: none; font-weight: 600;">
                    View in Admin Panel
                </a>
            </div>
        </div>
    </body>
    </html>
    """
    
    await send_email(
        to=admin_email,
        subject=f"New Proposal Request: {business_name}",
        html=admin_email_html
    )
    
    return {
        "status": "submitted",
        "proposal_id": proposal_id,
        "message": "Your proposal request has been submitted. We'll be in touch within 24-48 hours."
    }


@router.get("/")
async def list_proposals(
    status: Optional[str] = None,
    limit: int = 50,
    skip: int = 0
):
    """List all proposals (admin)"""
    query = {}
    if status:
        query["status"] = status
    
    proposals = await db.proposals.find(
        query,
        {"_id": 0, "attachments.data": 0}  # Exclude attachment data in list view
    ).sort("created_at", -1).skip(skip).limit(limit).to_list(limit)
    
    total = await db.proposals.count_documents(query)
    
    # Get counts by status
    status_counts = {
        "new": await db.proposals.count_documents({"status": "new"}),
        "reviewing": await db.proposals.count_documents({"status": "reviewing"}),
        "converted": await db.proposals.count_documents({"status": "converted"}),
        "closed": await db.proposals.count_documents({"status": "closed"})
    }
    
    return {
        "proposals": proposals,
        "total": total,
        "status_counts": status_counts,
        "limit": limit,
        "skip": skip
    }


@router.get("/my-proposals")
async def get_my_proposals(email: str):
    """Get proposals by email (client-facing) - excludes attachment data"""
    proposals = await db.proposals.find(
        {"email": {"$regex": f"^{email}$", "$options": "i"}},
        {"_id": 0, "attachments.data": 0}
    ).sort("created_at", -1).to_list(50)
    return {"proposals": proposals}



@router.get("/{proposal_id}")
async def get_proposal(proposal_id: str):
    """Get a specific proposal with full details"""
    proposal = await db.proposals.find_one({"id": proposal_id}, {"_id": 0})
    if not proposal:
        raise HTTPException(status_code=404, detail="Proposal not found")
    return proposal


@router.put("/{proposal_id}/status")
async def update_proposal_status(proposal_id: str, update: ProposalStatusUpdate):
    """Update proposal status (admin)"""
    proposal = await db.proposals.find_one({"id": proposal_id}, {"_id": 0})
    if not proposal:
        raise HTTPException(status_code=404, detail="Proposal not found")
    
    now = datetime.now(timezone.utc)
    
    update_data = {
        "status": update.status,
        "updated_at": now.isoformat()
    }
    
    if update.admin_notes:
        update_data["admin_notes"] = update.admin_notes
    
    if update.status in ["reviewing", "converted", "closed"]:
        update_data["reviewed_at"] = now.isoformat()
    
    await db.proposals.update_one(
        {"id": proposal_id},
        {"$set": update_data}
    )
    
    # If status changed to "converted", we could notify the client
    # But actual invoice creation is done manually by admin using existing invoice system
    
    return {
        "status": "updated",
        "proposal_id": proposal_id,
        "new_status": update.status
    }


@router.put("/{proposal_id}/link-invoice")
async def link_invoice_to_proposal(proposal_id: str, invoice_id: str):
    """Link an invoice to a proposal (after admin creates invoice manually)"""
    proposal = await db.proposals.find_one({"id": proposal_id}, {"_id": 0})
    if not proposal:
        raise HTTPException(status_code=404, detail="Proposal not found")
    
    now = datetime.now(timezone.utc)
    
    await db.proposals.update_one(
        {"id": proposal_id},
        {"$set": {
            "converted_invoice_id": invoice_id,
            "status": "converted",
            "updated_at": now.isoformat()
        }}
    )
    
    # Auto-create project from converted proposal
    try:
        from routes.projects import create_project_for_service
        # Find the client by email
        client = await db.users.find_one({"email": proposal.get("email")}, {"_id": 0, "id": 1})
        if client:
            service_name = proposal.get("description", "Custom Service")[:80]
            if proposal.get("business_name"):
                service_name = f"Custom: {proposal['business_name']}"
            await create_project_for_service(
                client_id=client["id"],
                service_id="custom_proposal",
                service_name=service_name,
                notes=f"From proposal #{proposal_id[:8]}"
            )
            logger.info(f"Auto-created project from proposal {proposal_id}")
    except Exception as e:
        logger.warning(f"Could not auto-create project from proposal: {e}")

    return {
        "status": "linked",
        "proposal_id": proposal_id,
        "invoice_id": invoice_id
    }


@router.get("/{proposal_id}/attachment/{index}")
async def get_proposal_attachment(proposal_id: str, index: int):
    """Download a specific attachment from a proposal via object storage"""
    from fastapi.responses import Response
    proposal = await db.proposals.find_one({"id": proposal_id}, {"_id": 0})
    if not proposal:
        raise HTTPException(status_code=404, detail="Proposal not found")
    
    attachments = proposal.get("attachments", [])
    if index < 0 or index >= len(attachments):
        raise HTTPException(status_code=404, detail="Attachment not found")
    
    attachment = attachments[index]
    
    # If stored in object storage (has storage_path)
    if attachment.get("storage_path"):
        try:
            from utils.storage import get_object
            data, ct = get_object(attachment["storage_path"])
            return Response(
                content=data,
                media_type=attachment.get("content_type", ct),
                headers={"Content-Disposition": f'attachment; filename="{attachment.get("filename", "file")}"'}
            )
        except Exception as e:
            logger.error(f"Failed to download attachment: {e}")
            raise HTTPException(status_code=500, detail="Failed to download file")
    
    # Legacy: base64 encoded fallback
    if attachment.get("data"):
        data = base64.b64decode(attachment["data"])
        return Response(
            content=data,
            media_type=attachment.get("content_type", "application/octet-stream"),
            headers={"Content-Disposition": f'attachment; filename="{attachment.get("filename", "file")}"'}
        )
    
    raise HTTPException(status_code=404, detail="Attachment data not available")


