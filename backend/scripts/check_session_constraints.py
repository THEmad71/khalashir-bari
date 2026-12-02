
import hashlib
from datetime import datetime, timedelta, timezone
from uuid import uuid4

from sqlalchemy import insert, select
from sqlalchemy.exc import DBAPIError

from app.db.session import SessionLocal
from app.models import User, UserSession


def expect_constraint_error(
    db,
    label,
    expected_constraint,
    sqlstate,
    **values,
):
    try:
        with db.begin_nested():
            db.execute(
                insert(UserSession).values(**values)
            )

    except DBAPIError as exc:
        details = getattr(exc.orig, "args", ())

        error_data = (
            details[0]
            if details and isinstance(details[0], dict)
            else {}
        )

        actual_state = error_data.get("C")
        actual_constraint = error_data.get("n")

        if (
            actual_state != sqlstate
            or actual_constraint != expected_constraint
        ):
            raise AssertionError(
                f"{label}: Unexpected database error. "
                f"SQLSTATE={actual_state}, "
                f"constraint={actual_constraint}"
            ) from exc

        print(f"PASS: {label}")
        return

    raise AssertionError(f"FAIL: {label}")


def main():
    username = f"session_test_{uuid4().hex[:10]}"

    now = datetime.now(timezone.utc)

    token = uuid4().hex + uuid4().hex
    token_hash = hashlib.sha256(
        token.encode("utf-8")
    ).hexdigest()

    base_values = {
        "user_id": None,
        "token_hash": token_hash,
        "created_at": now,
        "expires_at": now + timedelta(days=1),
        "last_seen_at": now,
        "revoked_at": None,
    }

    with SessionLocal() as db:
        try:
            # Create temporary user.
            user = User(
                full_name="Session Test User",
                username=username,
                password_hash="TEST_ONLY_NOT_A_REAL_HASH",
                role="volunteer",
                is_active=False,
            )

            db.add(user)
            db.flush()

            base_values["user_id"] = user.id

            # 1. Valid session.
            session = UserSession(**base_values)

            db.add(session)
            db.flush()

            assert session.id is not None

            print("PASS: Valid session insertion")
            print("PASS: Session UUID generation")

            # 2. Session retrieval.
            saved = db.scalar(
                select(UserSession).where(
                    UserSession.token_hash == token_hash
                )
            )

            assert saved is not None
            print("PASS: Session retrieval")

            # 3. Duplicate token hash.
            expect_constraint_error(
                db,
                "Duplicate token hash rejected",
                "uq_sessions_token_hash",
                "23505",
                **base_values,
            )

            # 4. Invalid user foreign key.
            expect_constraint_error(
                db,
                "Invalid user ID rejected",
                "fk_sessions_user_id_users",
                "23503",
                **{
                    **base_values,
                    "user_id": uuid4(),
                    "token_hash": hashlib.sha256(
                        uuid4().bytes
                    ).hexdigest(),
                },
            )

            # 5. Invalid token hash length.
            expect_constraint_error(
                db,
                "Invalid token hash length rejected",
                "ck_sessions_valid_token_hash_length",
                "23514",
                **{
                    **base_values,
                    "token_hash": "invalid",
                },
            )

            # 6. Invalid expiration.
            expect_constraint_error(
                db,
                "Invalid expiration rejected",
                "ck_sessions_valid_expiration",
                "23514",
                **{
                    **base_values,
                    "token_hash": hashlib.sha256(
                        uuid4().bytes
                    ).hexdigest(),
                    "expires_at": now - timedelta(days=1),
                },
            )

            # 7. Invalid revocation time.
            expect_constraint_error(
                db,
                "Invalid revocation time rejected",
                "ck_sessions_valid_revocation_time",
                "23514",
                **{
                    **base_values,
                    "token_hash": hashlib.sha256(
                        uuid4().bytes
                    ).hexdigest(),
                    "revoked_at": now - timedelta(days=1),
                },
            )

            print("All session constraint checks passed.")

        finally:
            db.rollback()
            print("Test transaction rolled back.")

    # 8. Confirm no temporary user remains.
    with SessionLocal() as db:
        remaining = db.scalar(
            select(User).where(
                User.username == username
            )
        )

        assert remaining is None
        print("PASS: No test user persisted.")


if __name__ == "__main__":
    main()
