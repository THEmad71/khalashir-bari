import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI

from app.api.router import api_router
from app.core.config import get_settings
from app.core.logging import setup_logging
from app.schemas.system import HealthResponse, RootResponse


settings = get_settings()

setup_logging(debug=settings.debug)

logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info(
        "Backend application started | environment=%s | version=%s",
        settings.app_env,
        settings.app_version,
    )

    yield

    logger.info("Backend application stopped")


app = FastAPI(
    title=settings.app_name,
    description=(
        "Backend API for donation management, "
        "financial transparency, and community development."
    ),
    version=settings.app_version,
    debug=settings.debug,
    lifespan=lifespan,
    docs_url="/docs" if settings.docs_enabled else None,
    redoc_url="/redoc" if settings.docs_enabled else None,
    openapi_url=(
        "/openapi.json" if settings.docs_enabled else None
    ),
)


@app.get(
    "/",
    response_model=RootResponse,
    tags=["System"],
)
def root():
    return RootResponse(
        message="Welcome to Khalashir Bari API",
        version=settings.app_version,
    )


@app.get(
    "/health",
    response_model=HealthResponse,
    tags=["System"],
)
def health_check():
    return HealthResponse(
        status="ok",
        service="khalashir-bari-backend",
    )


app.include_router(
    api_router,
    prefix=settings.api_v1_prefix,
)