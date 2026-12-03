
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.api.deps import require_admin, require_csrf
from app.core.security import hash_password
from app.db.session import get_db
from app.models import User
from app.schemas.auth import UserResponse


router = APIRouter(
    prefix="/volunteers",
    tags=["Volunteers"],
)


class VolunteerCreate(BaseModel):
    model_config = ConfigDict(
        extra="forbid",
        str_strip_whitespace=True,
    )

    full_name: str = Field(
        min_length=2,
        max_length=150,
    )

    username: str = Field(
        min_length=3,
        max_length=50,
    )

    password: str = Field(
        min_length=8,
        max_length=128,
    )


class VolunteerStatusUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    is_active: bool


# =========================================
# CREATE VOLUNTEER
# =========================================

@router.post(
    "",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_csrf)],
)
def create_volunteer(
    payload: VolunteerCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    username = payload.username.lower()
    full_name = payload.full_name

    if len(username) < 3 or len(full_name) < 2:
        raise HTTPException(
            status_code=422,
            detail="Invalid name or username.",
        )

    existing = db.scalar(
        select(User).where(
            User.username == username
        )
    )

    if existing:
        raise HTTPException(
            status_code=409,
            detail="Username already exists.",
        )

    try:
        volunteer = User(
            full_name=full_name,
            username=username,
            password_hash=hash_password(
                payload.password
            ),
            role="volunteer",
            is_active=True,
        )

        db.add(volunteer)
        db.commit()
        db.refresh(volunteer)

        return volunteer

    except IntegrityError:
        db.rollback()

        raise HTTPException(
            status_code=409,
            detail="Username already exists.",
        )

    except Exception:
        db.rollback()
        raise


# =========================================
# LIST VOLUNTEERS
# =========================================

@router.get(
    "",
    response_model=list[UserResponse],
)
def list_volunteers(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    volunteers = db.scalars(
        select(User)
        .where(
            User.role == "volunteer"
        )
        .order_by(
            User.created_at.desc()
        )
    ).all()

    return volunteers


# =========================================
# ACTIVATE / DEACTIVATE VOLUNTEER
# =========================================

@router.patch(
    "/{volunteer_id}/status",
    response_model=UserResponse,
    dependencies=[Depends(require_csrf)],
)
def update_volunteer_status(
    volunteer_id: UUID,
    payload: VolunteerStatusUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    volunteer = db.scalar(
        select(User)
        .where(
            User.id == volunteer_id,
            User.role == "volunteer",
        )
        .with_for_update()
    )

    if volunteer is None:
        raise HTTPException(
            status_code=404,
            detail="Volunteer not found.",
        )

    volunteer.is_active = payload.is_active

    try:
        db.commit()
        db.refresh(volunteer)

        return volunteer

    except Exception:
        db.rollback()
        raise
