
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

    project = Project(
        **payload.model_dump(),
        created_by=current_user.id,
    )

    try:

        db.add(project)

        db.commit()

        db.refresh(project)

        return project

    except Exception:

        db.rollback()

        raise


# =========================================
# LIST ALL PROJECTS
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

        for field, value in (
            payload.model_dump().items()
        ):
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

        if payload.status == "completed":

            completion_date = (
                payload.end_date
                or project.end_date
                or datetime.now(TIMEZONE).date()
            )

            if completion_date < project.start_date:

                raise HTTPException(
                    status_code=422,
                    detail=(
                        "Completion date cannot "
                        "be before start date."
                    ),
                )

            project.end_date = completion_date

        else:

            if (
                payload.end_date is not None
                and payload.end_date < project.start_date
            ):

                raise HTTPException(
                    status_code=422,
                    detail=(
                        "End date cannot be "
                        "before start date."
                    ),
                )

            project.end_date = payload.end_date

        project.status = payload.status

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
