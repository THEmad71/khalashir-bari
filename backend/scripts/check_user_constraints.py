
import sys
from uuid import uuid4

from sqlalchemy import insert, select
from sqlalchemy.exc import DBAPIError

from app.db.session import SessionLocal
from app.models import User


def expect_integrity_error(
    db,
    label: str,
    expected_constraint: str,
    **values,
) -> None:
    """
    Verify that PostgreSQL rejects invalid data
    using the expected constraint.
    """

    try:
        with db.begin_nested():
            db.execute(
                insert(User).values(**values)
            )

    except DBAPIError as exc:
        original_error = exc.orig
        details = getattr(original_error, "args", ())

        error_data = (
            details[0]
            if details and isinstance(details[0], dict)
            else {}
        )

        sqlstate = error_data.get("C")
        constraint_name = error_data.get("n")

        expected_sqlstate = (
            "23505"
            if expected_constraint == "uq_users_username"
            else "23514"
        )

        if (
            sqlstate != expected_sqlstate
            or constraint_name != expected_constraint
        ):
            raise AssertionError(
                f"{label}: Unexpected database error. "
                f"SQLSTATE={sqlstate}, "
                f"constraint={constraint_name}"
            ) from exc

        print(f"PASS: {label}")
        return

    raise AssertionError(
        f"FAIL: {label} - invalid data was accepted."
    )


def main() -> int:
    test_username = f"test_{uuid4().hex[:12]}"

    base_values = {
        "full_name": "Temporary Test User",
        "username": test_username,
        "password_hash": "TEST_ONLY_NOT_A_REAL_HASH",
        "role": "volunteer",
        "is_active": False,
    }

    with SessionLocal() as db:

        try:
            # ---------------------------------
            # 1. Valid user insertion
            # ---------------------------------

            user = User(**base_values)

            db.add(user)
            db.flush()

            assert user.id is not None

            print("PASS: Valid user insertion")
            print("PASS: UUID generation")

            # ---------------------------------
            # 2. User retrieval
            # ---------------------------------

            saved_user = db.scalar(
                select(User).where(
                    User.username == test_username
                )
            )

            assert saved_user is not None
            assert saved_user.id == user.id

            print("PASS: User retrieval")

            # ---------------------------------
            # 3. Duplicate username
            # ---------------------------------

            expect_integrity_error(
                db,
                "Duplicate username rejected",
                "uq_users_username",
                **base_values,
            )

            # ---------------------------------
            # 4. Invalid role
            # ---------------------------------

            expect_integrity_error(
                db,
                "Invalid role rejected",
                "ck_users_valid_role",
                **{
                    **base_values,
                    "username": f"{test_username}_role",
                    "role": "superuser",
                },
            )

            # ---------------------------------
            # 5. Uppercase username
            # ---------------------------------

            expect_integrity_error(
                db,
                "Uppercase username rejected",
                "ck_users_lowercase_username",
                **{
                    **base_values,
                    "username": test_username.upper(),
                },
            )

            # ---------------------------------
            # 6. Short username
            # ---------------------------------

            expect_integrity_error(
                db,
                "Short username rejected",
                "ck_users_username_min_length",
                **{
                    **base_values,
                    "username": "ab",
                },
            )

            print("All user constraint checks passed.")

        finally:
            # No test data will be permanently saved.
            db.rollback()

            print("Test transaction rolled back.")

    # ---------------------------------
    # 7. Verify test data was not saved
    # ---------------------------------

    with SessionLocal() as db:

        remaining = db.scalar(
            select(User).where(
                User.username == test_username
            )
        )

        assert remaining is None

        print("PASS: No test user persisted.")

    return 0


if __name__ == "__main__":
    sys.exit(main())
