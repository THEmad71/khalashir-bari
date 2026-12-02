
import hashlib
import hmac
import secrets

from app.core.config import get_settings


CSRF_TOKEN_BYTES = 32
CSRF_TOKEN_LENGTH = 64


def generate_csrf_token() -> str:
    """
    Generate a cryptographically secure CSRF token.
    """
    random_token = secrets.token_hex(CSRF_TOKEN_BYTES)

    settings = get_settings()
    secret = settings.csrf_secret_key.get_secret_value()

    signature = hmac.new(
        secret.encode("utf-8"),
        random_token.encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()

    return f"{random_token}.{signature}"


def verify_csrf_token(token: str | None) -> bool:
    """
    Verify a signed CSRF token using HMAC-SHA256.
    """
    if not isinstance(token, str):
        return False

    try:
        random_token, supplied_signature = token.split(".", 1)
    except ValueError:
        return False

    if (
        len(random_token) != CSRF_TOKEN_LENGTH
        or len(supplied_signature) != 64
    ):
        return False

    if not all(
        character in "0123456789abcdef"
        for character in random_token + supplied_signature
    ):
        return False

    settings = get_settings()
    secret = settings.csrf_secret_key.get_secret_value()

    expected_signature = hmac.new(
        secret.encode("utf-8"),
        random_token.encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()

    return hmac.compare_digest(
        supplied_signature,
        expected_signature,
    )
