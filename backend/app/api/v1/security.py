
from fastapi import APIRouter, Response

from app.core.config import get_settings
from app.core.csrf import generate_csrf_token


router = APIRouter(
    prefix="/security",
    tags=["Security"],
)

settings = get_settings()


@router.get("/csrf")
def get_csrf_token(response: Response) -> dict[str, str]:
    """
    Generate a signed CSRF token and set it
    as a secure browser cookie.
    """

    token = generate_csrf_token()

    response.set_cookie(
        key=settings.csrf_cookie_name,
        value=token,
        max_age=60 * 60 * 2,
        httponly=True,
        secure=settings.app_env == "production",
        samesite="lax",
        path="/",
    )

    response.headers["Cache-Control"] = "no-store"
    response.headers["Pragma"] = "no-cache"

    return {
        "csrf_token": token,
    }
