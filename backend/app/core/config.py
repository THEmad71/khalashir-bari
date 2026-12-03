
from functools import lru_cache
from pathlib import Path
from typing import Literal

from pydantic import SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict


BASE_DIR = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    app_name: str = "Khalashir Bari Development Organization API"
    app_version: str = "0.1.0"

    app_env: Literal["development", "testing", "production"] = (
        "development"
    )

    debug: bool = False
    docs_enabled: bool = True

    financial_posting_enabled: bool = False
    api_v1_prefix: str = "/api/v1"
    timezone: str = "Asia/Dhaka"

    # Database configuration
    database_url: SecretStr
    database_direct_url: SecretStr

    database_echo: bool = False
    database_pool_size: int = 5
    database_max_overflow: int = 5
    database_pool_timeout: int = 30
    database_pool_recycle: int = 300

    # Security configuration
    csrf_secret_key: SecretStr
    frontend_origins: list[str] = [
        "http://localhost:3000"
    ]

    session_cookie_name: str = "kb_session"
    csrf_cookie_name: str = "kb_csrf"
    csrf_header_name: str = "X-CSRF-Token"

    model_config = SettingsConfigDict(
        env_file=BASE_DIR / ".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="forbid",
    )


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    return Settings()
