"""
User/Profile API endpoints (Phase 8).
Backed by SQLite persistence (farmer_profiles + activity stats).
"""

from typing import List, Optional
from fastapi import APIRouter
from pydantic import BaseModel, Field

from app.database import get_profile, upsert_profile, get_activity_summary

router = APIRouter(prefix="/api/profile", tags=["profile"])


class ProfileUpdateRequest(BaseModel):
    name: str = Field(default="Farmer", max_length=120)
    phone: str = Field(default="", max_length=40)
    state: str = Field(default="Andhra Pradesh", max_length=80)
    district: str = Field(default="", max_length=80)
    landSize: str = Field(default="1-5 acres", max_length=60)
    primaryCrops: List[str] = Field(default_factory=list)
    language: str = Field(default="en", pattern="^(en|te)$")
    notifications: bool = True


@router.get("")
async def read_profile(profile_id: Optional[str] = "default"):
    """Get farmer profile and activity summary from SQLite."""
    profile = get_profile(profile_id or "default")
    return {
        "status": "ok",
        "profile": profile,
        "activity": get_activity_summary(),
    }


@router.put("")
async def save_profile(req: ProfileUpdateRequest, profile_id: Optional[str] = "default"):
    """Persist farmer profile updates to SQLite."""
    updated = upsert_profile(req.model_dump(), profile_id=profile_id or "default")
    return {
        "status": "saved",
        "profile": updated,
        "message": "Profile saved to database.",
    }
