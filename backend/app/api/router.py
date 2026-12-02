
from fastapi import APIRouter

from app.api.v1 import (
    auth,
    donations,
    public,
    security,
)


api_router = APIRouter()

api_router.include_router(public.router)
api_router.include_router(auth.router)
api_router.include_router(security.router)
api_router.include_router(donations.router)
