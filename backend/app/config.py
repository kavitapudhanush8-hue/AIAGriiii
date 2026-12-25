"""
AgriBot Backend Configuration

Loads environment variables and provides typed configuration
for all application services.
"""

from pydantic_settings import BaseSettings
from typing import Optional


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""

    # Server
    backend_host: str = "0.0.0.0"
    backend_port: int = 8000
    frontend_url: str = "http://localhost:5173"
    debug: bool = True

    # API Keys
    llm_api_key: Optional[str] = None
    llm_model: str = "openai/gpt-oss-20b"
    embedding_api_key: Optional[str] = None
    weather_api_key: Optional[str] = None
    inference_api_key: Optional[str] = None
    disease_model_url: Optional[str] = None
    market_api_key: Optional[str] = None

    # App Environment
    environment: str = "development"

    # Database
    database_url: str = "sqlite:///./agribot.db"

    # Security
    secret_key: str = "change-this-to-a-random-secret-key"
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 60

    # Speech
    speech_api_key: Optional[str] = None

    model_config = {
        "env_file": ".env",
        "env_file_encoding": "utf-8",
        "case_sensitive": False,
        "extra": "ignore",
    }


# Singleton settings instance
settings = Settings()
