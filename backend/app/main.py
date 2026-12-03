import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request, Response, status
from fastapi.middleware.cors import CORSMiddleware

from app.api.router import api_router
from app.core.config import get_settings
from app.core.logging import setup_logging
from app.db.health import is_database_ready
from app.db.session import engine
from app.schemas.system import HealthResponse, ReadinessResponse, RootResponse

settings = get_settings()
production = settings.app_env == "production"
setup_logging(debug=settings.debug and not production)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Backend application started | environment=%s | version=%s", settings.app_env, settings.app_version)
    try:
        yield
    finally:
        engine.dispose()
        logger.info("Backend application stopped")


show_docs = settings.docs_enabled and not production
app = FastAPI(title=settings.app_name,
    description="Backend API for donation management, financial transparency, and community development.",
    version=settings.app_version, debug=settings.debug and not production,
    lifespan=lifespan, docs_url="/docs" if show_docs else None,
    redoc_url="/redoc" if show_docs else None,
    openapi_url="/openapi.json" if show_docs else None)

app.add_middleware(CORSMiddleware, allow_origins=settings.frontend_origins,
    allow_credentials=True, allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Accept", "Content-Type", "X-CSRF-Token"], max_age=600)


@app.middleware("http")
async def security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "no-referrer"
    if request.url.path.startswith(settings.api_v1_prefix + "/"):
        response.headers["Cache-Control"] = "no-store"
    if production:
        response.headers["Strict-Transport-Security"] = "max-age=31536000"
    return response


@app.get("/", response_model=RootResponse, tags=["System"])
def root():
    return RootResponse(message="Welcome to Khalashir Bari API", version=settings.app_version)


@app.get("/health", response_model=HealthResponse, tags=["System"])
def health_check():
    return HealthResponse(status="ok", service="khalashir-bari-backend")


@app.get("/ready", response_model=ReadinessResponse,
         responses={503: {"model": ReadinessResponse, "description": "Database unavailable"}}, tags=["System"])
def readiness_check(response: Response):
    if is_database_ready():
        return ReadinessResponse(status="ready", database="connected")
    response.status_code = status.HTTP_503_SERVICE_UNAVAILABLE
    return ReadinessResponse(status="not_ready", database="unavailable")


app.include_router(api_router, prefix=settings.api_v1_prefix)
