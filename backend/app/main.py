"""
AgriBot — AI-Powered Farming Assistant
Main FastAPI Application

This is the entry point for the AgriBot backend API.
"""

import logging
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from app.config import settings
from app.api import chat, crops, disease, weather, market, auth, users
from app.schemas.common import HealthResponse

# Configure logging
logging.basicConfig(
    level=logging.DEBUG if settings.debug else logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
)
logger = logging.getLogger("agribot")


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan events."""
    logger.info("🌾 AgriBot API starting up...")
    logger.info(f"   Frontend URL: {settings.frontend_url}")
    logger.info(f"   Debug mode: {settings.debug}")
    logger.info(f"   LLM API configured: {bool(settings.llm_api_key)}")
    logger.info(f"   Weather API configured: {bool(settings.weather_api_key)}")
    logger.info(f"   Disease inference key configured: {bool(settings.inference_api_key)}")
    logger.info("🚀 AgriBot API is ready!")
    yield
    logger.info("🌾 AgriBot API shutting down...")


# Create FastAPI application
app = FastAPI(
    title="🌾 AgriBot API",
    description="AI-Powered Farming Assistant — Backend API",
    version="1.0.0",
    lifespan=lifespan,
)

# CORS middleware — allow frontend to communicate with backend
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        settings.frontend_url,
        "http://localhost:5173",
        "http://localhost:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include API routers
app.include_router(chat.router)
app.include_router(crops.router)
app.include_router(disease.router)
app.include_router(weather.router)
app.include_router(market.router)
app.include_router(auth.router)
app.include_router(users.router)


STATIC_DIR = Path(__file__).parent.parent / "static"


@app.get("/health", response_model=HealthResponse, tags=["system"])
async def health_check():
    """
    Health check endpoint.
    Returns the API status, version, and service name.
    """
    return HealthResponse()


@app.get("/", tags=["system"])
async def root():
    """Serve built React frontend in container deployments, or API info locally."""
    index_file = STATIC_DIR / "index.html"
    if index_file.is_file():
        return FileResponse(index_file)
    return {
        "name": "🌾 AgriBot API",
        "version": "1.0.0",
        "description": "AI-Powered Farming Assistant",
        "docs": "/docs",
        "health": "/health",
    }


if STATIC_DIR.is_dir():
    assets_dir = STATIC_DIR / "assets"
    if assets_dir.is_dir():
        app.mount("/assets", StaticFiles(directory=assets_dir), name="assets")
    images_dir = STATIC_DIR / "images"
    if images_dir.is_dir():
        app.mount("/images", StaticFiles(directory=images_dir), name="images")

    @app.get("/{full_path:path}", include_in_schema=False)
    async def serve_spa(full_path: str):
        if full_path.startswith(("api/", "docs", "redoc", "openapi.json")):
            raise HTTPException(status_code=404, detail="Not found")
        candidate = (STATIC_DIR / full_path).resolve()
        if candidate.is_file() and STATIC_DIR.resolve() in candidate.parents:
            return FileResponse(candidate)
        return FileResponse(STATIC_DIR / "index.html")


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(
        "app.main:app",
        host=settings.backend_host,
        port=settings.backend_port,
        reload=settings.debug,
    )
