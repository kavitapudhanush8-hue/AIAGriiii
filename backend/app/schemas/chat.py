"""
Chat-related Pydantic schemas.
"""

from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime


class ChatMessage(BaseModel):
    """A single chat message."""
    role: str = Field(..., description="Message role: 'user' or 'assistant'")
    content: str = Field(..., description="Message content")
    timestamp: Optional[str] = None
    sources: Optional[List[str]] = None


class ChatRequest(BaseModel):
    """Chat request from frontend."""
    message: str = Field(..., min_length=1, max_length=2000, description="User message")
    conversation_id: Optional[str] = None
    language: str = Field(default="auto", description="Language code: 'auto', 'en', 'hi', 'te', or 'tenglish'")


class ChatResponse(BaseModel):
    """Chat response to frontend."""
    response: str = Field(..., description="Assistant response")
    conversation_id: str
    sources: Optional[List[str]] = None
    intent: Optional[str] = None
    language: str = "en"
    timestamp: str = Field(default_factory=lambda: datetime.now().isoformat())
