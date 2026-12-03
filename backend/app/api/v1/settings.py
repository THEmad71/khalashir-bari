
from datetime import datetime, timezone

from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    Response,
)

from sqlalchemy import select, update
from sqlalchemy.orm import Session

from app.api.deps import (
    require_admin,
    require_csrf,
)

from app.core.config import get_settings

from app.core.security import (
    hash_password,
    verify_password,
)

from app.db.session import get_db

from app.models import (
    OrganizationSettings,
    User,
    UserSession,
)

from app.schemas.settings import (
    OrganizationSettingsUpdate,
    OrganizationSettingsResponse,
    ChangePasswordRequest,
)


router = APIRouter(
    prefix="/settings",
    tags=["Settings"],
)


# =========================================
# FIND ORGANIZATION SETTINGS
# =========================================

def find_settings(
    db: Session,
    *,
    lock: bool = False,
) -> OrganizationSettings:

    statement = select(
        OrganizationSettings
    ).where(
        OrganizationSettings.id == 1
    )

    if lock:

        statement = (
            statement.with_for_update()
            .execution_options(
                populate_existing=True
            )
        )

    settings = db.scalar(statement)

    if settings is None:

        raise HTTPException(
            status_code=503,
            detail=(
                "Organization settings have "
                "not been initialized."
            ),
        )

    return settings


# =========================================
# GET ORGANIZATION SETTINGS
# =========================================

@router.get(
    "",
    response_model=OrganizationSettingsResponse,
)
def read_organization_settings(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin),
):

    return find_settings(db)


# =========================================
# UPDATE ORGANIZATION SETTINGS
# =========================================

@router.put(
    "",
    response_model=OrganizationSettingsResponse,
    dependencies=[Depends(require_csrf)],
)
def update_organization_settings(
    payload: OrganizationSettingsUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin),
):

    try:

        settings = find_settings(
            db,
            lock=True,
        )

        for field, value in (
            payload.model_dump().items()
        ):

            setattr(
                settings,
                field,
                value,
            )

        db.commit()

        db.refresh(settings)

        return settings

    except Exception:

        db.rollback()

        raise


# =========================================
# CHANGE ADMIN PASSWORD
# =========================================
#
# CURRENT STATUS: DISABLED
#
# Password management is currently handled
# manually by the system administrator.
#
# Technical Support:
# Amad Uddin Osama
# WhatsApp: 01994423188
#
# The function below is preserved for future use.
#
# To enable password change in the future:
# 1. Complete security testing.
# 2. Uncomment the router decorator.
# 3. Restore the frontend password change UI.
#
# =========================================


# @router.post(
#     "/change-password",
#     dependencies=[Depends(require_csrf)],
# )

def change_password(
    payload: ChangePasswordRequest,
    response: Response,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin),
):

    try:

        user = db.scalar(

            select(User)

            .where(
                User.id == current_user.id,
                User.is_active.is_(True),
            )

            .with_for_update()

            .execution_options(
                populate_existing=True
            )

        )

        if user is None:

            raise HTTPException(
                status_code=404,
                detail="User not found.",
            )

        if not verify_password(
            payload.current_password,
            user.password_hash,
        ):

            raise HTTPException(
                status_code=400,
                detail="Current password is incorrect.",
            )

        user.password_hash = hash_password(
            payload.new_password
        )

        # Revoke all existing sessions.

        db.execute(

            update(UserSession)

            .where(
                UserSession.user_id == user.id,
                UserSession.revoked_at.is_(None),
            )

            .values(
                revoked_at=datetime.now(timezone.utc)
            )

        )

        db.commit()

        settings = get_settings()

        response.delete_cookie(
            key=settings.session_cookie_name,
            path="/",
            httponly=True,
            secure=(
                settings.app_env == "production"
            ),
            samesite="lax",
        )

        response.delete_cookie(
            key=settings.csrf_cookie_name,
            path="/",
            httponly=True,
            secure=(
                settings.app_env == "production"
            ),
            samesite="lax",
        )

        response.headers["Cache-Control"] = "no-store"

        return {
            "success": True,
            "message": (
                "Password changed successfully. "
                "Please log in again."
            ),
        }

    except Exception:

        db.rollback()

        raise
