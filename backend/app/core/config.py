from functools import lru_cache
from pathlib import Path
from typing import Literal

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

    api_v1_prefix: str = "/api/v1"
    timezone: str = "Asia/Dhaka"

    model_config = SettingsConfigDict(
        env_file=BASE_DIR / ".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="forbid",
    )


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    return Settings()