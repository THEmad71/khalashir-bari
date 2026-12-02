import logging

from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from app.db.session import engine


logger = logging.getLogger(__name__)


def is_database_ready() -> bool:
    try:
        with engine.connect() as connection:
            result = connection.execute(
                text("SELECT 1")
            ).scalar_one()

            return result == 1

    except SQLAlchemyError as exc:
        logger.warning(
            "Database readiness check failed | type=%s",
            type(exc).__name__,
        )

        return False