"""
Common Pydantic schemas used across the application.
"""

from pydantic import BaseModel
from typing import Optional


class HealthResponse(BaseModel):
    """Health check response."""
    status: str = "healthy"
    version: str = "1.0.0"
    service: str = "AgriBot API"


class ErrorResponse(BaseModel):
    """Standard error response."""
    error: str
    detail: Optional[str] = None
    status_code: int = 500


class SuccessResponse(BaseModel):
    """Generic success response."""
    message: str
    success: bool = True
