import ssl
from logging.config import fileConfig

from alembic import context
from sqlalchemy import create_engine, pool
from sqlalchemy.engine import make_url

from app.core.config import get_settings
from app.db.base import Base

import app.models


config = context.config

if config.config_file_name is not None:
    fileConfig(config.config_file_name)


target_metadata = Base.metadata


def get_migration_url():
    settings = get_settings()

    url = make_url(
        settings.database_direct_url.get_secret_value()
    )

    return url.set(
        drivername="postgresql+pg8000"
    ).difference_update_query(
        ["sslmode", "channel_binding"]
    )


def run_migrations_offline() -> None:
    context.configure(
        dialect_name="postgresql",
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
        compare_type=True,
    )

    with context.begin_transaction():
        context.run_migrations()


def run_migrations_online() -> None:
    connectable = create_engine(
        get_migration_url(),
        poolclass=pool.NullPool,
        hide_parameters=True,
        connect_args={
            "timeout": 15,
            "ssl_context": ssl.create_default_context(),
        },
    )

    try:
        with connectable.connect() as connection:
            context.configure(
                connection=connection,
                target_metadata=target_metadata,
                compare_type=True,
            )

            with context.begin_transaction():
                context.run_migrations()

    finally:
        connectable.dispose()


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()