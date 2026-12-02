from typing import Literal

from pydantic import BaseModel


class RootResponse(BaseModel):
    message: str
    version: str


class HealthResponse(BaseModel):
    status: Literal["ok"]
    service: str


class OrganizationResponse(BaseModel):
    name_bn: str
    name_en: str


class ReadinessResponse(BaseModel):
    status: Literal["ready", "not_ready"]
    database: Literal["connected", "unavailable"]