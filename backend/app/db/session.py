import ssl
from collections.abc import Generator

from sqlalchemy import create_engine
from sqlalchemy.engine import make_url
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import get_settings


settings = get_settings()


def get_database_url():
    url = make_url(
        settings.database_url.get_secret_value()
    )

    return url.set(
        drivername="postgresql+pg8000"
    ).difference_update_query(
        ["sslmode", "channel_binding"]
    )


ssl_context = ssl.create_default_context()


engine = create_engine(
    get_database_url(),
    echo=settings.database_echo,
    pool_pre_ping=True,
    pool_size=settings.database_pool_size,
    max_overflow=settings.database_max_overflow,
    pool_timeout=settings.database_pool_timeout,
    pool_recycle=settings.database_pool_recycle,
    hide_parameters=True,
    connect_args={
        "timeout": 10,
        "ssl_context": ssl_context,
    },
)


SessionLocal = sessionmaker(
    bind=engine,
    class_=Session,
    autoflush=False,
    expire_on_commit=False,
)


def get_db() -> Generator[Session, None, None]:
    db = SessionLocal()

    try:
        yield db

    except Exception:
        db.rollback()
        raise

    finally:
        db.close()