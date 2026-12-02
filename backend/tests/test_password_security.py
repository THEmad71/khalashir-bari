
import pytest

from app.core.security import (
    hash_password,
    verify_password,
    password_hash_needs_rehash,
)


def test_password_hash_generation():
    password = "TestPassword!2026"

    hashed = hash_password(password)

    assert hashed.startswith("$argon2id$")
    assert hashed != password


def test_password_verification_success():
    password = "TestPassword!2026"

    hashed = hash_password(password)

    assert verify_password(password, hashed) is True


def test_password_verification_failure():
    hashed = hash_password("CorrectPassword!2026")

    assert verify_password(
        "WrongPassword!2026",
        hashed,
    ) is False


def test_password_hash_uses_unique_salt():
    password = "TestPassword!2026"

    hash_one = hash_password(password)
    hash_two = hash_password(password)

    assert hash_one != hash_two

    assert verify_password(password, hash_one)
    assert verify_password(password, hash_two)


def test_invalid_hash_rejected():
    assert verify_password(
        "TestPassword!2026",
        "invalid-hash",
    ) is False


def test_empty_password_rejected():
    with pytest.raises(ValueError):
        hash_password("")


def test_password_hash_rehash_check():
    hashed = hash_password("TestPassword!2026")

    assert password_hash_needs_rehash(hashed) is False


def test_invalid_hash_needs_rehash():
    assert password_hash_needs_rehash("invalid-hash") is True
