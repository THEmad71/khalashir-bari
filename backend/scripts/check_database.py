import sys

from sqlalchemy import text

from app.db.session import engine


def main() -> int:
    print("Checking PostgreSQL connection...")

    try:
        with engine.connect() as connection:
            result = connection.execute(
                text("SELECT 1")
            ).scalar_one()

            if result != 1:
                print("Unexpected database response.")
                return 1

            database_name = connection.execute(
                text("SELECT current_database()")
            ).scalar_one()

            version = connection.execute(
                text("SHOW server_version")
            ).scalar_one()

            print("Database connection successful.")
            print(f"Database: {database_name}")
            print(f"PostgreSQL version: {version}")
            print("Database response: OK")

            return 0

    except Exception as exc:
        print("Database connection failed.")
        print(f"Error type: {type(exc).__name__}")

        return 1

    finally:
        engine.dispose()


if __name__ == "__main__":
    sys.exit(main())