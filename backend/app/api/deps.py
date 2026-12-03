from datetime import datetime, timezone
import hmac
import re

from fastapi import Cookie, Depends, Header, HTTPException, Request, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.csrf import verify_csrf_token
from app.core.security import hash_session_token
from app.db.session import get_db
from app.models import User, UserSession


def require_csrf(
    request: Request,
    csrf_cookie: str | None = Cookie(default=None, alias="kb_csrf"),
    csrf_header: str | None = Header(default=None, alias="X-CSRF-Token"),
) -> None:
    settings = get_settings()
    forbidden = HTTPException(status_code=403, detail="CSRF validation failed.")
    if request.headers.get("origin") not in settings.frontend_origins:
        raise forbidden
    if not csrf_cookie or not csrf_header:
        raise forbidden
    if not all(re.fullmatch(r"[0-9a-f]{64}\.[0-9a-f]{64}", token) for token in (csrf_cookie, csrf_header)):
        raise forbidden
    if not hmac.compare_digest(csrf_cookie, csrf_header):
        raise forbidden
    if not verify_csrf_token(csrf_cookie):
        raise forbidden


def get_current_user(
    session_token: str | None = Cookie(default=None, alias="kb_session"),
    db: Session = Depends(get_db),
) -> User:
    unauthorized = HTTPException(status_code=401, detail="Authentication required.")
    if not session_token or not re.fullmatch(r"[A-Za-z0-9_-]{43}", session_token):
        raise unauthorized
    user = db.scalar(
        select(User).join(UserSession, UserSession.user_id == User.id).where(
            UserSession.token_hash == hash_session_token(session_token),
            UserSession.revoked_at.is_(None),
            UserSession.expires_at > datetime.now(timezone.utc),
            User.is_active.is_(True),
        )
    )
    if user is None:
        raise unauthorized
    return user


def require_admin(current_user: User = Depends(get_current_user)) -> User:
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Administrator permission required.")
    return current_user
