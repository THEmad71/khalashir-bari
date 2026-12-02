
import re
import sys
from getpass import getpass

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

from app.core.security import hash_password
from app.db.session import SessionLocal
from app.models import User


def validate_username(username: str) -> str:
    username = username.strip().lower()

    if not 3 <= len(username) <= 50:
        raise ValueError(
            "Username must contain 3-50 characters."
        )

    if not re.fullmatch(r"[a-z0-9][a-z0-9._-]*", username):
        raise ValueError(
            "Use only lowercase letters, numbers, dots, "
            "underscores and hyphens. "
            "Username must start with a letter or number."
        )

    return username


def validate_full_name(full_name: str) -> str:
    full_name = full_name.strip()

    if not full_name:
        raise ValueError("Full name cannot be empty.")

    if len(full_name) > 150:
        raise ValueError("Full name cannot exceed 150 characters.")

    return full_name


def validate_password(password: str) -> str:
    if not 12 <= len(password) <= 128:
        raise ValueError(
            "Password must contain 12-128 characters."
        )

    if len(password.encode("utf-8")) > 1024:
        raise ValueError(
            "Password exceeds the supported byte limit."
        )

    return password


def create_initial_admin() -> int:
    print("\n================================")
    print(" KHALASHIR BARI")
    print(" Initial Administrator Setup")
    print("================================\n")

    full_name = validate_full_name(
        input("Enter administrator full name: ")
    )

    username = validate_username(
        input("Enter administrator username: ")
    )

    password = validate_password(
        getpass("Enter administrator password: ")
    )

    confirm_password = getpass(
        "Confirm administrator password: "
    )

    if password != confirm_password:
        raise ValueError("Passwords do not match.")

    # Hash before opening the database transaction.
    password_hash = hash_password(password)

    with SessionLocal() as db:
        try:
            with db.begin():

                # Only the first administrator can be
                # created through this bootstrap script.
                existing_admin = db.scalar(
                    select(User.id)
                    .where(User.role == "admin")
                    .limit(1)
                )

                if existing_admin is not None:
                    raise ValueError(
                        "An administrator already exists. "
                        "Bootstrap creation is disabled."
                    )

                # Prevent duplicate usernames.
                existing_user = db.scalar(
                    select(User.id)
                    .where(User.username == username)
                    .limit(1)
                )

                if existing_user is not None:
                    raise ValueError(
                        "This username is already registered."
                    )

                admin = User(
                    full_name=full_name,
                    username=username,
                    password_hash=password_hash,
                    role="admin",
                    is_active=True,
                )

                db.add(admin)
                db.flush()

                print("\nAdministrator record validated.")

        except IntegrityError:
            print(
                "\nERROR: Database constraint rejected "
                "the administrator account."
            )
            return 1

    print("\n================================")
    print(" ADMIN ACCOUNT CREATED")
    print("================================")
    print(f"Username: {username}")
    print("Role: admin")
    print("Status: active")
    print("Password: securely hashed using Argon2id")
    print("================================\n")

    return 0


def main() -> int:
    try:
        return create_initial_admin()

    except (ValueError, EOFError, KeyboardInterrupt) as exc:
        print(f"\nSetup cancelled: {exc}")
        return 1


if __name__ == "__main__":
    sys.exit(main())
