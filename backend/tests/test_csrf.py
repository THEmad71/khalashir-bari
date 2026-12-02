
from app.core.csrf import (
    generate_csrf_token,
    verify_csrf_token,
)


def test_csrf_token_generation():
    token = generate_csrf_token()

    assert isinstance(token, str)
    assert "." in token


def test_csrf_token_verification():
    token = generate_csrf_token()

    assert verify_csrf_token(token) is True


def test_csrf_tokens_are_unique():
    token_one = generate_csrf_token()
    token_two = generate_csrf_token()

    assert token_one != token_two


def test_invalid_csrf_token_rejected():
    assert verify_csrf_token("invalid-token") is False


def test_modified_csrf_token_rejected():
    token = generate_csrf_token()

    modified_token = token[:-1] + (
        "0" if token[-1] != "0" else "1"
    )

    assert verify_csrf_token(modified_token) is False


def test_missing_csrf_token_rejected():
    assert verify_csrf_token(None) is False
