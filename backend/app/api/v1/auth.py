
from datetime import datetime, timedelta, timezone

from fastapi import (
    APIRouter,
    Cookie,
    Depends,
    HTTPException,
    Response,
    status,
)
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.security import (
    generate_session_token,
    hash_password,
    hash_session_token,
    password_hash_needs_rehash,
    verify_password,
)
from app.db.session import get_db
from app.models import User, UserSession
from app.schemas.auth import LoginRequest, UserResponse
from app.api.deps import get_current_user, require_csrf


router = APIRouter(
    prefix="/auth",
    tags=["Authentication"],
)

settings = get_settings()

SESSION_COOKIE_NAME = "kb_session"
SESSION_DURATION_DAYS = 7


def set_session_cookie(
    response: Response,
    token: str,
) -> None:
    response.set_cookie(
        key=SESSION_COOKIE_NAME,
        value=token,
        max_age=SESSION_DURATION_DAYS * 24 * 60 * 60,
        httponly=True,
        secure=settings.app_env == "production",
        samesite="lax",
        path="/",
    )


def clear_session_cookie(response: Response) -> None:
    response.delete_cookie(
        key=SESSION_COOKIE_NAME,
        path="/",
        secure=settings.app_env == "production",
        httponly=True,
        samesite="lax",
    )


@router.post(
    "/login",
    response_model=UserResponse,
)
def login(
    payload: LoginRequest,
    response: Response,
    csrf_check: None = Depends(require_csrf),
    db: Session = Depends(get_db),
):
    username = payload.username.strip().lower()

    user = db.scalar(
        select(User).where(User.username == username)
    )

    if (
        user is None
        or not user.is_active
        or not verify_password(
            payload.password,
            user.password_hash,
        )
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid username or password.",
        )

    now = datetime.now(timezone.utc)

    token = generate_session_token()
    token_hash = hash_session_token(token)

    try:
        if password_hash_needs_rehash(user.password_hash):
            user.password_hash = hash_password(
                payload.password
            )

        user.last_login_at = now

        db.add(
            UserSession(
                user_id=user.id,
                token_hash=token_hash,
                expires_at=now + timedelta(
                    days=SESSION_DURATION_DAYS
                ),
            )
        )

        db.commit()

    except Exception:
        db.rollback()
        raise

    set_session_cookie(response, token)

    return user


@router.get(
    "/me",
    response_model=UserResponse,
)
def get_me(
    current_user: User = Depends(get_current_user),
):
    return current_user


@router.post(
    "/logout",
    status_code=status.HTTP_204_NO_CONTENT,
)
def logout(
    response: Response,
    csrf_check: None = Depends(require_csrf),
    session_token: str | None = Cookie(
        default=None,
        alias=SESSION_COOKIE_NAME,
    ),
    db: Session = Depends(get_db),
) -> None:

    if session_token:
        token_hash = hash_session_token(session_token)

        session = db.scalar(
            select(UserSession).where(
                UserSession.token_hash == token_hash
            )
        )

        if session is not None and session.revoked_at is None:
            session.revoked_at = datetime.now(timezone.utc)

            try:
                db.commit()
            except Exception:
                db.rollback()
                raise

    clear_session_cookie(response)

    # FastAPI will generate HTTP 204 No Content.
    # Do not return the injected Response object.
    return None
