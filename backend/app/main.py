"""
AgriBot — AI-Powered Farming Assistant
Main FastAPI Application

This is the entry point for the AgriBot backend API.
"""

import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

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


@app.get("/health", response_model=HealthResponse, tags=["system"])
async def health_check():
    """
    Health check endpoint.
    Returns the API status, version, and service name.
    """
    return HealthResponse()


@app.get("/", tags=["system"])
async def root():
    """Root endpoint — API information."""
    return {
        "name": "🌾 AgriBot API",
        "version": "1.0.0",
        "description": "AI-Powered Farming Assistant",
        "docs": "/docs",
        "health": "/health",
    }


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(
        "app.main:app",
        host=settings.backend_host,
        port=settings.backend_port,
        reload=settings.debug,
    )
