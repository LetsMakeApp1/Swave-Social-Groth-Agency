# Reviews Routes
from fastapi import APIRouter, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel, Field
from typing import Optional, List
import uuid
import jwt
from datetime import datetime, timezone

from motor.motor_asyncio import AsyncIOMotorClient
from dotenv import load_dotenv
from pathlib import Path
import os

# Load environment variables
ROOT_DIR = Path(__file__).parent.parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Config
JWT_SECRET = os.environ.get('JWT_SECRET', 'fallback-secret')
JWT_ALGORITHM = os.environ.get('JWT_ALGORITHM', 'HS256')

security = HTTPBearer()

router = APIRouter(tags=["Reviews"])

# ============== AUTH HELPERS ==============

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        token = credentials.credentials
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user = await db.users.find_one({"id": payload["user_id"]}, {"_id": 0, "password_hash": 0})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

async def require_admin(current_user: dict = Depends(get_current_user)):
    if not current_user.get("is_admin") and current_user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    return current_user

# ============== MODELS ==============

class ReviewCreate(BaseModel):
    author_name: str
    business_name: Optional[str] = None
    rating: int = Field(ge=1, le=5)  # 1-5 stars
    review_text: str
    author_image_url: Optional[str] = None
    tier: Optional[str] = None  # starter, growth, scale

class ReviewUpdate(BaseModel):
    author_name: Optional[str] = None
    business_name: Optional[str] = None
    rating: Optional[int] = Field(None, ge=1, le=5)
    review_text: Optional[str] = None
    author_image_url: Optional[str] = None
    tier: Optional[str] = None
    featured: Optional[bool] = None
    display_order: Optional[int] = None
    status: Optional[str] = None  # pending, approved, rejected

# ============== PUBLIC ROUTES ==============

@router.get("/reviews")
async def get_public_reviews():
    """Get featured reviews for homepage (public endpoint, max 5)"""
    reviews = await db.reviews.find(
        {"featured": True, "status": {"$ne": "rejected"}},
        {"_id": 0}
    ).sort("display_order", 1).limit(5).to_list(5)
    return {"reviews": reviews}

# ============== ADMIN ROUTES ==============

@router.get("/admin/reviews")
async def get_all_reviews(admin: dict = Depends(require_admin)):
    """Get all reviews for admin management"""
    reviews = await db.reviews.find({}, {"_id": 0}).sort("created_at", -1).to_list(100)
    return {"reviews": reviews}

@router.post("/admin/reviews")
async def create_review(review: ReviewCreate, admin: dict = Depends(require_admin)):
    """Create a new review"""
    featured_count = await db.reviews.count_documents({"featured": True})
    
    review_doc = {
        "id": str(uuid.uuid4()),
        "author_name": review.author_name,
        "business_name": review.business_name,
        "rating": review.rating,
        "review_text": review.review_text,
        "author_image_url": review.author_image_url,
        "tier": review.tier,
        "featured": featured_count < 5,  # Auto-feature if less than 5
        "display_order": featured_count + 1 if featured_count < 5 else 999,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "created_by": admin["id"]
    }
    
    await db.reviews.insert_one(review_doc)
    review_doc.pop("_id", None)
    
    return {"status": "created", "review": review_doc}

@router.put("/admin/reviews/{review_id}")
async def update_review(review_id: str, updates: ReviewUpdate, admin: dict = Depends(require_admin)):
    """Update a review"""
    update_data = {"updated_at": datetime.now(timezone.utc).isoformat()}
    
    if updates.author_name is not None:
        update_data["author_name"] = updates.author_name
    if updates.business_name is not None:
        update_data["business_name"] = updates.business_name
    if updates.rating is not None:
        update_data["rating"] = updates.rating
    if updates.review_text is not None:
        update_data["review_text"] = updates.review_text
    if updates.author_image_url is not None:
        update_data["author_image_url"] = updates.author_image_url
    if updates.tier is not None:
        update_data["tier"] = updates.tier
    if updates.display_order is not None:
        update_data["display_order"] = updates.display_order
    
    # Handle featured toggle with 5-review limit
    if updates.featured is not None:
        if updates.featured:
            featured_count = await db.reviews.count_documents({"featured": True, "id": {"$ne": review_id}})
            if featured_count >= 5:
                raise HTTPException(status_code=400, detail="Maximum 5 featured reviews allowed. Unfeature another review first.")
        update_data["featured"] = updates.featured
    
    # Handle status changes
    if updates.status is not None:
        if updates.status not in ["pending", "approved", "rejected"]:
            raise HTTPException(status_code=400, detail="Invalid status")
        update_data["status"] = updates.status
        if updates.status == "approved":
            update_data["approved_at"] = datetime.now(timezone.utc).isoformat()
    
    result = await db.reviews.update_one(
        {"id": review_id},
        {"$set": update_data}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Review not found")
    
    return {"status": "updated"}

@router.delete("/admin/reviews/{review_id}")
async def delete_review(review_id: str, admin: dict = Depends(require_admin)):
    """Delete a review"""
    result = await db.reviews.delete_one({"id": review_id})
    
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Review not found")
    
    return {"status": "deleted"}

@router.put("/admin/reviews/reorder")
async def reorder_reviews(order: List[str], admin: dict = Depends(require_admin)):
    """Reorder featured reviews by providing list of review IDs in desired order"""
    for idx, review_id in enumerate(order):
        await db.reviews.update_one(
            {"id": review_id},
            {"$set": {"display_order": idx + 1}}
        )
    
    return {"status": "reordered"}
