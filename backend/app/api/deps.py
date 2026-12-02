
from datetime import datetime, timezone
import hmac

from fastapi import (
    Cookie,
    Depends,
    Header,
    HTTPException,
    Request,
    status,
)
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.csrf import verify_csrf_token
from app.core.security import hash_session_token
from app.db.session import get_db
from app.models import User, UserSession


def require_csrf(
    request: Request,
    csrf_cookie: str | None = Cookie(
        default=None,
        alias="kb_csrf",
    ),
    csrf_header: str | None = Header(
        default=None,
        alias="X-CSRF-Token",
    ),
) -> None:
    """
    Validate CSRF cookie, request header,
    HMAC signature, and trusted browser origin.
    """

    settings = get_settings()

    forbidden = HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail="CSRF validation failed.",
    )

    # Require an explicitly trusted browser origin.
    origin = request.headers.get("origin")

    if (
        not origin
        or origin not in settings.frontend_origins
    ):
        raise forbidden

    # Both cookie and header must be present.
    if not csrf_cookie or not csrf_header:
        raise forbidden

    # Cookie and header must contain identical tokens.
    if not hmac.compare_digest(
        csrf_cookie,
        csrf_header,
    ):
        raise forbidden

    # Verify cryptographic signature.
    if not verify_csrf_token(csrf_cookie):
        raise forbidden


def get_current_user(
    session_token: str | None = Cookie(
        default=None,
        alias="kb_session",
    ),
    db: Session = Depends(get_db),
) -> User:
    """
    Authenticate the current user using
    the server-side session record.
    """

    unauthorized = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Authentication required.",
    )

    if not session_token:
        raise unauthorized

    token_hash = hash_session_token(session_token)

    user_session = db.scalar(
        select(UserSession).where(
            UserSession.token_hash == token_hash
        )
    )

    if user_session is None:
        raise unauthorized

    now = datetime.now(timezone.utc)

    if user_session.revoked_at is not None:
        raise unauthorized

    if user_session.expires_at <= now:
        raise unauthorized

    user = db.get(User, user_session.user_id)

    if user is None or not user.is_active:
        raise unauthorized

    return user


def require_admin(
    current_user: User = Depends(get_current_user),
) -> User:
    """
    Restrict an endpoint to administrators.
    """

    if current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Administrator permission required.",
        )

    return current_user
