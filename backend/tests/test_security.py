from app.core.security import (
    generate_session_token,
    hash_session_token,
)


def test_session_token_generation():
    token = generate_session_token()

    assert isinstance(token, str)
    assert len(token) >= 43


def test_session_tokens_are_unique():
    tokens = {
        generate_session_token()
        for _ in range(100)
    }

    assert len(tokens) == 100


def test_session_token_hash_length():
    token = generate_session_token()
    token_hash = hash_session_token(token)

    assert len(token_hash) == 64
    assert token_hash != token


def test_same_token_produces_same_hash():
    token = generate_session_token()

    assert (
        hash_session_token(token)
        == hash_session_token(token)
    )


def test_different_tokens_produce_different_hashes():
    token_one = generate_session_token()
    token_two = generate_session_token()

    assert (
        hash_session_token(token_one)
        != hash_session_token(token_two)
    )