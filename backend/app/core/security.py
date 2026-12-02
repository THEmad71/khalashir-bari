
import hashlib
import secrets

from argon2 import PasswordHasher
from argon2.exceptions import (
    InvalidHashError,
    VerificationError,
)


# -----------------------------------------
# Argon2id Password Hasher
# -----------------------------------------

password_hasher = PasswordHasher(
    time_cost=3,
    memory_cost=65536,
    parallelism=4,
    hash_len=32,
    salt_len=16,
)


def hash_password(password: str) -> str:
    """
    Hash a plain-text password using Argon2id.
    """

    if not isinstance(password, str) or not password:
        raise ValueError("Password cannot be empty.")

    return password_hasher.hash(password)


def verify_password(
    plain_password: str,
    hashed_password: str,
) -> bool:
    """
    Verify a password against its Argon2id hash.
    """

    if not isinstance(plain_password, str):
        return False

    if not isinstance(hashed_password, str):
        return False

    try:
        return password_hasher.verify(
            hashed_password,
            plain_password,
        )

    except (VerificationError, InvalidHashError):
        return False


def password_hash_needs_rehash(
    hashed_password: str,
) -> bool:
    """
    Check whether an existing hash needs updating.
    """

    try:
        return password_hasher.check_needs_rehash(
            hashed_password
        )

    except (VerificationError, InvalidHashError):
        return True


# -----------------------------------------
# Session Token Utilities
# -----------------------------------------

def generate_session_token() -> str:
    return secrets.token_urlsafe(32)


def hash_session_token(token: str) -> str:
    return hashlib.sha256(
        token.encode("utf-8")
    ).hexdigest()
