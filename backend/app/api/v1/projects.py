
from datetime import datetime
from uuid import UUID
from zoneinfo import ZoneInfo

from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    status,
)

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import (
    require_admin,
    require_csrf,
)

from app.db.session import get_db

from app.models import (
    Project,
    User,
)

from app.schemas.project import (
    ProjectCreate,
    ProjectUpdate,
    ProjectResponse,
    ProjectStatusUpdate,
    ProjectVisibilityUpdate,
    PublicProjectResponse,
)


router = APIRouter(
    prefix="/projects",
    tags=["Projects"],
)


TIMEZONE = ZoneInfo("Asia/Dhaka")


# =========================================
# COMPLETION DETAILS VALIDATION
# =========================================

def normalize_completion_details(
    value: str | None,
) -> str | None:

    if value is None:
        return None

    value = value.strip()

    return value or None


def validate_completed_project(
    *,
    project_status: str,
    completion_details: str | None,
    start_date,
    end_date,
):
    if project_status != "completed":
        return

    if end_date is None:
        raise HTTPException(
            status_code=422,
            detail=(
                "Completed project requires "
                "a completion date."
            ),
        )

    if end_date < start_date:
        raise HTTPException(
            status_code=422,
            detail=(
                "Completion date cannot "
                "be before start date."
            ),
        )

    if (
        completion_details is None
        or len(completion_details.strip()) < 5
    ):
        raise HTTPException(
            status_code=422,
            detail=(
                "Completion details are required "
                "before completing a project."
            ),
        )


# =========================================
# FIND PROJECT
# =========================================

def find_project(
    db: Session,
    project_id: UUID,
    *,
    lock: bool = False,
) -> Project:

    statement = select(Project).where(
        Project.id == project_id
    )

    if lock:
        statement = (
            statement.with_for_update()
            .execution_options(
                populate_existing=True
            )
        )

    project = db.scalar(statement)

    if project is None:
        raise HTTPException(
            status_code=404,
            detail="Project not found.",
        )

    return project


# =========================================
# CREATE PROJECT
# =========================================

@router.post(
    "",
    response_model=ProjectResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_csrf)],
)
def create_project(
    payload: ProjectCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin),
):

    try:

        data = payload.model_dump()

        data["completion_details"] = (
            normalize_completion_details(
                data.get("completion_details")
            )
        )

        validate_completed_project(
            project_status=data["status"],
            completion_details=data["completion_details"],
            start_date=data["start_date"],
            end_date=data["end_date"],
        )

        project = Project(
            **data,
            created_by=current_user.id,
        )

        db.add(project)

        db.commit()

        db.refresh(project)

        return project

    except Exception:

        db.rollback()

        raise


# =========================================
# LIST ALL PROJECTS (ADMIN)
# =========================================

@router.get(
    "",
    response_model=list[ProjectResponse],
)
def list_projects(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin),
):

    projects = db.scalars(
        select(Project)
        .order_by(
            Project.created_at.desc(),
            Project.id.desc(),
        )
    ).all()

    return projects


# =========================================
# PUBLIC PROJECTS
# =========================================

@router.get(
    "/public",
    response_model=list[PublicProjectResponse],
)
def list_public_projects(
    db: Session = Depends(get_db),
):

    projects = db.scalars(
        select(Project)
        .where(
            Project.is_public.is_(True)
        )
        .order_by(
            Project.start_date.desc(),
            Project.id.desc(),
        )
    ).all()

    return projects


# =========================================
# GET SINGLE PROJECT
# =========================================

@router.get(
    "/{project_id}",
    response_model=ProjectResponse,
)
def get_project(
    project_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin),
):

    return find_project(
        db,
        project_id,
    )


# =========================================
# UPDATE PROJECT
# =========================================

@router.put(
    "/{project_id}",
    response_model=ProjectResponse,
    dependencies=[Depends(require_csrf)],
)
def update_project(
    project_id: UUID,
    payload: ProjectUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin),
):

    try:

        project = find_project(
            db,
            project_id,
            lock=True,
        )

        # Keep existing completion details
        # when the field is not provided.

        data = payload.model_dump(
            exclude_unset=True
        )

        if "completion_details" in payload.model_fields_set:

            data["completion_details"] = (
                normalize_completion_details(
                    payload.completion_details
                )
            )

        else:

            data["completion_details"] = (
                project.completion_details
            )

        # Validate the resulting project state.

        resulting_status = data.get(
            "status",
            project.status,
        )

        resulting_start_date = data.get(
            "start_date",
            project.start_date,
        )

        resulting_end_date = data.get(
            "end_date",
            project.end_date,
        )

        resulting_details = data.get(
            "completion_details",
            project.completion_details,
        )

        validate_completed_project(
            project_status=resulting_status,
            completion_details=resulting_details,
            start_date=resulting_start_date,
            end_date=resulting_end_date,
        )

        # Apply updates.

        for field, value in data.items():

            setattr(
                project,
                field,
                value,
            )

        db.commit()

        db.refresh(project)

        return project

    except Exception:

        db.rollback()

        raise


# =========================================
# UPDATE PROJECT STATUS
# =========================================

@router.patch(
    "/{project_id}/status",
    response_model=ProjectResponse,
    dependencies=[Depends(require_csrf)],
)
def update_project_status(
    project_id: UUID,
    payload: ProjectStatusUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin),
):

    try:

        project = find_project(
            db,
            project_id,
            lock=True,
        )

        # Preserve existing completion details.

        if "completion_details" in payload.model_fields_set:

            completion_details = (
                normalize_completion_details(
                    payload.completion_details
                )
            )

        else:

            completion_details = (
                project.completion_details
            )

        # Determine completion date.

        if payload.status == "completed":

            completion_date = (
                payload.end_date
                or project.end_date
                or datetime.now(TIMEZONE).date()
            )

        else:

            completion_date = payload.end_date

        # Validate resulting project state.

        validate_completed_project(
            project_status=payload.status,
            completion_details=completion_details,
            start_date=project.start_date,
            end_date=completion_date,
        )

        project.status = payload.status

        project.end_date = completion_date

        project.completion_details = (
            completion_details
        )

        db.commit()

        db.refresh(project)

        return project

    except Exception:

        db.rollback()

        raise


# =========================================
# PUBLISH / UNPUBLISH PROJECT
# =========================================

@router.patch(
    "/{project_id}/visibility",
    response_model=ProjectResponse,
    dependencies=[Depends(require_csrf)],
)
def update_project_visibility(
    project_id: UUID,
    payload: ProjectVisibilityUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin),
):

    try:

        project = find_project(
            db,
            project_id,
            lock=True,
        )

        project.is_public = payload.is_public

        db.commit()

        db.refresh(project)

        return project

    except Exception:

        db.rollback()

        raise
