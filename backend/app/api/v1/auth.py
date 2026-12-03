from datetime import datetime, timedelta, timezone
import secrets
from functools import lru_cache

from fastapi import APIRouter, Cookie, Depends, HTTPException, Response, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.security import (
    generate_session_token, hash_password, hash_session_token,
    password_hash_needs_rehash, verify_password,
)
from app.core.login_guard import reserve_login_attempt, login_slots
from app.db.session import get_db
from app.models import User, UserSession
from app.schemas.auth import LoginRequest, UserResponse
from app.api.deps import get_current_user, require_csrf

router = APIRouter(prefix="/auth", tags=["Authentication"])
settings = get_settings()
SESSION_COOKIE_NAME = "kb_session"
SESSION_DURATION_DAYS = 7


@lru_cache(maxsize=1)
def dummy_password_hash() -> str:
    return hash_password(secrets.token_urlsafe(32))


def set_session_cookie(response: Response, token: str) -> None:
    response.set_cookie(key=SESSION_COOKIE_NAME, value=token,
        max_age=SESSION_DURATION_DAYS * 86400, httponly=True,
        secure=settings.app_env == "production", samesite="lax", path="/")


def clear_session_cookie(response: Response) -> None:
    response.delete_cookie(key=SESSION_COOKIE_NAME, path="/",
        secure=settings.app_env == "production", httponly=True, samesite="lax")


@router.post("/login", response_model=UserResponse)
def login(payload: LoginRequest, response: Response,
          csrf_check: None = Depends(require_csrf), db: Session = Depends(get_db)):
    username = payload.username.strip().lower()
    if settings.app_env != "testing":
        reserve_login_attempt(username)
    if not login_slots.acquire(blocking=False):
        raise HTTPException(status_code=429, detail="Login is busy. Try again shortly.", headers={"Retry-After": "2"})
    try:
        user = db.scalar(select(User).where(User.username == username))
        active = user is not None and user.is_active
        password_hash = user.password_hash if active else dummy_password_hash()
        valid = verify_password(payload.password, password_hash)
        if not active or not valid:
            raise HTTPException(status_code=401, detail="Invalid username or password.")
        # Re-read under lock to prevent issuing a session after a concurrent
        # password change or deactivation.
        user = db.scalar(select(User).where(User.id == user.id).with_for_update().execution_options(populate_existing=True))
        if user is None or not user.is_active or user.password_hash != password_hash:
            raise HTTPException(status_code=401, detail="Invalid username or password.")
        now = datetime.now(timezone.utc)
        token = generate_session_token()
        if password_hash_needs_rehash(user.password_hash):
            user.password_hash = hash_password(payload.password)
        user.last_login_at = now
        db.add(UserSession(user_id=user.id, token_hash=hash_session_token(token),
                           expires_at=now + timedelta(days=SESSION_DURATION_DAYS)))
        db.commit()
        set_session_cookie(response, token)
        return user
    except Exception:
        db.rollback()
        raise
    finally:
        login_slots.release()


@router.get("/me", response_model=UserResponse)
def get_me(current_user: User = Depends(get_current_user)):
    return current_user


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
def logout(response: Response, csrf_check: None = Depends(require_csrf),
           session_token: str | None = Cookie(default=None, alias=SESSION_COOKIE_NAME),
           db: Session = Depends(get_db)) -> None:
    if session_token:
        session = db.scalar(select(UserSession).where(UserSession.token_hash == hash_session_token(session_token)).with_for_update())
        if session is not None and session.revoked_at is None:
            session.revoked_at = datetime.now(timezone.utc)
            try:
                db.commit()
            except Exception:
                db.rollback()
                raise
    clear_session_cookie(response)
    return None
