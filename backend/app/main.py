
import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, Response, status
from fastapi.middleware.cors import CORSMiddleware

from app.api.router import api_router
from app.core.config import get_settings
from app.core.logging import setup_logging
from app.db.health import is_database_ready
from app.db.session import engine
from app.schemas.system import (
    HealthResponse,
    ReadinessResponse,
    RootResponse,
)


# =========================================
# Application Configuration
# =========================================

settings = get_settings()

setup_logging(debug=settings.debug)

logger = logging.getLogger(__name__)


# =========================================
# Application Lifespan
# =========================================

@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info(
        "Backend application started | environment=%s | version=%s",
        settings.app_env,
        settings.app_version,
    )

    try:
        yield

    finally:
        engine.dispose()

        logger.info(
            "Backend application stopped"
        )


# =========================================
# FastAPI Application
# =========================================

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
        "/openapi.json"
        if settings.docs_enabled
        else None
    ),
)


# =========================================
# CORS Security Configuration
# =========================================

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.frontend_origins,
    allow_credentials=True,
    allow_methods=[
        "GET",
        "POST",
        "PUT",
        "PATCH",
        "DELETE",
        "OPTIONS",
    ],
    allow_headers=[
        "Accept",
        "Content-Type",
        "X-CSRF-Token",
    ],
    max_age=600,
)


# =========================================
# System Endpoints
# =========================================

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


@app.get(
    "/ready",
    response_model=ReadinessResponse,
    responses={
        503: {
            "model": ReadinessResponse,
            "description": "Database unavailable",
        }
    },
    tags=["System"],
)
def readiness_check(response: Response):
    if is_database_ready():
        return ReadinessResponse(
            status="ready",
            database="connected",
        )

    response.status_code = (
        status.HTTP_503_SERVICE_UNAVAILABLE
    )

    return ReadinessResponse(
        status="not_ready",
        database="unavailable",
    )


# =========================================
# API Router Registration
# =========================================

app.include_router(
    api_router,
    prefix=settings.api_v1_prefix,
)
