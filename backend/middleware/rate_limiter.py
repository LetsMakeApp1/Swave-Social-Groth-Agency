# Rate Limiting Middleware for SWAVE API
# Implements moderate rate limits: 30 requests/minute per IP

from slowapi import Limiter
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded
from fastapi import Request
from fastapi.responses import JSONResponse
import logging

logger = logging.getLogger(__name__)

# Create limiter instance with IP-based key
limiter = Limiter(key_func=get_remote_address)

# Rate limit configurations
RATE_LIMITS = {
    "default": "30/minute",          # Default rate limit
    "auth": "30/minute",             # Auth endpoints (login, register, etc.)
    "quiz": "30/minute",             # Quiz submission
    "public": "30/minute",           # Other public endpoints
    "sensitive": "10/minute",        # Password reset, etc.
}

async def rate_limit_exceeded_handler(request: Request, exc: RateLimitExceeded) -> JSONResponse:
    """Custom handler for rate limit exceeded errors"""
    client_ip = get_remote_address(request)
    logger.warning(f"Rate limit exceeded for IP: {client_ip} on {request.url.path}")
    
    return JSONResponse(
        status_code=429,
        content={
            "error": "Rate limit exceeded",
            "detail": "Too many requests. Please try again later.",
            "retry_after": "60 seconds"
        },
        headers={
            "Retry-After": "60",
            "X-RateLimit-Limit": str(exc.detail),
        }
    )

# Decorator functions for easy use in routes
def rate_limit_auth(func):
    """Rate limit for authentication endpoints"""
    return limiter.limit(RATE_LIMITS["auth"])(func)

def rate_limit_quiz(func):
    """Rate limit for quiz endpoints"""
    return limiter.limit(RATE_LIMITS["quiz"])(func)

def rate_limit_public(func):
    """Rate limit for public endpoints"""
    return limiter.limit(RATE_LIMITS["public"])(func)

def rate_limit_sensitive(func):
    """Rate limit for sensitive endpoints (password reset)"""
    return limiter.limit(RATE_LIMITS["sensitive"])(func)
