# Centralized Error Logging for SWAVE
# Captures frontend + backend exceptions with context

import sentry_sdk
from sentry_sdk.integrations.fastapi import FastApiIntegration
from sentry_sdk.integrations.starlette import StarletteIntegration
import os
import logging
from datetime import datetime, timezone
from motor.motor_asyncio import AsyncIOMotorClient

logger = logging.getLogger(__name__)

# MongoDB connection for error logging
mongo_url = os.environ.get('MONGO_URL', 'mongodb://localhost:27017')
db_name = os.environ.get('DB_NAME', 'ai-growth-os')
_db = None

def get_error_db():
    """Get database connection for error logging"""
    global _db
    if _db is None:
        client = AsyncIOMotorClient(mongo_url)
        _db = client[db_name]
    return _db

def init_sentry(dsn: str = None):
    """
    Initialize Sentry error tracking.
    If no DSN provided, falls back to local MongoDB logging.
    """
    if dsn:
        sentry_sdk.init(
            dsn=dsn,
            integrations=[
                StarletteIntegration(),
                FastApiIntegration(),
            ],
            traces_sample_rate=0.1,  # 10% of transactions for performance monitoring
            profiles_sample_rate=0.1,
            environment=os.environ.get("ENVIRONMENT", "production"),
            release=os.environ.get("APP_VERSION", "1.0.0"),
        )
        logger.info("Sentry error tracking initialized")
    else:
        logger.info("Sentry DSN not provided, using local MongoDB error logging")

async def log_error(
    error_type: str,
    message: str,
    stack_trace: str = None,
    user_id: str = None,
    request_path: str = None,
    request_method: str = None,
    extra_data: dict = None,
    severity: str = "error"
):
    """
    Log an error to MongoDB for centralized tracking.
    This provides Sentry-like functionality without external dependencies.
    """
    try:
        db = get_error_db()
        error_doc = {
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "error_type": error_type,
            "message": message,
            "stack_trace": stack_trace,
            "user_id": user_id,
            "request_path": request_path,
            "request_method": request_method,
            "severity": severity,  # "error", "warning", "info"
            "extra_data": extra_data or {},
            "resolved": False,
            "resolution_notes": None
        }
        
        await db.error_logs.insert_one(error_doc)
        
        # Also log to console for immediate visibility
        if severity == "error":
            logger.error(f"[{error_type}] {message} | Path: {request_path}")
        elif severity == "warning":
            logger.warning(f"[{error_type}] {message} | Path: {request_path}")
        else:
            logger.info(f"[{error_type}] {message} | Path: {request_path}")
            
    except Exception as e:
        logger.error(f"Failed to log error to database: {e}")

async def log_frontend_error(
    error_message: str,
    component: str = None,
    user_id: str = None,
    url: str = None,
    user_agent: str = None,
    extra_data: dict = None
):
    """
    Log frontend errors reported via API endpoint.
    """
    await log_error(
        error_type="frontend",
        message=error_message,
        user_id=user_id,
        request_path=url,
        extra_data={
            "component": component,
            "user_agent": user_agent,
            **(extra_data or {})
        }
    )

async def get_recent_errors(limit: int = 50, include_resolved: bool = False):
    """Get recent errors for admin review"""
    db = get_error_db()
    query = {} if include_resolved else {"resolved": False}
    
    errors = await db.error_logs.find(
        query, 
        {"_id": 0}
    ).sort("timestamp", -1).limit(limit).to_list(limit)
    
    return errors

async def resolve_error(error_id: str, resolution_notes: str = None):
    """Mark an error as resolved"""
    db = get_error_db()
    await db.error_logs.update_one(
        {"_id": error_id},
        {
            "$set": {
                "resolved": True,
                "resolution_notes": resolution_notes,
                "resolved_at": datetime.now(timezone.utc).isoformat()
            }
        }
    )

async def get_error_stats():
    """Get error statistics for dashboard"""
    db = get_error_db()
    
    # Count by severity
    pipeline = [
        {"$group": {
            "_id": "$severity",
            "count": {"$sum": 1}
        }}
    ]
    severity_stats = await db.error_logs.aggregate(pipeline).to_list(10)
    
    # Count by type
    type_pipeline = [
        {"$group": {
            "_id": "$error_type",
            "count": {"$sum": 1}
        }}
    ]
    type_stats = await db.error_logs.aggregate(type_pipeline).to_list(20)
    
    # Unresolved count
    unresolved = await db.error_logs.count_documents({"resolved": False})
    
    # Total count
    total = await db.error_logs.count_documents({})
    
    return {
        "total_errors": total,
        "unresolved": unresolved,
        "by_severity": {item["_id"]: item["count"] for item in severity_stats},
        "by_type": {item["_id"]: item["count"] for item in type_stats}
    }
