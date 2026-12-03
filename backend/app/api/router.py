
from fastapi import APIRouter

from app.api.v1 import (
    auth,
    dashboard,
    donations,
    expenses,
    projects,
    public,
    reports,
    security,
    settings,
    volunteers,
)


api_router = APIRouter()


api_router.include_router(public.router)

api_router.include_router(auth.router)

api_router.include_router(security.router)

api_router.include_router(donations.router)

api_router.include_router(expenses.router)

api_router.include_router(dashboard.router)

api_router.include_router(volunteers.router)

api_router.include_router(reports.router)

api_router.include_router(projects.router)

api_router.include_router(settings.router)
