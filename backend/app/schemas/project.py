
from datetime import date, datetime
from typing import Literal
from uuid import UUID

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    model_validator,
)


ProjectCategory = Literal[
    "general",
    "education",
    "health",
    "relief",
    "community_development",
    "other",
]


ProjectStatus = Literal[
    "active",
    "completed",
]


# =========================================
# CREATE / UPDATE PROJECT
# =========================================

class ProjectCreate(BaseModel):

    model_config = ConfigDict(
        extra="forbid",
        str_strip_whitespace=True,
    )

    name: str = Field(
        min_length=3,
        max_length=150,
    )

    description: str = Field(
        min_length=5,
        max_length=3000,
    )

    category: ProjectCategory = "general"

    start_date: date

    end_date: date | None = None

    status: ProjectStatus = "active"

    is_public: bool = False

    @model_validator(mode="after")
    def validate_dates(self):

        if (
            self.end_date is not None
            and self.end_date < self.start_date
        ):
            raise ValueError(
                "End date cannot be before start date."
            )

        if (
            self.status == "completed"
            and self.end_date is None
        ):
            raise ValueError(
                "Completed project requires an end date."
            )

        return self


class ProjectUpdate(ProjectCreate):
    pass


# =========================================
# PROJECT RESPONSE
# =========================================

class ProjectResponse(BaseModel):

    model_config = ConfigDict(
        from_attributes=True,
    )

    id: UUID

    name: str

    description: str

    category: ProjectCategory

    start_date: date

    end_date: date | None

    status: ProjectStatus

    is_public: bool

    created_by: UUID

    created_at: datetime

    updated_at: datetime


# =========================================
# PROJECT STATUS UPDATE
# =========================================

class ProjectStatusUpdate(BaseModel):

    model_config = ConfigDict(
        extra="forbid",
    )

    status: ProjectStatus

    end_date: date | None = None


# =========================================
# PROJECT VISIBILITY
# =========================================

class ProjectVisibilityUpdate(BaseModel):

    model_config = ConfigDict(
        extra="forbid",
    )

    is_public: bool


# =========================================
# PUBLIC PROJECT RESPONSE
# =========================================

class PublicProjectResponse(BaseModel):

    model_config = ConfigDict(
        from_attributes=True,
    )

    id: UUID

    name: str

    description: str

    category: ProjectCategory

    start_date: date

    end_date: date | None

    status: ProjectStatus
