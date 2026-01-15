# Backend Routes Package
from fastapi import APIRouter

# Import all routers
from .auth import router as auth_router
from .quiz import router as quiz_router
from .payments import router as payments_router
from .client import router as client_router
from .admin import router as admin_router
from .content import router as content_router
from .reviews import router as reviews_router

# Create main API router
api_router = APIRouter(prefix="/api")

# Include all sub-routers
api_router.include_router(auth_router, tags=["Authentication"])
api_router.include_router(quiz_router, tags=["Quiz"])
api_router.include_router(payments_router, tags=["Payments"])
api_router.include_router(client_router, tags=["Client"])
api_router.include_router(admin_router, tags=["Admin"])
api_router.include_router(content_router, tags=["Content"])
api_router.include_router(reviews_router, tags=["Reviews"])
